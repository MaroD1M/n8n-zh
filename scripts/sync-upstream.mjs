import path from 'node:path';
import { projectRoot, resolveProjectPath, writeTextAtomic } from './lib/files.mjs';
import { collectNodeStrings, collectEeNodeNames } from './lib/nodes.mjs';
import { getNodesCatalogs, getUiCatalog, loadUpstream, readCatalog, readLocaleFile, writeCatalog } from './lib/upstream.mjs';
import { shouldTranslate } from './lib/text.mjs';
import { collectTranslationGaps } from './lib/status.mjs';
import { loadProjectConfig } from './lib/config.mjs';

function uniqueSorted(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

function sortedObject(object) {
  const result = {};
  for (const key of Object.keys(object).sort()) result[key] = object[key];
  return result;
}

function previousUiValues(existing) {
  if (!existing || typeof existing !== 'object') return new Set();
  return new Set(Object.values(existing));
}

function writeReport(manifest, config, stats, added) {
  const lines = [
    '# 上游目录同步报告',
    '',
    `- n8n 版本: ${manifest.n8nVersion}`,
    `- editor-ui: ${manifest.editorUiVersion}`,
    `- i18n: ${manifest.i18nVersion}`,
    `- 翻译范围: ${config.includeNodeParams ? '界面 + 节点参数' : '仅界面与操作文案'}`,
    '',
    '## 界面文案',
    '',
    `- 唯一英文原文: ${stats.ui.sources}`,
    `- 已翻译: ${stats.ui.translated}`,
    `- 待翻译: ${stats.ui.missing}`,
    `- 本次新增唯一英文原文: ${added.ui}`,
    '',
  ];
  if (config.includeNodeParams) {
    lines.push(
      '## 节点参数文案',
      '',
      `- 唯一英文原文: ${stats.nodes.sources}`,
      `- 已翻译: ${stats.nodes.translated}`,
      `- 待翻译: ${stats.nodes.missing}`,
      `- 本次新增唯一英文原文: ${added.nodes}`,
      `- 节点名称白名单: ${config.nodeWhitelist ? `${config.nodeWhitelist.length} 个` : '未设置（全部节点）'}`,
      '',
    );
  } else {
    lines.push('## 节点参数文案', '', '- 当前配置未启用节点参数汉化。', '');
  }
  writeTextAtomic(resolveProjectPath('reports', 'sync-report.md'), `${lines.join('\n')}`);
}

async function main() {
  const manifest = loadUpstream();
  const config = loadProjectConfig();
  const existingUi = readCatalog('ui.en.json', {});
  const existingNodes = readCatalog('nodes.en.json', []);

  const rawUi = await getUiCatalog(manifest);
  const uiCatalog = sortedObject(rawUi);

  let nodesCatalog = [];
  if (config.includeNodeParams) {
    const nodesCatalogs = await getNodesCatalogs(manifest);
    const eeNamesBase = collectEeNodeNames(nodesCatalogs.base.known);
    const eeNamesLangchain = collectEeNodeNames(nodesCatalogs.langchain.known);
    const baseStrings = collectNodeStrings(nodesCatalogs.base.types, eeNamesBase, config.nodeWhitelist);
    const langchainStrings = collectNodeStrings(nodesCatalogs.langchain.types, eeNamesLangchain, config.nodeWhitelist);
    nodesCatalog = uniqueSorted([...baseStrings, ...langchainStrings].filter(shouldTranslate));
  }

  const prevUiSources = previousUiValues(existingUi);
  const prevNodeSources = new Set(Array.isArray(existingNodes) ? existingNodes : []);
  const addedUi = [...new Set(Object.values(uiCatalog).filter(shouldTranslate))].filter((source) => !prevUiSources.has(source)).length;
  const addedNodes = nodesCatalog.filter((source) => !prevNodeSources.has(source)).length;

  const uiFile = writeCatalog('ui.en.json', uiCatalog);
  writeCatalog('nodes.en.json', nodesCatalog);

  const uiMemory = readLocaleFile('ui.json', {});
  const nodeMemory = config.includeNodeParams ? readLocaleFile('nodes.json', {}) : {};
  const gaps = collectTranslationGaps(uiCatalog, uiMemory, nodesCatalog, nodeMemory);
  writeReport(manifest, config, gaps, { ui: addedUi, nodes: addedNodes });

  console.log(`上游版本: ${manifest.n8nVersion}`);
  console.log(`翻译范围: ${config.includeNodeParams ? '界面 + 节点参数' : '仅界面与操作文案'}`);
  console.log(`界面目录: ${path.relative(projectRoot, uiFile)} (${gaps.ui.keys} 个键 / ${gaps.ui.sources} 条唯一英文)`);
  console.log(`界面翻译: ${gaps.ui.translated}/${gaps.ui.sources}，待翻译 ${gaps.ui.missing}，新增 ${addedUi}`);
  if (config.includeNodeParams) {
    console.log(`节点参数翻译: ${gaps.nodes.translated}/${gaps.nodes.sources}，待翻译 ${gaps.nodes.missing}，新增 ${addedNodes}`);
  } else {
    console.log('节点参数汉化: 未启用（config.json includeNodeParams=false）');
  }
}

main().catch((error) => {
  console.error(`同步失败: ${error.message}`);
  process.exitCode = 1;
});
