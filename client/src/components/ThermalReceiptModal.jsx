import React, { useState, useEffect } from 'react';
import { X, Printer, MessageSquare, Bluetooth, Copy, Check } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api, formatOrderWhatsAppMessage, getWhatsAppDirectUrl } from '../services/api';
import { isWebBluetoothSupported, printDirectBluetooth, printViaRawBt } from '../services/printerService';
import { playClick, playChime } from '../services/soundService';

export default function ThermalReceiptModal() {
  const { 
    receiptModalOpen, setReceiptModalOpen, 
    receiptData, showToast, 
    printerConfig, setPrinterModalOpen 
  } = usePos();
  const [btPrinting, setBtPrinting] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [copied, setCopied] = useState(false);
  const [paperSize, setPaperSize] = useState(() => {
    try {
      return localStorage.getItem('thermal_paper_size') || '2inch';
    } catch {
      return '2inch';
    }
  });

  useEffect(() => {
    if (receiptData?.order?.customer_phone) {
      setCustomPhone(receiptData.order.customer_phone);
    } else {
      setCustomPhone('');
    }
    setCopied(false);
  }, [receiptData]);

  if (!receiptModalOpen || !receiptData) return null;

  const { order, items, config } = receiptData;

  const handlePrint = () => {
    playClick();
    window.print();
  };

  const handleDirectBluetoothPrint = async () => {
    setBtPrinting(true);
    playClick();
    try {
      showToast("Printing to thermal printer...", "info");
      if (printerConfig?.printerType === 'rawbt') {
        await printViaRawBt(order, items, config, paperSize === '2inch');
        playChime();
        showToast("✅ Printed to Shreyans KP206!", "success");
      } else {
        const res = await printDirectBluetooth(order, items, config, paperSize === '2inch');
        playChime();
        showToast(`✅ Printed to ${res.deviceName || 'printer'}!`, "success");
      }
    } catch (err) {
      console.warn("Print Error:", err);
      showToast(err.message || "Print failed. Ensure printer is ON.", "warning");
    } finally {
      setBtPrinting(false);
    }
  };

  const handleWhatsApp = async () => {
    playClick();
    try {
      const clean = customPhone.replace(/\D/g, "");
      const res = await api.sendOrderWhatsApp(order.id, clean);
      if (res.directWaUrl) {
        const link = document.createElement('a');
        link.href = res.directWaUrl;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(clean ? "Opening WhatsApp chat..." : "Opening WhatsApp contact selector...", "info");
      } else if (res.ok && res.method === 'cloud_api') {
        showToast("WhatsApp receipt sent via Meta Cloud API!", "success");
      }
    } catch (err) {
      showToast("WhatsApp send error: " + err.message, "error");
    }
  };

  const handleCopyText = async () => {
    try {
      const msg = formatOrderWhatsAppMessage(order, items, config);
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      playChime();
      showToast("Bill receipt text copied to clipboard!", "success");
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      showToast("Failed to copy text: " + err.message, "warning");
    }
  };

  const formattedDate = new Date(order.created_at).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const is2Inch = paperSize === '2inch';

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in select-none">
      {/* Dynamic Print Page Size Override for 3-inch if toggled */}
      {!is2Inch && (
        <style>{`
          @page { size: 80mm auto !important; margin: 0 !important; }
          @media print {
            html, body, #ezoPrintableReceipt { width: 80mm !important; max-width: 80mm !important; }
            .receipt-paper { max-width: 72mm !important; font-size: 11px !important; }
          }
        `}</style>
      )}

      <div className={`bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full overflow-hidden my-auto flex flex-col text-slate-100 shadow-glow-emerald/5 animate-scale-in ${is2Inch ? 'max-w-sm' : 'max-w-md'}`}>
        {/* Header (No print) */}
        <div className="p-4 border-b border-[#23293D] flex items-center justify-between bg-[#141824] no-print">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-glow-emerald"></span>
            <h3 className="font-black text-white text-sm uppercase tracking-wider font-mono">
              TAX INVOICE #{order.id}
            </h3>
          </div>

          {/* Shreyans KP206 58mm Locked Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#1B2132] text-slate-200 text-[10px] font-bold border border-[#2D364D]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>KP206 (58mm)</span>
          </div>

          <button
            onClick={() => {
              playClick();
              setReceiptModalOpen(false);
            }}
            className="w-8 h-8 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Receipt Paper Container */}
        <div id="ezoPrintableReceipt" className="p-4 sm:p-5 bg-[#0A0C10] text-slate-900 font-mono text-[10px] leading-tight flex justify-center">
          <div className={`receipt-paper w-full mx-auto bg-white p-4 rounded-xl shadow-2xl text-slate-950 ${is2Inch ? 'max-w-[220px]' : 'max-w-[280px]'}`}>
            {/* Cafe Brand */}
            <div className="text-center pb-2 border-b border-dashed border-slate-700">
              <div className="flex justify-center mb-1">
                <img 
                  src="/logo-thermal.png" 
                  alt="Ice & Fire Logo" 
                  className="w-14 h-14 object-contain mx-auto"
                />
              </div>
              <div className="font-black text-xs sm:text-sm text-slate-950 tracking-tight leading-tight">
                {config?.cafeName || "ICE & FIRE"}
              </div>
              <p className="text-[8.5px] text-slate-700 font-sans font-bold tracking-wider uppercase mt-0.5">The Place of Taste</p>
              <p className="text-[8px] text-slate-500 font-sans mt-0.5">Tax Invoice / Cash Receipt</p>
            </div>

            {order.status === 'cancelled' && (
              <div className="py-1 px-2 my-1 text-center text-rose-700 border border-dashed border-rose-600 bg-rose-50 text-[9.5px]">
                <div className="font-black uppercase tracking-widest">*** VOID / CANCELLED ***</div>
                {order.cancel_reason && (
                  <div className="text-[8.5px] font-sans font-semibold mt-0.5 normal-case text-rose-800">
                    Reason: {order.cancel_reason}
                  </div>
                )}
              </div>
            )}

            {/* Order Meta */}
            <div className="py-1.5 border-b border-dashed border-slate-700 text-[9px] space-y-0.5 text-slate-700">
              <div className="flex justify-between">
                <span>Bill No:</span>
                <span className="font-bold text-slate-950">#{order.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{formattedDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Type:</span>
                <span className="font-bold uppercase text-slate-950">{order.order_type}</span>
              </div>
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-semibold text-slate-950 truncate max-w-[120px]">
                  {order.customer_name || "Guest"}
                </span>
              </div>
              {order.customer_phone && (
                <div className="flex justify-between">
                  <span>Phone:</span>
                  <span className="font-mono">{order.customer_phone}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-1.5 border-b border-dashed border-slate-700">
              <div className="flex justify-between font-bold text-[9px] text-slate-950 pb-1 mb-1 border-b border-slate-300">
                <span className="flex-1 truncate pr-1">Item</span>
                <span className="w-6 text-center">Qty</span>
                <span className="w-12 text-right">Amt</span>
              </div>
              <div className="space-y-1">
                {items?.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-baseline text-[9.5px] leading-tight">
                    <span className="flex-1 font-sans font-medium pr-1 break-words leading-tight text-slate-950">
                      {item.product_name || item.name}
                    </span>
                    <span className="w-6 text-center text-slate-700 font-mono flex-shrink-0">
                      x{item.quantity || item.qty}
                    </span>
                    <span className="w-12 text-right font-bold text-slate-950 font-mono flex-shrink-0">
                      ₹{((item.price || 0) * (item.quantity || item.qty || 1)).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="py-1.5 border-b border-dashed border-slate-700 text-[9.5px] space-y-0.5">
              <div className="flex justify-between text-slate-700">
                <span>Subtotal:</span>
                <span>₹{Number(order.subtotal || 0).toFixed(2)}</span>
              </div>

              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Discount:</span>
                  <span>-₹{Number(order.discount).toFixed(2)}</span>
                </div>
              )}

              {Number(order.tax) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>GST:</span>
                  <span>₹{Number(order.tax).toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between font-black text-xs pt-1 border-t border-slate-300 text-slate-950">
                <span>TOTAL:</span>
                <span>₹{Number(order.total || 0).toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-[8.5px] text-slate-600 pt-0.5">
                <span>Mode:</span>
                <span className="font-bold uppercase text-slate-900">{order.payment_method || 'CASH'}</span>
              </div>
            </div>

            {/* Thank you */}
            <div className="text-center pt-2 text-[8.5px] text-slate-700 font-sans space-y-0.5">
              <p className="font-bold text-slate-900">Thank You For Visiting!</p>
              <p className="font-black text-slate-950 uppercase tracking-wide">{config?.cafeName || "Ice & Fire"}</p>
              <p className="text-[8px] text-slate-500">Please visit us again • Have a great day!</p>
            </div>
          </div>
        </div>

        {/* Action Buttons (No print) */}
        <div className="p-4 bg-[#141824] border-t border-[#23293D] flex flex-col gap-3 no-print">
          {/* Quick Manual WhatsApp Bar */}
          <div className="bg-[#0F131D] p-3 rounded-2xl border border-[#23293D] space-y-2 text-slate-200">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black text-white flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                <span>Instant WhatsApp Bill</span>
              </span>
              <span className="text-[9px] text-emerald-400 font-black bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase">
                Zero Setup
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2 text-[11px] font-bold text-slate-500 font-mono">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="Enter 10-digit mobile"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-3 py-2 bg-[#141824] border border-[#23293D] rounded-xl text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <button
                type="button"
                onClick={handleWhatsApp}
                className="py-2 px-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black text-xs flex items-center gap-1 shadow-glow-emerald transition active:scale-95 shrink-0 cursor-pointer"
                title="Send bill directly via WhatsApp"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className="py-2 px-3 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 rounded-xl font-bold text-xs flex items-center gap-1 transition active:scale-95 shrink-0 border border-[#2D364D] cursor-pointer"
                title="Copy formatted receipt text to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Thermal Print Controls */}
          <div className="flex items-center gap-2">
            {/* Primary Big Direct Print Button - Shreyans KP206 58mm */}
            <button
              onClick={isWebBluetoothSupported ? handleDirectBluetoothPrint : handlePrint}
              disabled={btPrinting}
              className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-glow-emerald transition active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Direct print to Shreyans KP206 58mm Bluetooth Printer"
            >
              <Bluetooth className="w-4 h-4" />
              <span>
                {btPrinting ? 'Printing to KP206...' : 'Print Bill (KP206)'}
              </span>
            </button>

            {/* Secondary Standard / PDF Print Button */}
            <button
              onClick={handlePrint}
              className="py-3 px-4 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 rounded-2xl font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shrink-0 border border-[#2D364D] cursor-pointer"
              title="Open browser print dialog or save as PDF"
            >
              <Printer className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">PDF</span>
            </button>
          </div>

          {/* Printer Status & Fixed Device Bar */}
          <div className="text-[10px] text-slate-400 bg-[#0F131D] border border-[#23293D] px-3.5 py-1.5 rounded-full flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              <span className="truncate">
                Fixed: <strong className="text-white">Shreyans KP206 (58mm)</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick();
                setPrinterModalOpen(true);
              }}
              className="text-[10px] font-black text-emerald-400 hover:underline shrink-0 ml-2 cursor-pointer"
            >
              Device Status
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
