# 手动更新指南

本项目是维护者个人自用汉化项目，采用“固定版本 + 低频人工更新”的策略：每个版本只针对当前固定的 n8n 版本发布，不自动频繁跟进上游，也没有固定更新周期或更新承诺。仅在维护者个人需要、或出现自己关心的安全修复/功能变更时，再按本文步骤手动升级一次。

## 更新原则

- 发布镜像必须固定 n8n 版本标签，不使用漂移的上游 `latest`。
- 默认只翻译界面与操作文案；节点参数汉化默认关闭。
- 升级后只翻译新增的英文原文，已有译文按英文原文复用。
- 更新完成后先跑严格检查和构建，再打 tag 发布。
- 不修改企业版文件，不做企业功能解锁。

## 更新前准备

1. 记录当前线上版本与镜像标签：

```bash
node -p "JSON.parse(require('fs').readFileSync('upstream.json','utf8')).n8nVersion"
```

2. 备份 n8n 数据卷与当前镜像标签。
3. 在本地准备 `.env`（翻译用，不要提交）：

```bash
cp .env.example .env
# 填写 OPENAI_API_BASE、OPENAI_API_KEY、OPENAI_MODEL
```

## 升级步骤

### 1. 更新上游版本清单

```bash
cd n8n-zh
node scripts/update-upstream.mjs --version 2.50.12
# 或使用最新 n8n 版本：
node scripts/update-upstream.mjs --latest
```

该命令会读取 npm 上 n8n 的依赖，自动写入匹配的 `editorUiVersion`、`i18nVersion`、`nodesBaseVersion`、`langchainVersion` 与 `baseImage`。

### 2. 同步英文目录

```bash
node scripts/sync-upstream.mjs
```

查看新增数量：

```bash
cat reports/sync-report.md
```

此时只更新 `catalog/ui.en.json`，不会改动已有译文。

### 3. 只翻译新增英文

```bash
node scripts/translate.mjs --dry-run
node scripts/translate.mjs
```

脚本只发送词典中缺失的英文原文；已翻译过的英文不会重复请求。建议设置：

```dotenv
OPENAI_BATCH_SIZE=30
OPENAI_CONCURRENT=2
OPENAI_TIMEOUT_MS=120000
```

### 4. 严格检查与测试

```bash
node scripts/check.mjs --strict
npm test
```

### 5. 本地构建验证

```bash
node scripts/build.mjs
```

确认构建输出：

- `build/editor-ui/dist` 已生成；
- 控制台没有注入定位失败或语法校验失败；
- 如启用节点参数，`build/node-params` 下生成对应 JSON。

### 6. 构建并测试镜像

```bash
docker build \
  --build-arg BASE_IMAGE=$(node -p "JSON.parse(require('fs').readFileSync('upstream.json','utf8')).baseImage") \
  -t n8n-zh:<版本> .
```

本地启动验证：

```bash
docker run --rm -p 5678:5678 \
  -v n8n_zh_test:/home/node/.n8n \
  n8n-zh:<版本>
```

检查 `/healthz`、中文界面、登录、创建工作流与节点面板。

### 7. 提交与发布

确认无误后提交 `upstream.json`、`catalog/`、`locales/`、`reports/` 的变更，并创建 tag：

```bash
git add upstream.json catalog locales reports
git commit -m "chore: 更新 n8n 至 <版本>"
git tag v<版本>
git push origin main --tags
```

发布工作流会构建 `linux/amd64`、`linux/arm64` 镜像并推送到 `ghcr.io/marod1m/n8n-zh`。

### 8. 回滚

- 镜像回滚：将 Compose 中 `N8N_ZH_IMAGE` 改回上一个已验证版本标签。
- 数据库回滚：跨越 minor 版本升级前必须备份数据卷；如需降级，按 n8n 官方说明执行 `n8n db:revert`。
- 界面回滚：临时设置 `N8N_DEFAULT_LOCALE=en` 可立即回到英文界面。

## 更新频率说明

- 本项目为个人自用汉化，不会频繁跟进 n8n 每个版本。
- 是否更新、何时更新由维护者个人需要决定，不提供固定周期或 SLA。
- 如果自行需要更新，可按本文步骤操作；每次更新建议保留 `reports/sync-report.md` 与发布 tag，便于追溯和回滚。

## 启用节点参数汉化（可选）

未来如需扩展到节点参数，修改 `config.json`：

```json
{
  "translationScope": "ui+nodes",
  "includeNodeParams": true
}
```

然后重新执行 `sync → translate → check:strict → build`。节点参数英文原文数量较大（当前版本约 3 万条），首次启用会显著增加翻译量和维护成本，请确认有足够预算与审校时间。
