# n8n 简体中文版

基于官方 n8n `2.50.20` 的第三方简体中文版，汉化编辑器界面、操作文案与全部非企业版节点文案。

- 镜像：`ghcr.io/marod1m/n8n-zh:2.50.20`（`linux/amd64`、`linux/arm64`）
- 许可：本项目脚本与译文 MIT；n8n 本体遵循 Sustainable Use License，详见 [NOTICE.md](NOTICE.md)

> 非官方项目，与 n8n GmbH 无隶属关系；个人自用，不承诺长期维护或频繁跟进上游版本，不建议直接用于关键生产环境。

## 快速开始

```bash
mkdir n8n-zh && cd n8n-zh
curl -fsSLO https://raw.githubusercontent.com/MaroD1M/n8n-zh/main/compose.yaml
docker compose up -d
```

访问 <http://localhost:5678>，首次访问创建管理员账号。默认时区 `Asia/Shanghai`，默认语言 `zh-CN`，数据保存在 `n8n_data` 卷。群晖 Container Manager 也可直接使用同一份 `compose.yaml`。

## 说明

- 覆盖范围：界面 9496 条唯一英文，全部非企业版节点 29696 条唯一英文（639 个节点定义，跳过 2 个 EE 节点）。
- 翻译边界：通用核心节点的名称、说明和参数文案翻译；品牌/产品/集成节点名称、品牌名、技术标识、JSON 示例、URL、货币代码与模型名保留原文。
- 已有工作流中的节点名称属于用户数据，不会被修改；凭据字段名、后端日志和动态选项保持英文。
- 不修改后端、数据库、工作流数据、凭据内容与企业版文件。
