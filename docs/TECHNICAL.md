# 技术架构与交接文档

## 一分钟结论

- `n8n-zh` 是基于官方 n8n 镜像的第三方简体中文构建，不是上游 fork。
- 采用“固定版本 + 低频人工更新”策略，类似社区 `other-blowsnow/n8n-i18n-chinese` 的前端替换思路。
- 固定上游版本记录在 `upstream.json`，当前为 n8n `2.50.12` / editor-ui `2.50.10` / i18n `2.50.10`。
- 默认只本地化编辑器界面与操作流程文案；`config.json` 中 `includeNodeParams=false`，节点参数保留英文。
- 翻译词典以英文原文为键，后续人工升级时只翻译新增英文原文。
- 不修改后端、数据库、许可证与企业版文件，不包含企业功能解锁。
- 当前界面翻译词典已完成：9490 / 9490 条唯一英文（100%），构建产物注入 11738 / 11837 个界面键；剩余 99 个键为符号、URL、示例值、表达式或 vue-i18n 链接引用。
- 后续人工升级步骤见 [UPDATE.md](UPDATE.md)。

## 架构

```text
npm registry
  └─ @n8n/i18n       -> catalog/ui.en.json
官方 n8n 镜像
  └─ n8n-editor-ui/dist -> 注入 zh-CN 消息表 -> build/editor-ui/dist
                                      │
                                      ▼
官方 n8n 镜像 + 覆盖 editor-ui/dist -> 多架构中文镜像

可选（默认关闭）：
  ├─ n8n-nodes-base          -> catalog/nodes.en.json + build/node-params/nodes-base.json
  └─ @n8n/n8n-nodes-langchain -> catalog/nodes.en.json + build/node-params/langchain.json
```

## 为什么可以只替换静态产物

n8n 2.x 的 `n8n-editor-ui` 在构建时把 `@n8n/i18n` 与英文词典打包进 `dist/assets/app-*.js`。前端初始化 vue-i18n 时只注册了 `en`，但运行时会根据服务端 `defaultLocale` 调用 `setLanguage`。因此只要：

1. 在 `createI18n` 的 `messages` 中注册 `zh-CN` 消息表；
2. 设置 `N8N_DEFAULT_LOCALE=zh-CN`；

前端就会切换到中文，缺失键自动回退英文。注入脚本在 bundle 中定位 `fallbackLocale:...,messages:{en:<变量>}` 这一唯一结构，把 `zh-CN` 消息表作为对象字面量插入，并通过 `node --check` 验证语法。

节点参数文案不在前端英文词典中，而是由后端通过 `dist/types/nodes.json` 提供给前端。当前阶段不处理节点参数；相关实现保留在代码中但由 `config.json` 的 `includeNodeParams=false` 关闭。未来启用时，会替换其中 `displayName`、`description`、`placeholder`、`hint`、`label`、`multipleValueButtonText`、`addOptionalFieldButtonText` 以及带 `value` 的选项 `name`，不修改参数标识符、默认值与 `value`，并跳过已知 EE 节点。

## 供应链与安全

- 所有 npm 下载都先读取 registry 元数据，下载后校验 `dist.integrity`（sha512），不一致立即失败。
- 不依赖社区翻译包、社区镜像或未验证脚本，运行时依赖极少，脚本只使用 Node 内置模块与系统 `tar`。
- 不把 API Key 写入仓库；本地通过 `.env` 读取，GitHub Actions 使用 Secrets/Variables。
- 跳过已知企业版节点（`known/nodes.json` 中路径包含 `.ee.` 或 `.ee` 目录），不修改任何 EE 文件。
- 译文经过占位符、HTML 标签、新增 script/iframe、异常长度校验，降低模型输出污染前端代码的风险。
- 构建脚本中译文以 JSON 字面量注入，并通过函数替换避免 `$&` 等替换语法问题。

## 版本与兼容性

`upstream.json` 字段：

| 字段 | 含义 |
| --- | --- |
| `n8nVersion` | n8n 版本，也决定官方基础镜像标签。 |
| `editorUiVersion` | 与 n8n 依赖一致的 `n8n-editor-ui` 版本。 |
| `i18nVersion` | 与 editor-ui 对应的 `@n8n/i18n` 版本。 |
| `nodesBaseVersion` | `n8n-nodes-base` 版本（仅启用节点参数时需要）。 |
| `langchainVersion` | `@n8n/n8n-nodes-langchain` 版本（仅启用节点参数时需要）。 |
| `baseImage` | 基础镜像，默认 `ghcr.io/n8n-io/n8n:<n8nVersion>`。 |
| `registry` | 默认 npm 仓库地址。 |

`config.json` 字段：

| 字段 | 当前值 | 含义 |
| --- | --- | --- |
| `translationScope` | `ui` | 翻译范围，可选 `ui` 或 `ui+nodes`。 |
| `includeNodeParams` | `false` | 是否启用节点参数采集、翻译与注入。 |

升级流程（详细步骤见 [UPDATE.md](UPDATE.md)）：

```bash
npm run update-upstream -- --version <版本>
npm run sync
npm run translate
npm run check:strict
npm test
npm run build
docker build -t n8n-zh:<版本> .
```

如果上游修改了 editor-ui 入口 bundle 的 i18n 初始化结构，注入脚本会明确报错而不是静默产出错误镜像。此时需要检查新的 bundle 结构并更新 `scripts/lib/editor-ui.mjs` 中的匹配规则。

## 关键文件

| 路径 | 职责 |
| --- | --- |
| `scripts/lib/packages.mjs` | 下载 npm 包、校验完整性、解压指定文件。 |
| `scripts/lib/upstream.mjs` | 读取版本清单、提取 i18n 词典与节点类型缓存。 |
| `scripts/lib/config.mjs` | 读取 `config.json`，控制是否启用节点参数汉化。 |
| `scripts/lib/nodes.mjs` | 可选：收集节点显示文案、跳过 EE 节点、执行节点 JSON 替换。 |
| `scripts/lib/editor-ui.mjs` | 构造界面 key -> 译文映射并注入 editor-ui bundle。 |
| `scripts/lib/translate-core.mjs` | 批量请求、重试、并发与结果校验。 |
| `scripts/lib/text.mjs` | 占位符/HTML 校验与可翻译判断。 |
| `scripts/sync-upstream.mjs` | 生成 `catalog/` 与同步报告。 |
| `scripts/translate.mjs` | 增量翻译缺失英文原文并写入词典。 |
| `scripts/check.mjs` | 覆盖率与格式门禁。 |
| `scripts/build.mjs` | 生成可注入的 editor-ui 与节点类型产物。 |
| `Dockerfile` | 多阶段构建中文镜像。 |
| `deploy/synology/compose.yaml` | 群晖一键部署配置。 |

## 构建产物布局

```text
build/
├── build-info.json
└── editor-ui/
    └── dist/...
```

启用节点参数后才会额外生成：

```text
build/node-params/
├── nodes-base.json
└── langchain.json
```

`Dockerfile` 通过 `base-ui` 阶段从官方基础镜像中复制该版本自带的 `n8n-editor-ui/dist`，在 `prepare` 阶段运行 `node scripts/build.mjs --from-dist ...` 注入中文后，再覆盖回官方镜像的 `node_modules` 对应位置；仅当节点参数文件存在时才覆盖节点类型缓存。最终镜像沿用官方镜像的运行用户、依赖和入口。本地无 Docker 环境时使用的离线镜像归档也采用相同方式直接补丁官方镜像自带的同一份 bundle。

## 测试

```bash
npm test
```

测试覆盖：

- 占位符、HTML 标签校验与危险标签拦截；
- 节点文案收集、EE 节点跳过、标识符不被替换；
- editor-ui bundle 注入与特殊字符安全；
- 批量翻译、重试、并发、翻译记忆缺口计算；
- Markdown 代码块包裹 JSON 的兼容。

## 后续移交注意事项

1. 发布前必须运行 `npm run check:strict`，确认当前固定版本的界面文案全部有译文。
2. 升级上游后检查 `reports/sync-report.md` 的新增英文数量；只翻译新增条目。
3. 更新频率不需要跟随每个上游版本，按 [UPDATE.md](UPDATE.md) 的建议每 1～3 个月人工更新一次即可。
4. 若 n8n 未来官方内置中文语言包，可评估直接切换为上游语言包并退役注入逻辑。
5. 镜像发布工作流仅推送 `ghcr.io`；如需国内仓库，请使用各自凭据在发布流程中增加同步步骤。
6. 不要为了“企业功能”修改许可证校验或 EE 文件，这既违反上游许可也会带来合规风险。
