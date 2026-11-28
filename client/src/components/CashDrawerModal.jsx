import React, { useState, useEffect } from 'react';
import { 
  X, Banknote, ArrowDownLeft, ArrowUpRight, CheckCircle2, 
  AlertCircle, Calculator, History, PlusCircle, RefreshCw, ShieldCheck 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { playClick, playChime } from '../services/soundService';

const DENOMINATIONS = [500, 200, 100, 50, 20, 10];

export default function CashDrawerModal() {
  const { 
    cashDrawerModalOpen, setCashDrawerModalOpen, 
    currentStaff, showToast 
  } = usePos();

  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'entry' | 'reconcile'
  const [drawerData, setDrawerData] = useState({
    currentBalance: 0,
    totalIn: 0,
    totalOut: 0,
    entries: []
  });
  const [loading, setLoading] = useState(false);

  // New Cash In / Cash Out Form
  const [entryType, setEntryType] = useState('cash_out'); // 'cash_in' | 'cash_out'
  const [entryCategory, setEntryCategory] = useState('petty_cash');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNotes, setEntryNotes] = useState('');

  // End of Day Denomination Counts
  const [denomCounts, setDenomCounts] = useState({
    500: 0,
    200: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0
  });

  const fetchDrawerStatus = async () => {
    try {
      setLoading(true);
      const data = await api.getCashDrawer();
      setDrawerData(data);
    } catch (err) {
      console.warn("Failed to load cash drawer", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (cashDrawerModalOpen) {
      fetchDrawerStatus();
    }
  }, [cashDrawerModalOpen]);

  if (!cashDrawerModalOpen) return null;

  const countedCash = DENOMINATIONS.reduce(
    (sum, d) => sum + (d * (Number(denomCounts[d]) || 0)), 
    0
  );
  const variance = countedCash - (drawerData.currentBalance || 0);

  const handleAddEntry = async (e) => {
    e.preventDefault();
    const amt = parseFloat(entryAmount);
    if (!amt || amt <= 0) {
      showToast("Please enter a valid amount", "warning");
      return;
    }

    try {
      await api.addCashDrawerEntry({
        type: entryType,
        category: entryCategory,
        amount: amt,
        notes: entryNotes,
        staffName: typeof currentStaff === 'string' ? currentStaff : currentStaff?.name || 'Mason Brooks'
      });
      playChime();
      showToast(`₹${amt} ${entryType === 'cash_in' ? 'added to' : 'drawn from'} register`, "success");
      setEntryAmount('');
      setEntryNotes('');
      setActiveTab('summary');
      fetchDrawerStatus();
    } catch (err) {
      showToast(err.message || "Failed to record cash transaction", "error");
    }
  };

  const handleReconcile = async () => {
    try {
      await api.reconcileCashDrawer(
        denomCounts,
        typeof currentStaff === 'string' ? currentStaff : currentStaff?.name || 'Mason Brooks'
      );
      playChime();
      showToast("Shift cash audit reconciled & logged!", "success");
      fetchDrawerStatus();
      setActiveTab('summary');
    } catch (err) {
      showToast(err.message || "Reconciliation failed", "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-glow-emerald/20">
              <Banknote className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Cash Register &amp; Drawer Cockpit
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Shift Active
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Petty cash, in/out float logs, and physical denomination reconciliation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                playClick();
                fetchDrawerStatus();
              }}
              className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                playClick();
                setCashDrawerModalOpen(false);
              }}
              className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 py-3 bg-[#101420] border-b border-[#23293D] flex items-center gap-2.5 flex-shrink-0">
          <button
            onClick={() => {
              playClick();
              setActiveTab('summary');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'summary'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'bg-[#141824] text-slate-300 hover:text-white hover:bg-[#1B2132] border border-[#23293D]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Balance &amp; Logs</span>
          </button>
          <button
            onClick={() => {
              playClick();
              setActiveTab('entry');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'entry'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'bg-[#141824] text-slate-300 hover:text-white hover:bg-[#1B2132] border border-[#23293D]'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Record Cash In / Out</span>
          </button>
          <button
            onClick={() => {
              playClick();
              setActiveTab('reconcile');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'reconcile'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'bg-[#141824] text-slate-300 hover:text-white hover:bg-[#1B2132] border border-[#23293D]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>EOD Note Calculator</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 -webkit-overflow-scrolling-touch bg-[#0F131D]">
          {/* TAB 1: SUMMARY & TRANSACTIONS */}
          {activeTab === 'summary' && (
            <div className="space-y-5">
              {/* Top Bento Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl flex flex-col justify-between">
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Drawer Balance</span>
                  <div className="font-mono font-black text-2xl text-emerald-400 mt-2">
                    ₹{Number(drawerData.currentBalance || 0).toLocaleString('en-IN')}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Expected physical cash</span>
                </div>

                <div className="p-4 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Total Cash In</span>
                    <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="font-mono font-black text-xl text-white mt-2">
                    +₹{Number(drawerData.totalIn || 0).toLocaleString('en-IN')}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Sales + Added float</span>
                </div>

                <div className="p-4 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Total Cash Out</span>
                    <ArrowUpRight className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="font-mono font-black text-xl text-rose-400 mt-2">
                    -₹{Number(drawerData.totalOut || 0).toLocaleString('en-IN')}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Expenses &amp; Cash drops</span>
                </div>
              </div>

              {/* Transactions Log */}
              <div className="bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#23293D] flex items-center justify-between bg-[#101420]">
                  <h4 className="font-black text-xs uppercase tracking-wider text-slate-300">
                    Shift Cash Movements
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {drawerData.entries?.length || 0} entries today
                  </span>
                </div>

                <div className="divide-y divide-[#23293D]/60 max-h-72 overflow-y-auto">
                  {(!drawerData.entries || drawerData.entries.length === 0) ? (
                    <div className="p-8 text-center text-slate-500 text-xs">
                      No drawer transactions recorded yet.
                    </div>
                  ) : (
                    drawerData.entries.map((entry) => (
                      <div key={entry.id} className="p-3.5 px-5 flex items-center justify-between hover:bg-[#181E2E] transition text-xs">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            entry.type === 'cash_in' 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {entry.type === 'cash_in' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="font-bold text-white capitalize">
                              {entry.category.replace('_', ' ')}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {entry.staff_name || 'Mason Brooks'} • {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {entry.notes && ` • "${entry.notes}"`}
                            </div>
                          </div>
                        </div>

                        <div className={`font-mono font-black text-xs ${
                          entry.type === 'cash_in' ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {entry.type === 'cash_in' ? '+' : '-'}₹{Number(entry.amount).toFixed(2)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RECORD CASH IN / OUT FORM */}
          {activeTab === 'entry' && (
            <form onSubmit={handleAddEntry} className="max-w-lg mx-auto bg-[#141824] p-6 rounded-3xl border border-[#23293D] shadow-xl space-y-4">
              <h4 className="font-black text-base text-white text-center">
                Log Cash Movement
              </h4>

              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#0F131D] rounded-2xl border border-[#23293D]">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setEntryType('cash_in');
                  }}
                  className={`py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    entryType === 'cash_in'
                      ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  + Cash In (Float / Deposit)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setEntryType('cash_out');
                  }}
                  className={`py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    entryType === 'cash_out'
                      ? 'bg-rose-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  - Cash Out (Expense / Drop)
                </button>
              </div>

              {/* Category */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Reason / Category
                </label>
                <select
                  value={entryCategory}
                  onChange={(e) => setEntryCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] text-xs font-bold text-white focus:outline-none focus:border-emerald-500/50 [color-scheme:dark]"
                >
                  {entryType === 'cash_out' ? (
                    <>
                      <option value="petty_cash">Petty Cash / Grocery Expense</option>
                      <option value="vendor_payout">Vendor / Supplier Payment</option>
                      <option value="cash_drop">Mid-day Cash Drop to Safe</option>
                      <option value="refund">Customer Cash Refund</option>
                      <option value="staff_advance">Staff Advance</option>
                    </>
                  ) : (
                    <>
                      <option value="opening_float">Shift Opening Float</option>
                      <option value="owner_deposit">Owner Cash Infusion</option>
                      <option value="cash_return">Petty Cash Balance Returned</option>
                    </>
                  )}
                </select>
              </div>

              {/* Amount */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] font-mono text-base font-black text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
                  required
                />
              </div>

              {/* Notes */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Notes / Receipt Remark
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bought 2kg Fresh Paneer & Milk"
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] text-xs text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
                />
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-2xl font-black text-xs text-white shadow-xl transition active:scale-95 cursor-pointer ${
                  entryType === 'cash_in' 
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shadow-glow-emerald' 
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                Save Cash {entryType === 'cash_in' ? 'Deposit' : 'Expense'}
              </button>
            </form>
          )}

          {/* TAB 3: EOD PHYSICAL DENOMINATION CALCULATOR */}
          {activeTab === 'reconcile' && (
            <div className="space-y-4">
              <div className="p-5 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl">
                <h4 className="font-black text-base text-white mb-1 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-emerald-400" />
                  <span>Physical Cash Audit &amp; Denomination Calculator</span>
                </h4>
                <p className="text-xs text-slate-400">
                  Count your actual cash in the physical drawer and enter note counts below.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                  {DENOMINATIONS.map((denom) => (
                    <div key={denom} className="p-3.5 rounded-2xl bg-[#0F131D] border border-[#23293D] flex items-center justify-between">
                      <div className="font-mono font-black text-sm text-slate-200">
                        ₹{denom} ×
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={denomCounts[denom] || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 0;
                          setDenomCounts(prev => ({ ...prev, [denom]: val }));
                        }}
                        placeholder="0"
                        className="w-20 px-2 py-1 bg-[#181E2E] border border-[#2D364D] rounded-xl text-center font-mono font-black text-sm text-emerald-400 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  ))}
                </div>

                {/* Audit Comparison Strip */}
                <div className="mt-5 p-4 rounded-2xl bg-[#0F131D] border border-[#23293D] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-semibold">Counted Physical Cash</span>
                    <span className="font-mono text-xl font-black text-white">
                      ₹{countedCash.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 block font-semibold">System Expected</span>
                    <span className="font-mono text-xl font-black text-slate-300">
                      ₹{Number(drawerData.currentBalance || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 block font-semibold">Variance / Discrepancy</span>
                    <span className={`font-mono text-xl font-black ${
                      variance === 0 ? 'text-emerald-400' : variance > 0 ? 'text-cyan-400' : 'text-rose-400'
                    }`}>
                      {variance === 0 ? '₹0 (Exact Match)' : (variance > 0 ? `+₹${variance} (Surplus)` : `-₹${Math.abs(variance)} (Short)`)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReconcile}
                  className="w-full mt-5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-black text-xs shadow-glow-emerald transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
                  <span>Reconcile Shift &amp; Close Register</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#23293D] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>Active Cashier: <strong className="text-white">{typeof currentStaff === 'string' ? currentStaff : currentStaff?.name || 'Mason Brooks'}</strong></span>
          <button
            onClick={() => {
              playClick();
              setCashDrawerModalOpen(false);
            }}
            className="px-5 py-2 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white font-bold text-xs transition border border-[#2D364D] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
