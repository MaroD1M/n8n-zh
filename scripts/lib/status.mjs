import { shouldTranslate } from './text.mjs';

export function hasTranslation(memory, source) {
  return typeof memory?.[source] === 'string' && memory[source].trim() !== '';
}

export function flattenUiLeaves(catalog, prefix = '', result = {}) {
  if (!catalog || typeof catalog !== 'object') return result;
  for (const [key, value] of Object.entries(catalog)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result[fullKey] = value;
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenUiLeaves(value, fullKey, result);
    }
  }
  return result;
}

export function collectTranslationGaps(uiCatalog, uiMemory, nodesCatalog, nodesMemory) {
  const flatUi = flattenUiLeaves(uiCatalog ?? {});
  const uiSources = new Set(Object.values(flatUi).filter(shouldTranslate));
  const missingUi = [...uiSources].filter((source) => !hasTranslation(uiMemory, source)).sort();
  const missingNodes = (nodesCatalog ?? []).filter((source) => !hasTranslation(nodesMemory, source));
  const translatedUi = uiSources.size - missingUi.length;
  const translatedNodes = nodesCatalog.length - missingNodes.length;
  return {
    ui: {
      keys: Object.keys(flatUi).length,
      sources: uiSources.size,
      translated: translatedUi,
      missing: missingUi.length,
      coverage: uiSources.size === 0 ? 0 : translatedUi / uiSources.size,
      missingList: missingUi,
    },
    nodes: {
      sources: (nodesCatalog ?? []).length,
      translated: translatedNodes,
      missing: missingNodes.length,
      coverage: (nodesCatalog ?? []).length === 0 ? 0 : translatedNodes / nodesCatalog.length,
      missingList: missingNodes,
    },
  };
}
