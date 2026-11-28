import React, { useState, useEffect } from 'react';
import { 
  X, Tag, Percent, Sparkles, CheckCircle2, 
  Trash2, ArrowRight, ShieldCheck, Gift 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { playClick, playChime } from '../services/soundService';

export default function CouponsModal() {
  const { 
    couponsModalOpen, setCouponsModalOpen, 
    cartSubtotal, appliedCoupon, applyCouponCode, removeCoupon, 
    discountAmount, setDiscountAmount, showToast 
  } = usePos();

  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [customCode, setCustomCode] = useState('');
  const [customDiscountType, setCustomDiscountType] = useState('flat'); // 'percent' | 'flat'
  const [customDiscountValue, setCustomDiscountValue] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (couponsModalOpen) {
      setLoading(true);
      api.getCoupons()
        .then((data) => {
          if (data && data.length > 0) setAvailableCoupons(data);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [couponsModalOpen]);

  if (!couponsModalOpen) return null;

  const handleApplyPreset = async (code) => {
    playClick();
    const ok = await applyCouponCode(code);
    if (ok) {
      playChime();
      setCouponsModalOpen(false);
    }
  };

  const handleApplyCustomCode = async (e) => {
    e.preventDefault();
    if (!customCode.trim()) return;
    playClick();
    const ok = await applyCouponCode(customCode.trim().toUpperCase());
    if (ok) {
      playChime();
      setCouponsModalOpen(false);
    }
  };

  const handleApplyManualDiscount = (e) => {
    e.preventDefault();
    const val = parseFloat(customDiscountValue);
    if (!val || val <= 0) {
      showToast("Enter a valid discount number", "warning");
      return;
    }

    playChime();
    if (customDiscountType === 'percent') {
      const calc = (cartSubtotal * val) / 100;
      setDiscountAmount(calc);
      showToast(`Applied ${val}% discount (₹${calc.toFixed(0)})`, "success");
    } else {
      setDiscountAmount(val);
      showToast(`Applied flat ₹${val} discount`, "success");
    }
    setCouponsModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-glow-amber/20">
              <Gift className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Offers &amp; Promo Codes
                </h3>
                <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Savings Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Current Bill Subtotal: <strong className="text-emerald-400 font-mono">₹{cartSubtotal.toFixed(0)}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClick();
              setCouponsModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 -webkit-overflow-scrolling-touch bg-[#0F131D]">
          {/* Active Applied Coupon Strip */}
          {(appliedCoupon || discountAmount > 0) && (
            <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 shadow-glow-emerald/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black">
                  <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <div className="text-xs font-black text-white flex items-center gap-2">
                    <span>{appliedCoupon ? `Code: ${appliedCoupon.code}` : "Manual Discount"}</span>
                    <span className="text-[10px] bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full font-black">
                      {appliedCoupon ? (appliedCoupon.discount_type === 'percentage' ? `${appliedCoupon.discount_value}% OFF` : `₹${appliedCoupon.discount_value} OFF`) : `₹${discountAmount} OFF`}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-400 font-medium">
                    Applied on active bill
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  playClick();
                  removeCoupon();
                  setDiscountAmount(0);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#141824] hover:bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          )}

          {/* Quick Enter Code Box */}
          <form onSubmit={handleApplyCustomCode} className="p-3.5 bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl flex items-center gap-2">
            <Tag className="w-4 h-4 text-slate-400 ml-2" />
            <input
              type="text"
              placeholder="ENTER PROMO CODE (e.g. FLAT50)..."
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
              className="flex-1 bg-transparent text-xs font-black text-white placeholder:text-slate-500 focus:outline-none uppercase tracking-wider font-mono"
            />
            <button
              type="submit"
              disabled={!customCode.trim()}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#1B2132] text-slate-950 disabled:text-slate-500 rounded-2xl font-black text-xs transition active:scale-95 cursor-pointer shadow-glow-emerald disabled:shadow-none"
            >
              Apply Code
            </button>
          </form>

          {/* Presets Grid */}
          <div>
            <h4 className="font-black text-xs uppercase tracking-wider text-slate-400 mb-3 px-1">
              Active Restaurant Offers
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {availableCoupons.map((coupon) => {
                const isApplicable = cartSubtotal >= (coupon.min_order_value || 0);
                const isCurrent = appliedCoupon?.code === coupon.code;

                return (
                  <div
                    key={coupon.id}
                    className={`p-4 rounded-3xl border transition flex flex-col justify-between ${
                      isCurrent 
                        ? 'border-emerald-500 bg-emerald-500/10 shadow-glow-emerald/10' 
                        : isApplicable 
                          ? 'border-[#23293D] bg-[#141824] hover:border-[#384360] shadow-xl' 
                          : 'border-[#1E2538] bg-[#101420] opacity-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-black text-sm tracking-wide text-white bg-[#0F131D] px-2.5 py-1 rounded-xl border border-[#23293D]">
                          {coupon.code}
                        </span>
                        <span className="text-[11px] font-black text-emerald-400">
                          {coupon.discount_type === 'percentage' ? `${coupon.discount_value}% OFF` : `₹${coupon.discount_value} FLAT`}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 mt-2 font-medium">
                        {coupon.description || `Save on orders above ₹${coupon.min_order_value}`}
                      </p>

                      <div className="text-[10px] text-slate-400 font-semibold mt-1">
                        Min Order: ₹{coupon.min_order_value || 0}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#23293D]/60 flex items-center justify-between">
                      <span className={`text-[10px] font-bold ${isApplicable ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {isApplicable ? "✓ Eligible for this bill" : `Add ₹${Math.max(0, (coupon.min_order_value || 0) - cartSubtotal)} more`}
                      </span>

                      <button
                        onClick={() => handleApplyPreset(coupon.code)}
                        disabled={!isApplicable || isCurrent}
                        className={`px-3.5 py-1.5 rounded-xl font-black text-xs transition active:scale-95 ${
                          isCurrent
                            ? 'bg-emerald-500 text-slate-950 cursor-default shadow-glow-emerald'
                            : isApplicable
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer shadow-glow-emerald'
                              : 'bg-[#1B2132] text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isCurrent ? "Applied" : "Apply"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cashier Discretionary Custom Discount */}
          <div className="p-5 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl">
            <h4 className="font-black text-xs uppercase tracking-wider text-slate-300 mb-1.5">
              Manager / Cashier Manual Discount
            </h4>
            <p className="text-xs text-slate-400 mb-3">
              Apply round-off or special courtesy discount directly.
            </p>

            <form onSubmit={handleApplyManualDiscount} className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex bg-[#0F131D] p-1 rounded-2xl border border-[#23293D] w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setCustomDiscountType('flat');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    customDiscountType === 'flat' ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald' : 'text-slate-400'
                  }`}
                >
                  Flat ₹
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setCustomDiscountType('percent');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    customDiscountType === 'percent' ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald' : 'text-slate-400'
                  }`}
                >
                  Percent %
                </button>
              </div>

              <input
                type="number"
                min="1"
                placeholder={customDiscountType === 'flat' ? "e.g. 50" : "e.g. 10%"}
                value={customDiscountValue}
                onChange={(e) => setCustomDiscountValue(e.target.value)}
                className="w-full sm:w-36 px-3.5 py-2.5 bg-[#0F131D] border border-[#23293D] rounded-2xl text-xs font-black text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
              />

              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-2xl shadow-glow-emerald transition active:scale-95 cursor-pointer"
              >
                Apply Custom Discount
              </button>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#23293D] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>Tip: Coupons automatically validate against minimum order value.</span>
          <button
            onClick={() => {
              playClick();
              setCouponsModalOpen(false);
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
