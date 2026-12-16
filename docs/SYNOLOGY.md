# 群晖 Container Manager 一键部署

本文面向 DSM 7.2 及以上版本的群晖 NAS，使用 Container Manager 的“项目”功能部署 `n8n-zh`。仓库已提供可直接使用的 [`deploy/synology/compose.yaml`](../deploy/synology/compose.yaml)。

## 前置条件

- 群晖已安装 Container Manager。
- 已在套件中心启用 SSH（仅在使用命令行时需要）。
- NAS 至少预留 2 GB 可用空间用于镜像与数据。
- 如果通过公网访问，请准备域名、反向代理与 HTTPS 证书。

## 方式一：Container Manager 图形界面（推荐）

1. 打开 **File Station**，在 `docker` 共享文件夹下新建目录，例如 `/docker/n8n-zh`。
2. 打开 **Container Manager → 项目 → 新增**。
3. 项目名称填写 `n8n-zh`。
4. 路径选择上一步创建的 `/docker/n8n-zh`。
5. 来源选择“创建 docker-compose.yml”，将 [`deploy/synology/compose.yaml`](../deploy/synology/compose.yaml) 的内容完整粘贴进去。
6. 如需修改端口、镜像源或时区，在同一个目录下新建 `.env` 文件，可参考 [`deploy/synology/.env.example`](../deploy/synology/.env.example)。
7. 点击“下一步”，完成向导并启动项目。
8. 在浏览器打开 `http://群晖IP:5678`，首次访问创建管理员账号。

### 群晖环境变量说明

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `N8N_ZH_IMAGE` | `ghcr.io/marod1m/n8n-zh:2.50.12` | 中文镜像地址。若已配置群晖镜像加速或国内镜像仓库，可改为对应地址。 |
| `N8N_PORT` | `5678` | 群晖宿主机端口。 |
| `TZ` | `Asia/Shanghai` | 容器系统时区。 |
| `GENERIC_TIMEZONE` | `Asia/Shanghai` | n8n 工作流时区，影响定时触发节点。 |
| `N8N_DEFAULT_LOCALE` | `zh-CN` | 默认界面语言。改为 `en` 可切回英文。 |
| `N8N_SECURE_COOKIE` | `false` | 本地 HTTP 访问必须为 `false`。使用 HTTPS 反向代理时建议改为 `true`。 |
| `N8N_DIAGNOSTICS_ENABLED` | `false` | 关闭诊断数据上报。 |

## 方式零：导入本地离线镜像（无法拉取 ghcr.io 时）

仓库 `dist/` 目录提供可直接导入的 `amd64` 与 `arm64` 镜像归档。先确认群晖架构，再通过 Container Manager 的“映像 → 新增 → 从文件添加”导入，或使用 `sudo docker load -i <文件>`。详细步骤与校验见 [LOCAL_IMAGE.md](LOCAL_IMAGE.md)。

## 方式二：SSH 命令行一键启动

```bash
mkdir -p /volume1/docker/n8n-zh
cd /volume1/docker/n8n-zh
curl -fsSLO https://raw.githubusercontent.com/marod1m/n8n-zh/main/deploy/synology/compose.yaml
sudo docker compose up -d
sudo docker compose logs -f
```

按 `Ctrl+C` 退出日志查看，容器会继续在后台运行。

## HTTPS 反向代理

群晖可通过 **控制面板 → 登录门户 → 高级 → 反向代理服务器** 配置：

- 来源：`https://n8n.example.com:443`
- 目的地：`http://127.0.0.1:5678`
- 在“自定义标题”中添加 `Upgrade` / `Connection`（若使用 WebSocket），或在 n8n 环境变量中设置：

```dotenv
N8N_SECURE_COOKIE=true
N8N_HOST=n8n.example.com
WEBHOOK_URL=https://n8n.example.com/
```

同时将 `.env` 中的 `N8N_SECURE_COOKIE` 改为 `true` 后重建项目：

```bash
sudo docker compose up -d --force-recreate
```

> `N8N_SECURE_COOKIE=false` 只适合内网 HTTP 调试。公网部署必须使用 HTTPS，并在反向代理中启用 HSTS 与访问控制。

## 备份与恢复

Compose 使用命名卷 `n8n_data` 保存数据库、密钥和工作流。备份前先停止容器：

```bash
cd /volume1/docker/n8n-zh
sudo docker compose stop
sudo docker run --rm \
  -v n8n-zh_n8n_data:/data:ro \
  -v "$PWD":/backup \
  alpine tar -czf /backup/n8n-zh-$(date +%F).tar.gz -C /data .
sudo docker compose start
```

恢复时保持同样的项目名与卷名，将归档解压回 `n8n-zh_n8n_data` 卷后再启动。若改动过项目名称，实际卷名会变化，请先用 `sudo docker volume ls` 确认。

## 升级与回滚

1. 修改 `.env` 或 `compose.yaml` 中的镜像版本，例如 `ghcr.io/marod1m/n8n-zh:2.50.12`。
2. 拉取新镜像并重建：

```bash
sudo docker compose pull
sudo docker compose up -d
```

3. 访问 `/healthz` 与界面确认服务正常。

n8n 跨 minor 版本升级可能包含数据库迁移，官方不支持直接降级。升级前务必备份数据卷，并先阅读 n8n 官方发布说明。若界面异常，可先将 `N8N_DEFAULT_LOCALE` 改为 `en` 或切回上一个镜像版本排查。

## 常见问题

- **无法打开页面**：确认容器状态为“运行中”，`sudo docker compose logs --tail=100` 查看日志；检查群晖防火墙是否放行 5678 端口。
- **界面仍是英文**：确认 `.env` 或 `compose.yaml` 中 `N8N_DEFAULT_LOCALE=zh-CN`，且浏览器强制刷新缓存。
- **登录后提示安全 Cookie**：本地 HTTP 访问需设 `N8N_SECURE_COOKIE=false`；HTTPS 反向代理则设为 `true`。
- **拉取 ghcr.io 缓慢或失败**：在群晖“注册表”设置中配置可用的镜像加速服务，并通过 `N8N_ZH_IMAGE` 指向加速后的镜像地址；不要把未经验证的第三方镜像用于生产。
