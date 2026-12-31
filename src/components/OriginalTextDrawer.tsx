import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Quote,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  ChapterData,
  RawEpubChapter,
  RawEpubData,
} from '../types';

export type OriginalTextTarget = 'preface' | 'postscript' | string;

interface OriginalTextDrawerProps {
  isOpen: boolean;
  targetId: OriginalTextTarget | null;
  loadRaw: () => Promise<RawEpubData>;
  chapters: ChapterData[];
  onClose: () => void;
  onSelectTarget: (targetId: OriginalTextTarget) => void;
}

type FontSizeOption = 'sm' | 'md' | 'lg';

const FONT_SIZE_CLASSES: Record<FontSizeOption, string> = {
  sm: 'text-[14px] leading-[1.95]',
  md: 'text-[16px] leading-[2.05]',
  lg: 'text-[18px] leading-[2.15]',
};

function renderParagraphWithHighlight(
  paragraph: string,
  quote: string | undefined,
  markRef: React.MutableRefObject<HTMLElement | null>,
  hasAssignedRef: { current: boolean },
) {
  if (!quote || quote.trim().length < 4) return paragraph;

  const cleanQuote = quote.trim().replace(/^[「“『]+|[」”』]+$/g, '');
  const idx = paragraph.indexOf(cleanQuote);
  if (idx !== -1) {
    const before = paragraph.slice(0, idx);
    const match = paragraph.slice(idx, idx + cleanQuote.length);
    const after = paragraph.slice(idx + cleanQuote.length);
    const attach = !hasAssignedRef.current;
    if (attach) hasAssignedRef.current = true;
    return (
      <>
        {before}
        <mark
          ref={attach ? markRef : undefined}
          className="rounded-sm bg-[#B8432E]/16 px-1 py-0.5 text-[#1F1D1A] underline decoration-[#B8432E]/60 decoration-2 underline-offset-4"
        >
          {match}
        </mark>
        {after}
      </>
    );
  }

  // Fallback: match a distinctive core phrase (first 14+ chars) if minor punctuation differs
  const snippet = cleanQuote.slice(0, Math.min(cleanQuote.length, 16));
  const snippetIdx = snippet.length >= 8 ? paragraph.indexOf(snippet) : -1;
  if (snippetIdx !== -1) {
    const endIdx = Math.min(paragraph.length, snippetIdx + cleanQuote.length);
    const before = paragraph.slice(0, snippetIdx);
    const match = paragraph.slice(snippetIdx, endIdx);
    const after = paragraph.slice(endIdx);
    const attach = !hasAssignedRef.current;
    if (attach) hasAssignedRef.current = true;
    return (
      <>
        {before}
        <mark
          ref={attach ? markRef : undefined}
          className="rounded-sm bg-[#B8432E]/16 px-1 py-0.5 text-[#1F1D1A] underline decoration-[#B8432E]/60 decoration-2 underline-offset-4"
        >
          {match}
        </mark>
        {after}
      </>
    );
  }

  return paragraph;
}

export const OriginalTextDrawer: React.FC<OriginalTextDrawerProps> = ({
  isOpen,
  targetId,
  loadRaw,
  chapters,
  onClose,
  onSelectTarget,
}) => {
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [rawEpub, setRawEpub] = useState<RawEpubData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const highlightMarkRef = useRef<HTMLElement | null>(null);
  const inFlightRef = useRef<Promise<RawEpubData> | null>(null);

  const ensureRawLoaded = useCallback(() => {
    if (rawEpub) return;
    setIsLoading(true);
    setLoadError(null);
    const req = inFlightRef.current ?? loadRaw();
    inFlightRef.current = req;
    req
      .then((data) => {
        setRawEpub(data);
        setIsLoading(false);
      })
      .catch(() => {
        inFlightRef.current = null;
        setLoadError('原著全文加载失败，请检查网络后重试。');
        setIsLoading(false);
      });
  }, [loadRaw, rawEpub]);

  // Trigger dynamic import only when the drawer is actually opened
  useEffect(() => {
    if (isOpen && !rawEpub) {
      ensureRawLoaded();
    }
  }, [isOpen, rawEpub, ensureRawLoaded]);

  // Ordered sequence: preface -> chapters -> postscript
  const orderedItems = useMemo(() => {
    if (!rawEpub) return [];
    const list: Array<{
      id: OriginalTextTarget;
      label: string;
      data: RawEpubChapter;
      chapterMeta?: ChapterData;
    }> = [];

    if (rawEpub.preface) {
      list.push({
        id: 'preface',
        label: rawEpub.preface.title || '重刊序言',
        data: rawEpub.preface,
      });
    }

    for (const ch of chapters) {
      const raw = rawEpub.chapters[ch.epubId];
      if (raw) {
        list.push({
          id: ch.epubId,
          label: `${String(ch.number).padStart(2, '0')} · ${ch.title}`,
          data: raw,
          chapterMeta: ch,
        });
      }
    }

    if (rawEpub.postscript) {
      list.push({
        id: 'postscript',
        label: rawEpub.postscript.title || '后记',
        data: rawEpub.postscript,
      });
    }

    return list;
  }, [rawEpub, chapters]);

  const currentIndex = useMemo(() => {
    if (!targetId) return 0;
    const found = orderedItems.findIndex((item) => item.id === targetId);
    return found >= 0 ? found : 0;
  }, [orderedItems, targetId]);

  const currentItem = orderedItems[currentIndex] ?? null;
  const prevItem = currentIndex > 0 ? orderedItems[currentIndex - 1] : null;
  const nextItem =
    currentIndex < orderedItems.length - 1
      ? orderedItems[currentIndex + 1]
      : null;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      highlightMarkRef.current = null;
    }
  }, [isOpen, targetId]);

  if (!isOpen) return null;

  if (!rawEpub || !currentItem) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="原著全文对照加载中"
        className="fixed inset-0 z-50 flex justify-end bg-[#1F1D1A]/55 backdrop-blur-xs"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <aside className="flex h-full w-full max-w-2xl flex-col border-l border-[#D6C9B4] bg-[#FBF8F2] shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-[#DFD5C3] bg-[#F6F1E7] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#857C70]">
              <BookOpenText className="h-4 w-4 text-[#B8432E]" />
              <span>原著全文对照</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭原著抽屉"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C3] bg-[#FBF8F2] text-[#57524A] transition hover:border-[#1F1D1A] hover:text-[#1F1D1A] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            {loadError ? (
              <>
                <p className="font-serif text-sm text-[#57524A]">{loadError}</p>
                <button
                  type="button"
                  onClick={ensureRawLoaded}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#B8432E]/40 bg-[#B8432E]/10 px-4 py-1.5 text-xs font-medium text-[#B8432E] transition hover:bg-[#B8432E] hover:text-[#FBF8F2] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重新加载原著</span>
                </button>
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-[#B8432E]" />
                <p className="font-serif text-sm tracking-wide text-[#57524A]">
                  {isLoading ? '正在展开原著卷帙……' : '正在准备原著正文……'}
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
    );
  }

  const keyQuote = currentItem.chapterMeta?.keyQuote;
  const hasAssignedRef = { current: false };

  const handleScrollToQuote = () => {
    highlightMarkRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`原著全文对照：${currentItem.data.title}`}
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1D1A]/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-2xl flex-col border-l border-[#D6C9B4] bg-[#FBF8F2] shadow-2xl">
        {/* Top Drawer Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-[#DFD5C3] bg-[#F6F1E7] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.14em] text-[#857C70]">
              <BookOpenText className="h-3.5 w-3.5 text-[#B8432E]" />
              <span>《{rawEpub.bookTitle}》原著全文对照</span>
              <span>·</span>
              <span>{currentItem.data.charCount.toLocaleString()} 字</span>
            </div>
            <h2 className="mt-1 truncate font-serif text-xl font-bold text-[#1F1D1A]">
              {currentItem.data.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Font size toggle */}
            <div
              className="inline-flex items-center rounded-full border border-[#DFD5C3] bg-[#FBF8F2] p-0.5 text-xs"
              role="group"
              aria-label="字号调节"
            >
              {(
                [
                  ['sm', '小'],
                  ['md', '中'],
                  ['lg', '大'],
                ] as const
              ).map(([size, label]) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFontSize(size)}
                  className={`rounded-full px-2.5 py-0.5 font-medium transition cursor-pointer ${
                    fontSize === size
                      ? 'bg-[#1F1D1A] text-[#FBF8F2]'
                      : 'text-[#57524A] hover:text-[#1F1D1A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭原著抽屉"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C3] bg-[#FBF8F2] text-[#57524A] transition hover:border-[#1F1D1A] hover:text-[#1F1D1A] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Highlighted Quote Quick-Locate Ribbon */}
        {keyQuote && (
          <div className="flex items-center justify-between gap-3 border-b border-[#E7DEC9] bg-[#B8432E]/6 px-5 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 text-xs text-[#57524A]">
              <Quote className="h-3.5 w-3.5 shrink-0 text-[#B8432E]" />
              <span className="truncate font-serif">
                本章摘句已在正文中以朱砂底纹标出
              </span>
            </div>
            <button
              type="button"
              onClick={handleScrollToQuote}
              className="shrink-0 rounded-full border border-[#B8432E]/35 bg-[#FBF8F2] px-2.5 py-0.5 text-[11px] font-medium text-[#B8432E] transition hover:bg-[#B8432E] hover:text-[#FBF8F2] cursor-pointer"
            >
              定位摘句
            </button>
          </div>
        )}

        {/* Scrollable Verbatim Paragraphs */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-6 py-7 sm:px-9"
        >
          <div className="mx-auto max-w-prose space-y-5 font-serif text-[#24211D]">
            {currentItem.data.paragraphs.map((para, idx) => (
              <p
                key={`${currentItem.id}-p-${idx}`}
                className={`indent-[2em] ${FONT_SIZE_CLASSES[fontSize]}`}
              >
                {renderParagraphWithHighlight(
                  para,
                  keyQuote,
                  highlightMarkRef,
                  hasAssignedRef,
                )}
              </p>
            ))}
          </div>
        </div>

        {/* Bottom Prev / Next Navigation */}
        <div className="flex items-center justify-between gap-3 border-t border-[#DFD5C3] bg-[#F6F1E7] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={!prevItem}
            onClick={() => prevItem && onSelectTarget(prevItem.id)}
            className={`inline-flex max-w-[46%] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              prevItem
                ? 'border-[#DFD5C3] bg-[#FBF8F2] text-[#1F1D1A] hover:border-[#A66A38] hover:text-[#A66A38] cursor-pointer'
                : 'border-transparent bg-transparent text-[#B8B0A4] cursor-not-allowed'
            }`}
          >
            <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {prevItem ? prevItem.label : '已是首篇'}
            </span>
          </button>

          <span className="text-[11px] tabular-nums text-[#857C70]">
            {currentIndex + 1} / {orderedItems.length}
          </span>

          <button
            type="button"
            disabled={!nextItem}
            onClick={() => nextItem && onSelectTarget(nextItem.id)}
            className={`inline-flex max-w-[46%] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              nextItem
                ? 'border-[#DFD5C3] bg-[#FBF8F2] text-[#1F1D1A] hover:border-[#A66A38] hover:text-[#A66A38] cursor-pointer'
                : 'border-transparent bg-transparent text-[#B8B0A4] cursor-not-allowed'
            }`}
          >
            <span className="truncate">
              {nextItem ? nextItem.label : '已是末篇'}
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </aside>
    </div>
  );
};
