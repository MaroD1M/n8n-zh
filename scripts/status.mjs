import { parseCli } from './lib/files.mjs';
import { collectTranslationGaps } from './lib/status.mjs';
import { readCatalog, readLocaleFile } from './lib/upstream.mjs';
import { loadProjectConfig } from './lib/config.mjs';

function percent(value) {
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
  if (flags.json) {
    const output = {
      scope: config.includeNodeParams ? 'ui+nodes' : 'ui',
      ui: { ...gaps.ui, missingList: undefined },
      nodes: config.includeNodeParams ? { ...gaps.nodes, missingList: undefined } : { enabled: false },
    };
    console.log(JSON.stringify(output, null, 2));
    return;
  }
  console.log(`翻译范围: ${config.includeNodeParams ? '界面 + 节点参数' : '仅界面与操作文案'}`);
  console.log(`界面文案: ${gaps.ui.translated}/${gaps.ui.sources} (${percent(gaps.ui.coverage)})，待翻译 ${gaps.ui.missing}`);
  if (config.includeNodeParams) {
    console.log(`节点参数: ${gaps.nodes.translated}/${gaps.nodes.sources} (${percent(gaps.nodes.coverage)})，待翻译 ${gaps.nodes.missing}`);
    console.log(`英文原文总数: 界面唯一 ${gaps.ui.sources}，节点唯一 ${gaps.nodes.sources}`);
  } else {
    console.log('节点参数: 未启用（当前只汉化界面与操作文案）');
  }
  console.log('只对未翻译的英文原文调用接口，已翻译内容不会重复处理。');
}

main();
