import { book } from '../book';
import React, { useEffect } from 'react';
import {
  BookOpenText,
  Check,
  FlaskConical,
  List,
  Stamp,
  X,
} from 'lucide-react';
import type { ActData, ChapterData } from '../types';
import type { EarnedSeal } from '../hooks/useProgress';

interface TocDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  acts: ActData[];
  chapters: ChapterData[];
  activeChapterId: string | null;
  readChapters: string[];
  earnedSeals: Record<string, EarnedSeal>;
  onJumpToChapter: (chapterId: string) => void;
  onJumpToLab: (labId: string) => void;
  onOpenOriginalText: (targetId: 'preface' | 'postscript') => void;
}

export const TocDrawer: React.FC<TocDrawerProps> = ({
  isOpen,
  onClose,
  acts,
  chapters,
  activeChapterId,
  readChapters,
  earnedSeals,
  onJumpToChapter,
  onJumpToLab,
  onOpenOriginalText,
}) => {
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

  if (!isOpen) return null;

  const chapterMap = new Map(chapters.map((c) => [c.id, c]));
  const sealCount = Object.keys(earnedSeals).length;

  const navigateAndClose = (fn: () => void) => {
    onClose();
    window.setTimeout(fn, 60);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`《${book.copy.shortTitle}》全书目录`}
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1D1A]/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[#D6C9B4] bg-[#FBF8F2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DFD5C3] bg-[#F6F1E7] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <List className="h-4 w-4 text-[#A66A38]" />
            <div>
              <h2 className="font-serif text-lg font-bold tracking-[0.06em] text-[#1F1D1A]">
                全书卷目索引
              </h2>
              <p className="text-[11px] text-[#857C70]">
                已读 {readChapters.length}/{chapters.length} 篇 · 已集印章{' '}
                {sealCount}/{chapters.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭目录"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C3] bg-[#FBF8F2] text-[#57524A] transition hover:border-[#1F1D1A] hover:text-[#1F1D1A] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Index */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Quick access to Preface & Postscript */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                navigateAndClose(() => onOpenOriginalText('preface'))
              }
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD5C3] bg-[#F6F1E7] px-3 py-2.5 text-xs font-medium text-[#1F1D1A] transition hover:border-[#A66A38] hover:text-[#A66A38] cursor-pointer"
            >
              <BookOpenText className="h-3.5 w-3.5" />
              <span>{book.copy.frontMatter?.prefaceTitle || '序言'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigateAndClose(() => onOpenOriginalText('postscript'))
              }
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD5C3] bg-[#F6F1E7] px-3 py-2.5 text-xs font-medium text-[#1F1D1A] transition hover:border-[#4A6B5D] hover:text-[#4A6B5D] cursor-pointer"
            >
              <BookOpenText className="h-3.5 w-3.5" />
              <span>{book.copy.frontMatter?.postscriptTitle || '后记'}</span>
            </button>
          </div>

          {/* 4 Acts + 14 Chapters + 4 Interactive Labs */}
          {acts.map((act) => (
            <div key={act.id} className="space-y-2">
              <div className="flex items-center gap-2 pb-1">
                <span
                  className="rounded-sm px-2 py-0.5 font-serif text-[10px] font-bold tracking-widest text-[#FBF8F2]"
                  style={{ backgroundColor: act.accentColor }}
                >
                  {act.number}
                </span>
                <h3 className="font-serif text-sm font-bold text-[#1F1D1A]">
                  {act.title}
                </h3>
              </div>

              <div className="space-y-1.5 pl-1">
                {act.chapterIds.map((chId) => {
                  const ch = chapterMap.get(chId);
                  if (!ch) return null;
                  const isActive = activeChapterId === ch.id;
                  const isRead = readChapters.includes(ch.id);
                  const seal = earnedSeals[ch.id];

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() =>
                        navigateAndClose(() => onJumpToChapter(ch.id))
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                        isActive
                          ? 'border-[#A66A38] bg-[#A66A38]/8'
                          : 'border-transparent bg-[#F6F1E7]/70 hover:border-[#DFD5C3] hover:bg-[#F6F1E7]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-serif text-xs font-semibold text-[#857C70]">
                          {String(ch.number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-serif text-sm font-semibold text-[#1F1D1A]">
                            {ch.title}
                          </div>
                          <div className="truncate text-[11px] text-[#857C70]">
                            {ch.subtitle}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {isRead && (
                          <span
                            title="已阅读"
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#4A6B5D]/12 text-[#4A6B5D]"
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                        {seal ? (
                          <span className="inline-flex items-center gap-0.5 rounded-sm border border-[#B8432E] bg-[#B8432E]/10 px-1.5 py-0.5 font-serif text-[10px] font-bold text-[#B8432E]">
                            <Stamp className="h-2.5 w-2.5" />
                            {seal.label}
                          </span>
                        ) : (
                          <span className="rounded-sm border border-dashed border-[#D6C9B4] px-1.5 py-0.5 font-serif text-[10px] text-[#A39A8E]">
                            {ch.quiz.sealLabel}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}

                {/* Act's Interactive Lab link */}
                {act.labId && (
                <button
                  type="button"
                  onClick={() => navigateAndClose(() => onJumpToLab(act.labId!))}
                  className="flex w-full items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-left text-xs font-medium transition hover:bg-[#F6F1E7] cursor-pointer"
                  style={{
                    borderColor: `${act.accentColor}88`,
                    color: act.accentColor,
                  }}
                >
                  <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">交互实验台 · {act.labTitle}</span>
                </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
