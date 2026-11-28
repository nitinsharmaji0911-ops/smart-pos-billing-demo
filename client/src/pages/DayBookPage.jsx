import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart2, Calendar, TrendingUp, Receipt, 
  Utensils, Banknote, Smartphone, RefreshCw, FileText, Download, Award, ArrowUpRight 
} from 'lucide-react';
import { api, downloadTallyXml } from '../services/api';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

export default function DayBookPage() {
  const { config, showToast } = usePos();
  const [period, setPeriod] = useState('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchSummaryData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (period === 'custom') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      } else {
        params.period = period;
      }
      const data = await api.getSummary(params);
      setSummary(data);
    } catch (err) {
      console.error("Summary error:", err);
    } finally {
      setLoading(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    fetchSummaryData();
  }, [fetchSummaryData]);

  const handleApplyCustom = (e) => {
    e.preventDefault();
    playClick();
    setPeriod('custom');
    fetchSummaryData();
  };

  const handleExportTally = () => {
    playChime();
    if (!summary?.orders || summary.orders.length === 0) {
      showToast("No orders available in this period to export", "info");
      return;
    }
    const bDate = summary.businessDate || new Date().toISOString().split('T')[0];
    const filename = `ice_and_fire_tally_${period}_${bDate}.xml`;
    downloadTallyXml(summary.orders, config, filename);
    showToast(`✅ Exported ${summary.orders.length} vouchers to Tally XML! Press Alt+O in Tally Prime to sync.`, "success", 6000);
  };

  const revenue = summary?.totalRevenue || 0;
  const ordersCount = summary?.totalOrders || 0;
  const payments = summary?.payments || {};
  const topItems = summary?.topItems || [];
  const avgOrderValue = ordersCount > 0 ? (revenue / ordersCount) : 0;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 pb-28 md:pb-12 space-y-6 -webkit-overflow-scrolling-touch bg-[#0A0C10] text-slate-100 select-none">
      {/* Page Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#23293D] pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-glow-emerald/20">
              <BarChart2 className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Day Book &amp; Financial Analytics
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  🌙 2:00 AM Closing
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Live restaurant revenue, payment method breakdowns, and 1-click Tally Prime sync
              </p>
            </div>
          </div>
        </div>

        {/* Date Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Filter Segments */}
          <div className="flex bg-[#141824] p-1 rounded-2xl border border-[#23293D] text-xs font-bold">
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'week', label: '7 Days' },
              { id: 'month', label: 'Month' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  playClick();
                  setPeriod(p.id);
                  setStartDate('');
                  setEndDate('');
                }}
                className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer ${
                  period === p.id
                    ? 'bg-emerald-500 text-slate-950 font-black shadow-glow-emerald'
                    : 'text-slate-400 hover:text-white hover:bg-[#1B2132]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Date Picker */}
          <form onSubmit={handleApplyCustom} className="flex items-center gap-2 bg-[#141824] px-3 py-1.5 rounded-2xl border border-[#23293D] text-xs text-slate-200 shadow-md">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent py-0.5 text-slate-200 text-xs focus:outline-none [color-scheme:dark]"
            />
            <span className="text-slate-500 text-xs font-mono">→</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent py-0.5 text-slate-200 text-xs focus:outline-none [color-scheme:dark]"
            />
            <button
              type="submit"
              className="px-2.5 py-0.5 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 font-bold rounded-lg text-[11px] transition active:scale-95 border border-[#2D364D] cursor-pointer"
            >
              Apply
            </button>
          </form>

          <button
            onClick={() => {
              playClick();
              fetchSummaryData();
            }}
            title="Refresh statistics"
            className="w-10 h-10 rounded-2xl bg-[#141824] border border-[#23293D] hover:border-emerald-500/50 hover:bg-[#1B2132] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-lg"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* 1-Click Tally Prime XML Export */}
          <button
            onClick={handleExportTally}
            disabled={!summary?.orders || summary.orders.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-glow-emerald transition active:scale-95 disabled:opacity-40 cursor-pointer"
            title="Export current period vouchers directly to Tally Prime XML"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>Export Tally Prime</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-[#141824] p-5 sm:p-6 rounded-3xl border border-[#23293D] shadow-xl flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/40 transition">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Gross Sales</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl sm:text-3xl text-emerald-400 tracking-tight">
            ₹{Number(revenue).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#23293D]/60 text-xs text-slate-400">
            <span>AOV: ₹{avgOrderValue.toFixed(0)}</span>
            <span className="text-emerald-400 text-[11px] font-bold flex items-center">
              Live Net <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>

        {/* Total Bills */}
        <div className="bg-[#141824] p-5 sm:p-6 rounded-3xl border border-[#23293D] shadow-xl flex flex-col justify-between hover:border-[#384360] transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Total Bills</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
              <Receipt className="w-4 h-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl sm:text-3xl text-white">
            {ordersCount}
          </div>
          <div className="text-xs text-slate-400 mt-2 pt-2 border-t border-[#23293D]/60">
            Completed invoices
          </div>
        </div>

        {/* Cash in Drawer */}
        <div className="bg-[#141824] p-5 sm:p-6 rounded-3xl border border-[#23293D] shadow-xl flex flex-col justify-between hover:border-[#384360] transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Cash Register</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
              <Banknote className="w-4 h-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl sm:text-3xl text-amber-300">
            ₹{Number(payments.cash ?? summary?.cashTotal ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-400 mt-2 pt-2 border-t border-[#23293D]/60">
            Physical cash in drawer
          </div>
        </div>

        {/* UPI / Online */}
        <div className="bg-[#141824] p-5 sm:p-6 rounded-3xl border border-[#23293D] shadow-xl flex flex-col justify-between hover:border-[#384360] transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">UPI / QR Digital</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center">
              <Smartphone className="w-4 h-4 stroke-[2.5]" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl sm:text-3xl text-cyan-300">
            ₹{Number(payments.upi ?? summary?.upiTotal ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-400 mt-2 pt-2 border-t border-[#23293D]/60">
            Instant bank settlements
          </div>
        </div>
      </div>

      {/* Top Ordered Dishes */}
      <div className="bg-[#141824] p-6 rounded-3xl border border-[#23293D] shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#23293D] mb-4">
          <h3 className="font-black text-base text-white flex items-center gap-2.5">
            <Utensils className="w-5 h-5 text-emerald-400" />
            <span>Top Performing Menu Items</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono font-bold bg-[#1B2132] px-3 py-1 rounded-xl border border-[#283248]">
            {topItems.length} catalog dishes sold
          </span>
        </div>

        {topItems.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs font-medium">
            No sales recorded for this period yet. Punch orders to generate live dish velocity data.
          </div>
        ) : (
          <div className="divide-y divide-[#23293D]/60">
            {topItems.map((item, idx) => {
              const rankColor = 
                idx === 0 ? 'bg-amber-500 text-slate-950 font-black' :
                idx === 1 ? 'bg-slate-300 text-slate-950 font-black' :
                idx === 2 ? 'bg-amber-700 text-amber-100 font-black' :
                'bg-[#1E2538] text-slate-400 font-bold';

              return (
                <div key={idx} className="py-3.5 flex items-center justify-between gap-3 hover:bg-[#181E2E] px-3 rounded-2xl transition">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono text-xs shrink-0 ${rankColor}`}>
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-sm text-slate-100 truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-6 shrink-0">
                    <span className="text-xs text-slate-400 font-mono font-semibold bg-[#1A2030] px-2.5 py-1 rounded-lg border border-[#23293D]">
                      {item.qty} units
                    </span>
                    <span className="font-mono font-black text-sm text-emerald-400 w-24 text-right">
                      ₹{Number(item.revenue || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
