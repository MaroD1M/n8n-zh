import { readJson, resolveProjectPath } from './files.mjs';

const config = readJson(resolveProjectPath('locales', 'zh-CN', 'do-not-translate.json'));
const genericNodeNames = new Set(config.genericNodeNames ?? []);
const technicalTerms = config.technicalTerms ?? [];
const brandTerms = [...(config.brandTerms ?? [])].sort((a, b) => b.source.length - a.source.length);

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsBrandTerm(source, entry) {
  const flags = entry.ignoreCase ? 'i' : '';
  const pattern = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(entry.source)}(?![A-Za-z0-9])`, flags);
  return pattern.test(source);
}

export function isGenericNodeName(name) {
  return genericNodeNames.has(name);
}

export function getProtectedTechnicalTerms() {
  return technicalTerms;
}

function needsSpace(ch) {
  return Boolean(ch) && (/[A-Za-z0-9]/.test(ch) || /[\u4e00-\u9fff]/.test(ch));
}

function replaceWithSpacing(text, needle, replacement) {
  let result = text;
  let index = result.indexOf(needle);
  while (index !== -1) {
    const before = result[index - 1];
    const after = result[index + needle.length];
    let insert = replacement;
    if (needsSpace(before)) insert = ` ${insert}`;
    if (needsSpace(after)) insert = `${insert} `;
    result = result.slice(0, index) + insert + result.slice(index + needle.length);
    index = result.indexOf(needle, index + insert.length);
  }
  return result;
}

export function restoreProtectedTerms(source, target) {
  if (typeof source !== 'string' || typeof target !== 'string') return target;
  let result = target;
  for (const entry of brandTerms) {
    if (!containsBrandTerm(source, entry)) continue;
    const variants = [...(entry.variants ?? [])].sort((a, b) => b.length - a.length);
    for (const variant of variants) {
      if (!variant || variant.length <= 1 || variant === entry.source) continue;
      if (result.includes(variant)) result = replaceWithSpacing(result, variant, entry.source);
    }
  }
  return result;
}
