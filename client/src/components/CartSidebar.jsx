import React, { useState } from 'react';
import { 
  Trash2, X, Plus, Minus, ShoppingBag, 
  ChevronRight, Smartphone, Banknote, Printer, 
  CheckCircle2, Utensils, ChefHat, MoreHorizontal, 
  CreditCard, Split, Lock, QrCode, Calculator, 
  Bike, Tag, Award, MapPin, User, ArrowRight, Zap 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { sounds } from '../services/soundService';

export default function CartSidebar() {
  const { 
    cart, updateCartQty, removeFromCart, clearCart, 
    cartSubtotal, cartGst, cartTotal, 
    orderType, setOrderType,
    paymentMethod, setPaymentMethod, 
    customerPhone, setCustomerPhone, 
    customerName, setCustomerName, 
    checkoutOrder, 
    mobileCartOpen, setMobileCartOpen,
    isModuleActive,
    tables, selectedTableId, setTableModalOpen,
    sendKotForTable, setTenderModalOpen, showToast,
    appliedCoupon, setCouponsModalOpen, removeCoupon,
    selectedCustomer, setCustomersModalOpen,
    loyaltyPointsToRedeem, redeemLoyaltyPoints, setLoyaltyPointsToRedeem,
    deliveryAddress, setDeliveryAddress,
    deliveryFee, deliveryFeeAmt,
    setSplitBillModalOpen,
    currentStaff,
    config
  } = usePos();

  const [cashTendered, setCashTendered] = useState('');
  const [showUpiQr, setShowUpiQr] = useState(false);

  const totalItemsCount = cart.reduce((acc, item) => acc + item.qty, 0);
  const selectedTable = tables.find((t) => t.id === selectedTableId);

  const tenderedNum = parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, tenderedNum - cartTotal);

  const handleHoldOrder = () => {
    if (cart.length === 0) {
      showToast("No active items to hold", "info");
      return;
    }
    sounds.playClick();
    if (orderType === 'dine-in' && selectedTableId) {
      sendKotForTable(selectedTableId);
      clearCart();
      showToast(`Bill held on Table ${selectedTable ? selectedTable.name : selectedTableId}`, "success");
    } else {
      showToast("Order held in queue", "info");
      clearCart();
    }
  };

  const handleCheckout = async () => {
    sounds.playChime();
    await checkoutOrder();
    setCashTendered('');
    setShowUpiQr(false);
  };

  // Quick cash tender helper
  const handlePresetCash = (amount) => {
    sounds.playClick();
    setPaymentMethod('cash');
    setShowUpiQr(false);
    setCashTendered(String(amount));
  };

  const upiId = config.upiId || "thespicetable@upi";
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(config.cafeName || "The Spice Table")}&am=${encodeURIComponent(Number(cartTotal).toFixed(2))}&cu=INR&tn=${encodeURIComponent("Bill Payment")}`;
  const upiQrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiPayUrl)}&bgcolor=151926&color=ffffff&margin=6`;

  const cartContent = (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#0F121A] border-l border-[#1E2333] text-white select-none">
      {/* Mobile drag handle */}
      {mobileCartOpen && (
        <div 
          className="md:hidden pt-2.5 pb-1 flex justify-center bg-[#0F121A] flex-shrink-0 cursor-pointer"
          onClick={() => setMobileCartOpen(false)}
        >
          <div className="w-10 h-1 bg-slate-700 rounded-full" />
        </div>
      )}

      {/* Top Header Card */}
      <div className="p-3.5 sm:p-4 border-b border-[#1E2333] bg-[#0F121A] flex-shrink-0 space-y-2.5">
        {/* Order Type Tabs: Dine-In, Takeaway, Delivery */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#141824] rounded-xl border border-[#23293D]">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setOrderType('dine-in');
            }}
            className={`py-1.5 rounded-lg text-xs font-black transition flex items-center justify-center gap-1.5 ${
              orderType === 'dine-in'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Dine-In</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setOrderType('takeaway');
            }}
            className={`py-1.5 rounded-lg text-xs font-black transition flex items-center justify-center gap-1.5 ${
              orderType === 'takeaway'
                ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Takeaway</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setOrderType('delivery');
            }}
            className={`py-1.5 rounded-lg text-xs font-black transition flex items-center justify-center gap-1.5 ${
              orderType === 'delivery'
                ? 'bg-blue-500 text-white shadow-glow-blue'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>Delivery</span>
          </button>
        </div>

        {/* Dine-in Table Selector or Delivery Address Input */}
        {orderType === 'dine-in' ? (
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                sounds.playClick();
                setTableModalOpen(true);
              }}
              className={`text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-2 transition ${
                selectedTable
                  ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 shadow-sm'
                  : 'bg-amber-950/80 text-amber-400 border border-amber-500/40 animate-pulse'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${selectedTable ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span>{selectedTable ? `${selectedTable.name} • ${selectedTable.section}` : 'Choose Dine-In Table'}</span>
            </button>

            {cart.length > 0 && (
              <button
                onClick={() => {
                  sounds.playClick();
                  clearCart();
                }}
                className="text-[11px] text-slate-500 hover:text-rose-400 font-bold px-2 py-1 rounded-lg hover:bg-rose-950/40 transition"
                title="Clear current bill"
              >
                Clear
              </button>
            )}
          </div>
        ) : orderType === 'delivery' ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 bg-[#141824] border border-[#23293D] rounded-xl px-2.5 py-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Delivery address / Flat / Landmark..."
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-bold text-slate-300">Counter Fast Billing</span>
            {cart.length > 0 && (
              <button
                onClick={() => {
                  sounds.playClick();
                  clearCart();
                }}
                className="text-[11px] text-slate-500 hover:text-rose-400 font-bold px-2 py-1 rounded-lg hover:bg-rose-950/40 transition"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Customer Phone & Loyalty Pill */}
        <div className="p-2 bg-[#141824] rounded-xl border border-[#23293D] space-y-1.5">
          <div className="flex items-center gap-2">
            <input
              type="tel"
              placeholder="Guest Mobile (10 digits)..."
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="flex-1 bg-[#0D1017] px-2.5 py-1 rounded-lg border border-[#23293D] text-xs font-mono font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => {
                sounds.playClick();
                setCustomersModalOpen(true);
              }}
              className="p-1.5 rounded-lg bg-[#0D1017] border border-[#23293D] hover:bg-white/5 text-slate-300 hover:text-white transition"
              title="Browse Customers CRM"
            >
              <User className="w-3.5 h-3.5" />
            </button>
          </div>

          {selectedCustomer && (
            <div className="flex items-center justify-between text-[11px] bg-emerald-950/60 p-1.5 px-2.5 rounded-lg border border-emerald-500/30">
              <span className="font-bold text-emerald-300 truncate max-w-[140px]">
                {selectedCustomer.name} • {selectedCustomer.loyalty_points || 0} pts
              </span>
              {(selectedCustomer.loyalty_points > 0 && loyaltyPointsToRedeem === 0) ? (
                <button
                  type="button"
                  onClick={() => redeemLoyaltyPoints(Math.min(selectedCustomer.loyalty_points, 100))}
                  className="font-black text-[10px] text-emerald-400 bg-emerald-900/60 border border-emerald-500/40 px-2 py-0.5 rounded-md hover:bg-emerald-800 transition"
                >
                  Redeem
                </button>
              ) : loyaltyPointsToRedeem > 0 ? (
                <button
                  type="button"
                  onClick={() => setLoyaltyPointsToRedeem(0)}
                  className="font-bold text-[10px] text-rose-400 underline"
                >
                  -₹{loyaltyPointsToRedeem} (Cancel)
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-2.5 space-y-2 -webkit-overflow-scrolling-touch bg-[#0F121A]">
        {cart.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#141824] text-slate-500 border border-[#23293D] flex items-center justify-center mb-2.5">
              <ShoppingBag className="w-5 h-5 opacity-40" />
            </div>
            <p className="text-xs font-bold text-slate-300">Bill is empty</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Click any dish or use Voice Punch</p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.id}
              className="py-2.5 px-3 rounded-2xl bg-[#141824] border border-[#23293D] hover:border-slate-600 transition flex items-center justify-between gap-2.5 text-xs group"
            >
              <div className="flex-1 min-w-0">
                <div className="font-extrabold text-white truncate leading-snug">
                  {item.name}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5 font-medium">
                  ₹{Number(item.price).toFixed(0)} each
                </div>
              </div>

              {/* Quantity Stepper */}
              <div className="flex items-center gap-1 bg-[#0D1017] border border-[#23293D] rounded-xl p-0.5 flex-shrink-0">
                <button
                  onClick={() => {
                    sounds.playClick();
                    updateCartQty(item.id, -1);
                  }}
                  className="w-5 h-5 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition active:scale-90"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
                <span className="font-mono text-[11px] font-black w-4 text-center text-white">
                  {item.qty}
                </span>
                <button
                  onClick={() => {
                    sounds.playBeep();
                    updateCartQty(item.id, 1);
                  }}
                  className="w-5 h-5 rounded-lg flex items-center justify-center text-emerald-400 hover:text-emerald-300 hover:bg-white/10 transition active:scale-90"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
              </div>

              {/* Line total */}
              <div className="font-mono font-black text-emerald-400 text-right min-w-[50px]">
                ₹{(Number(item.price) * item.qty).toFixed(0)}
              </div>

              <button
                onClick={() => {
                  sounds.playClick();
                  removeFromCart(item.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-1 transition"
                title="Remove item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Bill Totals & Fast Cashier Settlement Console */}
      <div className="p-3.5 sm:p-4 border-t border-[#1E2333] bg-[#0A0C10] space-y-2.5 flex-shrink-0 safe-bottom">
        {/* Applied Coupon / Offers Strip */}
        <div className="flex items-center justify-between text-xs">
          {appliedCoupon ? (
            <div className="flex items-center justify-between w-full p-2 bg-emerald-950/60 rounded-xl border border-emerald-500/40">
              <span className="font-black text-[11px] text-emerald-400 flex items-center gap-1">
                <Tag className="w-3 h-3" />
                {appliedCoupon.code} (-₹{appliedCoupon.discount_type === 'percentage' ? ((cartSubtotal * appliedCoupon.discount_value) / 100).toFixed(0) : appliedCoupon.discount_value})
              </span>
              <button
                onClick={removeCoupon}
                className="text-[10px] text-rose-400 font-bold hover:underline"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                sounds.playClick();
                setCouponsModalOpen(true);
              }}
              className="w-full py-1.5 px-2.5 rounded-xl border border-dashed border-[#23293D] bg-[#141824] hover:bg-[#1A2030] text-slate-300 font-bold text-[11px] flex items-center justify-center gap-1.5 transition"
            >
              <Tag className="w-3.5 h-3.5 text-amber-400" />
              <span>Apply Coupon / Offers (F10)</span>
            </button>
          )}
        </div>

        {/* Bill Breakdown */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-slate-400 text-[11px] font-medium">
            <span>Subtotal ({totalItemsCount} items)</span>
            <span className="font-mono text-slate-200 font-semibold">₹{cartSubtotal.toFixed(0)}</span>
          </div>

          {(appliedCoupon || loyaltyPointsToRedeem > 0) && (
            <div className="flex justify-between text-emerald-400 text-[11px] font-bold">
              <span>Discounts &amp; Loyalty</span>
              <span className="font-mono">-₹{(Number(loyaltyPointsToRedeem || 0) + (appliedCoupon ? (appliedCoupon.discount_type === 'percentage' ? (cartSubtotal * appliedCoupon.discount_value / 100) : appliedCoupon.discount_value) : 0)).toFixed(0)}</span>
            </div>
          )}

          {orderType === 'delivery' && (
            <div className="flex justify-between text-blue-400 text-[11px] font-semibold">
              <span>Delivery Fee</span>
              <span className="font-mono">₹{deliveryFeeAmt}</span>
            </div>
          )}

          <div className="flex justify-between text-slate-400 text-[11px] font-medium">
            <span>GST ({config?.gstRate || 5}%)</span>
            <span className="font-mono text-slate-200 font-semibold">₹{cartGst.toFixed(2)}</span>
          </div>

          <div className="flex justify-between items-baseline pt-1.5 border-t border-[#1E2333]">
            <span className="text-xs font-black uppercase tracking-wider text-slate-300">Total Amount</span>
            <span className="font-mono text-emerald-400 text-2xl font-black tracking-tight">
              ₹{cartTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Fast Cash Tender Chips: [Exact] [₹100] [₹200] [₹500] [₹2000] */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Quick Cash Tender</span>
            {changeDue > 0 && (
              <span className="font-mono font-black text-xs text-emerald-400">
                Change Due: ₹{changeDue.toFixed(0)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => handlePresetCash(Math.ceil(cartTotal))}
              className="py-1.5 rounded-lg bg-[#141824] hover:bg-[#1A2030] border border-[#23293D] font-mono font-bold text-slate-300 text-center active:scale-95"
            >
              Exact
            </button>
            {[100, 200, 500, 2000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handlePresetCash(amt)}
                className={`py-1.5 rounded-lg border font-mono font-bold text-center active:scale-95 ${
                  tenderedNum === amt 
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-glow-emerald' 
                    : 'bg-[#141824] hover:bg-[#1A2030] border-[#23293D] text-slate-300'
                }`}
              >
                ₹{amt}
              </button>
            ))}
          </div>
        </div>

        {/* Payment Methods Grid: Cash, Dynamic UPI QR, Card, Split Bill */}
        <div className="grid grid-cols-4 gap-1.5 text-xs">
          {/* Cash */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setPaymentMethod('cash');
              setShowUpiQr(false);
            }}
            className={`py-2 px-1 rounded-xl border text-center transition active:scale-95 ${
              paymentMethod === 'cash' && !showUpiQr
                ? 'bg-emerald-950/90 border-emerald-500 text-emerald-400 font-black shadow-glow-emerald'
                : 'bg-[#141824] border-[#23293D] text-slate-300 hover:bg-[#1A2030]'
            }`}
          >
            <Banknote className="w-3.5 h-3.5 mx-auto mb-0.5" />
            <span className="text-[10px] font-bold block">Cash</span>
          </button>

          {/* Dynamic UPI (Shows QR right on screen!) */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setPaymentMethod('upi');
              setShowUpiQr(!showUpiQr);
            }}
            className={`py-2 px-1 rounded-xl border text-center transition active:scale-95 ${
              showUpiQr || paymentMethod === 'upi'
                ? 'bg-blue-950/90 border-blue-500 text-blue-400 font-black shadow-glow-blue'
                : 'bg-[#141824] border-[#23293D] text-slate-300 hover:bg-[#1A2030]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 mx-auto mb-0.5" />
            <span className="text-[10px] font-bold block">UPI QR</span>
          </button>

          {/* Card */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setPaymentMethod('card');
              setShowUpiQr(false);
            }}
            className={`py-2 px-1 rounded-xl border text-center transition active:scale-95 ${
              paymentMethod === 'card'
                ? 'bg-purple-950/90 border-purple-500 text-purple-300 font-black'
                : 'bg-[#141824] border-[#23293D] text-slate-300 hover:bg-[#1A2030]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 mx-auto mb-0.5" />
            <span className="text-[10px] font-bold block">Card</span>
          </button>

          {/* Split Bill */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setSplitBillModalOpen(true);
            }}
            className="py-2 px-1 rounded-xl border border-[#23293D] bg-[#141824] hover:bg-[#1A2030] text-slate-300 text-center transition active:scale-95"
          >
            <Split className="w-3.5 h-3.5 mx-auto mb-0.5 text-amber-400" />
            <span className="text-[10px] font-bold block">Split</span>
          </button>
        </div>

        {/* Dynamic Screen UPI QR Display (Opens inline inside sidebar) */}
        {showUpiQr && (
          <div className="p-3 bg-[#141824] rounded-2xl border border-blue-500/40 text-center space-y-2 animate-scale-in">
            <div className="flex items-center justify-between text-xs text-blue-400 font-black px-1">
              <span>Customer Scan &amp; Pay</span>
              <span className="font-mono text-white">₹{cartTotal.toFixed(2)}</span>
            </div>
            <div className="w-36 h-36 mx-auto bg-[#151926] p-2 rounded-xl border border-[#23293D] flex items-center justify-center">
              <img src={upiQrCodeUrl} alt="UPI QR" className="w-full h-full object-contain rounded-lg" />
            </div>
            <p className="text-[10px] text-slate-400">
              Works with GPay, PhonePe, Paytm, BHIM
            </p>
          </div>
        )}

        {/* Secondary Actions for Dine-In: Hold Order & Print KOT */}
        {orderType === 'dine-in' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleHoldOrder}
              className="py-2 px-2 rounded-xl border border-[#23293D] bg-[#141824] hover:bg-[#1A2030] text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Hold Order</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                sendKotForTable(selectedTableId);
              }}
              disabled={cart.length === 0}
              className={`py-2 px-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ${
                cart.length > 0
                  ? 'border-amber-500/40 bg-amber-950/60 text-amber-400 hover:bg-amber-900/60 cursor-pointer shadow-glow-amber'
                  : 'border-[#23293D] bg-[#141824] text-slate-600 cursor-not-allowed'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Print KOT (F8)</span>
            </button>
          </div>
        )}

        {/* Big Giant Settle & Print Bill Button */}
        <button
          onClick={handleCheckout}
          disabled={cart.length === 0}
          className={`w-full py-3.5 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
            cart.length > 0
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald cursor-pointer'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Zap className="w-4 h-4 fill-slate-950" />
          <span>CHARGE ₹{cartTotal.toFixed(2)} &amp; PRINT BILL (F4)</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Right Sidebar Cockpit */}
      <div className="hidden md:flex w-80 lg:w-92 flex-col h-full bg-[#0F121A] z-20 flex-shrink-0 border-l border-[#1E2333] shadow-pro">
        {cartContent}
      </div>

      {/* Mobile Floating Bottom Bar */}
      {cart.length > 0 && !mobileCartOpen && (
        <div className="md:hidden fixed bottom-18 left-3 right-3 p-3 bg-[#141824]/95 backdrop-blur-xl border border-[#23293D] rounded-2xl z-30 shadow-2xl flex items-center justify-between safe-bottom">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-mono font-black text-xs">
              {totalItemsCount}
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                {orderType === 'dine-in' ? (selectedTable ? selectedTable.name : 'Dine-In') : orderType}
              </div>
              <div className="font-mono font-black text-emerald-400 text-sm leading-none">
                ₹{cartTotal.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileCartOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold transition"
            >
              View Cart
            </button>
            <button
              onClick={handleCheckout}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black shadow-glow-emerald transition active:scale-95"
            >
              Settle
            </button>
          </div>
        </div>
      )}

      {/* Mobile Fullscreen Slide-over Drawer */}
      {mobileCartOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex flex-col justify-end animate-fade-in">
          <div className="bg-[#0F121A] rounded-t-3xl max-h-[92vh] flex flex-col overflow-hidden animate-slide-up shadow-2xl border-t border-[#23293D]">
            {cartContent}
          </div>
        </div>
      )}
    </>
  );
}
