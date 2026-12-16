# n8n 简体中文版

基于官方 n8n 的第三方简体中文本地化项目，提供可复现的中文构建、按英文原文增量的翻译流水线，以及面向群晖 Container Manager 的一键部署配置。

- 仓库：<https://github.com/marod1m/n8n-zh>
- 镜像：`ghcr.io/marod1m/n8n-zh`
- 当前上游：n8n `2.50.12`、editor-ui `2.50.10`、nodes-base `2.50.12`、langchain `2.50.12`
- 支持架构：`linux/amd64`、`linux/arm64`
- 本地化内容许可：MIT；n8n 本体遵循 Sustainable Use License

> **个人自用汉化说明**：本项目是维护者个人自用的 n8n 简体中文界面汉化版本，不是 n8n 官方项目，也不承诺长期维护、及时答疑或频繁跟进上游版本。仅按个人需要低频更新，版本可能长期停留在当前固定版本。请自行评估使用风险，不建议直接用于关键生产环境。
>
> 非官方项目，与 n8n GmbH 无隶属关系。本项目不包含企业版功能解锁，不修改任何 `*.ee.*` 专有文件。

## 当前状态

当前采用“固定版本 + 低频人工更新”策略，默认**只汉化界面与各类操作文案**，节点参数暂不翻译，保持英文；每个版本锁定一个 n8n 版本，后续只在个人有需要时人工升级，不保证跟随每个上游版本。当前固定 n8n `2.50.12`。

界面文案已由项目维护者人工分批翻译完成：**9490 / 9490 条唯一英文（100%）**，对应 **11738 / 11837 个界面键**。剩余 99 个键为符号、URL、示例值、表达式或 vue-i18n 链接引用，按设计保留英文原文。

直接构建即可生成中文产物：

```bash
npm run check:strict
npm run build
```

以后人工升级 n8n 时，若出现新增英文原文，可人工补译，或在本地 `.env` 配置 OpenAI 兼容接口后运行增量翻译：

```bash
npm run sync
npm run translate:dry
# 如需自动翻译，先在本地 .env 填写 OPENAI_API_BASE、OPENAI_API_KEY、OPENAI_MODEL
npm run translate
npm run check:strict
npm run build
```

运行 `npm run status` 可以查看当前覆盖率。详细升级流程见 [docs/UPDATE.md](docs/UPDATE.md)。

## 特性

- 基于官方 `ghcr.io/n8n-io/n8n` 镜像，仅替换 `n8n-editor-ui/dist`，不改后端、数据库与业务代码。
- 当前默认只翻译界面与操作文案（当前版本 9490 条唯一英文已全部人工翻译），后续可人工低频升级。
- 当前范围覆盖编辑器界面与操作流程文案，按英文原文去重翻译；同一英文原文在多个键中复用同一译文。
- 自动跳过表达式、URL、邮箱、示例文件名等不应翻译的内容。
- 校验占位符、HTML 标签与异常长度，阻止错误译文进入构建产物。
- 构建阶段校验 npm 包 `dist.integrity`（sha512），避免供应链篡改。
- 节点参数汉化与 EE 节点跳过逻辑已保留为可选能力，通过 `config.json` 关闭；当前不下载、不注入节点参数。
- 多架构镜像直接复用官方基础镜像的架构支持，无需在本地编译原生依赖。
- 提供群晖 Container Manager 可直接导入的 Compose 配置和中文排障文档。
- GitHub Actions 支持手动触发增量翻译、严格门禁与创建翻译 PR，不自动频繁跟版。
- 项目定位为个人自用汉化，不提供商业支持或版本跟进承诺；是否更新取决于维护者个人需要。

## 快速开始：Docker Compose

在安装了 Docker Compose 的 Linux 主机上：

```bash
mkdir n8n-zh && cd n8n-zh
curl -fsSLO https://raw.githubusercontent.com/marod1m/n8n-zh/main/compose.yaml
docker compose up -d
```

浏览器打开 <http://localhost:5678>，首次访问创建管理员账号。

默认配置：

- 时区：`Asia/Shanghai`
- 默认语言：`zh-CN`
- 数据卷：`n8n_data:/home/node/.n8n`
- 端口：`5678`
- 外部任务执行器：`N8N_RUNNERS_ENABLED=true`
- 诊断数据：默认关闭

## 群晖一键部署

群晖 DSM 7.2+ 的 Container Manager 可以直接创建项目并粘贴 [`deploy/synology/compose.yaml`](deploy/synology/compose.yaml)。完整步骤、HTTPS 反向代理、备份和升级说明见 [docs/SYNOLOGY.md](docs/SYNOLOGY.md)。

如果群晖无法直接拉取镜像，可使用已构建好的离线镜像归档：

- `dist/n8n-zh-2.50.12-amd64.tar`
- `dist/n8n-zh-2.50.12-arm64.tar`

导入步骤见 [docs/LOCAL_IMAGE.md](docs/LOCAL_IMAGE.md)。

也可以在群晖 SSH 中执行：

```bash
mkdir -p /volume1/docker/n8n-zh
cd /volume1/docker/n8n-zh
curl -fsSLO https://raw.githubusercontent.com/marod1m/n8n-zh/main/deploy/synology/compose.yaml
sudo docker compose up -d
```

## 常用命令

```bash
npm test                  # 运行单元测试
npm run status            # 查看翻译覆盖率
npm run sync              # 同步上游英文目录（生成 catalog/）
npm run translate:dry     # 只统计待翻译条目
npm run translate         # 调用翻译接口补齐缺失英文原文
npm run check             # 校验词典与占位符
npm run check:strict      # 严格模式：存在未翻译文案即失败
npm run build             # 生成可注入的 editor-ui 与节点类型产物
npm run update-upstream -- --version 2.50.12
npm run update-upstream -- --latest
```

## 项目结构

```text
.
├── compose.yaml                     # 通用 Docker Compose
├── Dockerfile                       # 中文镜像构建
├── upstream.json                    # 固定的上游版本与基础镜像
├── config.json                      # 翻译范围开关，默认仅界面
├── catalog/
│   ├── ui.en.json                   # 界面英文目录（键 -> 英文原文）
│   └── nodes.en.json                # 节点参数英文目录（当前关闭，内容为空）
├── locales/zh-CN/
│   ├── ui.json                      # 界面译文（英文原文 -> 中文）
│   ├── nodes.json                   # 节点参数译文（当前关闭）
│   └── ui-key-overrides.json        # 按界面 key 覆盖的特殊译法（可选）
├── scripts/                         # 同步、翻译、校验、构建脚本
├── tests/                           # node:test 单元测试
├── deploy/synology/                 # 群晖 Compose 与说明
├── docs/                            # 部署、翻译、更新、维护与上游 README 译文
└── .github/workflows/               # 检查、手动增量翻译、发布镜像
```

## 文档

- [群晖一键部署](docs/SYNOLOGY.md)
- [本地离线镜像与群晖导入](docs/LOCAL_IMAGE.md)
- [Docker / 反向代理 / 备份 / 升级](docs/DEPLOY.md)
- [手动更新指南](docs/UPDATE.md)
- [翻译维护指南](docs/TRANSLATION.md)
- [技术架构与交接](docs/TECHNICAL.md)
- [常见问题排查](docs/TROUBLESHOOTING.md)
- [上游 README 中文译文](docs/README_UPSTREAM_ZH.md)

## 许可与声明

- 本仓库自有的脚本、工具链与原创中文文档采用 [MIT License](LICENSE)。
- n8n 本体采用 [Sustainable Use License](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)，企业版文件采用 n8n Enterprise License。
- 本项目生成的镜像是 n8n 的本地化修改版，修改范围与声明见 [NOTICE.md](NOTICE.md)。
- 译自上游 README 的文档属于 n8n 文档的衍生翻译，保留上游许可约束。
- `n8n` 是 n8n GmbH 的商标；本项目仅用于社区中文使用与学习交流。
