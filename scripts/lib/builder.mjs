import fs from 'node:fs';
import path from 'node:path';
import { ensurePackageTarball, extractPackageFiles, extractPackageByPattern } from './packages.mjs';
import { ensureDir, exists, readJson, removeDir, resolveProjectPath, writeJsonAtomic } from './files.mjs';
import { cacheDir } from './upstream.mjs';
import { buildUiTranslationMap, injectUiDictionary, patchIndexHtmlLang, resolveDistAssets, verifyBundleSyntax } from './editor-ui.mjs';
import { collectEeNodeNames, localizeNodes } from './nodes.mjs';

function registryFor(manifest) {
  return process.env.NPM_REGISTRY || manifest.registry || 'https://registry.npmjs.org';
}

async function ensureExtracted({ name, version, label, manifest, entries }) {
  const { filePath } = await ensurePackageTarball({
    name,
    version,
    cacheDir: cacheDir('packages'),
    registry: registryFor(manifest),
  });
  const extractRoot = cacheDir('extracted', `${label}-${version}`);
  const marker = path.join(extractRoot, '.extracted');
  if (!exists(marker)) {
    extractPackageFiles(filePath, extractRoot, entries);
    fs.writeFileSync(marker, 'ok\n');
  }
  return extractRoot;
}

export async function buildEditorUi({ manifest, outDir, uiMemory, keyOverrides, sourceDistDir }) {
  let sourceDist = sourceDistDir;
  if (!sourceDist) {
    const extractRoot = await ensureExtracted({
      name: 'n8n-editor-ui',
      version: manifest.editorUiVersion,
      label: 'editor-ui',
      manifest,
      entries: ['package/dist'],
    });
    sourceDist = path.join(extractRoot, 'package', 'dist');
  }
  if (!exists(sourceDist)) throw new Error(`未找到 editor-ui dist: ${sourceDist}`);
  const distDir = path.join(outDir, 'editor-ui', 'dist');
  removeDir(distDir);
  ensureDir(path.dirname(distDir));
  fs.cpSync(sourceDist, distDir, { recursive: true });

  const enCatalog = readJson(resolveProjectPath('catalog', 'ui.en.json'));
  const { map, translatedKeys, totalKeys } = buildUiTranslationMap(enCatalog, uiMemory, keyOverrides ?? {});
  const assetsDir = resolveDistAssets(distDir);
  const appFiles = fs.readdirSync(assetsDir).filter((name) => /^app-.*\.js$/.test(name));
  if (appFiles.length === 0) throw new Error('未找到 editor-ui 的 app-*.js');
  let patchedFile = null;
  for (const file of appFiles) {
    const fullPath = path.join(assetsDir, file);
    const source = fs.readFileSync(fullPath, 'utf8');
    if (!source.includes('fallbackLocale')) continue;
    const patched = injectUiDictionary(source, map);
    verifyBundleSyntax(fullPath, patched);
    fs.writeFileSync(fullPath, patched, 'utf8');
    patchedFile = fullPath;
    break;
  }
  if (!patchedFile) throw new Error('未找到包含 vue-i18n 初始化代码的 app bundle');
  const indexFile = path.join(distDir, 'index.html');
  if (exists(indexFile)) {
    const html = fs.readFileSync(indexFile, 'utf8');
    fs.writeFileSync(indexFile, patchIndexHtmlLang(html), 'utf8');
  }
  return {
    distDir,
    patchedFile: path.relative(outDir, patchedFile),
    translatedKeys,
    totalKeys,
    uiMemorySize: Object.keys(map).length,
  };
}

export async function buildNodeParams({ manifest, outDir, nodesMemory, nodeWhitelist = null }) {
  const packages = [
    { name: 'n8n-nodes-base', version: manifest.nodesBaseVersion, label: 'nodes-base', output: 'nodes-base.json' },
    { name: '@n8n/n8n-nodes-langchain', version: manifest.langchainVersion, label: 'langchain', output: 'langchain.json' },
  ];
  const targetDir = path.join(outDir, 'node-params');
  ensureDir(targetDir);
  const results = [];
  for (const pkg of packages) {
    const extractRoot = await ensureExtracted({
      name: pkg.name,
      version: pkg.version,
      label: pkg.label,
      manifest,
      entries: ['package/dist/types/nodes.json', 'package/dist/known/nodes.json'],
    });
    const typesPath = path.join(extractRoot, 'package', 'dist', 'types', 'nodes.json');
    const knownPath = path.join(extractRoot, 'package', 'dist', 'known', 'nodes.json');
    const types = readJson(typesPath);
    const known = readJson(knownPath);
    const eeNames = collectEeNodeNames(known);
    const beforeCount = types.length;
    const stats = localizeNodes(types, nodesMemory, eeNames, nodeWhitelist);
    if (types.length !== beforeCount) throw new Error('节点类型条目数发生变化');
    const outputFile = path.join(targetDir, pkg.output);
    writeJsonAtomic(outputFile, types, false);
    results.push({
      package: pkg.name,
      version: pkg.version,
      outputFile,
      nodes: stats.nodes,
      replaced: stats.replaced,
      eeSkipped: eeNames.size,
    });
  }
  return { targetDir, results };
}

export function writeBuildInfo(outDir, manifest, editor, nodes) {
  writeJsonAtomic(path.join(outDir, 'build-info.json'), {
    n8nVersion: manifest.n8nVersion,
    editorUiVersion: manifest.editorUiVersion,
    nodesBaseVersion: manifest.nodesBaseVersion,
    langchainVersion: manifest.langchainVersion,
    baseImage: manifest.baseImage,
    editorUi: {
      translatedKeys: editor.translatedKeys,
      totalKeys: editor.totalKeys,
    },
    nodeParams: nodes.results.map((item) => ({
      package: item.package,
      version: item.version,
      nodes: item.nodes,
      replaced: item.replaced,
      eeSkipped: item.eeSkipped,
    })),
  });
}

export function readKeyOverrides() {
  const file = resolveProjectPath('locales', 'zh-CN', 'ui-key-overrides.json');
  return exists(file) ? readJson(file, {}) : {};
}
