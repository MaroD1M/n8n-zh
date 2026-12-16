import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPlaceholders, shouldTranslate, validateTranslation, parseJsonArrayResponse } from '../scripts/lib/text.mjs';

test('提取并保留占位符与 HTML 标签', () => {
  const source = 'Delete {count} items from <b>workflow</b>? <a href="https://example.com">{name}</a>';
  const target = '从 <b>工作流</b> 删除 {count} 个数据项？<a href="https://example.com">{name}</a>';
  assert.deepEqual(validateTranslation(source, target), []);
});

test('占位符缺失会被拒绝', () => {
  const errors = validateTranslation('Delete {count} items', '删除数据项');
  assert.equal(errors.length > 0, true);
});

test('新增 script 标签会被拒绝', () => {
  const errors = validateTranslation('Hello', '<script>alert(1)</script>你好');
  assert.equal(errors.some((error) => error.includes('script')), true);
});

test('shouldTranslate 过滤表达式、URL 和示例文件名', () => {
  assert.equal(shouldTranslate('{{ $json.name }}'), false);
  assert.equal(shouldTranslate('={{ $json.name }}'), false);
  assert.equal(shouldTranslate('https://example.com/docs'), false);
  assert.equal(shouldTranslate('hello.txt'), false);
  assert.equal(shouldTranslate('Save'), true);
  assert.equal(shouldTranslate('Return All'), true);
});

test('兼容 Markdown 代码块包裹的 JSON 数组', () => {
  assert.deepEqual(parseJsonArrayResponse('```json\n["保存","取消"]\n```'), ['保存', '取消']);
});

test('提取 htmlTags 忽略属性文本', () => {
  const parts = extractPlaceholders('<a href="https://example.com">链接</a>');
  assert.deepEqual(parts.htmlTags, ['a', 'a']);
});
