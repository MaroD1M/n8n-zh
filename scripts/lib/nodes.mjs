export const NODE_TRANSLATABLE_FIELDS = [
  'displayName',
  'description',
  'placeholder',
  'hint',
  'label',
  'multipleValueButtonText',
  'addOptionalFieldButtonText',
];

export function isEeSourcePath(sourcePath) {
  if (typeof sourcePath !== 'string') return false;
  const segments = sourcePath.split(/[\\/]/);
  if (segments.some((segment) => segment === '.ee' || segment.startsWith('.ee.'))) return true;
  return /\.ee\./.test(sourcePath);
}

export function collectEeNodeNames(knownNodes) {
  const names = new Set();
  for (const [name, value] of Object.entries(knownNodes ?? {})) {
    const sourcePath = value?.sourcePath ?? (Array.isArray(value) ? value[0] : undefined);
    if (isEeSourcePath(sourcePath)) names.add(name);
  }
  return names;
}

function isOptionNameObject(node) {
  return node && typeof node === 'object' && !Array.isArray(node) && 'value' in node && typeof node.name === 'string';
}

export function collectNodeStrings(nodes, eeNames = new Set()) {
  const found = new Set();
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (isOptionNameObject(value)) found.add(value.name);
    for (const [key, child] of Object.entries(value)) {
      if (NODE_TRANSLATABLE_FIELDS.includes(key) && typeof child === 'string') {
        found.add(child);
      }
      visit(child);
    }
  };
  for (const node of nodes ?? []) {
    if (node && typeof node === 'object' && eeNames.has(node.name)) continue;
    visit(node);
  }
  return found;
}

export function localizeNodes(nodes, translations, eeNames = new Set()) {
  const stats = { replaced: 0, nodes: 0 };
  const translate = (text) => {
    if (typeof text !== 'string') return text;
    const target = translations[text];
    if (typeof target !== 'string' || target.trim() === '' || target === text) return text;
    stats.replaced += 1;
    return target;
  };
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (isOptionNameObject(value)) {
      value.name = translate(value.name);
    }
    for (const [key, child] of Object.entries(value)) {
      if (NODE_TRANSLATABLE_FIELDS.includes(key) && typeof child === 'string') {
        value[key] = translate(child);
      } else {
        visit(child);
      }
    }
  };
  for (const node of nodes ?? []) {
    if (!node || typeof node !== 'object') continue;
    if (eeNames.has(node.name)) continue;
    stats.nodes += 1;
    visit(node);
  }
  return stats;
}
