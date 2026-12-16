# Docker 部署与运维

## 快速启动

```bash
mkdir n8n-zh && cd n8n-zh
curl -fsSLO https://raw.githubusercontent.com/marod1m/n8n-zh/main/compose.yaml
docker compose up -d
```

打开 <http://localhost:5678>。数据保存在命名卷 `n8n-zh_n8n_data`（卷名前缀取决于当前项目目录名）。

## 环境变量

可在同目录 `.env` 中覆盖默认值：

```dotenv
N8N_ZH_IMAGE=ghcr.io/marod1m/n8n-zh:2.50.12
N8N_PORT=5678
TZ=Asia/Shanghai
GENERIC_TIMEZONE=Asia/Shanghai
N8N_DEFAULT_LOCALE=zh-CN
N8N_SECURE_COOKIE=false
N8N_DIAGNOSTICS_ENABLED=false
```

公网部署建议追加：

```dotenv
N8N_SECURE_COOKIE=true
N8N_HOST=n8n.example.com
WEBHOOK_URL=https://n8n.example.com/
```

## 反向代理要点

- 将 `https://你的域名` 代理到 `http://127.0.0.1:5678`。
- 启用 WebSocket 升级头：`Upgrade`、`Connection`。
- 传递 `Host` 与 `X-Forwarded-*` 头。
- 使用 HTTPS 时把 `N8N_SECURE_COOKIE` 设为 `true`。
- Webhook 地址使用 `WEBHOOK_URL=https://你的域名/`，末尾保留斜杠。

## 备份

```bash
docker compose stop
docker run --rm \
  -v n8n-zh_n8n_data:/data:ro \
  -v "$PWD":/backup \
  alpine tar -czf /backup/n8n-zh-$(date +%F).tar.gz -C /data .
docker compose start
```

## 升级

1. 备份数据卷。
2. 将镜像标签改为目标版本或更新后的 `latest`。
3. 执行：

```bash
docker compose pull
docker compose up -d
```

4. 检查服务状态：

```bash
docker compose ps
docker compose logs --tail=100
curl -fsS http://127.0.0.1:5678/healthz
```

> 不建议在生产环境长期使用 `latest`。请固定到与 n8n 上游版本一致的标签，例如 `2.50.12`。

## 恢复与回滚

- 恢复时停止容器，将备份归档解压回 n8n 数据卷，再启动容器。
- 回滚镜像版本前先明确 n8n 是否已执行数据库迁移。跨 minor 版本升级后如需降级，请先按 n8n 官方说明执行 `n8n db:revert`。
- 如果只是中文界面异常，可临时设置 `N8N_DEFAULT_LOCALE=en` 判断是否与本地化有关。

## 多架构说明

镜像基于官方多架构基础镜像，仅替换静态前端产物与节点类型 JSON，因此同时支持 `linux/amd64` 与 `linux/arm64`。本地构建时 Docker Buildx 会自动为目标架构准备构建阶段。

## 自行构建镜像

```bash
npm test
npm run build
docker build \
  --build-arg BASE_IMAGE=$(node -p "JSON.parse(require('fs').readFileSync('upstream.json','utf8')).baseImage") \
  -t n8n-zh:local .
```

构建阶段会从 `NPM_REGISTRY` 指定的 npm 仓库下载上游包并校验完整性。国内构建可在 `Dockerfile` 构建阶段通过 `--build-arg NPM_REGISTRY=https://registry.npmmirror.com` 切换镜像源；发布后的用户不需要自行构建。
