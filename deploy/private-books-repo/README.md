# Private Books Repository Layout & Init Guide (`Zven-X/book2html-books`)

本目录提供私有书籍仓 **`Zven-X/book2html-books`**（仅存轻文件，大图片/视频托管于 Cloudflare R2 并经 `book2html-media.sosoo.top` 分发）的标准目录结构、`.gitignore` 模板与初始化清单。

## 目录结构

私有书籍仓直接沿用引擎仓的 `books/<slug>/` 路径约定，合并构建时可直接复制或覆盖至引擎仓 `books/` 目录：

```text
book2html-books/
├── .gitignore                        # 复制自 deploy/private-books-repo/.gitignore
├── README.md
└── books/
    └── xiangtu/                      # 每本书一个独立目录（与 BOOK=<slug> 对应）
        ├── meta.json                 # 书名与 SEO 描述（< 1 KB）
        ├── index.ts                  # BookPackage 入口（含 loadRaw 动态导入）
        ├── data.ts                   # 章节分镜、印章题库、概念图谱（~56 KB）
        ├── raw.json                  # 原著结构化全文（~175 KB，前端按需懒加载）
        ├── media.json                # 媒体生成清单（~1.5 KB）
        ├── labs/                     # 书籍专属交互实验组件（纯 TSX）
        ├── scripts/                  # 书籍专属解析脚本（可选）
        ├── docs/                     # 仅保留轻文本 Markdown（排除 PNG 截图）
        └── public/
            └── assets/
                └── videos/
                    └── manifest.json # 仅保留轻量的视频可用清单（127 B）
```

> **注意**：`public/assets/images/*.webp`、`public/assets/videos/*.mp4`、`docs/*-screenshots/*.png` 与原始备份 `raw-assets/` **绝不进入私有 Git 仓**。压缩后的大媒体通过 `scripts/sync-media-r2.mjs` 增量同步到 **Cloudflare R2**，构建时由 `VITE_MEDIA_BASE_URL=https://book2html-media.sosoo.top/<slug>` 注入前端。

## 初始化与推送步骤

远程仓库：`git@github.com:Zven-X/book2html-books.git`

```bash
# 1. 在引擎仓外准备私有书籍仓目录
mkdir -p ../book2html-books/books
cp deploy/private-books-repo/.gitignore ../book2html-books/.gitignore

# 2. 复制《乡土中国》书目目录（.gitignore 会自动排除全部 PNG/WebP/MP4 与 raw-assets/）
cp -R books/xiangtu ../book2html-books/books/xiangtu

# 3. 初始化 Git 并严格校验待提交文件全为轻文件
cd ../book2html-books
git init -b main
git add .
git status --short
# 确认输出中不含 *.png / *.webp / *.mp4 / raw-assets/

# 4. 提交并推送至私有仓 Zven-X/book2html-books
git commit -m "Add xiangtu book package (lightweight metadata, labs & verbatim text)"
git remote add origin git@github.com:Zven-X/book2html-books.git
git push -u origin main
```

## 与公开引擎仓 `Zven-X/interactive-book-engine` 的联动

在公开引擎仓的 GitHub Actions 中配置：
- Variable `PRIVATE_BOOKS_REPO`：`Zven-X/book2html-books`（工作流已内置默认值）
- Variable `MEDIA_BASE_URL_TEMPLATE`：`https://book2html-media.sosoo.top/{book}`（工作流已内置默认值）
- Secret `PRIVATE_BOOKS_TOKEN`：Fine-grained PAT，仅授予 `Zven-X/book2html-books` 的 `Contents: Read-only` 权限（或改用 `PRIVATE_BOOKS_DEPLOY_KEY` 只读 SSH Deploy Key）

工作流检出公开引擎仓与私有书籍仓后，会将 `books/<slug>/` 合并至引擎仓 `books/`，注入 `VITE_MEDIA_BASE_URL=https://book2html-media.sosoo.top/<slug>` 执行构建，产出约 750 KB 的轻壳静态站点并发布至 Cloudflare Pages 与阿里云 ESA Pages。
