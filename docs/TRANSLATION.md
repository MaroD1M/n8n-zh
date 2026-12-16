# 翻译维护指南

## 当前状态

当前固定版本的界面文案已完成人工分批翻译：9490 / 9490 条唯一英文（100%），构建产物覆盖 11738 / 11837 个界面键。剩余 99 个键为符号、URL、示例值、表达式或 vue-i18n 链接引用，不需要翻译。

以下流程用于后续人工升级时补齐新增英文。

## 核心思路：按英文原文增量翻译

本项目默认采用“固定版本 + 低频人工更新”策略，只翻译界面与各类操作文案（`config.json` 中 `includeNodeParams=false`）。为了后续人工升级时避免重复翻译，词典以**英文原文作为键**作为翻译记忆：

- `catalog/ui.en.json`：当前版本界面键 -> 英文原文。
- `locales/zh-CN/ui.json`：`英文原文 -> 中文译文`。
- `locales/zh-CN/ui-key-overrides.json`：可选，针对同一英文原文在不同界面位置需要不同译法时，按界面 key 覆盖。
- 节点参数相关目录（`catalog/nodes.en.json`、`locales/zh-CN/nodes.json`）在启用可选范围后才会使用。

因此：

1. 同一英文原文无论出现在多少个界面 key 中，只翻译一次。
2. 启用节点参数后，界面与节点参数之间相同英文原文也会合并为一次翻译；已在一侧翻译过的原文，另一侧出现时会自动复用。
3. 上游调整 key 名称或复用已有英文原文时，不需要重新翻译。
4. 人工升级 n8n 后，只有新增的英文原文会进入待翻译列表；已有译文保留。
5. 已删除的英文原文仍留在词典中作为翻译记忆，重新出现时可直接复用；`check` 会报告过期条目数量，但不会自动删除。
6. 节点参数中的表达式、URL、邮箱、示例文件名等由 `shouldTranslate()` 过滤，不发送给翻译接口。

## 后续补齐新增英文

```bash
npm run sync
npm run translate:dry
# 如需自动翻译，在本地 .env 中填写以下变量，不要把密钥提交到仓库
# OPENAI_API_BASE=https://api.openai.com/v1
# OPENAI_API_KEY=changeme
# OPENAI_MODEL=你的模型
npm run translate
npm run check:strict
npm run build
```

也可以不使用翻译接口，直接把新增英文人工补写到 `locales/zh-CN/ui.json`，然后运行 `npm run check:strict` 与 `npm run build`。新增译文可用 `node scripts/validate-batch.mjs <源列表.json> <译文.json>` 做占位符与完整性校验。

也可以限制本次处理数量，便于分批验证：

```bash
node scripts/translate.mjs --limit 200
```

节点参数翻译默认关闭，如未来需要启用，请先修改 `config.json` 并阅读 [UPDATE.md](UPDATE.md) 中的可选章节。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `OPENAI_API_BASE` | 无 | OpenAI 兼容接口基础地址，脚本会追加 `/chat/completions`。 |
| `OPENAI_API_KEY` | 无 | 接口密钥，仅从本地环境变量或 `.env` 读取。 |
| `OPENAI_MODEL` | 无 | 模型名，原样发送给接口。 |
| `OPENAI_BATCH_SIZE` | `30` | 单次请求翻译的条目数。 |
| `OPENAI_CONCURRENT` | `2` | 并发批次数。 |
| `OPENAI_TIMEOUT_MS` | `120000` | 单次请求超时时间。 |
| `OPENAI_MAX_RETRIES` | `3` | 网络错误、限流、响应格式错误时的重试次数。 |
| `NPM_REGISTRY` | `https://registry.npmjs.org` | 下载上游 npm 包使用的仓库地址。 |

## 翻译流水线做了什么

1. `sync-upstream.mjs` 下载固定版本的 `@n8n/i18n`，校验 `dist.integrity`，提取英文目录并写入 `catalog/ui.en.json`。启用节点参数时才会下载 `n8n-nodes-base` 与 `@n8n/n8n-nodes-langchain`。
2. `translate.mjs` 计算缺失的英文原文，只把这些英文原文发送给翻译接口。默认只处理界面文案。
3. 模型必须返回等长 JSON 字符串数组；每条译文都要通过占位符、`@:key` 引用、HTML 标签、异常长度校验。校验失败会重试，仍失败则记录失败批次并保留已成功结果。
4. 每 10 批保存一次进度，避免长任务中断后全部重来。
5. `check.mjs --strict` 在没有缺失译文且格式校验全部通过时才返回成功。
6. 构建脚本将译文注入 editor-ui 入口 bundle；没有译文的键自动回退英文。

## 处理同名英文需要不同译法

如果某个界面 key 的英文原文与其他位置相同，但需要不同中文译法，在 `locales/zh-CN/ui-key-overrides.json` 中单独指定：

```json
{
  "some.ui.key": "该位置专用译法"
}
```

该文件优先级高于 `ui.json`，不需要修改公共翻译记忆。

## 人工审校建议

- 优先检查高频入口、按钮、错误提示、凭据与节点参数。
- 不要翻译表达式、变量名、Webhook 路径、字段标识符、代码示例和密钥示例。
- 技术名词保持统一，例如工作流、节点、触发器、凭据、执行、表达式、数据项。完整术语表见 [`scripts/lib/glossary.mjs`](../scripts/lib/glossary.mjs)。
- 如果上游修改了英文原文，旧译文仍保留在词典中；新英文会作为缺失条目重新翻译。
- 发现机器翻译不准确时，直接修改 `locales/zh-CN/ui.json` 或 `nodes.json` 对应条目，再运行 `npm run check` 与 `npm run build`。

## 低频人工更新

`update-upstream.mjs` 可以读取 npm 上指定 n8n 版本或最新版本，并解析其依赖的 editor-ui、i18n 版本：

```bash
npm run update-upstream -- --version 2.50.12
npm run sync
npm run translate
npm run check:strict
```

完整的手动更新与发布步骤见 [UPDATE.md](UPDATE.md)。`.github/workflows/translate.yml` 仅支持手动触发，不会定时自动跟版；需要时可以在 GitHub Actions 中手动运行并创建翻译 PR。使用前需要在仓库中配置：

- Secret：`OPENAI_API_KEY`
- Variables：`OPENAI_API_BASE`、`OPENAI_MODEL`，可选 `OPENAI_BATCH_SIZE`、`OPENAI_CONCURRENT`

未配置密钥时，不要运行翻译工作流；可以使用 `dry_run` 手动检查新增条目。
