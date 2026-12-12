import { book } from '../book';
import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BookOpen, Clock, Quote, Sparkles } from 'lucide-react';
import type { ChapterData } from '../types';
import type { EarnedSeal } from '../hooks/useProgress';
import { ChapterQuizCard } from './ChapterQuizCard';
import { MediaStage } from './MediaStage';

gsap.registerPlugin(ScrollTrigger);

interface ChapterScrollyProps {
  chapter: ChapterData;
  accentColor: string;
  earnedSeal?: EarnedSeal;
  savedSelectedIndex?: number;
  onOpenOriginalText: (epubId: string) => void;
  onMarkRead: (chapterId: string) => void;
  onEnterChapter: (chapterId: string) => void;
  onQuizSuccess: (chapterId: string, optionIndex: number, sealLabel: string) => void;
  onSelectAnswer: (chapterId: string, optionIndex: number) => void;
}

export const ChapterScrolly: React.FC<ChapterScrollyProps> = ({
  chapter,
  accentColor,
  earnedSeal,
  savedSelectedIndex,
  onOpenOriginalText,
  onMarkRead,
  onEnterChapter,
  onQuizSuccess,
  onSelectAnswer,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const beatRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const ctx = gsap.context(() => {
      // Track entering chapter for TopNav indicator & auto markRead
      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => onEnterChapter(chapter.id),
        onEnterBack: () => onEnterChapter(chapter.id),
      });

      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'center 70%',
        once: true,
        onEnter: () => onMarkRead(chapter.id),
      });

      // Animate & track each StoryBeat card
      beatRefs.current.forEach((beatEl, idx) => {
        if (!beatEl) return;

        gsap.fromTo(
          beatEl,
          { y: 18, opacity: 0.72 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: beatEl,
              start: 'top 86%',
              once: true,
            },
          },
        );

        ScrollTrigger.create({
          trigger: beatEl,
          start: 'top 58%',
          end: 'bottom 42%',
          onEnter: () => setActiveBeatIndex(idx),
          onEnterBack: () => setActiveBeatIndex(idx),
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [chapter.id, onEnterChapter, onMarkRead]);

  const activeBeat = chapter.beats[activeBeatIndex] ?? chapter.beats[0];

  return (
    <article
      ref={sectionRef}
      id={chapter.id}
      className="scroll-mt-20 border-t border-[#E5DBC8]/90 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* 12-column editorial scrollytelling split on desktop; single column on mobile */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT 7 COLS (Desktop Sticky Media & Quote Stage) */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="space-y-4 lg:sticky lg:top-20">
              {/* Visual Frame */}
              <MediaStage
                imagePath={chapter.imagePath}
                videoPath={chapter.videoPath}
                alt={`第 ${chapter.number} 章：${chapter.title}`}
                caption={chapter.imageCaption}
                aspectClassName="aspect-[16/10]"
              />

              {/* Dynamic Active Beat Callout Strip + Core Concept Tags */}
              <div className="rounded-2xl border border-[#DFD5C3] bg-[#FBF8F2] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex h-5 items-center rounded-full px-2.5 text-[11px] font-semibold text-[#FBF8F2]"
                      style={{ backgroundColor: accentColor }}
                    >
                      画卷焦点 · {activeBeatIndex + 1}/{chapter.beats.length}
                    </span>
                    {activeBeat && (
                      <span className="font-serif text-xs font-semibold text-[#1F1D1A] sm:text-sm">
                        {activeBeat.heading}
                      </span>
                    )}
                  </div>

                  {/* Beat progress pills */}
                  <div className="flex items-center gap-1">
                    {chapter.beats.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`定位到第 ${idx + 1} 节：${b.heading}`}
                        onClick={() => {
                          setActiveBeatIndex(idx);
                          beatRefs.current[idx]?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                          });
                        }}
                        className="h-1.5 rounded-full transition-all cursor-pointer"
                        style={{
                          width: idx === activeBeatIndex ? 22 : 8,
                          backgroundColor:
                            idx === activeBeatIndex ? accentColor : '#D6C9B4',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {activeBeat?.callout && (
                  <p className="mt-2.5 flex items-start gap-2 rounded-lg bg-[#F6F1E7] px-3 py-2 text-xs leading-relaxed text-[#57524A]">
                    <Sparkles
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      style={{ color: accentColor }}
                    />
                    <span>{activeBeat.callout}</span>
                  </p>
                )}

                {/* Concept Tags */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {chapter.concepts.map((concept) => (
                    <span
                      key={concept}
                      className="rounded-full border border-[#DFD5C3] bg-[#F6F1E7]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#57524A]"
                    >
                      # {concept}
                    </span>
                  ))}
                </div>
              </div>

              {/* Verbatim Key Quote Ink Card */}
              <blockquote className="relative rounded-2xl border border-[#DFD5C3] bg-[#FBF8F2] px-5 py-4 sm:px-6 sm:py-5">
                <div
                  aria-hidden="true"
                  className="absolute top-4 bottom-4 left-0 w-1 rounded-r-full"
                  style={{ backgroundColor: '#B8432E' }}
                />
                <div className="flex items-start gap-3">
                  <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#B8432E]/70" />
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-sm leading-[1.9] text-[#1F1D1A] sm:text-[15px]">
                      「{chapter.keyQuote}」
                    </p>
                    <footer className="mt-2 flex items-center justify-between text-[11px] text-[#857C70]">
                      <span>{book.copy.quoteAttribution.replace('{chapter}', chapter.title)}</span>
                      <button
                        type="button"
                        onClick={() => onOpenOriginalText(chapter.epubId)}
                        className="font-medium text-[#B8432E] underline decoration-[#B8432E]/40 underline-offset-4 transition hover:text-[#8E2F1E] cursor-pointer"
                      >
                        在原著中定位 →
                      </button>
                    </footer>
                  </div>
                </div>
              </blockquote>
            </div>
          </div>

          {/* RIGHT 5 COLS (Scrolling Editorial Narrative + Quiz) */}
          <div className="order-1 space-y-5 lg:order-2 lg:col-span-5">
            {/* Chapter Editorial Header Card */}
            <header className="rounded-2xl border border-[#DFD5C3] bg-[#FBF8F2] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="font-serif text-xs font-bold tracking-[0.2em]"
                    style={{ color: accentColor }}
                  >
                    第 {String(chapter.number).padStart(2, '0')} 篇
                  </span>
                  <span className="h-3 w-px bg-[#D6C9B4]" />
                  <span className="inline-flex items-center gap-1 text-xs text-[#857C70]">
                    <Clock className="h-3 w-3" />
                    约 {chapter.readMinutes} 分钟
                  </span>
                </div>

                {/* Prominent Original Text Drawer Trigger */}
                <button
                  type="button"
                  onClick={() => onOpenOriginalText(chapter.epubId)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#B8432E]/45 bg-[#B8432E]/8 px-3 py-1 text-xs font-semibold text-[#B8432E] transition hover:bg-[#B8432E] hover:text-[#FBF8F2] cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>对照原著</span>
                </button>
              </div>

              <h3 className="mt-3 font-serif text-2xl font-bold tracking-[0.06em] text-[#1F1D1A] sm:text-3xl">
                {chapter.title}
              </h3>
              <p className="mt-1 font-serif text-sm text-[#57524A]">
                {chapter.subtitle}
              </p>

              <div className="mt-4 rounded-xl border border-[#E7DEC9] bg-[#F6F1E7]/75 px-4 py-3">
                <span className="text-[11px] font-semibold tracking-[0.14em] text-[#A66A38]">
                  核心洞见 · TL;DR
                </span>
                <p className="mt-1 text-sm leading-[1.8] text-[#1F1D1A]">
                  {chapter.tldr}
                </p>
              </div>
            </header>

            {/* 3 Scrollytelling StoryBeat Cards */}
            <div className="space-y-4">
              {chapter.beats.map((beat, idx) => {
                const isActive = idx === activeBeatIndex;
                return (
                  <div
                    key={beat.id}
                    ref={(el) => {
                      beatRefs.current[idx] = el;
                    }}
                    onClick={() => setActiveBeatIndex(idx)}
                    className={`rounded-2xl border p-5 transition-all duration-300 sm:p-6 cursor-pointer ${
                      isActive
                        ? 'border-[#A66A38] bg-[#FBF8F2] shadow-[0_14px_34px_-22px_rgba(31,29,26,0.32)]'
                        : 'border-[#E5DBC8] bg-[#FBF8F2]/75 hover:border-[#CFC3AF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-semibold tracking-[0.16em]"
                        style={{ color: isActive ? accentColor : '#857C70' }}
                      >
                        {beat.eyebrow}
                      </span>
                      <span
                        className="h-2 w-2 rounded-full transition-transform duration-300"
                        style={{
                          backgroundColor: isActive ? accentColor : '#D6C9B4',
                          transform: isActive ? 'scale(1.25)' : 'scale(1)',
                        }}
                      />
                    </div>

                    <h4 className="mt-2 font-serif text-lg font-bold tracking-[0.04em] text-[#1F1D1A]">
                      {beat.heading}
                    </h4>

                    <p className="mt-2.5 text-sm leading-[1.9] text-[#3B3732] sm:text-[15px]">
                      {beat.body}
                    </p>

                    {beat.callout && (
                      <div className="mt-3.5 border-t border-dashed border-[#DFD5C3] pt-3 text-xs leading-relaxed text-[#57524A]">
                        <span
                          className="mr-1.5 font-semibold"
                          style={{ color: accentColor }}
                        >
                          点睛：
                        </span>
                        {beat.callout}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Chapter End 10-second Scenario Quiz & Seal Stamp */}
            <ChapterQuizCard
              chapter={chapter}
              earnedSeal={earnedSeal}
              savedSelectedIndex={savedSelectedIndex}
              accentColor={accentColor}
              onQuizSuccess={onQuizSuccess}
              onSelectAnswer={onSelectAnswer}
            />
          </div>
        </div>
      </div>
    </article>
  );
};
