import React from 'react';
import { Check, FlaskConical } from 'lucide-react';
import type { ActData, ChapterData } from '../types';
import type { EarnedSeal } from '../hooks/useProgress';

interface ActHeaderProps {
  act: ActData;
  chapters: ChapterData[];
  readChapters: string[];
  earnedSeals: Record<string, EarnedSeal>;
  onJumpToChapter: (chapterId: string) => void;
  onJumpToLab: (labId: string) => void;
}

export const ActHeader: React.FC<ActHeaderProps> = ({
  act,
  chapters,
  readChapters,
  earnedSeals,
  onJumpToChapter,
  onJumpToLab,
}) => {
  return (
    <div
      id={act.id}
      className="scroll-mt-20 pt-16 pb-10 sm:pt-24 sm:pb-14"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Top editorial ink hairline with accent bar */}
        <div className="flex items-center gap-4">
          <span
            className="inline-flex items-center rounded-sm px-3 py-1 font-serif text-xs font-bold tracking-[0.2em] text-[#FBF8F2]"
            style={{ backgroundColor: act.accentColor }}
          >
            {act.number}
          </span>
          <div className="h-px flex-1 bg-gradient-to-r from-[#D6C9B4] via-[#DFD5C3] to-transparent" />
          <span className="hidden text-xs tracking-[0.16em] text-[#857C70] sm:inline">
            共 {chapters.length} 篇原著 · 含 1 座可玩社会学实验台
          </span>
        </div>

        {/* Main Act Heading & Summary */}
        <div className="mt-7 grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2
              id={`${act.id}-heading`}
              className="font-serif text-3xl font-bold tracking-[0.08em] text-[#1F1D1A] sm:text-4xl lg:text-5xl"
            >
              {act.title}
            </h2>
            <p
              className="mt-2.5 font-serif text-base tracking-[0.06em] sm:text-lg"
              style={{ color: act.accentColor }}
            >
              {act.subtitle}
            </p>
          </div>

          <div className="lg:col-span-5">
            <p className="border-l-2 border-[#D6C9B4] pl-4 text-sm leading-[1.85] text-[#57524A] sm:text-[15px]">
              {act.summary}
            </p>
          </div>
        </div>

        {/* Chapter & Lab Jump Pills */}
        <div className="mt-7 flex flex-wrap items-center gap-2">
          {chapters.map((chapter) => {
            const isRead = readChapters.includes(chapter.id);
            const seal = earnedSeals[chapter.id];
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onJumpToChapter(chapter.id)}
                className="group inline-flex items-center gap-2 rounded-full border border-[#DFD5C3] bg-[#FBF8F2] px-3.5 py-1.5 text-xs font-medium text-[#1F1D1A] transition hover:border-[#A66A38] hover:text-[#A66A38] cursor-pointer"
              >
                <span className="font-serif text-[11px] text-[#857C70]">
                  {String(chapter.number).padStart(2, '0')}
                </span>
                <span>{chapter.title}</span>
                {seal ? (
                  <span className="inline-flex h-4 items-center justify-center rounded-sm border border-[#B8432E] bg-[#B8432E]/10 px-1 font-serif text-[10px] font-bold text-[#B8432E]">
                    {seal.label}
                  </span>
                ) : isRead ? (
                  <Check className="h-3.5 w-3.5 text-[#4A6B5D]" />
                ) : null}
              </button>
            );
          })}

          {act.labId && (
          <button
            type="button"
            onClick={() => onJumpToLab(act.labId!)}
            className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-3.5 py-1.5 text-xs font-medium transition hover:bg-[#FBF8F2] cursor-pointer"
            style={{
              borderColor: act.accentColor,
              color: act.accentColor,
            }}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>直达实验台：{act.labTitle}</span>
          </button>
          )}
        </div>
      </div>
    </div>
  );
};
