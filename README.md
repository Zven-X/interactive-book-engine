# interactive-book-engine

把任意一本书（EPUB）变成**可交互的视觉化阅读网页**：Scrollytelling 分幕长卷、概念因果图谱、情景小测与集印章、原文对照抽屉、AI 插图/视频，以及可选的书籍专属互动实验。

技术栈：Vite 6 · React 19 · TypeScript · Tailwind v4 · GSAP ScrollTrigger

## 快速开始
```bash
npm install
BOOK=_template npm run dev        # 查看示例书
npm run new-book -- my-book       # 新建书籍包
python3 scripts/epub_to_raw.py my.epub my-book
# 然后按 docs/PIPELINE.md 让 LLM 策展、生成素材
BOOK=my-book npm run build        # → dist/my-book/
```

## 结构
- `src/` 通用引擎（不含任何书籍文案；通过 `@book` 别名加载当前书籍包）
- `books/_template/` 示例/模板书籍包（入库）；`books/<slug>/` 你的书（本地，不入库）
- `scripts/` EPUB 解析、脚手架、视频生成
- `docs/PIPELINE.md` 完整流水线与 LLM 策展契约

书籍包契约见 `src/types.ts` 的 `BookPackage`。
