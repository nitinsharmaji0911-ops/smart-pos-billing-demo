import React, { useState } from 'react';
import { 
  X, ArrowRightLeft, Combine, CheckCircle2, 
  Utensils, Users, AlertCircle 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

export default function TransferTableModal() {
  const { 
    transferTableModalOpen, setTransferTableModalOpen, 
    tables, selectedTableId, transferTable, mergeTables, 
    transferSourceTable, showToast 
  } = usePos();

  const [mode, setMode] = useState('transfer'); // 'transfer' | 'merge'
  const [sourceId, setSourceId] = useState(transferSourceTable?.id || selectedTableId || '');
  const [targetId, setTargetId] = useState('');

  if (!transferTableModalOpen) return null;

  const occupiedTables = tables.filter((t) => t.status === 'occupied' || (t.activeOrder && t.activeOrder.items?.length > 0));
  const availableTargetTables = tables.filter((t) => t.id !== sourceId);

  const handleExecute = (e) => {
    e.preventDefault();
    if (!sourceId || !targetId) {
      showToast("Select both source and target tables", "warning");
      return;
    }

    playChime();
    if (mode === 'transfer') {
      transferTable(sourceId, targetId);
    } else {
      mergeTables(sourceId, targetId);
    }
    setTransferTableModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-glow-emerald/20">
              <ArrowRightLeft className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Transfer or Merge Tables
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Floor Captain
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Move running orders between tables or combine groups
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClick();
              setTransferTableModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleExecute} className="p-6 space-y-5 bg-[#0F131D]">
          {/* Action Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#141824] rounded-2xl border border-[#23293D]">
            <button
              type="button"
              onClick={() => {
                playClick();
                setMode('transfer');
              }}
              className={`py-2.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                mode === 'transfer'
                  ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Shift Table</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                setMode('merge');
              }}
              className={`py-2.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                mode === 'merge'
                  ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Combine className="w-4 h-4" />
              <span>Merge / Join</span>
            </button>
          </div>

          {/* Form Fields Card */}
          <div className="p-5 bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl space-y-4">
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Source Table (Current Running Bill) *
              </label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] text-xs font-bold text-white focus:outline-none focus:border-emerald-500/50 cursor-pointer [color-scheme:dark]"
                required
              >
                <option value="">Select source table...</option>
                {occupiedTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.section}) — {t.activeOrder?.items?.length || 0} items
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Destination Target Table *
              </label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] text-xs font-bold text-white focus:outline-none focus:border-emerald-500/50 cursor-pointer [color-scheme:dark]"
                required
              >
                <option value="">Select target destination...</option>
                {availableTargetTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.section}) — {t.status === 'vacant' ? 'Vacant' : `Occupied (${t.activeOrder?.items?.length || 0} items)`}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3.5 bg-[#0F131D] rounded-2xl border border-[#23293D] text-[11px] text-slate-400">
              {mode === 'transfer' ? (
                <span>
                  All punched items, guest details, and active KOT tickets from the source table will be shifted to the new table. The source table will be freed up.
                </span>
              ) : (
                <span>
                  Items from both tables will be combined into a single unified bill under the target table. Source table will be cleared.
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                playClick();
                setTransferTableModalOpen(false);
              }}
              className="flex-1 py-3 rounded-2xl border border-[#23293D] text-xs font-bold text-slate-300 hover:text-white hover:bg-[#1B2132]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-glow-emerald transition active:scale-95 cursor-pointer"
            >
              Confirm {mode === 'transfer' ? "Transfer" : "Merge"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
