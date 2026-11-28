import React from 'react';
import { X, Keyboard, Zap } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick } from '../services/soundService';

const SHORTCUTS = [
  { key: 'F1', description: 'Switch to Dine-In Mode', category: 'Order Type' },
  { key: 'F2', description: 'Switch to Counter Takeaway', category: 'Order Type' },
  { key: 'F3', description: 'Switch to Home Delivery', category: 'Order Type' },
  { key: 'F4', description: 'Tender & Checkout (Charge Bill)', category: 'Billing' },
  { key: 'F8', description: 'Open Tables Floor Layout', category: 'Floor' },
  { key: 'F9', description: 'Cash Drawer Float & Register', category: 'Cashier' },
  { key: 'F10', description: 'Apply Coupons & Promo Codes', category: 'Offers' },
  { key: 'Ctrl + K', description: 'Quick Dish Search bar focus', category: 'Catalog' },
  { key: 'Esc', description: 'Close any active modal dialog', category: 'System' },
  { key: '?', description: 'Open this Hotkeys Cheat Sheet', category: 'Help' },
];

export default function ShortcutsModal() {
  const { shortcutsModalOpen, setShortcutsModalOpen } = usePos();

  if (!shortcutsModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-glow-emerald/20">
              <Keyboard className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Keyboard Hotkeys &amp; Shortcuts
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Speed Cockpit
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Operate high-rush counter billing entirely hands-on without a mouse
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClick();
              setShortcutsModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-400 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-2.5 -webkit-overflow-scrolling-touch bg-[#0F131D]">
          {SHORTCUTS.map((sc, idx) => (
            <div
              key={idx}
              className="p-3.5 px-4 rounded-2xl bg-[#141824] border border-[#23293D] hover:border-emerald-500/30 transition flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20 uppercase tracking-wider">
                  {sc.category}
                </span>
                <span className="text-xs font-bold text-slate-200">
                  {sc.description}
                </span>
              </div>

              <kbd className="px-3.5 py-1.5 bg-[#1B2132] border border-[#2D364D] rounded-xl font-mono text-xs font-black text-emerald-400 shadow-inner">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#23293D] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>Tip: Press <kbd className="px-2 py-0.5 bg-[#1B2132] border border-[#2D364D] rounded-lg text-[10px] font-mono text-emerald-400">?</kbd> anytime to toggle hotkeys.</span>
          <button
            onClick={() => {
              playClick();
              setShortcutsModalOpen(false);
            }}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition active:scale-95 shadow-glow-emerald cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
