# 常见问题排查

## 界面仍是英文

1. 确认运行参数：

```bash
docker exec n8n-zh env | grep N8N_DEFAULT_LOCALE
```

应输出 `N8N_DEFAULT_LOCALE=zh-CN`。

2. 确认使用的是中文镜像，而不是官方 `n8nio/n8n` 或 `ghcr.io/n8n-io/n8n`。
3. 浏览器强制刷新（`Ctrl+Shift+R`）或清除站点缓存。
4. 检查词典覆盖率：

```bash
npm run status
```

当前版本应显示界面文案 `9490/9490 (100.0%)`，节点参数未启用。

## 构建时报“未在 editor-ui 入口 bundle 中定位到 vue-i18n 初始化代码”

说明上游修改了前端 bundle 的压缩结构。请检查对应版本的 `n8n-editor-ui` 入口 `app-*.js`，确认 `createI18n` 调用的结构，并更新 `scripts/lib/editor-ui.mjs` 中的正则。不要跳过校验强行注入。

## 翻译接口报错或长时间无结果

- 检查 `.env` 中 `OPENAI_API_BASE` 是否需要以 `/v1` 结尾。脚本只会在后面追加 `/chat/completions`。
- 401/403 表示密钥或权限问题，脚本不会重试。
- 429 或 5xx 会按退避重试；可降低 `OPENAI_CONCURRENT` 和 `OPENAI_BATCH_SIZE`。
- 如果批次失败，已成功的批次会保存在 `locales/zh-CN/*.json`，重新运行只会处理剩余条目。

## 容器启动后无法访问

```bash
docker compose ps
docker compose logs --tail=200
curl -i http://127.0.0.1:5678/healthz
```

确认端口未被占用、宿主机防火墙已放行，以及群晖反向代理目标端口正确。

## 登录后页面提示安全 Cookie 或不跳转

- 内网 HTTP 访问：`N8N_SECURE_COOKIE=false`。
- 公网 HTTPS：`N8N_SECURE_COOKIE=true`，并确认 `N8N_HOST`、`WEBHOOK_URL` 与访问域名一致。
- 反向代理需要传递 `Host`、`X-Forwarded-Proto`、`X-Forwarded-For`，并支持 WebSocket。

## 如何切回英文

在 `.env` 中设置：

```dotenv
N8N_DEFAULT_LOCALE=en
```

然后执行 `docker compose up -d --force-recreate`。镜像不锁定语言，中文只是默认值。

## 节点参数仍是英文

当前版本默认只翻译界面与各类操作文案，节点参数保持英文，这是预期行为。如未来需要启用节点参数汉化，请先阅读 [UPDATE.md](UPDATE.md) 的可选章节并修改 `config.json`。

## 升级后部分新文案仍是英文

这是预期行为：人工升级到新版本后，上游新增英文原文尚未翻译时会回退英文。运行：

```bash
npm run update-upstream -- --version <版本>
npm run sync
npm run translate
npm run check:strict
```

然后重新构建或等待新的中文镜像发布。详细流程见 [UPDATE.md](UPDATE.md)。

## 升级后白屏或前端资源 404

通常是浏览器缓存了旧版本静态资源。先强制刷新；仍异常时检查镜像标签是否与 n8n 版本匹配，并查看浏览器控制台与 `docker compose logs`。本项目镜像静态资源随镜像整体替换，不应混用不同版本的前端挂载。
