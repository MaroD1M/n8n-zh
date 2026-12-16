export function extractPlaceholders(text) {
  const braces = [...text.matchAll(/\{[^{}]+\}/g)].map((m) => m[0]).sort();
  const percents = [...text.matchAll(/%[sdif]/g)].map((m) => m[0]).sort();
  const linked = [...text.matchAll(/@:[\w.-]+/g)].map((m) => m[0]).sort();
  const htmlTags = [...text.matchAll(/<\/?([a-zA-Z][\w:-]*)\b[^>]*>/g)].map((m) => m[1].toLowerCase()).sort();
  return { braces, percents, linked, htmlTags };
}

export function sameArray(a, b) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export function sameSet(a, b) {
  const left = [...new Set(a)].sort();
  const right = [...new Set(b)].sort();
  return sameArray(left, right);
}

export function validateTranslation(source, target) {
  const errors = [];
  if (typeof target !== 'string' || target.trim() === '') {
    return ['译文为空'];
  }
  const sourceParts = extractPlaceholders(source);
  const targetParts = extractPlaceholders(target);
  for (const key of ['braces', 'percents', 'linked']) {
    if (!sameSet(sourceParts[key], targetParts[key])) {
      errors.push(`占位符 ${key} 不一致: ${JSON.stringify(sourceParts[key])} -> ${JSON.stringify(targetParts[key])}`);
    }
  }
  if (!sameArray(sourceParts.htmlTags, targetParts.htmlTags)) {
    errors.push(`HTML 标签不一致: ${JSON.stringify(sourceParts.htmlTags)} -> ${JSON.stringify(targetParts.htmlTags)}`);
  }
  if (/<\s*script\b/i.test(target) && !/<\s*script\b/i.test(source)) {
    errors.push('译文新增了 script 标签');
  }
  if (/<\s*iframe\b/i.test(target) && !/<\s*iframe\b/i.test(source)) {
    errors.push('译文新增了 iframe 标签');
  }
  if (target.length > Math.max(source.length * 6, 400)) {
    errors.push('译文长度异常');
  }
  const sourceLines = source.split('\n').length;
  const targetLines = target.split('\n').length;
  if (targetLines > Math.max(sourceLines * 3, 10)) {
    errors.push('译文行数异常');
  }
  return errors;
}

export function shouldTranslate(text) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (!/[A-Za-z]/.test(trimmed)) return false;
  if (trimmed.startsWith('=') || trimmed.startsWith('{{') || trimmed.startsWith('@:')) return false;
  if (/^(?:https?:\/\/|www\.)\S+$/i.test(trimmed)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return false;
  if (/^[a-z0-9._/-]+\.[a-z0-9]{2,4}$/i.test(trimmed)) return false;
  return true;
}

export function stripThink(content) {
  return String(content).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export function parseJsonArrayResponse(content) {
  let text = stripThink(content).trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('模型输出不是 JSON 数组');
  return parsed;
}
