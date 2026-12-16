import { readJson, resolveProjectPath } from './files.mjs';

export function loadProjectConfig() {
  const config = readJson(resolveProjectPath('config.json'), {
    translationScope: 'ui',
    includeNodeParams: false,
  });
  return {
    translationScope: config.translationScope === 'ui+nodes' ? 'ui+nodes' : 'ui',
    includeNodeParams: Boolean(config.includeNodeParams),
  };
}
