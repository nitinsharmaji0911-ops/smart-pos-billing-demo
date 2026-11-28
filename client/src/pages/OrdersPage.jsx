import React, { useState, useEffect, useCallback } from 'react';
import { 
  Receipt, Search, Calendar, MessageSquare, 
  Printer, RefreshCw, AlertCircle, X, ShieldAlert 
} from 'lucide-react';
import { api } from '../services/api';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

const CANCEL_REASONS = [
  "Customer changed mind",
  "Wrong items entered",
  "Accidental duplicate bill",
  "Payment failed / declined",
  "Food complaint / return",
  "Other reason"
];

export default function OrdersPage() {
  const { openReceipt, showToast, refreshAllData } = usePos();
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  // Cancellation Modal State
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('Customer changed mind');
  const [customReason, setCustomReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const data = await api.getOrders(params);
      setOrders(data);
    } catch (err) {
      console.error("Orders error:", err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openCancelModal = (order) => {
    playClick();
    setCancelModalOrder(order);
    setCancelReason('Customer changed mind');
    setCustomReason('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelModalOrder) return;
    const finalReason = cancelReason === 'Other reason' 
      ? (customReason.trim() || 'Other reason')
      : cancelReason;

    setCancelling(true);
    try {
      await api.cancelOrder(cancelModalOrder.id, finalReason);
      showToast(`Bill #${cancelModalOrder.id} cancelled: "${finalReason}"`, "info");
      setCancelModalOrder(null);
      await fetchOrders();
      if (typeof refreshAllData === 'function') {
        refreshAllData();
      }
    } catch (err) {
      showToast(err.message || "Failed to cancel bill", "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleWhatsAppResend = async (orderId, phone) => {
    playClick();
    let targetPhone = phone;
    if (!targetPhone) {
      const input = window.prompt("Enter customer 10-digit mobile number (or leave blank to choose contact in WhatsApp):", "");
      if (input === null) return;
      targetPhone = input.replace(/\D/g, "");
    }
    try {
      const res = await api.sendOrderWhatsApp(orderId, targetPhone);
      if (res.ok && res.method === 'cloud_api') {
        showToast("WhatsApp receipt sent via Meta Cloud API!", "success");
      } else if (res.directWaUrl) {
        const link = document.createElement('a');
        link.href = res.directWaUrl;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Opening WhatsApp...", "info");
      }
      fetchOrders();
    } catch (err) {
      showToast(err.message || "Failed to send WhatsApp", "error");
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(o.id).includes(q) ||
      (o.customer_name && o.customer_name.toLowerCase().includes(q)) ||
      (o.customer_phone && o.customer_phone.includes(q))
    );
  });

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 pb-28 md:pb-12 space-y-6 -webkit-overflow-scrolling-touch bg-[#0A0C10] text-slate-100 select-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[#23293D] pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-glow-emerald/20">
              <Receipt className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Invoices &amp; Completed Bills
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Audit trail, reprint thermal tax invoices, dispatch WhatsApp receipts &amp; handle voids
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            playClick();
            fetchOrders();
          }}
          title="Refresh orders"
          className="w-10 h-10 rounded-2xl bg-[#141824] border border-[#23293D] hover:border-emerald-500/50 hover:bg-[#1B2132] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 flex-shrink-0 cursor-pointer shadow-lg"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Search & Date Range Filters */}
      <div className="bg-[#141824] p-3 sm:p-4 rounded-3xl border border-[#23293D] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder="Search by Bill #, customer name, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-[#0F131D] border border-[#23293D] focus:border-emerald-500/50 rounded-2xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none transition shadow-inner"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 bg-[#0F131D] px-3 py-1.5 rounded-2xl border border-[#23293D] text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
          </div>
        </div>
      </div>

      {/* MOBILE VIEW: Clean Bento Cards */}
      <div className="md:hidden space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs font-medium">
            No bills found matching your filter.
          </div>
        ) : (
          filteredOrders.map((ord) => {
            const timeStr = new Date(ord.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateStr = new Date(ord.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });

            return (
              <div
                key={ord.id}
                className="bg-[#141824] p-4 rounded-3xl border border-[#23293D] shadow-xl space-y-3 text-slate-100"
              >
                {/* Card Top */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-white text-xs">
                      #{ord.id}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {ord.order_type}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      ord.status === 'paid' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {ord.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {dateStr} • {timeStr}
                  </span>
                </div>

                {/* Card Middle: Customer & Amount */}
                <div className="flex items-center justify-between border-y border-[#23293D]/60 py-2.5">
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {ord.customer_name || "Walk-in Guest"}
                    </div>
                    {ord.customer_phone ? (
                      <div className="text-[11px] text-slate-400 font-mono">
                        {ord.customer_phone}
                      </div>
                    ) : null}
                    <div className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">
                      {ord.payment_method || 'CASH'}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-black text-base text-emerald-400">
                      ₹{Number(ord.total).toFixed(2)}
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 border ${
                      ord.whatsapp_status === 'sent' 
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' 
                        : 'text-slate-500 bg-[#0F131D] border-[#23293D]'
                    }`}>
                      {ord.whatsapp_status === 'sent' ? 'WA Sent' : 'No WA'}
                    </span>
                  </div>
                </div>

                {/* If Cancelled: Show Reason */}
                {ord.status === 'cancelled' && (
                  <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-3 py-2 flex items-start gap-1.5">
                    <span className="font-black text-[10px] uppercase tracking-wide shrink-0 text-rose-400">
                      Cancelled:
                    </span>
                    <span className="break-words font-medium">{ord.cancel_reason || "Reason not specified"}</span>
                  </div>
                )}

                {/* Card Actions */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    onClick={() => {
                      playClick();
                      openReceipt(ord.id);
                    }}
                    className="flex-1 py-2.5 bg-[#1B2132] hover:bg-[#252E44] text-slate-100 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition border border-[#2D364D] cursor-pointer shadow-md"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Receipt</span>
                  </button>

                  <button
                    onClick={() => handleWhatsAppResend(ord.id, ord.customer_phone || '')}
                    className="flex-1 py-2.5 bg-[#1B2132] hover:bg-[#252E44] text-slate-100 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition border border-[#2D364D] cursor-pointer shadow-md"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                    <span>WhatsApp</span>
                  </button>

                  {ord.status === 'paid' && (
                    <button
                      onClick={() => openCancelModal(ord)}
                      className="py-2.5 px-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-2xl text-xs transition font-bold cursor-pointer border border-transparent hover:border-rose-500/20"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DESKTOP VIEW: Obsidian Bento Data Table */}
      <div className="hidden md:block bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#101420] border-b border-[#23293D] text-slate-400 font-extrabold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Bill #</th>
                <th className="px-5 py-3.5">Date &amp; Time</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-center">WhatsApp</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#23293D]/60 text-slate-200">
              {filteredOrders.map((ord) => {
                const dateStr = new Date(ord.created_at).toLocaleString('en-IN', {
                  dateStyle: 'short',
                  timeStyle: 'short'
                });

                return (
                  <tr key={ord.id} className="hover:bg-[#181E2E] transition">
                    <td className="px-5 py-3.5 font-mono font-black text-white">
                      #{ord.id}
                    </td>

                    <td className="px-5 py-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      {dateStr}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="font-bold text-white">{ord.customer_name || "Walk-in Guest"}</div>
                      {ord.customer_phone && (
                        <div className="text-[10px] text-slate-400 font-mono">{ord.customer_phone}</div>
                      )}
                    </td>

                    <td className="px-5 py-3.5 uppercase text-slate-300 font-mono text-[11px]">
                      {ord.order_type}
                    </td>

                    <td className="px-5 py-3.5 uppercase text-slate-300 font-mono text-[11px]">
                      {ord.payment_method || 'CASH'}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono font-black text-emerald-400 text-sm">
                      ₹{Number(ord.total).toFixed(2)}
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono border ${
                        ord.whatsapp_status === 'sent'
                          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                          : 'text-slate-500 bg-[#0F131D] border-[#23293D]'
                      }`}>
                        {ord.whatsapp_status === 'sent' ? 'Sent' : 'None'}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        ord.status === 'paid'
                          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                          : 'text-rose-400 bg-rose-500/10 border-rose-500/20'
                      }`}>
                        {ord.status}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleWhatsAppResend(ord.id, ord.customer_phone)}
                          className="w-8 h-8 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-emerald-400 inline-flex items-center justify-center transition cursor-pointer border border-[#2D364D]"
                          title="Share / Send WhatsApp Bill"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            playClick();
                            openReceipt(ord.id);
                          }}
                          className="w-8 h-8 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white inline-flex items-center justify-center transition cursor-pointer border border-[#2D364D]"
                          title="Print Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {ord.status === 'paid' && (
                          <button
                            onClick={() => openCancelModal(ord)}
                            className="px-3 py-1 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition cursor-pointer border border-transparent hover:border-rose-500/20"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sleek Minimalist Cancellation Reason Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-[#11141D] rounded-3xl border border-[#23293D] shadow-2xl max-w-sm w-full p-6 space-y-4 text-slate-100 shadow-glow-amber/5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">
                    Cancel Bill #{cancelModalOrder.id}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono font-medium">
                    ₹{Number(cancelModalOrder.total).toFixed(2)} • {cancelModalOrder.customer_name || 'Walk-in Guest'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCancelModalOrder(null)}
                className="w-8 h-8 rounded-full bg-[#1B2132] hover:bg-[#252E44] text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block mb-2.5">
                Why is this bill being cancelled?
              </label>
              <div className="space-y-2">
                {CANCEL_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      playClick();
                      setCancelReason(r);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs transition border flex items-center justify-between cursor-pointer ${
                      cancelReason === r
                        ? 'bg-[#181E2E] text-white font-bold border-rose-500/50 shadow-md ring-1 ring-rose-500/30'
                        : 'bg-[#141824] hover:bg-[#1B2132] text-slate-300 border-[#23293D]'
                    }`}
                  >
                    <span>{r}</span>
                    {cancelReason === r && (
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                    )}
                  </button>
                ))}
              </div>

              {cancelReason === 'Other reason' && (
                <div className="mt-3">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Enter custom cancellation reason..."
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F131D] border border-[#23293D] rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500/50 transition shadow-inner"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#23293D]">
              <button
                type="button"
                onClick={() => setCancelModalOrder(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-300 hover:text-white rounded-2xl bg-[#141824] hover:bg-[#1B2132] border border-[#23293D] transition cursor-pointer"
              >
                Keep Bill
              </button>
              <button
                type="button"
                disabled={cancelling || (cancelReason === 'Other reason' && !customReason.trim())}
                onClick={handleConfirmCancel}
                className="flex-1 py-2.5 text-xs font-black text-white rounded-2xl bg-rose-600 hover:bg-rose-500 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-md cursor-pointer"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
