import { parseCli, loadDotEnv } from './lib/files.mjs';
import { collectTranslationGaps } from './lib/status.mjs';
import { translateAll } from './lib/translate-core.mjs';
import { readCatalog, readLocaleFile, writeLocaleFile } from './lib/upstream.mjs';
import { loadProjectConfig } from './lib/config.mjs';

function numberOption(value, fallback) {
  if (value === undefined) return fallback;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function buildItems(gaps, onlyDomain, uiMemory, nodeMemory) {
  const byText = new Map();
  const add = (domain, text) => {
    const existing = byText.get(text);
    if (existing) {
      if (!existing.domains.includes(domain)) existing.domains.push(domain);
    } else {
      byText.set(text, { text, domains: [domain] });
    }
  };
  const reuse = (domain, text, target) => {
    if (domain === 'ui') uiMemory[text] = target;
    else nodeMemory[text] = target;
  };
  let crossReused = 0;
  if (onlyDomain !== 'nodes') {
    for (const text of gaps.ui.missingList) {
      if (typeof nodeMemory[text] === 'string' && nodeMemory[text].trim() !== '') {
        reuse('ui', text, nodeMemory[text]);
        crossReused += 1;
      } else {
        add('ui', text);
      }
    }
  }
  if (onlyDomain !== 'ui') {
    for (const text of gaps.nodes.missingList) {
      if (typeof uiMemory[text] === 'string' && uiMemory[text].trim() !== '') {
        reuse('nodes', text, uiMemory[text]);
        crossReused += 1;
      } else {
        add('nodes', text);
      }
    }
  }
  return { items: [...byText.values()], crossReused };
}

async function main() {
  loadDotEnv();
  const { flags } = parseCli();
  const projectConfig = loadProjectConfig();
  const onlyDomain = flags.domain;
  if (onlyDomain && !['ui', 'nodes'].includes(onlyDomain)) {
    throw new Error('--domain 仅支持 ui 或 nodes');
  }
  if (onlyDomain === 'nodes' && !projectConfig.includeNodeParams) {
    throw new Error('节点参数汉化未启用；如需启用请修改 config.json 中 includeNodeParams 为 true');
  }
  const uiCatalog = readCatalog('ui.en.json');
  const nodesCatalog = projectConfig.includeNodeParams ? readCatalog('nodes.en.json', []) : [];
  const uiMemory = readLocaleFile('ui.json', {});
  const nodeMemory = projectConfig.includeNodeParams ? readLocaleFile('nodes.json', {}) : {};
  const gaps = collectTranslationGaps(uiCatalog, uiMemory, nodesCatalog, nodeMemory);
  const built = buildItems(gaps, onlyDomain, uiMemory, nodeMemory);
  let items = built.items;
  const limit = numberOption(flags.limit, 0);
  if (limit > 0) items = items.slice(0, limit);

  console.log(`待翻译: 界面 ${gaps.ui.missing} 条${projectConfig.includeNodeParams ? `，节点参数 ${gaps.nodes.missing} 条` : '（节点参数已关闭）'}`);
  if (built.crossReused > 0) console.log(`跨领域复用已有译文: ${built.crossReused} 条`);
  const saveBeforeReturn = () => {
    if (built.crossReused > 0 && !flags['dry-run']) {
      writeLocaleFile('ui.json', uiMemory);
      writeLocaleFile('nodes.json', nodeMemory);
    }
  };
  if (items.length === 0) {
    saveBeforeReturn();
    console.log('没有需要翻译的条目。');
    return;
  }
  if (flags['dry-run']) {
    console.log(`本次将翻译 ${items.length} 条（dry-run，界面与节点相同英文原文会合并为一次翻译）。`);
    for (const item of items.slice(0, 10)) console.log(`- [${item.domains.join('+')}] ${item.text.slice(0, 120)}`);
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const apiBase = process.env.OPENAI_API_BASE;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !apiBase || !model) {
    throw new Error('缺少翻译配置：请在本地 .env 中设置 OPENAI_API_KEY、OPENAI_API_BASE、OPENAI_MODEL');
  }
  const config = {
    apiKey,
    apiBase,
    model,
    batchSize: numberOption(flags['batch-size'] ?? process.env.OPENAI_BATCH_SIZE, 30),
    concurrency: numberOption(flags.concurrency ?? process.env.OPENAI_CONCURRENT, 2),
    timeoutMs: numberOption(flags.timeout ?? process.env.OPENAI_TIMEOUT_MS, 120000),
    maxRetries: Number.isFinite(Number(process.env.OPENAI_MAX_RETRIES)) ? Number(process.env.OPENAI_MAX_RETRIES) : 3,
  };

  let checkpointCounter = 0;
  const totalBatches = Math.ceil(items.length / config.batchSize);
  const save = () => {
    writeLocaleFile('ui.json', uiMemory);
    writeLocaleFile('nodes.json', nodeMemory);
  };
  const result = await translateAll({
    items,
    config,
    onResult: ({ batch, translations }) => {
      batch.items.forEach((item, index) => {
        const target = translations[index];
        const domains = item.domains ?? [item.domain];
        if (domains.includes('ui')) uiMemory[item.text] = target;
        if (domains.includes('nodes')) nodeMemory[item.text] = target;
      });
      checkpointCounter += 1;
      if (checkpointCounter % 10 === 0) {
        save();
        console.log(`已保存进度: ${checkpointCounter}/${totalBatches} 批`);
      }
    },
  });
  save();
  console.log(`翻译完成: ${result.translated}/${result.total} 条，失败批次 ${result.failures.length}`);
  for (const failure of result.failures.slice(0, 20)) {
    console.log(`- 批次 ${failure.batch} 失败 (${failure.firstText?.slice(0, 60)}): ${failure.error}`);
  }
  if (result.failures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`翻译失败: ${error.message}`);
  process.exitCode = 1;
});
