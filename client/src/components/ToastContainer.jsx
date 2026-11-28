import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { usePos } from '../context/PosContext';

export default function ToastContainer() {
  const { toasts } = usePos();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 space-y-2.5 z-50 pointer-events-none max-w-sm w-full px-4 sm:px-0">
      {toasts.map((toast) => {
        let iconBg = 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
        let Icon = Info;
        if (toast.type === 'success') {
          iconBg = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-glow-emerald/20';
          Icon = CheckCircle2;
        } else if (toast.type === 'error') {
          iconBg = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
          Icon = AlertCircle;
        } else if (toast.type === 'warning') {
          iconBg = 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-glow-amber/20';
          Icon = AlertTriangle;
        }

        return (
          <div
            key={toast.id}
            className="bg-[#141824]/95 backdrop-blur-xl text-slate-100 border border-[#23293D] shadow-2xl px-4 py-3 rounded-2xl flex items-center gap-3 text-xs font-bold animate-slide-in pointer-events-auto"
          >
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
              <Icon className="w-4 h-4 stroke-[2.5]" />
            </div>
            <span className="flex-1 text-slate-200 leading-snug">{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
