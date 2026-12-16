import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { projectRoot } from './files.mjs';

export function resolveDistAssets(distDir) {
  const assetsDir = path.join(distDir, 'assets');
  if (!existsSync(assetsDir)) throw new Error(`editor-ui 缺少 assets 目录: ${assetsDir}`);
  return assetsDir;
}

export function injectUiDictionary(chunkText, translations) {
  const pattern = /fallbackLocale:\s*(?:`en`|"en"|'en')\s*,\s*messages:\s*\{\s*en:\s*([A-Za-z_$][\w$]*)\s*\}/;
  const match = chunkText.match(pattern);
  if (!match) throw new Error('未在 editor-ui 入口 bundle 中定位到 vue-i18n 初始化代码');
  const varName = match[1];
  const json = JSON.stringify(translations).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const replacement = match[0].replace(
    /messages:\s*\{\s*en:\s*[A-Za-z_$][\w$]*\s*\}/,
    () => `messages:{en:${varName},"zh-CN":${json}}`,
  );
  return chunkText.replace(match[0], () => replacement);
}

export function patchIndexHtmlLang(html) {
  return html.replace(/<html\b([^>]*)\blang=(["'])en\2/i, '<html$1lang="zh-CN"');
}

function buildTranslationTree(enCatalog, uiMemory, keyOverrides, prefix, stats) {
  const result = {};
  for (const [key, value] of Object.entries(enCatalog)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      const fromOverride = keyOverrides[fullKey];
      const fromMemory = uiMemory[value];
      const target = typeof fromOverride === 'string' && fromOverride.trim() !== ''
        ? fromOverride
        : typeof fromMemory === 'string' && fromMemory.trim() !== ''
          ? fromMemory
          : undefined;
      if (target) {
        result[key] = target;
        stats.translatedKeys += 1;
      }
      stats.totalKeys += 1;
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      const child = buildTranslationTree(value, uiMemory, keyOverrides, fullKey, stats);
      if (Object.keys(child).length > 0) result[key] = child;
    }
  }
  return result;
}

export function buildUiTranslationMap(enCatalog, uiMemory, keyOverrides = {}) {
  const stats = { translatedKeys: 0, totalKeys: 0 };
  const map = buildTranslationTree(enCatalog ?? {}, uiMemory ?? {}, keyOverrides ?? {}, '', stats);
  return { map, translatedKeys: stats.translatedKeys, totalKeys: stats.totalKeys };
}

export function verifyBundleSyntax(filePath, sourceText) {
  const temp = `${filePath}.check.mjs`;
  fs.writeFileSync(temp, sourceText, 'utf8');
  try {
    const result = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`注入后的 JS 语法校验失败: ${result.stderr}`);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

export { projectRoot };
