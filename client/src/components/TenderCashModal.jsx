import React, { useState, useEffect } from 'react';
import { 
  X, Banknote, Smartphone, Check, 
  Printer, Copy, Calculator 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

export default function TenderCashModal() {
  const { 
    tenderModalOpen, setTenderModalOpen, 
    cartTotal, paymentMethod, setPaymentMethod, 
    checkoutOrder, config, showToast 
  } = usePos();

  const [activeTab, setActiveTab] = useState(paymentMethod === 'upi' ? 'upi' : 'cash');
  const [cashTendered, setCashTendered] = useState(cartTotal || 0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (tenderModalOpen) {
      setActiveTab(paymentMethod === 'upi' ? 'upi' : 'cash');
      setCashTendered(cartTotal || 0);
    }
  }, [tenderModalOpen, paymentMethod, cartTotal]);

  if (!tenderModalOpen) return null;

  const changeDue = Math.max(0, Number(cashTendered || 0) - Number(cartTotal || 0));

  const upiId = config.upiId || "thespicetable@upi";
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(config.cafeName || "The Spice Table")}&am=${encodeURIComponent(Number(cartTotal).toFixed(2))}&cu=INR&tn=${encodeURIComponent("Bill Payment")}`;
  
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiPayUrl)}`;

  const quickPresets = [
    { label: 'Exact', value: cartTotal },
    { label: '₹100', value: 100 },
    { label: '₹200', value: 200 },
    { label: '₹500', value: 500 },
    { label: '₹1000', value: 1000 },
    { label: '₹2000', value: 2000 },
  ];

  const handleCopyUpiLink = () => {
    playClick();
    navigator.clipboard?.writeText(upiPayUrl);
    setCopied(true);
    showToast("UPI payment link copied to clipboard", "info");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCompleteOrder = async () => {
    playChime();
    setPaymentMethod(activeTab);
    setTenderModalOpen(false);
    await checkoutOrder();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-lg flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
              High-Speed Tender Cockpit
            </span>
            <h3 className="text-lg font-black text-white tracking-tight">
              Pay &amp; Settle: <span className="text-emerald-400 font-mono">₹{Number(cartTotal).toFixed(2)}</span>
            </h3>
          </div>

          <button
            onClick={() => {
              playClick();
              setTenderModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector: Cash vs UPI */}
        <div className="p-4 bg-[#101420] border-b border-[#23293D] flex items-center gap-2.5">
          <button
            onClick={() => {
              playClick();
              setActiveTab('cash');
            }}
            className={`flex-1 py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'cash'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'bg-[#141824] text-slate-400 border border-[#23293D] hover:text-white hover:bg-[#1B2132]'
            }`}
          >
            <Banknote className="w-4 h-4 stroke-[2.5]" />
            <span>CASH TENDER</span>
          </button>

          <button
            onClick={() => {
              playClick();
              setActiveTab('upi');
            }}
            className={`flex-1 py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'upi'
                ? 'bg-cyan-500 text-slate-950 shadow-glow-blue'
                : 'bg-[#141824] text-slate-400 border border-[#23293D] hover:text-white hover:bg-[#1B2132]'
            }`}
          >
            <Smartphone className="w-4 h-4 stroke-[2.5]" />
            <span>DYNAMIC UPI QR</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 flex-1 overflow-y-auto bg-[#0F131D]">
          {activeTab === 'cash' ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider block mb-2">
                  Cash Received from Customer (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-2xl font-mono font-bold text-slate-500">
                    ₹
                  </span>
                  <input
                    type="number"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 text-2xl font-mono font-black text-emerald-400 bg-[#141824] border border-[#23293D] focus:border-emerald-500/50 focus:outline-none rounded-2xl shadow-inner transition"
                    placeholder="Enter cash amount"
                    autoFocus
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {quickPresets.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playClick();
                      setCashTendered(p.value);
                    }}
                    className={`py-2.5 px-1 text-xs font-black rounded-xl border transition cursor-pointer ${
                      Number(cashTendered) === Number(p.value)
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-glow-emerald'
                        : 'bg-[#141824] border-[#23293D] text-slate-300 hover:bg-[#1B2132] hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Change Due Callout */}
              <div className="p-5 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between shadow-glow-emerald/10">
                <div>
                  <span className="text-xs font-black text-emerald-400 uppercase tracking-wider block">
                    Change to Return
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    (Customer Balance)
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-black font-mono text-emerald-300">
                    ₹{changeDue.toFixed(0)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-4 bg-white border border-[#23293D] rounded-3xl shadow-2xl relative group">
                <img 
                  src={qrCodeUrl} 
                  alt="Dynamic UPI QR" 
                  className="w-48 h-48 object-contain rounded-2xl"
                />
                <div className="absolute inset-x-0 bottom-2 text-center pointer-events-none">
                  <span className="text-[11px] bg-slate-950 text-emerald-400 font-mono font-black px-3 py-1 rounded-full shadow-md border border-[#23293D]">
                    ₹{Number(cartTotal).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-white">
                  Scan with Google Pay, PhonePe, Paytm, or CRED
                </p>
                <p className="text-xs font-mono text-slate-400">
                  UPI ID: {upiId}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyUpiLink}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 font-bold transition px-4 py-2 rounded-xl bg-[#141824] border border-[#23293D] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-cyan-400 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Link Copied!" : "Copy Intent Link"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Checkout Button */}
        <div className="p-5 border-t border-[#23293D] bg-[#141824] flex items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={() => {
              playClick();
              setTenderModalOpen(false);
            }}
            className="px-5 py-3 rounded-2xl border border-[#23293D] bg-[#1B2132] text-xs font-bold text-slate-300 hover:text-white hover:bg-[#252E44] transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={handleCompleteOrder}
            className="flex-1 py-3 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-glow-emerald transition active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4 stroke-[2.5]" />
            <span>Settle &amp; Print Bill (₹{Number(cartTotal).toFixed(2)})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
