import React, { useState } from 'react';
import { 
  X, Split, Users, Calculator, QrCode, Banknote, 
  CheckCircle2, Printer, ArrowRight 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

export default function SplitBillModal() {
  const { 
    splitBillModalOpen, setSplitBillModalOpen, 
    cartTotal, config, showToast 
  } = usePos();

  const [splitCount, setSplitCount] = useState(2);
  const [sharesPaid, setSharesPaid] = useState({});

  if (!splitBillModalOpen) return null;

  const perPersonAmount = splitCount > 0 ? (cartTotal / splitCount) : cartTotal;

  const handleMarkPaid = (index, method) => {
    playChime();
    setSharesPaid((prev) => ({
      ...prev,
      [index]: { paid: true, method, amount: perPersonAmount }
    }));
    showToast(`Share #${index + 1} (₹${perPersonAmount.toFixed(0)}) marked paid via ${method.toUpperCase()}!`, "success");
  };

  const allPaid = Array.from({ length: splitCount }).every((_, idx) => sharesPaid[idx]?.paid);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20 shadow-glow-blue/20">
              <Split className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Split Bill Calculator
                </h3>
                <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Multi-Payer
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Total to split: <strong className="text-emerald-400 font-mono">₹{cartTotal.toFixed(2)}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClick();
              setSplitBillModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 -webkit-overflow-scrolling-touch bg-[#0F131D]">
          {/* Quick Split Buttons */}
          <div className="p-4 bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl">
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block mb-2.5">
              Number of Guests / Payers
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[2, 3, 4, 5, 6].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    playClick();
                    setSplitCount(num);
                    setSharesPaid({});
                  }}
                  className={`py-3 rounded-2xl font-black text-xs transition active:scale-95 cursor-pointer ${
                    splitCount === num
                      ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                      : 'bg-[#0F131D] text-slate-300 hover:text-white hover:bg-[#1B2132] border border-[#23293D]'
                  }`}
                >
                  {num} Ways
                </button>
              ))}
            </div>
          </div>

          {/* Per Person Breakdown Banner */}
          <div className="p-4 sm:p-5 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 shadow-glow-emerald/10 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-emerald-400 font-black uppercase tracking-wider block">Each Guest Pays</span>
              <div className="font-mono font-black text-2xl sm:text-3xl text-emerald-300">
                ₹{perPersonAmount.toFixed(2)}
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-400 font-medium">
              <span className="text-emerald-400 font-bold">{splitCount} equal shares</span>
              <div className="font-mono text-xs font-black text-white mt-1">
                Bill Total: ₹{cartTotal.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Share Cards List */}
          <div className="space-y-2.5">
            <h4 className="font-black text-xs uppercase tracking-wider text-slate-400 px-1">
              Guest Payment Collection
            </h4>

            {Array.from({ length: splitCount }).map((_, idx) => {
              const isPaid = sharesPaid[idx]?.paid;
              return (
                <div
                  key={idx}
                  className={`p-3.5 px-4 rounded-2xl border transition flex items-center justify-between ${
                    isPaid 
                      ? 'bg-emerald-500/10 border-emerald-500/30 shadow-md' 
                      : 'bg-[#141824] border-[#23293D] shadow-xl'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                      isPaid ? 'bg-emerald-500 text-slate-950' : 'bg-[#1B2132] text-slate-200 border border-[#2D364D]'
                    }`}>
                      {isPaid ? <CheckCircle2 className="w-4 h-4 stroke-[3]" /> : `#${idx + 1}`}
                    </div>
                    <div>
                      <div className="font-bold text-xs text-white">
                        Guest #{idx + 1} Share
                      </div>
                      <div className="font-mono font-black text-xs text-emerald-400 mt-0.5">
                        ₹{perPersonAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isPaid ? (
                      <span className="text-[11px] font-black text-emerald-400 px-3 py-1 rounded-xl bg-[#0F131D] border border-emerald-500/30">
                        Paid via {sharesPaid[idx]?.method.toUpperCase()}
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => handleMarkPaid(idx, 'cash')}
                          className="px-3.5 py-1.5 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white font-bold text-xs transition active:scale-95 flex items-center gap-1.5 border border-[#2D364D] cursor-pointer"
                        >
                          <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Cash</span>
                        </button>
                        <button
                          onClick={() => handleMarkPaid(idx, 'upi')}
                          className="px-3.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold text-xs transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                          <span>UPI</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#23293D] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>{allPaid ? "🎉 All shares collected and settled!" : "Collect each guest's portion"}</span>
          <button
            onClick={() => {
              playClick();
              setSplitBillModalOpen(false);
            }}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black transition shadow-glow-emerald active:scale-95 cursor-pointer"
          >
            {allPaid ? "Done" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
