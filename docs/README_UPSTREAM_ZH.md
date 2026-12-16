# n8n 官方 README 中文译文

> 本文翻译自 n8n `2.50.12` 的官方 README（<https://github.com/n8n-io/n8n/blob/master/README.md>）。英文原文与中文译文可能因上游更新存在差异，请以官方英文原文为准。本文属于上游文档的衍生翻译，受 n8n Sustainable Use License 约束。

> [!WARNING]
> n8n 的 npm 包自 v3 起已弃用。2.x 系列仅接收安全修复。请使用官方一行 Docker 安装方式运行 n8n：<https://docs.n8n.io/deploy/host-n8n>

![横幅图片](https://raw.githubusercontent.com/n8n-io/n8n/master/assets/readme-banner.jpg)

# n8n —— AI 智能体与工作流自动化平台

n8n 是一个采用公平代码（fair-code）模式的平台，可用于构建和部署 AI 智能体与自动化工作流。你可以将可视化画布与自定义代码结合，在本地自行托管或使用 [n8n 云服务](https://app.n8n.cloud/login)，并连接 1500 多种集成。从原型验证到生产运行，n8n 能帮助你构建值得信赖、可处理实际业务的 AI 自动化流程。

![n8n 界面截图](https://raw.githubusercontent.com/n8n-io/n8n/master/assets/n8n-screenshot-readme.png)

## 核心能力

- **AI 原生自动化平台**：使用自己的数据、模型和工具构建并运行 AI 工作流与多步骤智能体。
- **模型灵活，无供应商锁定**：可连接 OpenAI、Anthropic、Google 或开源模型，无需改变整体架构即可切换提供商。
- **从原型到生产**：设计包含逻辑判断、工具调用、人工审批和完整可观测能力的多步骤 AI 工作流。
- **按需使用代码**：将可视化编排与 JavaScript、Python 和 npm 包结合，处理复杂的 AI 自动化场景。
- **满足企业级需求**：支持自行托管或安全部署，并提供基于角色的访问控制、审计记录和敏感数据保护能力。
- **复用丰富生态**：通过 1500 多种集成和 9000 多个工作流[模板](https://n8n.io/workflows)，将 AI 接入现有系统。

## 快速开始

使用官方安装脚本快速体验 n8n（需要 [Docker](https://www.docker.com/)）：

```sh
curl -fsSL https://get.n8n.io | sh
```

或者使用 [Docker](https://docs.n8n.io/hosting/installation/docker/) 手动部署：

```sh
docker volume create n8n_data
docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n
```

启动后访问 <http://localhost:5678> 打开编辑器。

## 资源

- [官方文档](https://docs.n8n.io)
- [1500 多种集成](https://n8n.io/integrations)
- [示例工作流](https://n8n.io/workflows)
- [AI 与 LangChain 指南](https://docs.n8n.io/advanced-ai/)
- [社区论坛](https://community.n8n.io)
- [社区教程](https://community.n8n.io/c/tutorials/28)

## 支持

需要帮助？社区论坛是获取支持并与其他用户交流的地方：[community.n8n.io](https://community.n8n.io)。

## 许可

n8n 以 [fair-code](https://faircode.io) 方式分发，遵循 [Sustainable Use License](https://github.com/n8n-io/n8n/blob/master/LICENSE.md) 与 [n8n Enterprise License](https://github.com/n8n-io/n8n/blob/master/LICENSE_EE.md)。

- **源代码可用**：源代码始终可见。
- **可自托管**：可部署在任何环境。
- **可扩展**：可添加自定义节点与功能。

如需额外功能与支持，可获取[企业许可证](https://n8n.io/enterprise/)。

有关许可模式的更多信息，请参阅[官方文档](https://docs.n8n.io/n8n-community-license/)。

## 参与贡献

发现了 bug 或有了功能想法？请查看[贡献指南](https://github.com/n8n-io/n8n/blob/master/CONTRIBUTING.md)，了解环境搭建与最佳实践。

## 加入团队

想参与塑造自动化的未来？查看[招聘职位](https://n8n.io/careers)并加入团队。

## n8n 这个名字是什么意思？

**简短回答**：它代表 “nodemation”，发音为 n-eight-n。

**详细回答**：“我经常被问到这个问题（比我预想的还要频繁），所以决定在这里回答。当时我在为一个项目寻找一个免费的域名，很快就意识到能想到的好名字都已经被占用了。最终我选择了 nodemation。‘node-’ 一方面指它使用节点视图，另一方面也指它使用 Node.js；‘-mation’ 则代表自动化（automation），也就是这个项目想要帮助完成的事情。不过我不喜欢这么长的名字，也无法想象每次在命令行里都输入这么长的内容。于是我最终把它缩短成了 ‘n8n’。”——**Jan Oberhauser，n8n.io 创始人兼 CEO**
