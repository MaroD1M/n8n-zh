import { readJson, parseCli } from './lib/files.mjs';
import { validateTranslation } from './lib/text.mjs';

const { positional } = parseCli();
const [sourcesFile, translationsFile] = positional;
if (!sourcesFile || !translationsFile) {
  console.error('用法: node scripts/validate-batch.mjs <sources.json> <translations.json>');
  process.exit(1);
}
const sources = readJson(sourcesFile);
const translations = readJson(translationsFile);
const needed = new Set(sources.map((item) => item.source));
const missing = [...needed].filter((source) => typeof translations[source] !== 'string' || translations[source].trim() === '');
const unknown = Object.keys(translations).filter((source) => !needed.has(source));
const invalid = [];
for (const [source, target] of Object.entries(translations)) {
  if (!needed.has(source)) continue;
  const errors = validateTranslation(source, target);
  if (errors.length > 0) invalid.push({ source, target, errors });
}
console.log(JSON.stringify({ expected: needed.size, provided: Object.keys(translations).length, missing: missing.length, unknown: unknown.length, invalid: invalid.length }, null, 2));
for (const source of missing.slice(0, 20)) console.log(`MISSING ${JSON.stringify(source)}`);
for (const source of unknown.slice(0, 20)) console.log(`UNKNOWN ${JSON.stringify(source)}`);
for (const item of invalid.slice(0, 20)) console.log(`INVALID ${JSON.stringify(item.source)} => ${item.errors.join('; ')}`);
if (missing.length || unknown.length || invalid.length) process.exit(1);
