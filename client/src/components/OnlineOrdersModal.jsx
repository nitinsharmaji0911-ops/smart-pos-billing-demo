import React, { useState } from 'react';
import { 
  X, Bike, Check, Clock, AlertCircle, 
  RefreshCw, ChefHat, CheckCircle2, ChevronRight 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

const MOCK_ONLINE_ORDERS = [
  {
    id: "ZOM-8492",
    platform: "Zomato",
    customer: "Amit Verma",
    phone: "+91 98765 12345",
    riderName: "Suresh (Hero Splendor)",
    status: "new", // 'new' | 'preparing' | 'ready' | 'picked_up'
    prepTimeMins: 15,
    createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    items: [
      { name: "Cheese Corn Sandwich", qty: 2, price: 70 },
      { name: "Crispy Veg Burger", qty: 1, price: 80 }
    ],
    total: 220
  },
  {
    id: "SWG-3901",
    platform: "Swiggy",
    customer: "Ananya Iyer",
    phone: "+91 98111 22334",
    riderName: "Rider arriving in 4m",
    status: "preparing",
    prepTimeMins: 10,
    createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    items: [
      { name: "Margherita Pizza", qty: 1, price: 150 },
      { name: "Peri Peri French Fries", qty: 1, price: 90 },
      { name: "Cold Coffee with Ice Cream", qty: 1, price: 90 }
    ],
    total: 330
  },
  {
    id: "ZOM-8488",
    platform: "Zomato",
    customer: "Vikram Mehta",
    phone: "+91 97777 88899",
    riderName: "Manoj K. (Arrived at outlet)",
    status: "ready",
    prepTimeMins: 0,
    createdAt: new Date(Date.now() - 19 * 60 * 1000).toISOString(),
    items: [
      { name: "Fried Paneer Momos", qty: 2, price: 110 }
    ],
    total: 220
  }
];

export default function OnlineOrdersModal() {
  const { 
    onlineOrdersModalOpen, setOnlineOrdersModalOpen, 
    showToast 
  } = usePos();

  const [orders, setOrders] = useState(MOCK_ONLINE_ORDERS);

  if (!onlineOrdersModalOpen) return null;

  const handleUpdateStatus = (orderId, newStatus) => {
    playChime();
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status: newStatus } : ord))
    );
    showToast(`Order ${orderId} marked as ${newStatus}!`, "success");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-glow-amber/20">
              <Bike className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Online Aggregator Hub (Swiggy &amp; Zomato)
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Live Feed
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Consolidated auto-accept, KOT dispatch, and delivery rider pickup tracking
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClick();
              setOnlineOrdersModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Orders Feed */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 bg-[#0F131D]">
          {orders.map((order) => {
            const isZomato = order.platform === 'Zomato';

            return (
              <div 
                key={order.id}
                className="bg-[#141824] rounded-3xl border border-[#23293D] p-5 shadow-xl hover:border-[#384360] transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                {/* Left: Platform & Items */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full text-white shadow-sm ${
                      isZomato ? 'bg-[#E23744]' : 'bg-[#FC8019]'
                    }`}>
                      {order.platform}
                    </span>
                    <span className="font-mono text-xs font-black text-white">
                      #{order.id}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      • {order.customer}
                    </span>
                  </div>

                  {/* Items summary */}
                  <div className="text-xs text-slate-200 font-bold mt-1">
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400 font-medium mt-2.5">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span>Rider: <strong className="text-slate-200 font-semibold">{order.riderName}</strong></span>
                  </div>
                </div>

                {/* Right: Total & Status Button */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 shrink-0">
                  <div className="font-mono font-black text-lg text-emerald-400">
                    ₹{order.total}
                  </div>

                  <div className="flex items-center gap-2">
                    {order.status === 'new' && (
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'preparing')}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-glow-emerald transition active:scale-95 cursor-pointer"
                      >
                        Accept &amp; Send KOT
                      </button>
                    )}

                    {order.status === 'preparing' && (
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'ready')}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-glow-amber transition active:scale-95 cursor-pointer"
                      >
                        Mark Ready for Rider
                      </button>
                    )}

                    {order.status === 'ready' && (
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'picked_up')}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black shadow-glow-blue transition active:scale-95 cursor-pointer"
                      >
                        Rider Picked Up
                      </button>
                    )}

                    {order.status === 'picked_up' && (
                      <span className="text-xs font-bold text-slate-400 bg-[#1B2132] border border-[#2D364D] px-3.5 py-1.5 rounded-xl">
                        Dispatched
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#23293D] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>Auto-accept is enabled for Swiggy &amp; Zomato webhook events.</span>
          <button
            onClick={() => {
              playClick();
              setOnlineOrdersModalOpen(false);
            }}
            className="px-5 py-2 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white font-bold transition border border-[#2D364D] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
