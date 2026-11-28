import React, { useState } from 'react';
import { 
  X, Utensils, Users, Clock, Receipt, 
  ChevronRight, CheckCircle2, ArrowUpRight, ArrowRightLeft 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { INITIAL_SECTIONS } from '../services/tablesData';
import { sounds } from '../services/soundService';

export default function TableSelectorModal() {
  const { 
    tableModalOpen, setTableModalOpen, 
    tables, selectedTableId, selectTable, 
    setTransferTableModalOpen, setTransferSourceTable,
    showToast 
  } = usePos();

  const [activeSection, setActiveSection] = useState("All Tables");

  if (!tableModalOpen) return null;

  const filteredTables = tables.filter((t) => 
    activeSection === "All Tables" ? true : t.section === activeSection
  );

  const vacantCount = tables.filter(t => t.status === 'vacant').length;
  const occupiedCount = tables.filter(t => t.status === 'occupied').length;
  const billedCount = tables.filter(t => t.status === 'billed').length;

  const handleSelect = (table) => {
    sounds.playClick();
    selectTable(table.id);
    setTableModalOpen(false);
  };

  const calculateTableTotal = (table) => {
    if (!table.activeOrder || !table.activeOrder.items) return 0;
    return table.activeOrder.items.reduce((sum, item) => sum + (Number(item.price) * item.qty), 0);
  };

  const getElapsedTime = (startedAt) => {
    if (!startedAt) return '';
    const diffMins = Math.round((Date.now() - new Date(startedAt).getTime()) / 60000);
    if (diffMins < 1) return 'Just seated';
    if (diffMins < 60) return `${diffMins}m ago`;
    const hours = Math.floor(diffMins / 60);
    return `${hours}h ${diffMins % 60}m ago`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#0D1017] rounded-3xl sm:rounded-3.5xl shadow-2xl border border-[#23293D] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-[#1E2333] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/30 shadow-sm">
              <Utensils className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Dine-In Floor Plan &amp; Live Tables
                </h3>
                <span className="text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 font-bold px-2 py-0.5 rounded-full shadow-2xs">
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Seat guests, manage running KOT rounds, or shift tables
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sounds.playClick();
                setTableModalOpen(false);
                setTransferTableModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#1E2333] hover:bg-[#283046] border border-[#2E364F] text-xs font-bold text-slate-200 flex items-center gap-1.5 transition active:scale-95"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
              <span>Shift / Merge</span>
            </button>

            <button
              onClick={() => {
                sounds.playClick();
                setTableModalOpen(false);
              }}
              className="w-9 h-9 rounded-xl bg-[#1E2333] hover:bg-[#283046] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section Tabs & Live Stats Bar */}
        <div className="px-6 py-3 bg-[#11141E] border-b border-[#1E2333] flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          {/* Section Tabs */}
          <div className="flex items-center gap-1 bg-[#141824] p-1 rounded-xl border border-[#23293D]">
            {INITIAL_SECTIONS.map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  sounds.playClick();
                  setActiveSection(sec);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  activeSection === sec
                    ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#141824] border border-[#23293D]">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span className="text-slate-400">Vacant:</span>
              <span className="font-mono text-emerald-400 font-black">{vacantCount}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#141824] border border-[#23293D]">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              <span className="text-slate-400">Occupied:</span>
              <span className="font-mono text-amber-400 font-black">{occupiedCount}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#141824] border border-[#23293D]">
              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
              <span className="text-slate-400">Billed:</span>
              <span className="font-mono text-blue-400 font-black">{billedCount}</span>
            </div>
          </div>
        </div>

        {/* Tables Grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 -webkit-overflow-scrolling-touch bg-[#0A0C10]">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredTables.map((table) => {
              const isSelected = selectedTableId === table.id;
              const runningTotal = calculateTableTotal(table);

              let statusBadge = {
                bg: 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30',
                card: 'bg-[#141824] border-[#23293D] hover:border-slate-500',
                dot: 'bg-emerald-400',
                text: 'Vacant'
              };

              if (table.status === 'occupied') {
                statusBadge = {
                  bg: 'bg-amber-950/70 text-amber-400 border-amber-500/40',
                  card: 'bg-[#1C1814] border-amber-500/50 shadow-glow-amber',
                  dot: 'bg-amber-400 animate-pulse',
                  text: 'Running KOT'
                };
              } else if (table.status === 'billed') {
                statusBadge = {
                  bg: 'bg-blue-950/70 text-blue-400 border-blue-500/40',
                  card: 'bg-[#121A29] border-blue-500/50',
                  dot: 'bg-blue-400',
                  text: 'Bill Printed'
                };
              }

              return (
                <div
                  key={table.id}
                  onClick={() => handleSelect(table)}
                  className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-all cursor-pointer relative shadow-pro hover:shadow-pro-hover active:scale-[0.98] ${
                    isSelected ? 'ring-2 ring-emerald-500 border-emerald-500 bg-[#15231D]' : statusBadge.card
                  }`}
                >
                  {/* Top: Name & Capacity */}
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                          {table.section}
                        </span>
                        <h4 className="text-base font-black text-white tracking-tight leading-snug">
                          {table.name}
                        </h4>
                      </div>

                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1.5 ${statusBadge.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`}></span>
                        <span>{statusBadge.text}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mt-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-500" />
                      <span>{table.capacity} Seater</span>
                    </div>
                  </div>

                  {/* Body: Running details or Vacant prompt */}
                  <div className="mt-3.5 pt-3 border-t border-[#1E2333]">
                    {table.status === 'vacant' ? (
                      <div className="text-xs text-emerald-400 font-bold flex items-center justify-between">
                        <span>Tap to seat &amp; bill</span>
                        <div className="w-6 h-6 rounded-lg bg-emerald-950/60 flex items-center justify-center border border-emerald-500/30">
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400 text-xs">
                            {table.activeOrder?.items?.length || 0} items
                          </span>
                          <span className="font-mono font-black text-white text-sm">
                            ₹{runningTotal.toFixed(0)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1 text-slate-400">
                            <Clock className="w-3 h-3 text-slate-500" />
                            {getElapsedTime(table.activeOrder?.startedAt)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              sounds.playClick();
                              setTransferSourceTable(table);
                              setTableModalOpen(false);
                              setTransferTableModalOpen(true);
                            }}
                            className="font-bold text-blue-400 bg-blue-950/80 border border-blue-500/40 px-2 py-0.5 rounded-md hover:bg-blue-900 transition"
                          >
                            Shift
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#1E2333] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>Tap any occupied table to resume running order or print KOT.</span>
          <button
            onClick={() => {
              sounds.playClick();
              setTableModalOpen(false);
            }}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
