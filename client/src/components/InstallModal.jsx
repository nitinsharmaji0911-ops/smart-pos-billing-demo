import React from 'react';
import { X, Smartphone, CheckCircle, Apple, Download, Sparkles } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick, playChime } from '../services/soundService';

export default function InstallModal() {
  const { 
    installModalOpen, setInstallModalOpen, 
    deferredPrompt, setDeferredPrompt, 
    isStandalone, showToast 
  } = usePos();

  if (!installModalOpen) return null;

  const handleInstallClick = () => {
    playClick();
    if (isStandalone) {
      showToast("Ice & Fire POS is already installed and running!", "info");
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === "accepted") {
          playChime();
          showToast("Installing Ice & Fire POS to your home screen...", "success");
          setInstallModalOpen(false);
        }
        setDeferredPrompt(null);
      });
    } else {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      if (isIOS) {
        showToast("iPhone: Tap Share (⎋) at bottom, then 'Add to Home Screen' (➕)", "info", 5000);
      } else {
        showToast("Tap your browser menu (⋮) and select 'Add to Home screen' or 'Install App'", "info", 5000);
      }
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? (window.location.origin || window.location.href) : '';
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(currentOrigin)}`;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 select-none animate-fade-in">
      <div className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] max-w-md w-full overflow-hidden max-h-[92vh] flex flex-col text-slate-100 shadow-glow-emerald/5 animate-scale-in">
        {/* Header */}
        <div className="p-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824]">
          <div className="flex items-center gap-3">
            <img src="/icon-192.png" alt="App Icon" className="w-11 h-11 rounded-2xl shadow-md border border-[#23293D]" />
            <div>
              <h3 className="font-black text-sm sm:text-base tracking-tight text-white leading-tight">
                Install Ice &amp; Fire POS
              </h3>
              <p className="text-xs text-emerald-400 font-bold">Native Mobile &amp; Desktop App Experience</p>
            </div>
          </div>
          <button
            onClick={() => {
              playClick();
              setInstallModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs bg-[#0F131D]">
          {/* Highlights */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="bg-[#141824] border border-[#23293D] p-3.5 rounded-2xl shadow-md">
              <span className="text-xl">🚀</span>
              <div className="font-black text-xs text-white mt-1">Full Screen</div>
              <div className="text-[10px] text-slate-400">Zero address bars</div>
            </div>
            <div className="bg-[#141824] border border-[#23293D] p-3.5 rounded-2xl shadow-md">
              <span className="text-xl">⚡</span>
              <div className="font-black text-xs text-white mt-1">Instant Boot</div>
              <div className="text-[10px] text-slate-400">0.2s launch speed</div>
            </div>
            <div className="bg-[#141824] border border-[#23293D] p-3.5 rounded-2xl shadow-md">
              <span className="text-xl">💬</span>
              <div className="font-black text-xs text-white mt-1">Offline KOT</div>
              <div className="text-[10px] text-slate-400">Local cache sync</div>
            </div>
          </div>

          {/* 1-Tap Install Button */}
          <div className="p-5 bg-[#141824] border border-[#23293D] rounded-3xl shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="font-black text-white text-xs flex items-center gap-1.5">
                <Download className="w-4 h-4 text-emerald-400" /> One-Tap Desktop/Phone Install
              </span>
              <span className="text-[9px] font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase">
                RECOMMENDED
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Add <strong>Ice &amp; Fire POS</strong> directly to your Android, iOS, Windows, or Mac home screen.
            </p>

            <button
              onClick={handleInstallClick}
              disabled={isStandalone}
              className={`w-full py-3.5 px-4 font-black text-xs sm:text-sm rounded-2xl shadow-glow-emerald flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer ${
                isStandalone
                  ? 'bg-[#1B2132] text-slate-500 cursor-default border border-[#2D364D]'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {isStandalone ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>App Already Installed &amp; Running</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-4 h-4 stroke-[2.5]" />
                  <span>Add to Home Screen / Desktop</span>
                </>
              )}
            </button>
          </div>

          {/* iOS Safari Instructions */}
          <div className="border border-[#23293D] rounded-3xl p-4 bg-[#141824] shadow-md">
            <div className="flex items-center gap-2 font-black text-white text-xs mb-2.5">
              <Apple className="w-4 h-4 text-slate-400" />
              <span>iPhone &amp; iPad Instructions (Safari)</span>
            </div>
            <ol className="space-y-2 text-xs text-slate-400 pl-1">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-black shrink-0 border border-emerald-500/20">1</span>
                <span>Open this link in <strong>Safari</strong> on your iPhone.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-black shrink-0 border border-emerald-500/20">2</span>
                <span>Tap the <strong>Share button (⎋)</strong> at the bottom center.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-black shrink-0 border border-emerald-500/20">3</span>
                <span>Scroll down and tap <strong>"Add to Home Screen" (➕)</strong>.</span>
              </li>
            </ol>
          </div>

          {/* QR Code */}
          <div className="border border-[#23293D] rounded-3xl p-4 flex items-center gap-4 bg-[#141824] shadow-md">
            <div className="bg-white p-2 rounded-2xl border border-[#23293D] shrink-0 shadow-md">
              <img src={qrUrl} alt="Scan QR" className="w-16 h-16 rounded-xl" />
            </div>
            <div>
              <div className="font-black text-white text-xs">Scan with Phone Camera</div>
              <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                Point your mobile camera at this QR code to open and install the POS on your phone instantly.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#141824] border-t border-[#23293D] flex justify-between items-center text-xs">
          <span className="text-[11px] text-slate-400">PWA 2.0 • Standalone App Experience</span>
          <button
            onClick={() => {
              playClick();
              setInstallModalOpen(false);
            }}
            className="px-5 py-2 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white rounded-xl font-bold transition border border-[#2D364D] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
