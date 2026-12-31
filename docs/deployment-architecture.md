# 双线部署与动态多书架构设计手册（`sosoo.top` · 阿里云解析版）

本文档是 `Zven-X/interactive-book-engine`（首发书目《乡土中国》）的生产部署架构与操作手册，围绕**已备案一级域名 `sosoo.top`（保留 NS 在阿里云解析，不迁移根域 NS）**落地：
- **国内主线**：阿里云 ESA Pages（大陆加速节点 → `book2html.sosoo.top`）
- **海外主线**：Cloudflare Pages（外部 DNS 直接 CNAME 绑定 → `book2html-cf.sosoo.top`）
- **大媒体加速**：Cloudflare R2 对象存储 + 阿里云 ESA 边缘缓存回源（→ `book2html-media.sosoo.top`）
- **双仓动态架构**：公开引擎仓 `Zven-X/interactive-book-engine` + 私有轻文件书籍仓 `Zven-X/book2html-books`

---

## 1. 架构总览与关键约束

### 1.1 为什么“不迁 `sosoo.top` NS”决定了这套选型？

1. **海外线选用 Cloudflare Pages（而非 Workers Custom Domains）**：
   - Cloudflare Workers Custom Domains 强要求域名根区 NS 托管在 Cloudflare；
   - **Cloudflare Pages Custom Domains 支持外部 DNS（阿里云解析）直接 CNAME 绑定**（如 `book2html-cf.sosoo.top` → `book-xiangtu.pages.dev`），自动签发 TLS 证书，原生支持 SPA 路由回退（无顶层 `404.html` 时自动回退 `index.html`）与 `dist/<slug>/_headers` 强缓存头。
2. **媒体加速选用「阿里云 ESA 回源 Cloudflare R2」（而非 R2 原生 Custom Domain）**：
   - Cloudflare R2 原生 Custom Domain 同样要求域名 NS 在 Cloudflare；
   - 保留 `sosoo.top` 在阿里云解析的前提下，让 `book2html-media.sosoo.top` 走 **阿里云 ESA 站点/边缘缓存回源到 Cloudflare R2（公网读 `*.r2.dev` 或 S3 回源）** 反而体验更优：
     - 大陆读者访问 WebP 插图与 MP4 微动视频**全程命中阿里云大陆边缘节点**（延迟极低）；
     - 在 ESA 开启 1 年边缘缓存（`Cache-Control: public, max-age=31536000, immutable`）后，回源率极低；
     - Cloudflare R2 **零出口流量费（$0 egress）**，回源无额外流量成本。
   - *备选说明*：若未来另有闲置域名把 NS 迁入 Cloudflare，也可直接将该域绑定为 R2 Custom Domain 供海外或直连场景使用。

### 1.2 核心组件与子域名规划

| 层级 | 最终选型 | 规划域名 / 仓库 | 职责说明 |
|---|---|---|---|
| **公开引擎仓** | GitHub Public | `Zven-X/interactive-book-engine` | 通用前端交互引擎（`src/`）、脚本、双线配置、GitHub Actions；不含书籍版权内容与大媒体 |
| **私有书籍仓** | GitHub Private | `Zven-X/book2html-books` | 仅存 `books/<slug>/` 轻文件（`meta.json`、`index.ts`、`data.ts`、`raw.json`、`labs/`、`manifest.json`，单书 < 400 KB） |
| **对象存储源站** | Cloudflare R2 | Bucket `book2html-media` | 托管压缩后的 WebP 插图（2.65 MiB）与 faststart MP4 视频（11.50 MiB） |
| **媒体加速域** | 阿里云 ESA 缓存回源 R2 | `book2html-media.sosoo.top` | 前端通过 `VITE_MEDIA_BASE_URL=https://book2html-media.sosoo.top/xiangtu` 加载媒体，1 年强缓存 |
| **国内主线** | 阿里云 ESA Pages（已备案） | `book2html.sosoo.top` | 中国大陆边缘节点极速分发约 750 KB 站点壳体（`esa.jsonc`） |
| **海外主线** | Cloudflare Pages | `book2html-cf.sosoo.top` | 全球 Anycast 分发，通过阿里云解析 CNAME 直绑，不迁 NS（`wrangler.jsonc`） |
| **可选兼容备线** | 腾讯云 EdgeOne Pages | 预留 | 仓库保留 `edgeone.json` 配置模板以备容灾迁移 |

### 1.3 整体拓扑图

```mermaid
flowchart TB
    subgraph Repos["GitHub 双仓分离"]
        Engine["公开引擎仓\nZven-X/interactive-book-engine"]
        PrivateBooks["私有书籍仓\nZven-X/book2html-books\n(books/xiangtu 仅轻文件 ~378 KB)"]
    end

    subgraph BuildPipe["本地媒体流水线 / GitHub Actions"]
        Opt["scripts/optimize-media.mjs\nPNG→WebP(q=82) + MP4(CRF24,-an,+faststart)"]
        SyncR2["scripts/sync-media-r2.mjs\n按 slug 增量 ETag 上传"]
        Build["BOOK=xiangtu\nVITE_MEDIA_BASE_URL=https://book2html-media.sosoo.top/xiangtu\nnpm run build → ~754 KB 轻壳"]
    end

    subgraph Storage["Cloudflare R2 + ESA 回源"]
        R2["Cloudflare R2 Bucket\n/xiangtu/assets/images/*.webp\n/xiangtu/assets/videos/*.mp4"]
        ESAMedia["阿里云 ESA 媒体加速\nbook2html-media.sosoo.top\n(365 天强缓存 + R2 零出站费)"]
    end

    subgraph EdgeLines["双线静态托管 (阿里云解析 CNAME，不迁 NS)"]
        ESAPages["国内主线: 阿里云 ESA Pages\nbook2html.sosoo.top (大陆已备案节点)"]
        CFPages["海外主线: Cloudflare Pages\nbook2html-cf.sosoo.top (全球节点)"]
    end

    Engine --> Build
    PrivateBooks --> Build
    Opt --> SyncR2 --> R2 --> ESAMedia
    Build --> ESAPages
    Build --> CFPages
    ESAPages -.->|图片/视频请求| ESAMedia
    CFPages -.->|图片/视频请求| ESAMedia
```

---

## 2. 前端国内访问与体积优化要点

1. **彻底消除 Google Fonts 首屏阻塞**：
   - 移除 `index.html` 的 `fonts.googleapis.com` / `fonts.gstatic.com` 外链，国内首屏零外域字体阻塞。
   - `src/index.css` 配置完整中文字体回退链：
     - 衬线体：`"Source Han Serif SC", "Noto Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", "SimSun", Georgia, serif`
     - 无衬线体：`"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Noto Sans CJK SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
2. **原著全文 JSON 按需分包懒加载**：
   - `BookPackage` 将原同步 `raw: RawEpubData` 升级为 `loadRaw: () => Promise<RawEpubData>`（动态 `import('./raw.json')`）。
   - `OriginalTextDrawer.tsx` 仅在用户点击「对照原著 / 读重刊序言 / 读费孝通后记」时按需加载 `raw-*.js`（175.7 KB，gzip 72.8 KB），首屏主 JS 从 `712.5 KB` 降至 `544.0 KB`（`-23.6%`）。
3. **外置媒体 CDN 前缀（`VITE_MEDIA_BASE_URL`）**：
   - `src/utils/mediaUrl.ts` 的 `resolveMediaUrl()` 自动处理末尾斜杠；未配置时走本地 `/assets/...`，配置 `https://book2html-media.sosoo.top/xiangtu` 后自动拼接为 `https://book2html-media.sosoo.top/xiangtu/assets/...`。
   - `MediaStage.tsx` 拉取 `manifest.json` 时若外域尚未配置 CORS，自动降级读取同源 `/assets/videos/manifest.json`，保证微动视频正常播放。

---

## 3. 媒体优化与 Cloudflare R2 增量同步手册

### 3.1 压缩媒体（不丢失原素材）

```bash
# 压缩指定书目（默认 WebP q=82, MP4 libx264 crf=24 preset=slow -an +faststart）
npm run optimize-media -- xiangtu

# 仅预览
node scripts/optimize-media.mjs xiangtu --dry-run
```

- **原素材保留路径**：原始 15 张 PNG 与 5 段 MP4 完整备份于 `books/xiangtu/raw-assets/{images,videos}/`（在 `public/` 之外，永不进入 `dist/`，也永不入 Git）。
- **实测效果**：15 张图片 `27.72 MiB → 2.65 MiB (-90.4%)`；5 段 MP4 `23.79 MiB → 11.50 MiB (-51.7%)`，均已剥离音轨且 `moov` 原子前移支持边下边播。

### 3.2 增量同步至 Cloudflare R2

`scripts/sync-media-r2.mjs` 为零外部依赖纯 Node.js AWS SigV4 实现，基于远端 ETag 与本地 MD5 比对仅上传变更文件，写入 `Cache-Control: public, max-age=31536000, immutable`（`manifest.json` 为 `public, max-age=300`）：

```bash
# 1. 本地干跑预览（无需凭据）
npm run sync-media:r2:dry -- xiangtu

# 2. 增量上传至 Cloudflare R2
export R2_ACCOUNT_ID="<your_cloudflare_account_id>"
export R2_BUCKET="book2html-media"
export R2_ACCESS_KEY_ID="<r2_access_key_id>"
export R2_SECRET_ACCESS_KEY="<r2_secret_access_key>"

npm run sync-media:r2 -- xiangtu
# 上传路径：<bucket>/xiangtu/assets/images/*.webp 与 <bucket>/xiangtu/assets/videos/*.mp4
```

### 3.3 `book2html-media.sosoo.top`（阿里云 ESA 边缘缓存回源 R2）配置步骤

1. **Cloudflare R2 侧**：
   - 创建存储桶 `book2html-media`（区域选 `APAC` 或 `Automatic`）。
   - 在桶设置中开启 **Public Development URL**（形如 `pub-xxxxxxxx.r2.dev`）作为只读回源源站，或使用阿里云 ESA 的 S3/对象存储鉴权回源。
   - 在 R2 桶 CORS 策略中放行站点域名：
     ```json
     [
       {
         "AllowedOrigins": [
           "https://book2html.sosoo.top",
           "https://book2html-cf.sosoo.top",
           "http://localhost:5173"
         ],
         "AllowedMethods": ["GET", "HEAD"],
         "AllowedHeaders": ["*"],
         "MaxAgeSeconds": 86400
       }
     ]
     ```
2. **阿里云 ESA 侧（接入 `book2html-media.sosoo.top`）**：
   - 在阿里云 ESA 控制台新增站点/CNAME 接入记录 `book2html-media.sosoo.top`（接入模式选 **CNAME 接入**，保留 `sosoo.top` NS 在阿里云解析）。
   - 源站配置指向 R2 公网读域名 `pub-xxxxxxxx.r2.dev`（HTTPS 443 回源，回源 Host 设为 `pub-xxxxxxxx.r2.dev`）。
   - 配置 ESA 缓存规则：
     - 匹配 `/xiangtu/assets/images/*`、`/xiangtu/assets/videos/*.mp4`（或后缀 `webp,mp4,png,jpg,avif`）：边缘缓存 TTL = `365 天`，浏览器缓存遵循源站或覆写 `public, max-age=31536000, immutable`。
     - 匹配 `*/manifest.json`：边缘缓存 TTL = `300 秒`。
   - 配置 ESA 响应头规则（可选但推荐）：为 `book2html-media.sosoo.top` 下发 `Access-Control-Allow-Origin: *`（仅 GET/HEAD 只读媒体），避免跨域读取 `manifest.json` 异常。

---

## 4. `sosoo.top` 阿里云解析 CNAME 配置模板（不迁根域 NS）

保留 `sosoo.top` 根域 NS 在**阿里云解析（Alidns）**，无需任何 NS 迁移，全部采用**单级子域名**（原生兼容单级泛域名/免费单域名 SSL 证书且不与其他业务冲突）。

### 4.1 推荐基础方案（清晰双入口 + 统一媒体加速域）

| 主机记录 | 完整域名 | 记录类型 | 解析线路 | 记录值（CNAME 目标） | 用途说明 |
|---|---|---|---|---|---|
| `book2html` | `book2html.sosoo.top` | `CNAME` | **默认** | `<阿里云 ESA Pages 分配的 CNAME>` | 国内主入口（已备案，阿里云大陆加速节点） |
| `book2html-cf` | `book2html-cf.sosoo.top` | `CNAME` | **默认** | `book-xiangtu.pages.dev` | 海外备线入口（Cloudflare Pages Custom Domain，外部 DNS 直绑） |
| `book2html-media` | `book2html-media.sosoo.top` | `CNAME` | **默认** | `<阿里云 ESA 为 book2html-media.sosoo.top 分配的 CNAME>` | 媒体加速域（ESA 边缘强缓存回源 R2） |

### 4.2 进阶可选方案（阿里云解析智能分线路：单域名 `book2html.sosoo.top` 全球最优）

如需只对外分享一个链接 `https://book2html.sosoo.top`，可在阿里云解析为 `book2html` 记录配置智能分线路（需先在 Cloudflare Pages 为 `book-xiangtu` 同时绑定 `book2html.sosoo.top` 并完成 TXT 域名验证）：

| 主机记录 | 解析线路（Alidns） | 记录类型 | 记录值 | 说明 |
|---|---|---|---|---|
| `book2html` | **默认 / 中国大陆** | `CNAME` | `<阿里云 ESA Pages 分配的 CNAME>` | 大陆读者命中阿里云 ESA 大陆节点 |
| `book2html` | **境外** | `CNAME` | `book-xiangtu.pages.dev` | 海外读者命中 Cloudflare Pages 全球节点 |
| `book2html-cf` | **默认** | `CNAME` | `book-xiangtu.pages.dev` | 保留固定海外验证与直连地址 |
| `book2html-media` | **默认** | `CNAME` | `<阿里云 ESA 媒体加速 CNAME>` | 全球/大陆统一走 ESA 边缘缓存回源 R2 |

> **多书扩展命名建议**：未来新增第二本书 `<slug>` 时，可继续沿用单级子域名 `book2html-<slug>.sosoo.top` 与 `book2html-<slug>-cf.sosoo.top`（兼容免费单级证书），所有书共用同一个 `book2html-media.sosoo.top/<slug>` 媒体前缀与同一个 Cloudflare R2 桶。

---

## 5. 双线平台配置与部署命令

### 5.1 国内主线：阿里云 ESA Pages（`book2html.sosoo.top`）

- 配置文件：[esa.jsonc](../esa.jsonc)
  - `installCommand`: `npm ci`
  - `buildCommand`: `BOOK=${BOOK:-xiangtu} npm run build`
  - `assets.directory`: `./dist/xiangtu`
  - `assets.notFoundStrategy`: `singlePageApplication`
- **构建与产物接入方式（二选一）**：
  1. **推荐（GitHub Actions 统一拼装 + ESA Deploy Hook / CLI）**：在 GitHub Actions 中合并公开引擎仓与私有书籍仓 `Zven-X/book2html-books` 构建出 `dist/xiangtu/`（仅 ~754 KB），再通过 ESA Pages CLI / Webhook 或托管分支触发更新。
  2. **ESA 控制台直连**：若在 ESA Pages 控制台构建，设置环境变量 `BOOK=xiangtu`、`VITE_MEDIA_BASE_URL=https://book2html-media.sosoo.top/xiangtu`，并在构建命令前克隆私有仓 `Zven-X/book2html-books`。
- **缓存头**：在 ESA 控制台为 `/assets/*` 配 1 年强缓存（`/index.html` 配 `no-cache`），或将 [deploy/esa/edge-cache-headers.js](../deploy/esa/edge-cache-headers.js) 挂入 `esa.jsonc` 的 `"entry"` 字段。

### 5.2 海外主线：Cloudflare Pages（`book2html-cf.sosoo.top`）

- 配置文件：[wrangler.jsonc](../wrangler.jsonc)（已适配 Cloudflare Pages `pages_build_output_dir`）+ 构建自动写入 `dist/<slug>/_headers`（源模板 [deploy/cloudflare/_headers](../deploy/cloudflare/_headers)）。
- 首次创建项目与部署命令：
  ```bash
  # 1. 登录 Cloudflare（一次性）
  npx wrangler@latest login

  # 2. 创建 Pages 项目（一次性，名称与 CI 中 CF_PAGES_PROJECT_PREFIX + slug 对齐）
  npx wrangler@latest pages project create book-xiangtu --production-branch=main

  # 3. 构建并部署轻壳站点
  BOOK=xiangtu VITE_MEDIA_BASE_URL="https://book2html-media.sosoo.top/xiangtu" npm run build
  npx wrangler@latest pages deploy ./dist/xiangtu --project-name=book-xiangtu --branch=main
  ```
- 绑定自定义域名：在 Cloudflare Dashboard → Workers & Pages → `book-xiangtu` → Custom domains → 添加 `book2html-cf.sosoo.top` → 按提示在阿里云解析添加一条 `CNAME: book2html-cf -> book-xiangtu.pages.dev` 即可自动签发 HTTPS 证书。

### 5.3 可选兼容备线：腾讯云 EdgeOne Pages

- 配置文件：[edgeone.json](../edgeone.json)，如需容灾切换可在 GitHub Actions 选择 `deploy_target: edgeone`。

---

## 6. GitHub Actions 动态多书流水线

工作流文件：[.github/workflows/deploy.yml](../.github/workflows/deploy.yml)

### 6.1 Repository Variables（`Settings → Secrets and variables → Actions → Variables`）

| 名称 | 默认值（工作流内置） | 说明 |
|---|---|---|
| `PRIVATE_BOOKS_REPO` | `Zven-X/book2html-books` | 私有书籍仓（含 `books/<slug>/` 轻文件） |
| `PRIVATE_BOOKS_REF` | `main` | 私有仓分支 |
| `MEDIA_BASE_URL_TEMPLATE` | `https://book2html-media.sosoo.top/{book}` | 自动将 `{book}` 替换为 `BOOK` slug |
| `CF_PAGES_PROJECT_PREFIX` | `book-` | Cloudflare Pages 项目前缀（默认 `book-xiangtu`） |
| `ESA_PROJECT_PREFIX` | `book-` | 阿里云 ESA Pages 项目前缀 |

### 6.2 Repository Secrets（`Settings → Secrets and variables → Actions → Secrets`）

| 名称 | 必填线 | 说明 |
|---|---|---|
| `PRIVATE_BOOKS_TOKEN` | 必填（与 Deploy Key 二选一） | Fine-grained PAT，仅授予 `Zven-X/book2html-books` 的 `Contents: Read-only` |
| `PRIVATE_BOOKS_DEPLOY_KEY` | 可选替代 | `Zven-X/book2html-books` 只读 SSH Deploy Key 私钥 |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Pages 线 | 拥有 `Account → Cloudflare Pages: Edit` 权限的 API Token |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare / R2 线 | Cloudflare Account ID |
| `R2_BUCKET` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | 开启 `sync_r2` 时 | Cloudflare R2 S3 API 凭据（通常在本地更新大媒体时直跑 `npm run sync-media:r2 -- xiangtu` 即可） |
| `ESA_DEPLOY_WEBHOOK` | 阿里云 ESA 线 | 阿里云 ESA Pages Deploy Hook URL |

---

## 7. 后续演进路径：Workers + D1 跨设备阅读进度同步

当前 14 枚印章、已读章节与小测记录保存在 `src/hooks/useProgress.ts` 的 `localStorage` 中。后续如需跨设备同步：
1. **数据存储**：创建 Cloudflare D1 数据库，建表 `reading_progress(user_id TEXT, book_slug TEXT, state_json TEXT, updated_at INTEGER, PRIMARY KEY (user_id, book_slug))`。
2. **同步接口**：在独立 Cloudflare Worker（或 Pages Functions `functions/api/progress/[slug].ts`）提供 `GET/PUT /api/progress/:slug`，国内线经阿里云 ESA Edge Routine 透传或统一请求 `book2html-api.sosoo.top`（单级子域名，支持外部 DNS 经 ESA 反代或独立域名）。
3. **离线优先合并**：本地写操作仍 0ms 落 `localStorage`，后台节流 1.5s 同步；启动拉取时对 `readChapters` 与 `earnedSeals` 做单调并集合并，防止多端覆盖丢章。
