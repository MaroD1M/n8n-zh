import fs from 'node:fs';
import path from 'node:path';
import { ensurePackageTarball, extractPackageByPattern } from './packages.mjs';
import { ensureDir, exists, readJson, resolveProjectPath, writeJsonAtomic } from './files.mjs';

export function loadUpstream() {
  const manifest = readJson(resolveProjectPath('upstream.json'));
  const required = ['n8nVersion', 'editorUiVersion', 'i18nVersion', 'nodesBaseVersion', 'langchainVersion', 'baseImage'];
  for (const key of required) {
    if (!manifest[key]) throw new Error(`upstream.json 缺少字段: ${key}`);
  }
  return manifest;
}

export function cacheDir(...parts) {
  return resolveProjectPath('.cache', ...parts);
}

export async function fetchMetadata(name, version, manifest) {
  const { fetchPackageMetadata } = await import('./packages.mjs');
  return fetchPackageMetadata(name, version, process.env.NPM_REGISTRY || manifest.registry);
}

export async function getUiCatalog(manifest) {
  const name = '@n8n/i18n';
  const version = manifest.i18nVersion;
  const { filePath } = await ensurePackageTarball({
    name,
    version,
    cacheDir: cacheDir('packages'),
    registry: process.env.NPM_REGISTRY || manifest.registry,
  });
  const extractRoot = cacheDir('extracted', `i18n-${version}`);
  const mapPath = path.join(extractRoot, 'package', 'dist', 'index.mjs.map');
  if (!exists(mapPath)) {
    extractPackageByPattern(filePath, extractRoot, (entry) => entry.endsWith('dist/index.mjs.map'));
  }
  const sourceMap = readJson(mapPath);
  const index = (sourceMap.sources ?? []).findIndex((source) => source.endsWith('src/locales/en.json'));
  if (index === -1) throw new Error('@n8n/i18n sourcemap 中未找到 src/locales/en.json');
  const content = sourceMap.sourcesContent?.[index];
  if (!content) throw new Error('@n8n/i18n sourcemap 缺少 en.json 内容');
  const dictionary = JSON.parse(content);
  if (!dictionary || typeof dictionary !== 'object' || Array.isArray(dictionary)) {
    throw new Error('@n8n/i18n en.json 格式异常');
  }
  return dictionary;
}

async function getNodesPackage(manifest, pkgName, version, label) {
  const { filePath } = await ensurePackageTarball({
    name: pkgName,
    version,
    cacheDir: cacheDir('packages'),
    registry: process.env.NPM_REGISTRY || manifest.registry,
  });
  const extractRoot = cacheDir('extracted', `${label}-${version}`);
  const typesPath = path.join(extractRoot, 'package', 'dist', 'types', 'nodes.json');
  const knownPath = path.join(extractRoot, 'package', 'dist', 'known', 'nodes.json');
  if (!exists(typesPath) || !exists(knownPath)) {
    extractPackageByPattern(
      filePath,
      extractRoot,
      (entry) => entry.endsWith('dist/types/nodes.json') || entry.endsWith('dist/known/nodes.json'),
    );
  }
  return {
    types: readJson(typesPath),
    known: readJson(knownPath),
  };
}

export async function getNodesCatalogs(manifest) {
  return {
    base: await getNodesPackage(manifest, 'n8n-nodes-base', manifest.nodesBaseVersion, 'nodes-base'),
    langchain: await getNodesPackage(manifest, '@n8n/n8n-nodes-langchain', manifest.langchainVersion, 'langchain'),
  };
}

export function writeCatalog(name, data) {
  const file = resolveProjectPath('catalog', name);
  ensureDir(path.dirname(file));
  writeJsonAtomic(file, data);
  return file;
}

export function readCatalog(name, fallback) {
  const file = resolveProjectPath('catalog', name);
  return readJson(file, fallback);
}

export function readLocaleFile(name, fallback = {}) {
  const file = resolveProjectPath('locales', 'zh-CN', name);
  return readJson(file, fallback);
}

export function writeLocaleFile(name, data) {
  const file = resolveProjectPath('locales', 'zh-CN', name);
  ensureDir(path.dirname(file));
  writeJsonAtomic(file, data);
  return file;
}

export function copyExtractedTree(source, target) {
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(source, target, { recursive: true });
}
