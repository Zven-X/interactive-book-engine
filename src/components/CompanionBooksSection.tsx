import React, { useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpenText,
  RotateCcw,
  Sparkles,
  Stamp,
} from 'lucide-react';
import { book } from '../book';
import type { ChapterData, CompanionBook } from '../types';
import type { EarnedSeal } from '../hooks/useProgress';

interface CompanionBooksSectionProps {
  chapters: ChapterData[];
  companionBooks: CompanionBook[];
  earnedSeals: Record<string, EarnedSeal>;
  readChapters: string[];
  onJumpToChapter: (chapterId: string) => void;
  onOpenOriginalText: (targetId: 'preface' | 'postscript') => void;
  onResetProgress: () => void;
}

export const CompanionBooksSection: React.FC<CompanionBooksSectionProps> = ({
  chapters,
  companionBooks,
  earnedSeals,
  readChapters,
  onJumpToChapter,
  onOpenOriginalText,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const fm = book.copy.frontMatter;
  const cp = book.copy.companion;

  const earnedCount = Object.keys(earnedSeals).length;
  const isAllCollected = chapters.length > 0 && earnedCount >= chapters.length;

  return (
    <section
      id="epilogue-seals"
      className="scroll-mt-20 border-t border-[#D6C9B4] bg-gradient-to-b from-[#F6F1E7] to-[#EFE8DA] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-14 px-5 sm:px-8 lg:px-10">
        {/* Part 1: 14-Seal Collector's Ex-Libris Tray */}
        <div className="rounded-3xl border border-[#DFD5C3] bg-[#FBF8F2] p-6 shadow-[0_18px_48px_-30px_rgba(31,29,26,0.3)] sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7DEC9] pb-6">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[#B8432E]">
                <Stamp className="h-4 w-4" />
                <span>{book.copy.sealStripLabel}</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-bold tracking-[0.06em] text-[#1F1D1A] sm:text-3xl">
                印章藏书票总览
              </h2>
              <p className="mt-1.5 text-sm text-[#57524A]">
                已精读 {readChapters.length}/{chapters.length} 篇 · 已钤盖朱砂印{' '}
                <strong className="font-serif text-[#B8432E]">
                  {earnedCount} / {chapters.length}
                </strong>
                。点击未点亮的印位可直达对应章节完成 10 秒田野小测。
              </p>
            </div>

            {/* Inline confirm reset button */}
            <div className="flex items-center gap-2">
              {confirmReset ? (
                <div className="flex items-center gap-2 rounded-full border border-[#B8432E]/40 bg-[#B8432E]/8 px-3 py-1.5 text-xs">
                  <span className="text-[#B8432E]">确认清空所有印章与进度？</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="rounded-full bg-[#B8432E] px-2.5 py-0.5 font-medium text-[#FBF8F2] cursor-pointer"
                  >
                    确认
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full border border-[#DFD5C3] bg-[#FBF8F2] px-2.5 py-0.5 text-[#57524A] cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD5C3] bg-[#F6F1E7] px-3.5 py-1.5 text-xs font-medium text-[#57524A] transition hover:border-[#B8432E] hover:text-[#B8432E] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置集章进度</span>
                </button>
              )}
            </div>
          </div>

          {/* 14/14 Celebration Banner */}
          {isAllCollected && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B8432E]/40 bg-gradient-to-r from-[#B8432E]/10 via-[#A66A38]/10 to-[#4A6B5D]/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#B8432E] text-[#FBF8F2]">
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-serif text-base font-bold text-[#B8432E]">
                    <Sparkles className="h-4 w-4" />
                    <span>{book.copy.completeTitle}</span>
                  </div>
                  <p className="text-xs text-[#57524A]">
                    {book.copy.completeDesc}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 14-Seal Collector Grid */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
            {chapters.map((ch) => {
              const seal = earnedSeals[ch.id];
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onJumpToChapter(ch.id)}
                  className={`group flex flex-col items-center rounded-2xl border p-3.5 text-center transition cursor-pointer ${
                    seal
                      ? 'border-[#B8432E]/45 bg-[#B8432E]/5 hover:border-[#B8432E]'
                      : 'border-dashed border-[#D6C9B4] bg-[#F6F1E7]/55 hover:border-[#A66A38] hover:bg-[#F6F1E7]'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center font-serif text-base font-bold tracking-[0.12em] transition-transform group-hover:scale-105 ${
                      seal
                        ? 'seal-stamp seal-stamped p-0'
                        : 'rounded-[4px] border border-dashed border-[#C7BAA4] bg-[#FBF8F2] text-[#A89E90]'
                    }`}
                  >
                    {ch.quiz.sealLabel}
                  </div>
                  <span className="mt-2.5 text-[10px] tabular-nums text-[#857C70]">
                    第 {String(ch.number).padStart(2, '0')} 篇
                  </span>
                  <span className="mt-0.5 line-clamp-1 font-serif text-xs font-semibold text-[#1F1D1A]">
                    {ch.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Part 2: Preface / Postscript Editorial Banner (optional) */}
        {fm && (
        <div className="grid gap-6 rounded-3xl border border-[#DFD5C3] bg-[#FBF8F2] p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <span className="text-xs font-semibold tracking-[0.18em] text-[#4A6B5D]">
              {fm.eyebrow}
            </span>
            <h3 className="mt-2 font-serif text-2xl font-bold text-[#1F1D1A]">
              {fm.title}
            </h3>
            <p className="mt-2 text-sm leading-[1.85] text-[#57524A]">
              {fm.desc}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={() => onOpenOriginalText('preface')}
              className="inline-flex items-center gap-2 rounded-full border border-[#DFD5C3] bg-[#F6F1E7] px-5 py-2.5 text-sm font-medium text-[#1F1D1A] transition hover:border-[#A66A38] hover:text-[#A66A38] cursor-pointer"
            >
              <BookOpenText className="h-4 w-4" />
              <span>{fm.prefaceLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenOriginalText('postscript')}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A6B5D] px-5 py-2.5 text-sm font-medium text-[#FBF8F2] transition hover:bg-[#3A564A] cursor-pointer"
            >
              <BookOpenText className="h-4 w-4" />
              <span>{fm.postscriptLabel}</span>
            </button>
          </div>
        </div>
        )}

        {/* Part 3: 4 Companion Books from this EPUB Edition */}
        {companionBooks.length > 0 && (
          <div>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-[#A66A38]">
                  <BookMarked className="h-4 w-4" />
                  <span>{cp?.eyebrow}</span>
                </div>
                <h3 className="mt-2 font-serif text-2xl font-bold tracking-[0.06em] text-[#1F1D1A] sm:text-3xl">
                  {cp?.title}
                </h3>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[#57524A]">
                {cp?.desc}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {companionBooks.map((book, idx) => {
                const spineColors = ['#A66A38', '#4A6B5D', '#B8432E', '#5C6F82'];
                const spineColor = spineColors[idx % spineColors.length];
                return (
                  <article
                    key={book.id}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DFD5C3] bg-[#FBF8F2] p-6 shadow-[0_12px_30px_-24px_rgba(31,29,26,0.28)]"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-0 w-1.5"
                      style={{ backgroundColor: spineColor }}
                    />
                    <div className="pl-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#FBF8F2]"
                          style={{ backgroundColor: spineColor }}
                        >
                          收录 {book.chapterCount} 篇
                        </span>
                        <span className="font-serif text-xs text-[#857C70]">
                          合集之 {['一', '二', '三', '四'][idx] ?? idx + 1}
                        </span>
                      </div>

                      <h4 className="mt-3 font-serif text-xl font-bold text-[#1F1D1A]">
                        《{book.title}》
                      </h4>
                      <p className="mt-2 text-sm leading-[1.85] text-[#57524A]">
                        {book.summary}
                      </p>

                      {book.highlights && book.highlights.length > 0 && (
                        <div className="mt-4 border-t border-[#EAE2D4] pt-3.5">
                          <div className="text-[11px] font-medium text-[#857C70]">
                            代表篇目：
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {book.highlights.slice(0, 6).map((hl) => (
                              <span
                                key={hl}
                                className="rounded-full border border-[#DFD5C3] bg-[#F6F1E7] px-2.5 py-0.5 text-[11px] text-[#3B3732]"
                              >
                                {hl}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Colophon Footer */}
        <footer className="border-t border-[#D6C9B4] pt-8 text-center text-xs leading-relaxed text-[#857C70]">
          <p className="font-serif text-sm text-[#57524A]">
            {book.copy.footerTitle}
          </p>
          <p className="mt-1">
            {book.copy.footerNote}
          </p>
        </footer>
      </div>
    </section>
  );
};
