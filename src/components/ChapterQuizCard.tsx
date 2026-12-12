import { book } from '../book';
import React, { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import type { ChapterData } from '../types';
import type { EarnedSeal } from '../hooks/useProgress';

interface ChapterQuizCardProps {
  chapter: ChapterData;
  earnedSeal?: EarnedSeal;
  savedSelectedIndex?: number;
  accentColor: string;
  onQuizSuccess: (chapterId: string, optionIndex: number, sealLabel: string) => void;
  onSelectAnswer?: (chapterId: string, optionIndex: number) => void;
}

const OPTION_LETTERS = ['甲', '乙', '丙', '丁'];

export const ChapterQuizCard: React.FC<ChapterQuizCardProps> = ({
  chapter,
  earnedSeal,
  savedSelectedIndex,
  accentColor,
  onQuizSuccess,
  onSelectAnswer,
}) => {
  const { quiz } = chapter;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    earnedSeal
      ? quiz.correctIndex
      : typeof savedSelectedIndex === 'number'
        ? savedSelectedIndex
        : null,
  );
  const [justStamped, setJustStamped] = useState(false);

  // Sync if progress is reset externally
  useEffect(() => {
    if (!earnedSeal && savedSelectedIndex === undefined) {
      setSelectedIndex(null);
      setJustStamped(false);
    } else if (earnedSeal) {
      setSelectedIndex(quiz.correctIndex);
    }
  }, [earnedSeal, savedSelectedIndex, quiz.correctIndex]);

  const isSolved = Boolean(earnedSeal) || selectedIndex === quiz.correctIndex;
  const isWrongAttempt =
    selectedIndex !== null && selectedIndex !== quiz.correctIndex && !earnedSeal;

  const handleChoose = (index: number) => {
    if (isSolved) return;
    setSelectedIndex(index);
    onSelectAnswer?.(chapter.id, index);

    if (index === quiz.correctIndex) {
      setJustStamped(true);
      onQuizSuccess(chapter.id, index, quiz.sealLabel);
    }
  };

  const handleRetry = () => {
    setSelectedIndex(null);
  };

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-[#DFD5C3] bg-[#FBF8F2] p-5 shadow-[0_12px_32px_-20px_rgba(31,29,26,0.22)] sm:p-6"
      data-testid={`quiz-card-${chapter.id}`}
    >
      {/* Subtle decorative top border */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-1"
        style={{ backgroundColor: isSolved ? '#B8432E' : accentColor }}
      />

      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#857C70]">
            <HelpCircle className="h-3.5 w-3.5 text-[#A66A38]" />
            <span>10 秒田野小测 · 集章验读</span>
          </div>
          <h4 className="mt-2 font-serif text-base font-bold leading-relaxed text-[#1F1D1A] sm:text-[17px]">
            {quiz.scenario}
          </h4>
        </div>

        {/* Cinnabar Chinese Seal Stamp */}
        <div className="shrink-0 pt-0.5">
          {isSolved ? (
            <div
              key={justStamped ? 'stamped-fresh' : 'stamped-saved'}
              className="seal-stamp seal-stamped flex h-14 w-14 flex-col items-center justify-center p-0"
              aria-label={`已获得印章：${quiz.sealLabel}`}
            >
              <span className="text-[9px] leading-none tracking-[0.18em] opacity-90">
                {book.copy.sealName}
              </span>
              <span className="mt-1 text-base font-bold leading-none tracking-[0.12em]">
                {quiz.sealLabel}
              </span>
            </div>
          ) : (
            <div
              className="flex h-14 w-14 flex-col items-center justify-center rounded-[4px] border border-dashed border-[#D6C9B4] bg-[#F6F1E7]/70 font-serif text-[#A39A8E] select-none"
              title={`答对即可钤盖「${quiz.sealLabel}」朱砂印`}
            >
              <span className="text-[9px] leading-none tracking-[0.14em]">
                待钤印
              </span>
              <span className="mt-1 text-sm font-medium leading-none tracking-[0.1em]">
                {quiz.sealLabel}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Options List */}
      <div className="mt-4 space-y-2.5">
        {quiz.options.map((option, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrectOption = idx === quiz.correctIndex;

          let optionStyle =
            'border-[#E2D8C7] bg-[#F6F1E7]/55 text-[#1F1D1A] hover:border-[#A66A38] hover:bg-[#FBF8F2]';

          if (isSolved && isCorrectOption) {
            optionStyle =
              'border-[#4A6B5D] bg-[#4A6B5D]/10 text-[#1F1D1A] ring-1 ring-[#4A6B5D]/25';
          } else if (isWrongAttempt && isSelected) {
            optionStyle =
              'border-[#B8432E]/65 bg-[#B8432E]/8 text-[#1F1D1A]';
          } else if (isSolved) {
            optionStyle =
              'border-[#EAE2D4] bg-[#F6F1E7]/35 text-[#857C70]';
          }

          return (
            <button
              key={`${chapter.id}-opt-${idx}`}
              type="button"
              disabled={isSolved}
              onClick={() => handleChoose(idx)}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition ${optionStyle} ${
                isSolved ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-serif text-[11px] font-bold ${
                  isSolved && isCorrectOption
                    ? 'border-[#4A6B5D] bg-[#4A6B5D] text-[#FBF8F2]'
                    : isWrongAttempt && isSelected
                      ? 'border-[#B8432E] bg-[#B8432E] text-[#FBF8F2]'
                      : 'border-[#CFC3AF] bg-[#FBF8F2] text-[#57524A]'
                }`}
              >
                {OPTION_LETTERS[idx] ?? idx + 1}
              </span>
              <span className="flex-1">{option}</span>
              {isSolved && isCorrectOption && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6B5D]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback Panel */}
      {isSolved && (
        <div className="mt-4 rounded-xl border border-[#4A6B5D]/30 bg-[#4A6B5D]/8 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4A6B5D]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>答对了！已为你钤盖「{quiz.sealLabel}」朱砂印章</span>
          </div>
          <p className="mt-1.5 text-xs leading-[1.85] text-[#3B3732] sm:text-[13px]">
            {quiz.explanation}
          </p>
        </div>
      )}

      {isWrongAttempt && (
        <div className="mt-4 rounded-xl border border-[#B8432E]/30 bg-[#B8432E]/6 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#B8432E]">
              再细品一下费先生的视角
            </span>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1 rounded-full border border-[#B8432E]/40 bg-[#FBF8F2] px-2.5 py-0.5 text-[11px] font-medium text-[#B8432E] transition hover:bg-[#B8432E] hover:text-[#FBF8F2] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>再试一次</span>
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-[1.8] text-[#57524A]">
            {book.copy.quizHint.replace('{seal}', quiz.sealLabel)}
          </p>
        </div>
      )}
    </div>
  );
};
