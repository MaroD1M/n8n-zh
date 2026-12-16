import { parseCli } from './lib/files.mjs';
import { collectTranslationGaps } from './lib/status.mjs';
import { validateTranslation } from './lib/text.mjs';
import { readCatalog, readLocaleFile } from './lib/upstream.mjs';
import { loadProjectConfig } from './lib/config.mjs';

export function validateMemory(name, memory) {
  const invalid = [];
  for (const [source, target] of Object.entries(memory ?? {})) {
    const errors = validateTranslation(source, target);
    if (errors.length > 0) invalid.push({ file: name, source, target, errors });
  }
  return invalid;
}

function formatPercent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function main() {
  const { flags } = parseCli();
  const config = loadProjectConfig();
  const uiCatalog = readCatalog('ui.en.json');
  const nodesCatalog = config.includeNodeParams ? readCatalog('nodes.en.json', []) : [];
  const uiMemory = readLocaleFile('ui.json', {});
  const nodeMemory = config.includeNodeParams ? readLocaleFile('nodes.json', {}) : {};
  const gaps = collectTranslationGaps(uiCatalog, uiMemory, nodesCatalog, nodeMemory);
  const invalid = [
    ...validateMemory('ui.json', uiMemory),
    ...(config.includeNodeParams ? validateMemory('nodes.json', nodeMemory) : []),
  ];
  const summary = {
    ui: { sources: gaps.ui.sources, translated: gaps.ui.translated, missing: gaps.ui.missing, coverage: gaps.ui.coverage },
    nodes: { sources: gaps.nodes.sources, translated: gaps.nodes.translated, missing: gaps.nodes.missing, coverage: gaps.nodes.coverage },
    invalid: invalid.length,
  };
  if (flags.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`界面文案: ${summary.ui.translated}/${summary.ui.sources} (${formatPercent(summary.ui.coverage)})，待翻译 ${summary.ui.missing}`);
    if (config.includeNodeParams) {
      console.log(`节点参数: ${summary.nodes.translated}/${summary.nodes.sources} (${formatPercent(summary.nodes.coverage)})，待翻译 ${summary.nodes.missing}`);
    } else {
      console.log('节点参数: 未启用');
    }
    console.log(`校验失败条目: ${summary.invalid}`);
    for (const item of invalid.slice(0, 20)) {
      console.log(`- ${item.file} ${JSON.stringify(item.source).slice(0, 100)}: ${item.errors.join('; ')}`);
    }
  }
  if (invalid.length > 0) process.exitCode = 1;
  if (flags.strict && (gaps.ui.missing > 0 || gaps.nodes.missing > 0)) {
    console.error('严格模式：仍存在未翻译文案');
    process.exitCode = 1;
  }
}

main();
