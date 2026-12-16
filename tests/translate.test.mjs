import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { translateAll, requestBatchWithRetry } from '../scripts/lib/translate-core.mjs';
import { collectTranslationGaps } from '../scripts/lib/status.mjs';

async function withMockServer(handler, callback) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function jsonResponse(res, data, status = 200) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data));
}

test('批量翻译按批次返回并写入结果', async () => {
  let calls = 0;
  await withMockServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const payload = JSON.parse(body);
    const items = JSON.parse(payload.messages[1].content);
    calls += 1;
    jsonResponse(res, {
      choices: [{ message: { content: JSON.stringify(items.map((item) => `中文:${item.text}`)) } }],
    });
  }, async (base) => {
    const items = [
      { domain: 'ui', text: 'Save' },
      { domain: 'ui', text: 'Cancel' },
      { domain: 'nodes', text: 'Add Field' },
    ];
    const seen = [];
    const result = await translateAll({
      items,
      config: { apiBase: base, apiKey: 'test-key', model: 'test-model', timeoutMs: 5000, batchSize: 2, concurrency: 1, maxRetries: 0 },
      onResult: ({ translations }) => seen.push(...translations),
    });
    assert.equal(calls, 2);
    assert.equal(result.translated, 3);
    assert.deepEqual(result.failures, []);
    assert.deepEqual(seen.sort(), ['中文:Add Field', '中文:Cancel', '中文:Save'].sort());
  });
});

test('无效译文触发重试并在第二次成功', async () => {
  let attempt = 0;
  await withMockServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const items = JSON.parse(JSON.parse(body).messages[1].content);
    attempt += 1;
    const content = attempt === 1
      ? JSON.stringify(items.map(() => '丢失占位符'))
      : JSON.stringify(items.map((item, index) => `你好 {name} #${index}`));
    jsonResponse(res, { choices: [{ message: { content } }] });
  }, async (base) => {
    const result = await requestBatchWithRetry({
      items: [{ domain: 'ui', text: 'Hello {name}' }],
      config: { apiBase: base, apiKey: 'test-key', model: 'test-model', timeoutMs: 5000, maxRetries: 1, retryDelayMs: 1 },
    });
    assert.deepEqual(result, ['你好 {name} #0']);
    assert.equal(attempt, 2);
  });
});

test('按英文原文计算缺口，已翻译不会重复出现', () => {
  const ui = { a: 'Save', b: 'Save', c: 'Cancel', d: 'New item' };
  const nodes = ['Add Field', 'Return All'];
  const gaps = collectTranslationGaps(ui, { Save: '保存', Cancel: '取消' }, nodes, { 'Add Field': '添加字段' });
  assert.equal(gaps.ui.sources, 3);
  assert.equal(gaps.ui.translated, 2);
  assert.deepEqual(gaps.ui.missingList, ['New item']);
  assert.equal(gaps.nodes.missing, 1);
  assert.deepEqual(gaps.nodes.missingList, ['Return All']);
});
