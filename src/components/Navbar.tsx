import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_ITEMS } from '../data/journeyData';

interface NavbarProps {
  activeSectionId: string;
  onNavigate: (targetProgress: number) => void;
  onOpenGetStarted: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSectionId,
  onNavigate,
  onOpenGetStarted,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (targetProgress: number) => {
    setMobileOpen(false);
    onNavigate(targetProgress);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 px-4 sm:px-6 lg:px-10 pt-3 sm:pt-4 pointer-events-none">
      <div className="mx-auto max-w-7xl bg-white/95 border border-slate-200/80 shadow-sm rounded-xl px-5 sm:px-7 py-3 flex items-center justify-between gap-8 pointer-events-auto">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick(0)}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2F855A] rounded-md"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="8" fill="#0B192C" />
            <path
              d="M8 20.5C8 14.5 13 10.5 21.5 10.5"
              stroke="#7DD3FC"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M10.5 22.5C13 17 17.5 15 24 15"
              stroke="#38A169"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="22.5" cy="10.5" r="2.2" fill="#FFFFFF" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0">
            Terraline
          </span>
        </button>

        {/* Zone 2: 5 Concise Single-Line Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSectionId === item.sectionId;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.targetProgress)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2F855A] ${
                  isActive
                    ? 'text-[#0B192C] font-semibold'
                    : 'text-slate-600 hover:text-[#0B192C]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#2F855A] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenGetStarted}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#162d4d] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F855A]"
          >
            Get Started
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#0B192C] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden mx-auto max-w-7xl mt-2 bg-white border border-slate-200 shadow-lg rounded-xl p-4 pointer-events-auto">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.targetProgress)}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0B192C] transition-colors"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenGetStarted();
              }}
              className="mt-2 w-full px-4 py-2.5 rounded-lg bg-[#2F855A] text-white text-sm font-semibold hover:bg-[#276749] transition-colors"
            >
              Get Started
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
