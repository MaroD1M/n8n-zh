import path from 'node:path';
import { parseCli, removeDir, resolveProjectPath } from './lib/files.mjs';
import { buildEditorUi, buildNodeParams, readKeyOverrides, writeBuildInfo } from './lib/builder.mjs';
import { readLocaleFile, loadUpstream } from './lib/upstream.mjs';
import { loadProjectConfig } from './lib/config.mjs';

async function main() {
  const { flags } = parseCli();
  const outDir = resolveProjectPath(flags['out-dir'] ?? 'build');
  const sourceDistDir = flags['from-dist'] ? path.resolve(flags['from-dist']) : undefined;
  const manifest = loadUpstream();
  const config = loadProjectConfig();
  const uiMemory = readLocaleFile('ui.json', {});
  const keyOverrides = readKeyOverrides();
  const editor = await buildEditorUi({ manifest, outDir, uiMemory, keyOverrides, sourceDistDir });
  let nodes = { results: [] };
  if (config.includeNodeParams) {
    const nodesMemory = readLocaleFile('nodes.json', {});
    nodes = await buildNodeParams({ manifest, outDir, nodesMemory, nodeWhitelist: config.nodeWhitelist });
  } else {
    removeDir(path.join(outDir, 'node-params'));
  }
  writeBuildInfo(outDir, manifest, editor, nodes);
  console.log(`翻译范围: ${config.includeNodeParams ? '界面 + 节点参数' : '仅界面与操作文案'}`);
  console.log(`editor-ui: 已注入 ${editor.translatedKeys}/${editor.totalKeys} 个界面键 -> ${editor.distDir}`);
  for (const item of nodes.results) {
    console.log(`${item.package}@${item.version}: 替换 ${item.replaced} 处显示文案，跳过 EE 节点 ${item.eeSkipped} 个`);
  }
  console.log(`构建产物: ${outDir}`);
}

main().catch((error) => {
  console.error(`构建失败: ${error.message}`);
  process.exitCode = 1;
});
