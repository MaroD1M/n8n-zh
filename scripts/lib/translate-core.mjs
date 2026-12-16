import { GLOSSARY } from './glossary.mjs';
import { parseJsonArrayResponse, validateTranslation } from './text.mjs';

const SYSTEM_PROMPT = `你是 n8n 简体中文本地化项目的翻译器。请把输入 JSON 数组中的英文界面文案翻译成简体中文。

输出要求：
1. 输入是 JSON 数组，元素形如 {"domain":"ui","text":"..."}。
2. 输出必须是等长的 JSON 字符串数组，顺序一一对应，仅输出 JSON 数组本身。
3. 保留所有 {name}、{{name}} 以外的大括号占位符、%s/%d、@:key 引用、HTML 标签、换行符和表情符号。
4. 不要翻译代码、表达式（以 = 开头）、URL、邮箱、文件路径、密钥示例和纯数字。
5. ui 领域保留 vue-i18n 的 | 复数分隔结构对应含义；nodes 领域保留 n8n 参数文风，简洁准确。
6. 产品名、协议名、集成品牌名保持原文；错误日志类内容优先保留英文关键词便于检索。
7. 不要新增原文没有的 HTML 标签或链接。
8. 术语统一：
${GLOSSARY.map(([en, zh]) => `- ${en} => ${zh}`).join('\n')}`;

function normalizeApiBase(apiBase) {
  return String(apiBase).replace(/\/+$/, '');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function itemDomain(item) {
  if (item.domain) return item.domain;
  if (Array.isArray(item.domains)) {
    if (item.domains.length > 1) return 'shared';
    return item.domains[0] ?? 'ui';
  }
  return 'ui';
}

export async function requestBatch({ items, config, fetchImpl = fetch }) {
  const endpoint = `${normalizeApiBase(config.apiBase)}/chat/completions`;
  const payload = {
    model: config.model,
    temperature: 0,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: JSON.stringify(items.map((item) => ({ domain: itemDomain(item), text: item.text }))) },
    ],
  };
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    signal: AbortSignal.timeout(config.timeoutMs),
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const error = new Error(`翻译接口返回 HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  const data = await response.json();
  if (data?.error) throw new Error(`翻译接口错误: ${data.error.message ?? 'unknown'}`);
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('翻译接口响应缺少 choices[0].message.content');
  const results = parseJsonArrayResponse(content);
  if (results.length !== items.length) {
    throw new Error(`翻译结果数量不匹配: 期望 ${items.length}，实际 ${results.length}`);
  }
  return results.map((value, index) => {
    if (typeof value !== 'string') throw new Error(`第 ${index} 条译文不是字符串`);
    const target = value.trim();
    if (target === '') throw new Error(`第 ${index} 条译文为空`);
    const errors = validateTranslation(items[index].text, target);
    if (errors.length > 0) {
      throw new Error(`第 ${index} 条译文校验失败: ${errors.join('; ')}`);
    }
    return target;
  });
}

export async function requestBatchWithRetry({ items, config, fetchImpl = fetch }) {
  const retries = Math.max(0, Number(config.maxRetries ?? 3));
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await requestBatch({ items, config, fetchImpl });
    } catch (error) {
      lastError = error;
      const status = error?.status;
      if (status === 401 || status === 403 || status === 400) break;
      if (attempt < retries) await sleep(Math.max(0, Number(config.retryDelayMs ?? 2000)) * (attempt + 1));
    }
  }
  throw lastError;
}

export function splitBatches(items, batchSize) {
  const size = Math.max(1, Number(batchSize) || 30);
  const batches = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push({ index: batches.length, items: items.slice(i, i + size) });
  }
  return batches;
}

export async function translateAll({ items, config, fetchImpl = fetch, onResult }) {
  const batches = splitBatches(items, config.batchSize);
  const failures = [];
  let next = 0;
  let successItems = 0;
  const worker = async () => {
    while (true) {
      const current = next;
      next += 1;
      if (current >= batches.length) return;
      const batch = batches[current];
      try {
        const translations = await requestBatchWithRetry({ items: batch.items, config, fetchImpl });
        successItems += translations.length;
        if (onResult) await onResult({ batch, translations });
      } catch (error) {
        failures.push({ batch: batch.index, firstText: batch.items[0]?.text, error: error?.message ?? String(error) });
      }
    }
  };
  const concurrency = Math.max(1, Number(config.concurrency) || 1);
  await Promise.all(Array.from({ length: Math.min(concurrency, batches.length || 1) }, () => worker()));
  failures.sort((a, b) => a.batch - b.batch);
  return { total: items.length, translated: successItems, failures, totalBatches: batches.length };
}
