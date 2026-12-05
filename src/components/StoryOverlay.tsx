import React from 'react';
import { ArrowDown } from 'lucide-react';
import { JOURNEY_SCENES, PLACEHOLDER_STATS } from '../data/journeyData';

interface StoryOverlayProps {
  progress: number;
  activeSceneIndex: number;
  footerVisible: boolean;
  onJumpToProgress: (target: number) => void;
}

export const StoryOverlay: React.FC<StoryOverlayProps> = ({
  progress,
  activeSceneIndex,
  footerVisible,
  onJumpToProgress,
}) => {
  const scene = JOURNEY_SCENES[activeSceneIndex] || JOURNEY_SCENES[0];
  const isHero = scene.index === 0;
  const isNetworkScene = scene.index === 6;

  // Hide overlay smoothly once scrolled fully into the Footer section
  const overlayHidden = footerVisible && progress > 0.985;

  return (
    <div
      className={`fixed inset-0 z-20 pointer-events-none transition-opacity duration-300 ${
        overlayHidden ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle top-left / edge readability scrim in Hero without obscuring 3D sky & vehicles */}
      {isHero && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B192C]/55 via-transparent to-transparent"
        />
      )}

      {/* Scene Narrative Content */}
      <div className="relative h-full w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 flex flex-col justify-end pb-20 sm:pb-24">
        {isHero ? (
          <div className="max-w-xl bg-white/92 border border-slate-200/80 shadow-lg rounded-2xl p-6 sm:p-8 pointer-events-auto transition-all duration-300">
            <p className="text-xs font-semibold tracking-wide text-[#2F855A] mb-2">
              Agricultural & Hospitality Supply Network
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B192C] leading-[1.12] text-balance">
              {scene.heading}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
              {scene.description}
            </p>

            <button
              type="button"
              onClick={() => onJumpToProgress(0.14)}
              className="mt-5 inline-flex items-center gap-2.5 text-sm font-semibold text-[#0B192C] hover:text-[#2F855A] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2F855A]"
            >
              <span>Scroll to explore the journey</span>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-slate-300 group-hover:border-[#2F855A] transition-colors">
                <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
              </span>
            </button>
          </div>
        ) : isNetworkScene ? (
          <div className="w-full bg-[#0B192C]/92 border border-slate-700/70 shadow-xl rounded-2xl p-6 sm:p-8 text-white pointer-events-auto transition-all duration-300">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-wide text-[#7DD3FC] mb-2">
                  {scene.chapterLabel}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight text-balance">
                  {scene.heading}
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
                  {scene.description}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 lg:gap-8 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-700/70">
                {PLACEHOLDER_STATS.map((stat) => (
                  <div key={stat.id} className="min-w-0">
                    <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-xs sm:text-sm text-slate-300 leading-snug">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
              Editable placeholder figures shown for network overview layout.
            </p>
          </div>
        ) : (
          <div
            className={`w-full flex ${
              scene.align === 'right' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div className="max-w-md bg-white/92 border border-slate-200/80 shadow-lg rounded-2xl p-5 sm:p-7 pointer-events-auto transition-all duration-300">
              <p className="text-xs font-semibold tracking-wide text-[#2F855A] mb-1.5">
                {scene.chapterLabel}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C] leading-tight text-balance">
                {scene.heading}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                {scene.description}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Compact Scroll Progress & Chapter Rail */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-2xl pointer-events-auto">
        <div className="bg-white/92 border border-slate-200/80 shadow-sm rounded-xl px-4 py-2.5 flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-1.5 flex-1 justify-between">
            {JOURNEY_SCENES.map((s) => {
              const active = s.index === activeSceneIndex;
              const mid =
                s.index === 0
                  ? 0
                  : s.index === 6
                    ? 0.94
                    : (s.progressStart + s.progressEnd) * 0.5;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onJumpToProgress(mid)}
                  className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-600 hover:text-[#0B192C] hover:bg-slate-100'
                  }`}
                >
                  {s.index === 0 ? 'Start' : `0${s.index}`}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 flex-1 sm:flex-initial sm:w-44">
            <div className="h-1.5 flex-1 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2F855A] rounded-full transition-transform duration-75 origin-left"
                style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, progress))})` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#0B192C] tabular-nums w-9 text-right">
              {Math.round(progress * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
