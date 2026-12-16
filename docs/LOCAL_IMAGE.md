# 本地离线镜像与群晖导入

本仓库已构建好可直接导入群晖 Docker / Container Manager 的离线镜像归档：

- `dist/n8n-zh-2.50.12-amd64.tar`
- `dist/n8n-zh-2.50.12-arm64.tar`
- `dist/SHA256SUMS`

导入后的镜像名与标签为：

```text
ghcr.io/marod1m/n8n-zh:2.50.12
```

与仓库根目录 [`compose.yaml`](../compose.yaml) 和 [`deploy/synology/compose.yaml`](../deploy/synology/compose.yaml) 中的默认镜像名完全一致，导入后可以直接启动，无需再拉取镜像。

## 选择架构

在群晖 SSH 中执行：

```bash
uname -m
```

- 输出 `x86_64`：使用 `n8n-zh-2.50.12-amd64.tar`
- 输出 `aarch64`：使用 `n8n-zh-2.50.12-arm64.tar`
- 输出 `armv7l`：官方 n8n 镜像不提供该架构，无法使用本项目镜像

大多数群晖 Intel/AMD 机型使用 `amd64`；部分新款 ARM 机型使用 `arm64`。

## 导入前校验

将对应架构的 `.tar` 与 `SHA256SUMS` 上传到群晖同一目录后执行：

```bash
cd /volume1/docker/n8n-zh
sha256sum -c SHA256SUMS
```

只校验与当前架构对应的文件即可；如果只上传了一个架构，请手动核对 `sha256sum <文件名>` 与 `SHA256SUMS` 中对应值。

## 方式一：Container Manager 图形界面导入

1. 打开 **Container Manager → 映像 → 新增 → 从文件添加**。
2. 选择 `n8n-zh-2.50.12-amd64.tar` 或 `n8n-zh-2.50.12-arm64.tar`。
3. 等待导入完成（归档约 1.3 GB，可能需要几分钟）。
4. 在映像列表中确认出现 `ghcr.io/marod1m/n8n-zh:2.50.12`。
5. 打开 **项目 → 新增**，路径选择你的 n8n 目录，粘贴 [`deploy/synology/compose.yaml`](../deploy/synology/compose.yaml) 内容并启动。
6. 浏览器访问 `http://群晖IP:5678`。

## 方式二：SSH 导入并启动

```bash
mkdir -p /volume1/docker/n8n-zh
cd /volume1/docker/n8n-zh
# 将对应架构 tar、SHA256SUMS、compose.yaml 上传到本目录后：
sha256sum -c SHA256SUMS
sudo docker load -i n8n-zh-2.50.12-amd64.tar
sudo docker images | grep 'n8n-zh'
sudo docker compose up -d
sudo docker compose logs -f
```

ARM 机型请将文件名替换为 `n8n-zh-2.50.12-arm64.tar`。

## 验证

```bash
curl -i http://127.0.0.1:5678/healthz
sudo docker ps --filter name=n8n-zh
```

打开界面后应显示中文；如果仍是英文，检查 `docker exec n8n-zh env | grep N8N_DEFAULT_LOCALE` 是否输出 `N8N_DEFAULT_LOCALE=zh-CN`，并强制刷新浏览器缓存。

## 说明

- 离线归档基于官方 `ghcr.io/n8n-io/n8n:2.50.12` 镜像制作，只覆盖官方镜像中 `n8n-editor-ui` 的中文笔译 bundle 和 `index.html`，并追加 `N8N_DEFAULT_LOCALE=zh-CN` 环境变量。
- 归档中的镜像 RepoTags 为 `ghcr.io/marod1m/n8n-zh:2.50.12`。
- 归档仅包含镜像，不包含 n8n 数据卷；升级/重装不会影响 `/home/node/.n8n` 数据。
- 离线归档文件较大，已加入 `.gitignore` 与 `.dockerignore`，不要提交到 Git 仓库。
