import { book } from '../book';
import React from 'react';
import { ArrowDown, BookOpenText, Network, Sparkles } from 'lucide-react';
import type { ActData } from '../types';
import { MediaStage } from './MediaStage';

interface HeroDataShape {
  title: string;
  subtitle: string;
  author: string;
  year: string;
  tagline: string;
  coverImage: string;
  heroVideo?: string;
}

interface HeroSectionProps {
  hero: HeroDataShape;
  acts: ActData[];
  onStartScroll: () => void;
  onJumpToAct: (actId: string) => void;
  onOpenGraph: () => void;
  onOpenPreface: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  hero,
  acts,
  onStartScroll,
  onJumpToAct,
  onOpenGraph,
  onOpenPreface,
}) => {
  return (
    <section
      id="hero-stage"
      className="relative flex min-h-[92vh] w-full flex-col justify-between overflow-hidden pt-16 sm:min-h-screen"
    >
      {/* Full-bleed poetic ambient background stage */}
      <div className="absolute inset-0 z-0">
        <MediaStage
          imagePath={hero.coverImage}
          videoPath={hero.heroVideo}
          alt={`${hero.title} 封面长卷`}
          isHero
          priority
        />
        {/* Soft editorial readability scrim fading seamlessly into warm rice paper */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1F1D1A]/55 via-[#1F1D1A]/38 to-[#F6F1E7]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1F1D1A]/50 via-transparent to-[#1F1D1A]/25"
        />
      </div>

      {/* Main Editorial Hero Content */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pt-16 pb-10 sm:px-8 sm:py-12 lg:px-10">
        <div className="pointer-events-auto grid items-end gap-10 lg:grid-cols-12">
          {/* Left: Magazine Title Block */}
          <div className="lg:col-span-8">
            <div className="mb-5 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#FBF8F2]/30 bg-[#1F1D1A]/45 px-3.5 py-1.5 text-xs tracking-wider text-[#F6F1E7] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#E6B88A]" />
              <span>{hero.year}</span>
              <span className="h-3 w-px bg-[#FBF8F2]/30" />
              <span>{hero.author}</span>
            </div>

            <div className="flex items-start gap-4 sm:gap-6">
              {/* Cinnabar Editorial Seal Accent */}
              <div
                aria-hidden="true"
                className="mt-2 hidden shrink-0 select-none flex-col items-center justify-center rounded-sm border-2 border-[#B8432E] bg-[#B8432E]/90 px-2 py-2.5 font-serif text-xs font-bold leading-tight tracking-[0.22em] text-[#FBF8F2] shadow-lg sm:flex"
                style={{ writingMode: 'vertical-rl' }}
              >
                费氏经典
              </div>

              <div>
                <h1 className="font-serif text-5xl font-bold tracking-[0.14em] text-[#FBF8F2] drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] sm:text-6xl lg:text-7xl">
                  《{hero.title}》
                </h1>
                <p className="mt-3 font-serif text-xl tracking-[0.08em] text-[#F2E9DA] drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)] sm:text-2xl">
                  {hero.subtitle}
                </p>
              </div>
            </div>

            <p className="mt-6 max-w-2xl text-sm leading-[1.9] text-[#F6F1E7]/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)] sm:text-base">
              {hero.tagline}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartScroll}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#B8432E] px-6 py-3 text-sm font-medium tracking-wider text-[#FBF8F2] shadow-[0_10px_28px_-8px_rgba(184,67,46,0.65)] transition hover:bg-[#9E3522] cursor-pointer"
              >
                <span>开始滚动长卷</span>
                <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              </button>

              <button
                type="button"
                onClick={onOpenGraph}
                className="inline-flex items-center gap-2 rounded-full border border-[#FBF8F2]/40 bg-[#1F1D1A]/45 px-5 py-3 text-sm font-medium text-[#FBF8F2] backdrop-blur-md transition hover:bg-[#1F1D1A]/70 cursor-pointer"
              >
                <Network className="h-4 w-4 text-[#E6B88A]" />
                <span>先览全书因果图谱</span>
              </button>

              <button
                type="button"
                onClick={onOpenPreface}
                className="inline-flex items-center gap-2 rounded-full border border-[#FBF8F2]/30 bg-[#FBF8F2]/15 px-4 py-3 text-sm font-medium text-[#FBF8F2] backdrop-blur-md transition hover:bg-[#FBF8F2]/25 cursor-pointer"
              >
                <BookOpenText className="h-4 w-4" />
                <span>读{book.copy.frontMatter?.prefaceTitle || '序言'}</span>
              </button>
            </div>
          </div>

          {/* Right: Editorial Vertical Inscription Card (Desktop) */}
          <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
            <div className="rounded-2xl border border-[#FBF8F2]/25 bg-[#1F1D1A]/45 p-6 text-[#F6F1E7] backdrop-blur-md">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6B88A]">
                EDITORIAL READING MAP
              </p>
              <div className="mt-3 grid grid-cols-3 gap-4 border-y border-[#FBF8F2]/15 py-4 text-center">
                <div>
                  <div className="font-serif text-2xl font-bold text-[#FBF8F2]">
                    {book.chapters.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#E6DDD0]">
                    经典篇章
                  </div>
                </div>
                <div className="border-x border-[#FBF8F2]/15">
                  <div className="font-serif text-2xl font-bold text-[#FBF8F2]">
                    {book.acts.filter((a) => a.labId && book.labs[a.labId]).length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#E6DDD0]">
                    交互实验室
                  </div>
                </div>
                <div>
                  <div className="font-serif text-2xl font-bold text-[#E6B88A]">
                    {book.chapters.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#E6DDD0]">
                    篆刻印章
                  </div>
                </div>
              </div>
              <p className="mt-3 font-serif text-xs leading-relaxed text-[#E6DDD0]">
                {book.copy.heroQuote}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: 4-Act Journey Preview Pills resting on warm rice-paper transition */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-10 pt-2 sm:px-8 lg:px-10">
        <div className="rounded-2xl border border-[#DFD5C3] bg-[#FBF8F2]/94 p-3 shadow-[0_14px_40px_-24px_rgba(31,29,26,0.35)] backdrop-blur-md sm:p-4">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-[11px] font-medium tracking-[0.16em] text-[#857C70]">
              四幕长卷导览 · 点击直达
            </span>
            <span className="hidden text-[11px] text-[#857C70] sm:inline">
              每幕含原著精读、视觉画卷与社会学可玩实验
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {acts.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onJumpToAct(act.id)}
                className="group flex items-start gap-3 rounded-xl border border-[#E7DEC9] bg-[#F6F1E7]/70 px-3.5 py-3 text-left transition hover:border-[#A66A38] hover:bg-[#FBF8F2] cursor-pointer"
              >
                <span
                  className="mt-0.5 inline-flex shrink-0 rounded-md px-2 py-0.5 font-serif text-[11px] font-semibold text-[#FBF8F2]"
                  style={{ backgroundColor: act.accentColor }}
                >
                  {act.number}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-serif text-sm font-bold text-[#1F1D1A] transition group-hover:text-[#A66A38]">
                    {act.title}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-[#57524A]">
                    {act.subtitle}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
