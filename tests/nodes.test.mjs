import test from 'node:test';
import assert from 'node:assert/strict';
import { collectEeNodeNames, collectNodeStrings, localizeNodes } from '../scripts/lib/nodes.mjs';

const nodes = [
  {
    name: 'httpRequest',
    displayName: 'HTTP Request',
    description: 'Make an HTTP request',
    properties: [
      {
        displayName: 'Method',
        name: 'method',
        type: 'options',
        options: [
          { name: 'GET', value: 'GET' },
          { name: 'POST', value: 'POST' },
        ],
      },
      {
        displayName: 'URL',
        name: 'url',
        type: 'string',
        placeholder: 'https://example.com',
      },
    ],
  },
  {
    name: 'evaluation',
    displayName: 'Evaluation',
    description: 'Enterprise evaluation',
    properties: [
      { displayName: 'Dataset', name: 'dataset', type: 'string' },
    ],
  },
];

const translations = {
  'HTTP Request': 'HTTP 请求',
  'Make an HTTP request': '发起 HTTP 请求',
  'Method': '请求方法',
  'GET': '获取',
  'POST': '提交',
  'URL': '网址',
  'Dataset': '数据集',
};

test('收集节点显示文案并跳过 EE 节点', () => {
  const known = {
    httpRequest: { sourcePath: 'dist/nodes/HttpRequest/HttpRequest.node.js' },
    evaluation: { sourcePath: 'dist/nodes/Evaluation/Evaluation.node.ee.js' },
  };
  const ee = collectEeNodeNames(known);
  assert.deepEqual([...ee], ['evaluation']);
  const found = collectNodeStrings(nodes, ee);
  assert.equal(found.has('HTTP Request'), true);
  assert.equal(found.has('获取'), false);
  assert.equal(found.has('Dataset'), false);
  assert.equal(found.has('method'), false);
});

test('按节点名称白名单收集文案', () => {
  const found = collectNodeStrings(nodes, new Set(), ['httpRequest']);
  assert.equal(found.has('HTTP Request'), true);
  assert.equal(found.has('Make an HTTP request'), true);
  assert.equal(found.has('Evaluation'), false);
  assert.equal(found.has('Dataset'), false);
});

test('只替换显示文案、不替换标识符 name 与 value', () => {
  const ee = new Set(['evaluation']);
  const copy = structuredClone(nodes);
  const stats = localizeNodes(copy, translations, ee);
  assert.equal(copy[0].displayName, 'HTTP 请求');
  assert.equal(copy[0].description, '发起 HTTP 请求');
  assert.equal(copy[0].properties[0].name, 'method');
  assert.equal(copy[0].properties[0].displayName, '请求方法');
  assert.equal(copy[0].properties[0].options[0].name, '获取');
  assert.equal(copy[0].properties[0].options[0].value, 'GET');
  assert.equal(copy[0].properties[1].placeholder, 'https://example.com');
  assert.equal(copy[1].displayName, 'Evaluation');
  assert.equal(stats.replaced, 6);
  assert.equal(stats.nodes, 1);
});

test('品牌节点显示名保留原文并恢复文案中的品牌名', () => {
  const brandNodes = [
    {
      name: 'emelia',
      displayName: 'Emelia',
      description: 'Consume Emelia API',
      properties: [{ displayName: 'Emelia API Key', name: 'apiKey', type: 'string' }],
    },
  ];
  const brandTranslations = {
    'Emelia': '艾米莉亚',
    'Consume Emelia API': '调用 艾米莉亚 API',
    'Emelia API Key': '艾米莉亚 API 密钥',
  };
  const copy = structuredClone(brandNodes);
  const stats = localizeNodes(copy, brandTranslations);
  assert.equal(copy[0].displayName, 'Emelia');
  assert.equal(copy[0].description, '调用 Emelia API');
  assert.equal(copy[0].properties[0].displayName, 'Emelia API 密钥');
  assert.equal(stats.replaced, 2);
});

test('按节点名称白名单替换显示文案', () => {
  const copy = structuredClone(nodes);
  const stats = localizeNodes(copy, translations, new Set(['evaluation']), ['httpRequest']);
  assert.equal(copy[0].displayName, 'HTTP 请求');
  assert.equal(copy[1].displayName, 'Evaluation');
  assert.equal(stats.replaced, 6);
  assert.equal(stats.nodes, 1);
});
