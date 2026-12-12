import { book } from '../book';
import { useCallback, useEffect, useState } from 'react';

export interface EarnedSeal {
  label: string;
  answeredAt: number;
}

export interface ReadingProgressState {
  readChapters: string[];
  earnedSeals: Record<string, EarnedSeal>;
  selectedAnswers: Record<string, number>;
}

const STORAGE_KEY = book.copy.storageKey;

const DEFAULT_STATE: ReadingProgressState = {
  readChapters: [],
  earnedSeals: {},
  selectedAnswers: {},
};

function loadInitialProgress(): ReadingProgressState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ReadingProgressState>;
    return {
      readChapters: Array.isArray(parsed.readChapters) ? parsed.readChapters : [],
      earnedSeals:
        parsed.earnedSeals && typeof parsed.earnedSeals === 'object'
          ? parsed.earnedSeals
          : {},
      selectedAnswers:
        parsed.selectedAnswers && typeof parsed.selectedAnswers === 'object'
          ? parsed.selectedAnswers
          : {},
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useProgress() {
  const [state, setState] = useState<ReadingProgressState>(loadInitialProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [state]);

  const markRead = useCallback((chapterId: string) => {
    setState((prev) => {
      if (prev.readChapters.includes(chapterId)) return prev;
      return {
        ...prev,
        readChapters: [...prev.readChapters, chapterId],
      };
    });
  }, []);

  const recordQuizSuccess = useCallback(
    (chapterId: string, optionIndex: number, sealLabel: string) => {
      setState((prev) => {
        const alreadyEarned = prev.earnedSeals[chapterId];
        return {
          ...prev,
          readChapters: prev.readChapters.includes(chapterId)
            ? prev.readChapters
            : [...prev.readChapters, chapterId],
          selectedAnswers: {
            ...prev.selectedAnswers,
            [chapterId]: optionIndex,
          },
          earnedSeals: {
            ...prev.earnedSeals,
            [chapterId]: alreadyEarned ?? {
              label: sealLabel,
              answeredAt: Date.now(),
            },
          },
        };
      });
    },
    [],
  );

  const recordSelectedAnswer = useCallback(
    (chapterId: string, optionIndex: number) => {
      setState((prev) => ({
        ...prev,
        selectedAnswers: {
          ...prev.selectedAnswers,
          [chapterId]: optionIndex,
        },
      }));
    },
    [],
  );

  const resetProgress = useCallback(() => {
    setState(DEFAULT_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    readChapters: state.readChapters,
    earnedSeals: state.earnedSeals,
    selectedAnswers: state.selectedAnswers,
    earnedSealCount: Object.keys(state.earnedSeals).length,
    markRead,
    recordQuizSuccess,
    recordSelectedAnswer,
    resetProgress,
  };
}
