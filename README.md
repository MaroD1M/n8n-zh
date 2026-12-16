# n8n 简体中文版

基于官方 n8n 的第三方简体中文界面汉化版，当前固定 n8n `2.50.12`，只汉化编辑器界面与操作文案，节点参数暂不翻译。

- 仓库：<https://github.com/MaroD1M/n8n-zh>
- 镜像：`ghcr.io/marod1m/n8n-zh:2.50.12`（`linux/amd64`、`linux/arm64`）
- 许可：本项目脚本与译文 MIT；n8n 本体遵循 Sustainable Use License

> **个人自用说明**：本项目是维护者个人自用的汉化版本，不是 n8n 官方项目，不承诺长期维护或频繁跟进上游版本。仅按个人需要低频更新，请自行评估使用风险，不建议直接用于关键生产环境。

## 快速开始

已安装 Docker Compose 的主机：

```bash
mkdir n8n-zh && cd n8n-zh
curl -fsSLO https://raw.githubusercontent.com/MaroD1M/n8n-zh/main/compose.yaml
docker compose up -d
```

访问 <http://localhost:5678>，首次访问创建管理员账号。默认时区 `Asia/Shanghai`，默认语言 `zh-CN`，数据保存在 `n8n_data` 卷。

群晖 Container Manager 可直接使用 [`deploy/synology/compose.yaml`](deploy/synology/compose.yaml)，详细步骤见 [docs/SYNOLOGY.md](docs/SYNOLOGY.md)。

## 当前范围

- 界面唯一英文 9490 条，已 100% 人工翻译，注入 11738 / 11837 个界面键。
- 剩余 99 个键为符号、URL、示例值、表达式或 vue-i18n 链接引用，按设计保留原文。
- 节点参数、凭据字段名、后端日志与动态选项暂未汉化。
- 不修改后端、数据库、工作流数据、凭据内容与企业版文件。

## 常用命令

```bash
npm test                  # 单元测试
npm run status            # 查看翻译覆盖率
npm run check:strict      # 严格校验
npm run build             # 生成注入产物
npm run sync              # 同步上游英文目录
npm run translate:dry     # 查看待翻译条目
npm run update-upstream -- --version 2.50.12
```

## 文档

- [群晖部署](docs/SYNOLOGY.md)
- [Docker 部署与运维](docs/DEPLOY.md)
- [手动更新指南](docs/UPDATE.md)
- [翻译维护指南](docs/TRANSLATION.md)
- [技术架构与交接](docs/TECHNICAL.md)
- [常见问题排查](docs/TROUBLESHOOTING.md)
- [上游 README 中文译文](docs/README_UPSTREAM_ZH.md)

## 声明

- 非官方项目，与 n8n GmbH 无隶属关系；`n8n` 为其权利人商标。
- 不包含企业版功能解锁，不修改任何 `*.ee.*` 专有文件。
- 修改范围与上游许可说明见 [NOTICE.md](NOTICE.md)。
- 译自上游 README 的文档属于衍生翻译，保留上游许可约束。
