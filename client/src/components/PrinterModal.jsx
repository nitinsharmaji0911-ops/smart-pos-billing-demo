import React, { useState, useEffect } from 'react';
import { 
  X, Printer, Bluetooth, RefreshCw, 
  Trash2, Play, Sparkles, CheckCircle2 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { 
  isWebBluetoothSupported, 
  getOrReconnectBluetoothPrinter, 
  printTestReceipt, 
  printViaRawBt,
  forgetSavedPrinter, 
  savePrinterConfig,
  isPrinterConnected,
  getConnectedDeviceName 
} from '../services/printerService';
import { playClick, playChime } from '../services/soundService';

export default function PrinterModal() {
  const { 
    printerModalOpen, setPrinterModalOpen, 
    printerConfig, setPrinterConfig, 
    showToast 
  } = usePos();

  const [connecting, setConnecting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [liveConnected, setLiveConnected] = useState(isPrinterConnected());

  useEffect(() => {
    if (printerModalOpen) {
      setLiveConnected(isPrinterConnected());
    }
  }, [printerModalOpen]);

  if (!printerModalOpen) return null;

  const connectedName = getConnectedDeviceName();
  const currentDriver = printerConfig?.printerType || 'rawbt';
  const isPaired = Boolean(printerConfig?.pairedDeviceName);

  const handlePairPrinter = async () => {
    setConnecting(true);
    playClick();
    try {
      showToast("Select your Shreyans KP206 / 58Printer in the list...", "info", 5000);
      const res = await getOrReconnectBluetoothPrinter(true);
      const updated = savePrinterConfig({
        printerType: 'bluetooth',
        paperSize: '2inch',
        isDefault: true,
        pairedDeviceName: res.deviceName
      });
      setPrinterConfig(updated);
      setLiveConnected(true);
      playChime();
      showToast(`✅ Connected to "${res.deviceName}"! Printing test receipt...`, "success");
      
      setTimeout(async () => {
        try {
          await printTestReceipt(true);
          showToast("🎉 Test receipt printed successfully!", "success");
        } catch (e) {
          console.warn("Post-pair test print notice:", e);
        }
      }, 500);
    } catch (err) {
      console.warn("Pairing error:", err);
      showToast(err.message || "Failed to pair printer", "warning");
    } finally {
      setConnecting(false);
    }
  };

  const handleTestPrint = async () => {
    setTesting(true);
    playClick();
    try {
      showToast("Sending test receipt to Shreyans KP206...", "info");
      if (currentDriver === 'rawbt') {
        const sampleOrder = { id: 999, order_type: 'dine-in', customer_name: 'Test Customer', total: 157.5, payment_method: 'cash' };
        const sampleItems = [{ name: 'Cold Coffee', qty: 1, price: 120 }, { name: 'Grilled Sandwich', qty: 1, price: 30 }];
        const sampleConfig = { cafeName: 'ICE & FIRE' };
        await printViaRawBt(sampleOrder, sampleItems, sampleConfig, true);
        playChime();
        showToast("✅ Printed to Shreyans KP206 via RawBT!", "success");
      } else {
        await printTestReceipt(true);
        setLiveConnected(true);
        playChime();
        showToast("✅ Test receipt printed successfully!", "success");
      }
    } catch (err) {
      console.warn("Test print error:", err);
      showToast("Print error: " + (err.message || "Ensure printer is ON"), "error");
    } finally {
      setTesting(false);
    }
  };

  const handleForgetPrinter = () => {
    playClick();
    if (!window.confirm("Are you sure you want to disconnect this printer?")) return;
    const updated = forgetSavedPrinter();
    setPrinterConfig(updated);
    setLiveConnected(false);
    showToast("Printer disconnected", "info");
  };

  const handlePrinterType = (type) => {
    playClick();
    const updated = savePrinterConfig({ printerType: type });
    setPrinterConfig(updated);
    showToast(type === 'rawbt' ? "⚡ Switched to RawBT Driver (Zero dialogs forever!)" : "Switched to Chrome Bluetooth", "info");
  };

  const handleToggleAutoPrint = (checked) => {
    playClick();
    const updated = savePrinterConfig({ autoPrint: checked });
    setPrinterConfig(updated);
    showToast(checked ? "⚡ Auto-print enabled on checkout" : "Auto-print disabled", "info");
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 select-none animate-fade-in">
      <div className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col text-slate-100 shadow-glow-emerald/5 animate-scale-in">
        {/* Header */}
        <div className="p-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-glow-emerald/20 shrink-0">
              <Printer className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-black text-white text-base leading-tight">
                Shreyans KP206 Thermal Hardware
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                58mm Bluetooth • Direct &amp; Silent Cashier Printing
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playClick();
              setPrinterModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs bg-[#0F131D]">
          {/* Active Paired & Connected Printer Card */}
          {liveConnected ? (
            <div className="p-5 rounded-3xl bg-[#141824] border border-[#23293D] space-y-4 shadow-xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                    <Bluetooth className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-white text-base">
                        {connectedName || "Shreyans KP206"}
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-glow-emerald"></span>
                    </div>
                    <p className="text-xs text-emerald-400 font-bold mt-0.5">
                      Connected &amp; Ready • Auto-prints bills silently
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleForgetPrinter}
                  className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-xl transition cursor-pointer border border-transparent hover:border-rose-500/20"
                  title="Disconnect printer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleTestPrint}
                  disabled={testing}
                  className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-2xl shadow-glow-emerald transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="w-4 h-4 stroke-[2.5]" />
                  <span>{testing ? "Printing Test..." : "Test Print Receipt"}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePairPrinter}
                  disabled={connecting}
                  className="py-3 px-4 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 border border-[#2D364D] font-bold text-xs rounded-2xl transition flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md"
                  title="Reconnect or re-pair printer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${connecting ? 'animate-spin' : ''}`} />
                  <span>Reconnect</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-3xl bg-[#141824] border border-[#23293D] text-center space-y-4 shadow-xl">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-glow-emerald/20">
                <Bluetooth className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="font-black text-white text-base">
                  Connect Shreyans KP206 Printer
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-snug">
                  Turn ON your Shreyans KP206 printer and tap the button below. Select <strong>58Printer</strong> in the list to connect.
                </p>
              </div>

              {isWebBluetoothSupported ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handlePairPrinter}
                    disabled={connecting}
                    className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-glow-emerald transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{connecting ? "Connecting to Shreyans KP206..." : "⚡ Connect Shreyans KP206 (Bluetooth)"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestPrint}
                    disabled={testing}
                    className="w-full py-2.5 px-4 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 border border-[#2D364D] font-bold text-xs rounded-2xl transition flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer shadow-md"
                  >
                    <Play className="w-3.5 h-3.5 text-slate-400" />
                    <span>Connect &amp; Test Print</span>
                  </button>
                </div>
              ) : (
                <div className="text-xs text-amber-300 bg-amber-500/10 p-3.5 rounded-2xl border border-amber-500/30 text-left">
                  <strong>Notice:</strong> Please open this POS in Google Chrome on your Android phone to use Bluetooth thermal printing.
                </div>
              )}
            </div>
          )}

          {/* Locked Hardware Notice */}
          <div className="p-4 bg-[#141824] border border-[#23293D] rounded-2xl flex items-center justify-between text-xs text-slate-200 shadow-md">
            <div>
              <span className="font-black text-white block text-xs">
                🖨️ Hardware: Shreyans KP206 (58mm)
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Fixed 58mm thermal roll • ESC/POS 32 Columns
              </span>
            </div>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2.5 py-0.5 rounded-full uppercase">
              Locked
            </span>
          </div>

          {/* Driver Mode: Chrome Bluetooth vs RawBT Permanent */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-200 font-black text-xs">
                Connection Driver Mode:
              </label>
              {currentDriver === 'rawbt' ? (
                <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Zero Dialogs Forever
                </span>
              ) : (
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Direct Chrome
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handlePrinterType('bluetooth')}
                className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  currentDriver === 'bluetooth'
                    ? 'border-emerald-500 bg-emerald-500/10 font-bold text-white shadow-glow-emerald/10'
                    : 'border-[#23293D] bg-[#141824] hover:bg-[#1B2132] text-slate-400'
                }`}
              >
                <div className="text-xs font-black flex items-center gap-1.5 text-white">
                  <Bluetooth className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Chrome Bluetooth</span>
                </div>
                <div className="text-[11px] text-slate-400 font-medium mt-1 leading-tight">
                  Direct in browser. Prompts once on launch if Chrome was closed.
                </div>
              </button>

              <button
                type="button"
                onClick={() => handlePrinterType('rawbt')}
                className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  currentDriver === 'rawbt'
                    ? 'border-cyan-500 bg-cyan-500/10 font-bold text-white shadow-glow-blue/10'
                    : 'border-[#23293D] bg-[#141824] hover:bg-[#1B2132] text-slate-400'
                }`}
              >
                <div className="text-xs font-black flex items-center gap-1.5 text-white">
                  <span>⚡ RawBT Driver</span>
                </div>
                <div className="text-[11px] text-slate-400 font-medium mt-1 leading-tight">
                  Permanent 0-dialogs on Android. Never asks to pair again!
                </div>
              </button>
            </div>

            {currentDriver === 'rawbt' && (
              <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl text-xs text-cyan-200 space-y-1.5 shadow-md">
                <div className="font-black flex items-center gap-1 text-cyan-300">
                  <span>✨ How to enable permanent zero-dialog printing:</span>
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-[11px] text-cyan-200/90">
                  <li>Install free <strong>RawBT Print Service</strong> app from Google Play Store on this phone.</li>
                  <li>Open RawBT &gt; Settings &gt; Select <strong>Bluetooth</strong> &gt; Choose <strong>58Printer</strong> once.</li>
                  <li>That&apos;s it! Every bill will now print automatically in 0.1s with <strong>ZERO popups forever</strong>, even after restarting phone!</li>
                </ol>
              </div>
            )}
          </div>

          {/* Auto-Print on Checkout Switch */}
          <div className="flex items-center justify-between p-4 bg-[#141824] rounded-2xl border border-[#23293D] shadow-md">
            <div>
              <div className="font-black text-white text-xs flex items-center gap-2">
                <span>⚡ Auto-Print Bill on Checkout</span>
                <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  Enabled
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Silently prints bill receipt immediately when order is punched
              </div>
            </div>
            <input
              type="checkbox"
              id="printerAutoPrintToggle"
              checked={printerConfig.autoPrint !== false}
              onChange={(e) => handleToggleAutoPrint(e.target.checked)}
              className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#141824] border-t border-[#23293D] flex justify-between items-center text-xs">
          <span className="text-[11px] text-slate-400 font-mono">
            {currentDriver === 'rawbt' ? "Driver: RawBT (Permanent Zero-Dialog)" : (isPaired ? `Ready: ${printerConfig?.pairedDeviceName || '58Printer'}` : "No printer paired")}
          </span>
          <button
            onClick={() => {
              playClick();
              setPrinterModalOpen(false);
            }}
            className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black transition active:scale-95 cursor-pointer shadow-glow-emerald"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
