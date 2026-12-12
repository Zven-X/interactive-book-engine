# 书籍 → 交互网页 流水线

一本书 = 一个**书籍包** `books/<slug>/`；引擎（`src/`）不含任何书籍内容。用 `BOOK=<slug>` 选择要运行/构建的书。

```
EPUB ──① 解析──▶ raw.json ──② LLM 策展──▶ data.ts ──③ 生图/视频──▶ public/assets ──④ 构建──▶ dist/<slug>/
                                   └─(可选)⑤ 书籍专属互动实验 labs/*.tsx
```

## 0. 脚手架
```bash
npm run new-book -- my-book        # 复制 books/_template → books/my-book
```

## 1. 解析 EPUB
```bash
python3 scripts/epub_to_raw.py path/to/book.epub my-book
```
输出 `books/my-book/raw.json`（`RawEpubData`：bookTitle/author/preface?/postscript?/chapters）。**人工检查**：合并/拆分章节、修正标题、剔除版权页。章节 id 即 `ChapterData.epubId`。

## 2. LLM 策展 → `books/my-book/data.ts`
让 LLM 读取 `raw.json`，按 `src/types.ts` 的契约生成（建议逐章生成再汇总）：

| 产物 | 要求 |
|---|---|
| `ACTS` | 把章节归为 3–5 幕（`chapterIds`），每幕有 `accentColor`、概括 `summary`；`labId` 可选 |
| `CHAPTERS` | 每章：`tldr`、`concepts`、3–4 个 `beats`（分镜：eyebrow/heading/body/callout）、`keyQuote`（**必须逐字出自原文**，用脚本校验）、一道情景 `quiz`（含 `sealLabel` 2 字印章名）、`imagePath`、可选 `videoPath` |
| `GRAPH_NODES/EDGES` | 全书核心概念及因果/依赖边；坐标 x,y ∈ [0,100] |
| `HERO_DATA` | 书名、作者、tagline、封面图/片头视频 |

同时填写 `index.ts` 中的 `copy`（印章名、题记、页脚等所有书籍文案）和 `meta.json`（网页标题/描述）。

**质量闸门**：① `keyQuote` 在 `raw.json` 中能逐字检索到；② 每个 `chapterIds` 都存在；③ 图谱边的端点都存在；④ `npx tsc -p tsconfig.app.json --noEmit` 通过。

## 3. 生成插图与视频
- 插图：每章一张统一画风（Nano Banana），先固定一段**风格前缀 prompt** 写进 `media.json`/文档，保证全书一致；输出到 `books/my-book/public/assets/images/NN.png`（16:9，无文字）。
- 视频：在 `books/my-book/media.json` 列出图生视频任务后：
  ```bash
  npm run gen-videos -- my-book      # 调用 gflow video i2v，已存在的输出会跳过
  ```
  `media.json` 格式见 `scripts/gen_videos.py` 顶部注释。视频缺失时引擎自动降级为 Ken Burns 动图。

## 4. 构建 / 预览
```bash
BOOK=my-book npm run dev
BOOK=my-book npm run build        # → dist/my-book/
```

## 5. 书籍专属互动实验（可选）
在 `books/my-book/labs/` 写 React 组件，于 `labs/index.ts` 注册 `{ 'lab-id': Component }`，并在对应幕的 `labId/labTitle/labSubtitle` 中引用。没有 `labId` 的幕不显示实验台。可参考本地 `books/xiangtu/labs/`（滑块对比、点击扩散、情景剧场、演化模拟四种范式）。LLM 为新书生成实验时，沿用这四种范式并保持“无外部依赖、纯 React + Tailwind”。

## 版权
书籍原文与生成素材只留在本地 `books/<slug>/`（已 gitignore，仅 `_template` 入库）。分发成品前请确认版权。
