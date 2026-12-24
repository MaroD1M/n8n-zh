import { readJson, resolveProjectPath } from './files.mjs';

function parseNodeWhitelist(value) {
  if (!Array.isArray(value)) return null;
  const names = [...new Set(value.filter((name) => typeof name === 'string').map((name) => name.trim()).filter(Boolean))];
  return names;
}

export function loadProjectConfig() {
  const config = readJson(resolveProjectPath('config.json'), {
    translationScope: 'ui',
    includeNodeParams: false,
    nodeWhitelist: null,
  });
  return {
    translationScope: config.translationScope === 'ui+nodes' ? 'ui+nodes' : 'ui',
    includeNodeParams: Boolean(config.includeNodeParams),
    nodeWhitelist: parseNodeWhitelist(config.nodeWhitelist),
  };
}
