export const GLOSSARY = [
  ['workflow', '工作流'],
  ['node', '节点'],
  ['trigger', '触发器'],
  ['credential', '凭据'],
  ['execution', '执行'],
  ['expression', '表达式'],
  ['item', '数据项'],
  ['workflow template', '工作流模板'],
  ['sub-workflow', '子工作流'],
  ['canvas', '画布'],
  ['instance', '实例'],
  ['self-hosted', '自托管'],
  ['community node', '社区节点'],
  ['AI Agent', 'AI 智能体'],
  ['prompt', '提示词'],
  ['webhook', 'Webhook'],
  ['API', 'API'],
  ['HTTP', 'HTTP'],
  ['JSON', 'JSON'],
  ['MCP', 'MCP'],
  ['Token', 'Token'],
  ['OAuth', 'OAuth'],
  ['ID', 'ID'],
];

export function formatGlossary() {
  return GLOSSARY.map(([en, zh]) => `- ${en} => ${zh}`).join('\n');
}
