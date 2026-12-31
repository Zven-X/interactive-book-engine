import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { book } from './book';
import { useProgress } from './hooks/useProgress';
import { TopNav } from './components/TopNav';
import { HeroSection } from './components/HeroSection';
import { ActHeader } from './components/ActHeader';
import { ChapterScrolly } from './components/ChapterScrolly';
import { KnowledgeGraphModal } from './components/KnowledgeGraphModal';
import {
  OriginalTextDrawer,
  type OriginalTextTarget,
} from './components/OriginalTextDrawer';
import { TocDrawer } from './components/TocDrawer';
import { CompanionBooksSection } from './components/CompanionBooksSection';

const {
  acts: ACTS,
  chapters: CHAPTERS,
  companionBooks: COMPANION_BOOKS = [],
  graphEdges: GRAPH_EDGES,
  graphNodes: GRAPH_NODES,
  hero: HERO_DATA,
  loadRaw,
  labs: LABS,
} = book;

export function App() {
  const {
    readChapters,
    earnedSeals,
    selectedAnswers,
    earnedSealCount,
    markRead,
    recordQuizSuccess,
    recordSelectedAnswer,
    resetProgress,
  } = useProgress();

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(
    CHAPTERS[0]?.id ?? null,
  );
  const [isGraphOpen, setIsGraphOpen] = useState(false);
  const [isTocOpen, setIsTocOpen] = useState(false);
  const [originalTextTarget, setOriginalTextTarget] =
    useState<OriginalTextTarget | null>(null);

  const chaptersById = useMemo(
    () => new Map(CHAPTERS.map((c) => [c.id, c])),
    [],
  );

  const actsById = useMemo(() => new Map(ACTS.map((a) => [a.id, a])), []);

  const activeChapter = activeChapterId
    ? (chaptersById.get(activeChapterId) ?? null)
    : null;
  const activeAct = activeChapter
    ? (actsById.get(activeChapter.actId) ?? null)
    : (ACTS[0] ?? null);

  // Smooth scroll progress tracking for TopNav hairline bar
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop;
      const scrollHeight = docEl.scrollHeight - window.innerHeight;
      if (scrollHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress((scrollTop / scrollHeight) * 100);
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const scrollToElement = useCallback((elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleJumpToAct = useCallback(
    (actId: string) => {
      scrollToElement(actId);
    },
    [scrollToElement],
  );

  const handleJumpToChapter = useCallback(
    (chapterId: string) => {
      scrollToElement(chapterId);
    },
    [scrollToElement],
  );

  const handleJumpToLab = useCallback(
    (labId: string) => {
      scrollToElement(`lab-${labId}`);
    },
    [scrollToElement],
  );

  const handleStartScroll = useCallback(() => {
    if (ACTS[0]) {
      scrollToElement(ACTS[0].id);
    }
  }, [scrollToElement]);

  const handleScrollTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenOriginalText = useCallback((target: OriginalTextTarget) => {
    setOriginalTextTarget(target);
  }, []);

  const handleEnterChapter = useCallback((chapterId: string) => {
    setActiveChapterId(chapterId);
  }, []);

  return (
    <div className="bg-rice-paper min-h-screen w-full overflow-x-clip text-[#1F1D1A] antialiased selection:bg-[#B8432E]/20 selection:text-[#1F1D1A]">
      {/* Fixed Editorial Top Header */}
      <TopNav
        scrollProgress={scrollProgress}
        activeAct={activeAct}
        activeChapter={activeChapter}
        earnedSealCount={earnedSealCount}
        totalChapters={CHAPTERS.length}
        onOpenGraph={() => setIsGraphOpen(true)}
        onOpenToc={() => setIsTocOpen(true)}
        onOpenPrefacePostscript={() => handleOpenOriginalText('preface')}
        onScrollTop={handleScrollTop}
      />

      {/* Full-bleed Poetic Opening Stage */}
      <HeroSection
        hero={HERO_DATA}
        acts={ACTS}
        onStartScroll={handleStartScroll}
        onJumpToAct={handleJumpToAct}
        onOpenGraph={() => setIsGraphOpen(true)}
        onOpenPreface={() => handleOpenOriginalText('preface')}
      />

      {/* Main 4-Act Scrollytelling Narrative & Interactive Workshops */}
      <main>
        {ACTS.map((act) => {
          const actChapters = act.chapterIds
            .map((id) => chaptersById.get(id))
            .filter((ch): ch is NonNullable<typeof ch> => Boolean(ch));

          return (
            <section key={act.id} aria-labelledby={`${act.id}-heading`}>
              <ActHeader
                act={act}
                chapters={actChapters}
                readChapters={readChapters}
                earnedSeals={earnedSeals}
                onJumpToChapter={handleJumpToChapter}
                onJumpToLab={handleJumpToLab}
              />

              {/* Chapters inside this Act */}
              {actChapters.map((chapter) => (
                <ChapterScrolly
                  key={chapter.id}
                  chapter={chapter}
                  accentColor={act.accentColor}
                  earnedSeal={earnedSeals[chapter.id]}
                  savedSelectedIndex={selectedAnswers[chapter.id]}
                  onOpenOriginalText={handleOpenOriginalText}
                  onMarkRead={markRead}
                  onEnterChapter={handleEnterChapter}
                  onQuizSuccess={recordQuizSuccess}
                  onSelectAnswer={recordSelectedAnswer}
                />
              ))}

              {/* Optional book-specific interactive lab for this act */}
              {act.labId && LABS[act.labId] && (
              <div
                id={`lab-${act.labId}`}
                className="scroll-mt-20 border-t border-[#DFD5C3] bg-[#EDE5D5]/55 py-14 sm:py-20"
              >
                <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
                  <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-[0.14em]"
                        style={{
                          borderColor: `${act.accentColor}55`,
                          backgroundColor: `${act.accentColor}12`,
                          color: act.accentColor,
                        }}
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        <span>{act.number} · 互动实验台</span>
                      </div>
                      <h3 className="mt-3 font-serif text-2xl font-bold tracking-[0.06em] text-[#1F1D1A] sm:text-3xl">
                        {act.labTitle}
                      </h3>
                      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#57524A]">
                        {act.labSubtitle}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Sandbox Container */}
                  <div className="rounded-3xl border border-[#DFD5C3] bg-[#FBF8F2] p-4 shadow-[0_20px_50px_-32px_rgba(31,29,26,0.32)] sm:p-6 lg:p-8">
                    {React.createElement(LABS[act.labId])}
                  </div>
                </div>
              </div>
              )}
            </section>
          );
        })}
      </main>

      {/* Epilogue: 14-Seal Ex-Libris Collector Tray + Postscript + 4 Companion Works */}
      <CompanionBooksSection
        chapters={CHAPTERS}
        companionBooks={COMPANION_BOOKS}
        earnedSeals={earnedSeals}
        readChapters={readChapters}
        onJumpToChapter={handleJumpToChapter}
        onOpenOriginalText={handleOpenOriginalText}
        onResetProgress={resetProgress}
      />

      {/* Causal Knowledge Graph Modal */}
      <KnowledgeGraphModal
        isOpen={isGraphOpen}
        onClose={() => setIsGraphOpen(false)}
        acts={ACTS}
        chapters={CHAPTERS}
        nodes={GRAPH_NODES}
        edges={GRAPH_EDGES}
        earnedSeals={earnedSeals}
        onJumpToChapter={handleJumpToChapter}
      />

      {/* Full Verbatim Original Text Slide-Over Drawer (lazy-loads raw.json on open) */}
      <OriginalTextDrawer
        isOpen={originalTextTarget !== null}
        targetId={originalTextTarget}
        loadRaw={loadRaw}
        chapters={CHAPTERS}
        onClose={() => setOriginalTextTarget(null)}
        onSelectTarget={(nextTarget) => setOriginalTextTarget(nextTarget)}
      />

      {/* Table of Contents Slide-Over Drawer */}
      <TocDrawer
        isOpen={isTocOpen}
        onClose={() => setIsTocOpen(false)}
        acts={ACTS}
        chapters={CHAPTERS}
        activeChapterId={activeChapterId}
        readChapters={readChapters}
        earnedSeals={earnedSeals}
        onJumpToChapter={handleJumpToChapter}
        onJumpToLab={handleJumpToLab}
        onOpenOriginalText={handleOpenOriginalText}
      />
    </div>
  );
}

export default App;
