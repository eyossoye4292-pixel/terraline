import React, { useState } from 'react';
import { JOURNEY_SCENES, PLACEHOLDER_STATS } from '../data/journeyData';
import { Footer } from './Footer';

interface FallbackExperienceProps {
  onOpenContact: () => void;
}

export const FallbackExperience: React.FC<FallbackExperienceProps> = ({
  onOpenContact,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const scene = JOURNEY_SCENES[selectedIdx];

  return (
    <div className="min-h-screen bg-[#E0F2FE] text-[#0B192C] pt-24">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-8 sm:p-10">
          <p className="text-xs font-semibold text-[#2F855A] mb-2">
            Interactive Route Overview
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B192C] text-balance">
            {scene.heading}
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
            {scene.description}
          </p>

          {/* Interactive SVG Route Illustration */}
          <div className="mt-8 p-6 rounded-xl bg-slate-50 border border-slate-200">
            <svg viewBox="0 0 800 180" className="w-full h-auto" aria-label="Supply route map">
              <path
                d="M 60 120 Q 220 40 380 100 T 740 85"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M 60 120 Q 220 40 380 100 T 740 85"
                fill="none"
                stroke="#2F855A"
                strokeWidth="4"
                strokeDasharray="10 8"
                strokeLinecap="round"
              />
              {[
                { x: 60, y: 120, label: 'Farmland' },
                { x: 185, y: 74, label: 'Collection' },
                { x: 310, y: 80, label: 'Transit' },
                { x: 430, y: 110, label: 'Hotel' },
                { x: 560, y: 112, label: 'Dispatch' },
                { x: 740, y: 85, label: 'Customer' },
              ].map((node, i) => {
                const isActive = i === Math.min(selectedIdx, 5);
                return (
                  <g key={node.label}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isActive ? 13 : 9}
                      fill={isActive ? '#2F855A' : '#0B192C'}
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    />
                    <text
                      x={node.x}
                      y={node.y + 32}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fill="#0B192C"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {JOURNEY_SCENES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedIdx(s.index)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  selectedIdx === s.index
                    ? 'bg-[#0B192C] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {s.chapterLabel}
              </button>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {PLACEHOLDER_STATS.map((stat) => (
              <div key={stat.id}>
                <div className="font-display text-2xl font-bold text-[#0B192C] tabular-nums">
                  {stat.value}
                </div>
                <div className="text-xs text-slate-600 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer
        onNavigate={(p) => setSelectedIdx(Math.round(p * (JOURNEY_SCENES.length - 1)))}
        onOpenContact={onOpenContact}
      />
    </div>
  );
};
