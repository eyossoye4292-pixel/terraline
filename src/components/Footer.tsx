import React from 'react';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { NAV_ITEMS } from '../data/journeyData';

interface FooterProps {
  onNavigate: (targetProgress: number) => void;
  onOpenContact: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenContact }) => {
  return (
    <footer
      id="footer"
      className="relative z-30 bg-[#0B192C] text-white border-t border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10 py-16 sm:py-20">
        {/* Top CTA Banner */}
        <div className="pb-12 mb-12 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Let&apos;s move business forward.
            </h2>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Partner with Terraline to connect agricultural sources, hospitality kitchens,
              and customer doorsteps under one dependable delivery network.
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenContact}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#2F855A] hover:bg-[#38A169] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC]"
            >
              <span>Contact Us</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Structured Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="8" fill="#162d4d" />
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
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Terraline
              </span>
            </div>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Modern two-way hotel logistics connecting farms, hospitality venues, and local
              customers with care and precision.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {NAV_ITEMS.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.targetProgress)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Our Services */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Our Services</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>Farm-to-Hotel Sourcing</li>
              <li>Scheduled Fleet Transit</li>
              <li>Hospitality Receiving Logistics</li>
              <li>Last-Mile Courier Dispatch</li>
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#7DD3FC] mt-0.5 shrink-0" />
                <span>hello@terraline-logistics.example</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#7DD3FC] mt-0.5 shrink-0" />
                <span className="tabular-nums">+1 (555) 234-8910</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#7DD3FC] mt-0.5 shrink-0" />
                <span>240 Harbor Plaza, Suite 400</span>
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-4 text-xs font-medium text-slate-300">
              <a
                href="#footer"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenContact();
                }}
                className="hover:text-white underline underline-offset-4"
              >
                LinkedIn
              </a>
              <a
                href="#footer"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenContact();
                }}
                className="hover:text-white underline underline-offset-4"
              >
                Instagram
              </a>
              <a
                href="#footer"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenContact();
                }}
                className="hover:text-white underline underline-offset-4"
              >
                X / Twitter
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-14 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Terraline Logistics. All rights reserved.</p>
          <p>Seamless hospitality supply &amp; last-mile delivery.</p>
        </div>
      </div>
    </footer>
  );
};
