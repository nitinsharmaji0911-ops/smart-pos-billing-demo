import React, { useState, useMemo } from 'react';
import { CookingPot, Check, Clock, RefreshCw, ChefHat, Bell, Utensils, AlertTriangle, CheckCheck, Flame } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { playClick, playChime } from '../services/soundService';

export default function KitchenPage() {
  const { 
    kitchenItems = [], 
    tables = [], 
    showToast,
    refreshAllData 
  } = usePos();

  const [filterStatus, setFilterStatus] = useState('all');
  const [activeItemStatuses, setActiveItemStatuses] = useState({});

  // Merge backend kitchenItems with local active table KOT orders
  const allKitchenOrders = useMemo(() => {
    const list = [];

    // 1. From Occupied Tables (Live KOTs)
    tables.forEach((t) => {
      if (t.status === 'occupied' && t.activeOrder && t.activeOrder.items) {
        list.push({
          orderId: `TBL-${t.id}`,
          orderType: `Dine-In (${t.name})`,
          customerName: t.activeOrder.guestName || "Guest",
          createdAt: t.activeOrder.startedAt || new Date().toISOString(),
          items: t.activeOrder.items.map((item, idx) => ({
            id: `item-${t.id}-${idx}`,
            product_name: item.name,
            quantity: item.qty,
            item_status: activeItemStatuses[`item-${t.id}-${idx}`] || 'preparing'
          }))
        });
      }
    });

    // 2. From Server kitchenItems (if any)
    const serverMap = {};
    (kitchenItems || []).forEach((item) => {
      if (!serverMap[item.order_id]) {
        serverMap[item.order_id] = {
          orderId: item.order_id,
          orderType: item.order_type || 'takeaway',
          customerName: item.customer_name || 'Guest',
          createdAt: item.created_at || new Date().toISOString(),
          items: []
        };
      }
      serverMap[item.order_id].items.push({
        ...item,
        item_status: activeItemStatuses[item.id] || item.kitchen_status || 'preparing'
      });
    });

    return [...list, ...Object.values(serverMap)];
  }, [tables, kitchenItems, activeItemStatuses]);

  const filteredOrders = allKitchenOrders.filter((ord) => {
    if (filterStatus === 'all') return true;
    return ord.items.some((i) => i.item_status === filterStatus);
  });

  const handleUpdateStatus = async (orderId, itemId, currentStatus) => {
    let nextStatus = 'preparing';
    if (currentStatus === 'preparing') {
      nextStatus = 'completed';
      playChime();
    } else if (currentStatus === 'completed') {
      nextStatus = 'pending';
      playClick();
    } else {
      playClick();
    }

    setActiveItemStatuses((prev) => ({
      ...prev,
      [itemId]: nextStatus
    }));

    showToast(`Dish marked as ${nextStatus}!`, "success", 1200);

    // Call server API if this is a numeric order ID
    if (!String(orderId).startsWith('TBL-')) {
      try {
        await api.updateKitchenStatus(orderId, itemId, nextStatus);
      } catch (err) {
        console.warn("Status update note:", err);
      }
    }
  };

  const handleBumpAll = async (ord) => {
    playChime();
    const newStatuses = { ...activeItemStatuses };
    ord.items.forEach((item) => {
      newStatuses[item.id] = 'completed';
      if (!String(ord.orderId).startsWith('TBL-')) {
        api.updateKitchenStatus(ord.orderId, item.id, 'completed').catch(() => {});
      }
    });
    setActiveItemStatuses(newStatuses);
    showToast(`All dishes for KOT #${ord.orderId} marked Ready!`, "success");
  };

  const getUrgencyColor = (createdAt) => {
    const diffMins = Math.round((Date.now() - new Date(createdAt).getTime()) / 60000);
    if (diffMins > 20) return 'text-rose-400 bg-rose-500/10 border-rose-500/30 animate-pulse';
    if (diffMins > 10) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 pb-28 md:pb-12 space-y-6 -webkit-overflow-scrolling-touch bg-[#0A0C10] text-slate-100 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23293D] pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-glow-amber/20">
              <CookingPot className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Kitchen Display System
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-400" />
                  Live KDS
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Paperless line cook queue with dish bump timers &amp; audio alerts
              </p>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-3">
          <div className="flex bg-[#141824] p-1 rounded-2xl border border-[#23293D] text-xs font-bold">
            {[
              { id: 'all', label: 'All Orders' },
              { id: 'preparing', label: 'Cooking 🔥' },
              { id: 'completed', label: 'Ready 🍽️' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  playClick();
                  setFilterStatus(f.id);
                }}
                className={`px-3.5 py-1.5 rounded-xl transition whitespace-nowrap cursor-pointer ${
                  filterStatus === f.id
                    ? 'bg-emerald-500 text-slate-950 font-black shadow-glow-emerald'
                    : 'text-slate-400 hover:text-white hover:bg-[#1B2132]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              playClick();
              refreshAllData();
              showToast("KDS Queue Refreshed", "info", 1000);
            }}
            title="Refresh KOTs"
            className="w-10 h-10 rounded-2xl bg-[#141824] border border-[#23293D] hover:border-emerald-500/50 hover:bg-[#1B2132] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-lg"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <div className="h-96 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 rounded-3xl bg-[#141824] border border-[#23293D] flex items-center justify-center mb-4 shadow-xl">
            <ChefHat className="w-10 h-10 text-slate-500" />
          </div>
          <p className="text-lg font-black text-white">Kitchen Queue is Clear!</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            All tickets completed. New orders punched from the billing terminal appear here instantaneously.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredOrders.map((ord) => {
            const timeAgo = new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const allDone = ord.items.every((i) => i.item_status === 'completed');
            const urgencyClass = getUrgencyColor(ord.createdAt);

            return (
              <div
                key={ord.orderId}
                className={`bg-[#141824] rounded-3xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-xl ${
                  allDone 
                    ? 'border-emerald-500/40 opacity-70' 
                    : 'border-[#23293D] hover:border-[#384360]'
                }`}
              >
                {/* Ticket Top */}
                <div className="p-4 border-b border-[#23293D] flex items-center justify-between bg-[#101420]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-white text-sm">
                      KOT #{ord.orderId}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                      {ord.orderType}
                    </span>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${urgencyClass}`}>
                    <Clock className="w-3 h-3" />
                    <span>{timeAgo}</span>
                  </span>
                </div>

                {/* Items Checklist */}
                <div className="p-4 space-y-2.5 flex-1 bg-[#141824]">
                  <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center justify-between border-b border-[#23293D]/60 pb-2">
                    <span>Guest: <strong className="text-slate-200">{ord.customerName}</strong></span>
                    <span className="text-[11px] font-mono text-slate-500">{ord.items.length} items</span>
                  </div>

                  {ord.items.map((item) => {
                    const isDone = item.item_status === 'completed';
                    const isCooking = item.item_status === 'preparing';

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleUpdateStatus(ord.orderId, item.id, item.item_status)}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 cursor-pointer transition select-none active:scale-[0.98] ${
                          isDone
                            ? 'bg-[#101420] border-[#1E2538] text-slate-500 opacity-60'
                            : isCooking
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200 shadow-glow-amber/10'
                            : 'bg-[#181D2D] border-[#23293D] hover:bg-[#1E2437] text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                            isDone ? 'bg-emerald-500 text-slate-950' :
                            isCooking ? 'bg-amber-400 text-slate-950 font-black' : 'bg-[#23293D] text-slate-200'
                          }`}>
                            {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : item.quantity}
                          </span>
                          <span className={`text-xs font-bold truncate ${isDone ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                            {item.product_name}
                          </span>
                        </div>

                        <span className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border shrink-0 ${
                          isDone ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          isCooking ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-[#1E2538] text-slate-400 border-[#2D364D]'
                        }`}>
                          {item.item_status}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Ticket Footer / Bump Action */}
                <div className="p-3 bg-[#101420] border-t border-[#23293D] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 font-medium truncate">
                    {allDone ? 'All items ready' : 'Tap dish to advance'}
                  </span>
                  {!allDone && (
                    <button
                      onClick={() => handleBumpAll(ord)}
                      className="px-3 py-1 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 text-[11px] font-black transition flex items-center gap-1 active:scale-95"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Bump All
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
