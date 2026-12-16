# n8n 简体中文版声明与修改说明

本项目 `n8n-zh` 是维护者个人自用的 n8n 第三方简体中文本地化构建，不是 n8n 官方项目，与 n8n GmbH 无隶属关系。项目不承诺长期维护或频繁跟进上游版本。

## 上游与许可

- n8n 上游仓库：<https://github.com/n8n-io/n8n>
- n8n 许可：Sustainable Use License（SUL）与 n8n Enterprise License
- 上游许可文件：
  - <https://github.com/n8n-io/n8n/blob/master/LICENSE.md>
  - <https://github.com/n8n-io/n8n/blob/master/LICENSE_EE.md>

本仓库自有的同步、翻译、校验、注入脚本以及原创文档使用 MIT License。翻译词典针对 n8n 界面文案编写，随构建产物分发时仍受上游许可与商标声明约束。

## 修改声明

镜像构建对 n8n 的修改仅限以下内容：

1. 在官方 `n8n-editor-ui/dist` 的前端入口 bundle 中注册 `zh-CN` 语言包，并设置 `index.html` 的 `lang` 为 `zh-CN`。
2. 使用中文译文替换 `n8n-nodes-base/dist/types/nodes.json` 与 `@n8n/n8n-nodes-langchain/dist/types/nodes.json` 中非企业版节点的显示文案。
3. 设置默认环境变量 `N8N_DEFAULT_LOCALE=zh-CN`。

本项目不修改：

- n8n 后端业务逻辑、API、数据库结构与迁移；
- n8n 的许可证、版权声明与商标声明；
- 任何文件名包含 `.ee.` 或在 `.ee` 目录下的企业版专有文件；
- 任何企业版功能授权、许可证校验或解锁逻辑。

## 第三方组件

镜像基于官方 `ghcr.io/n8n-io/n8n` 镜像构建，并覆盖使用 npm 官方仓库发布的 `n8n-editor-ui`、`n8n-nodes-base`、`@n8n/n8n-nodes-langchain` 前端产物。第三方组件的许可归属其各自权利人，构建脚本会校验 npm 包的 `dist.integrity`（sha512）。

## 文档翻译

`docs/README_UPSTREAM_ZH.md` 是对 n8n 官方 README 的中文翻译，属于上游文档的衍生作品，不改变上游许可条款；原始英文与许可链接均保留。

## 商标

`n8n` 及相关标识为 n8n GmbH 的商标。本项目名称中使用 `n8n` 仅用于说明兼容的上游软件与用途，不表示官方认可或合作。
