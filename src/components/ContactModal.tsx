import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ open, onClose }) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('Full Two-Way Hotel Logistics');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setName('');
    setCompany('');
    setEmail('');
    setNotes('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B192C]/70"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2
              id="contact-modal-title"
              className="font-display text-xl font-bold text-[#0B192C]"
            >
              Partner With Terraline
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Schedule a route consultation for your hotel or farm network.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={handleResetAndClose}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-[#0B192C] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#2F855A] inline-flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-bold text-[#0B192C]">
              Inquiry Received
            </h3>
            <p className="mt-2 text-sm text-slate-600 max-w-sm mx-auto">
              Thank you, {name}. Our hospitality logistics coordinator will follow up with{' '}
              {company || 'your team'} at {email}.
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="mt-6 px-6 py-2.5 rounded-lg bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#162d4d] transition-colors cursor-pointer"
            >
              Back to Journey
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Elena Vance"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F855A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hotel or Farm Name
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Harborview Grand Hotel"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F855A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena@harborview.example"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F855A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Logistics Focus
              </label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#2F855A]"
              >
                <option>Full Two-Way Hotel Logistics</option>
                <option>Farm-to-Hotel Raw Produce Supply</option>
                <option>Last-Mile Restaurant &amp; Guest Delivery</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Route &amp; Volume Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share your daily delivery windows or supplier locations..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#2F855A]"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#2F855A] hover:bg-[#276749] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Request Consultation
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
