import { book } from '../book';
import React from 'react';
import { BookOpenText, List, Network, Stamp } from 'lucide-react';
import type { ActData, ChapterData } from '../types';

interface TopNavProps {
  scrollProgress: number;
  activeAct: ActData | null;
  activeChapter: ChapterData | null;
  earnedSealCount: number;
  totalChapters: number;
  onOpenGraph: () => void;
  onOpenToc: () => void;
  onOpenPrefacePostscript: () => void;
  onScrollTop: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  scrollProgress,
  activeAct,
  activeChapter,
  earnedSealCount,
  totalChapters,
  onOpenGraph,
  onOpenToc,
  onOpenPrefacePostscript,
  onScrollTop,
}) => {
  const clampedProgress = Math.max(0, Math.min(100, scrollProgress));

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-[#DFD5C3]/85 bg-[#F6F1E7]/88 backdrop-blur-md transition-colors">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Left: Magazine Masthead + Live Act/Chapter Indicator */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onScrollTop}
            className="group flex shrink-0 items-center gap-2 text-left cursor-pointer"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-[#B8432E] bg-[#B8432E]/10 font-serif text-xs font-bold text-[#B8432E] transition group-hover:bg-[#B8432E] group-hover:text-[#FBF8F2]">
              {book.copy.shortTitle.charAt(0)}
            </span>
            <span className="font-serif text-base font-bold tracking-[0.08em] text-[#1F1D1A] sm:text-lg">
              {book.copy.shortTitle}
            </span>
          </button>

          {activeAct && (
            <div className="hidden min-w-0 items-center gap-2 border-l border-[#D6C9B4] pl-3 md:flex">
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#FBF8F2]"
                style={{ backgroundColor: activeAct.accentColor || '#A66A38' }}
              >
                {activeAct.number}
              </span>
              <span className="truncate text-xs text-[#57524A]">
                {activeChapter
                  ? `${String(activeChapter.number).padStart(2, '0')} · ${activeChapter.title}`
                  : activeAct.title}
              </span>
            </div>
          )}
        </div>

        {/* Right: Seal Counter + Editorial Navigation Actions */}
        <nav
          aria-label="主导航"
          className="flex shrink-0 items-center gap-1.5 sm:gap-2"
        >
          {/* Seal Counter Badge */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('epilogue-seals');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            title="查看 14 枚篆刻印章藏书票"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B8432E]/35 bg-[#FBF8F2] px-2.5 py-1 text-xs font-medium text-[#B8432E] transition hover:border-[#B8432E] hover:bg-[#B8432E]/8 cursor-pointer"
          >
            <Stamp className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">已集印章</span>
            <span className="font-serif font-semibold tabular-nums">
              {earnedSealCount} / {totalChapters}
            </span>
          </button>

          {/* Causal Knowledge Graph */}
          <button
            type="button"
            onClick={onOpenGraph}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD5C3] bg-[#FBF8F2] px-2.5 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:border-[#A66A38] hover:text-[#A66A38] sm:px-3 cursor-pointer"
          >
            <Network className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">因果图谱</span>
            <span className="sm:hidden">图谱</span>
          </button>

          {/* Preface / Postscript */}
          <button
            type="button"
            onClick={onOpenPrefacePostscript}
            className="hidden items-center gap-1.5 rounded-full border border-[#DFD5C3] bg-[#FBF8F2] px-3 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:border-[#4A6B5D] hover:text-[#4A6B5D] md:inline-flex cursor-pointer"
          >
            <BookOpenText className="h-3.5 w-3.5 shrink-0" />
            <span>序言/后记</span>
          </button>

          {/* TOC Drawer */}
          <button
            type="button"
            onClick={onOpenToc}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1F1D1A] bg-[#1F1D1A] px-2.5 py-1.5 text-xs font-medium text-[#FBF8F2] transition hover:bg-[#3A3631] sm:px-3.5 cursor-pointer"
          >
            <List className="h-3.5 w-3.5 shrink-0" />
            <span>目录</span>
          </button>
        </nav>
      </div>

      {/* Hairline Ink Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-[#DFD5C3]/55"
      >
        <div
          className="h-full bg-gradient-to-r from-[#A66A38] via-[#B8432E] to-[#4A6B5D] transition-[width] duration-150 ease-out"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </header>
  );
};
