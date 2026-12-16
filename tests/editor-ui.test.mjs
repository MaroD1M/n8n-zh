import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUiTranslationMap, injectUiDictionary, patchIndexHtmlLang } from '../scripts/lib/editor-ui.mjs';

test('按英文原文复用翻译并允许按 key 覆盖', () => {
  const en = {
    'generic.save': 'Save',
    'generic.cancel': 'Cancel',
    'editor.saveShortcut': 'Save',
  };
  const memory = { Save: '保存', Cancel: '取消' };
  const { map, translatedKeys, totalKeys } = buildUiTranslationMap(en, memory, { 'editor.saveShortcut': '保存（快捷键）' });
  assert.equal(map['generic.save'], '保存');
  assert.equal(map['generic.cancel'], '取消');
  assert.equal(map['editor.saveShortcut'], '保存（快捷键）');
  assert.equal(translatedKeys, 3);
  assert.equal(totalKeys, 3);
});

test('向 vue-i18n 初始化代码注入 zh-CN 消息', () => {
  const chunk = 'x();var io=create({legacy:!1,locale:`en`,fallbackLocale:`en`,messages:{en:aie},warnHtmlMessage:!1}),ao=1;';
  const output = injectUiDictionary(chunk, { 'generic.save': '保存' });
  assert.equal(output.includes('messages:{en:aie,"zh-CN":{"generic.save":"保存"}}'), true);
  assert.equal(output.includes('fallbackLocale:`en`'), true);
});

test('注入包含 $ 字符的译文不会被替换语法破坏', () => {
  const chunk = 'fallbackLocale:`en`,messages:{en:aie}';
  const output = injectUiDictionary(chunk, { price: '价格 $& $1 元' });
  assert.equal(output.includes('"价格 $& $1 元"'), true);
});

test('同步更新 html lang', () => {
  assert.equal(patchIndexHtmlLang('<html lang="en">'), '<html lang="zh-CN">');
  assert.equal(patchIndexHtmlLang('<html lang="zh-CN">'), '<html lang="zh-CN">');
});
