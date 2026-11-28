import React from 'react';
import { 
  X, Check, Zap, Utensils, 
  ChefHat, Boxes, Bike, BarChart3, MessageCircle, 
  Layers, ArrowRight 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { SAAS_MODULES, SAAS_PRESETS, calculateMonthlyPrice } from '../services/modulesConfig';
import { playClick, playChime } from '../services/soundService';

const ICON_MAP = {
  core_billing: Zap,
  tables_kot: Utensils,
  kitchen_kds: ChefHat,
  inventory: Boxes,
  online_orders: Bike,
  analytics_daybook: BarChart3,
  customer_crm: MessageCircle
};

export default function AddonsStoreModal() {
  const { 
    addonsModalOpen, setAddonsModalOpen, 
    activeModules, toggleModule, applyModulesPreset, 
    showToast 
  } = usePos();

  if (!addonsModalOpen) return null;

  const currentMonthly = calculateMonthlyPrice(activeModules);
  const annualPrice = Math.round(currentMonthly * 12 * 0.8);

  const handleApplyPreset = (preset) => {
    playChime();
    applyModulesPreset(preset.modules);
    showToast(`⚡ Switched to "${preset.title}" tier!`, "success");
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
              <Layers className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Modular SaaS Plan &amp; Add-ons Store
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  À La Carte Pricing
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Pay only for the features your outlet requires. Toggle on/off anytime with zero lock-in.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClick();
              setAddonsModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets Picker */}
        <div className="px-6 py-3.5 bg-[#101420] border-b border-[#23293D] flex-shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2.5 min-w-max">
            <span className="text-xs font-black text-slate-400 uppercase tracking-wider mr-1">
              Popular Packs:
            </span>
            {SAAS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handleApplyPreset(preset)}
                className="px-4 py-2 rounded-xl border border-[#23293D] bg-[#141824] hover:bg-[#1B2132] text-xs font-bold text-slate-200 hover:text-white transition flex items-center gap-2 active:scale-95 cursor-pointer shadow-md"
              >
                {preset.isPopular && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                )}
                <span>{preset.title}</span>
                <span className="font-mono text-[11px] text-emerald-400 font-black">
                  (₹{calculateMonthlyPrice(preset.modules)}/mo)
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Modules List Grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 -webkit-overflow-scrolling-touch bg-[#0F131D]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {SAAS_MODULES.map((mod) => {
              const Icon = ICON_MAP[mod.id] || Zap;
              const isActive = activeModules.includes(mod.id);

              return (
                <div
                  key={mod.id}
                  onClick={() => {
                    if (!mod.isBase) {
                      playClick();
                      toggleModule(mod.id);
                    }
                  }}
                  className={`relative p-5 rounded-3xl border transition-all select-none shadow-xl ${
                    isActive 
                      ? 'bg-[#141824] border-emerald-500/50 shadow-glow-emerald/10' 
                      : 'bg-[#101420] border-[#23293D] hover:bg-[#141824] hover:border-[#384360]'
                  } ${mod.isBase ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition border ${
                        isActive 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-glow-emerald/20' 
                          : 'bg-[#1B2132] text-slate-500 border-[#2D364D]'
                      }`}>
                        <Icon className="w-5 h-5 stroke-[2.2]" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-white leading-tight">
                            {mod.name}
                          </h4>
                          {mod.badge && (
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                              mod.isBase 
                                ? 'bg-[#1B2132] text-slate-300 border border-[#2D364D]' 
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}>
                              {mod.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-400 mt-0.5">
                          {mod.tagline}
                        </p>
                      </div>
                    </div>

                    {/* Toggle Switch */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="font-mono text-sm font-black text-white block leading-tight">
                          ₹{mod.price}
                        </span>
                        <span className="text-[10px] text-slate-500 uppercase font-bold">
                          / month
                        </span>
                      </div>

                      {mod.isBase ? (
                        <div className="w-11 h-6 rounded-full bg-emerald-500 flex items-center justify-end px-1 cursor-not-allowed">
                          <div className="w-4 h-4 rounded-full bg-slate-950 shadow-sm"></div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playClick();
                            toggleModule(mod.id);
                          }}
                          className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-0.5 cursor-pointer ${
                            isActive ? 'bg-emerald-500' : 'bg-[#23293D]'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-full bg-slate-950 shadow-sm transition-transform transform ${
                            isActive ? 'translate-x-5' : 'translate-x-0'
                          }`} />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                    {mod.description}
                  </p>

                  <div className="mt-3.5 pt-3 border-t border-[#23293D]/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-400 font-medium">
                    {mod.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 truncate">
                        <Check className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-emerald-400 stroke-[3]' : 'text-slate-600'}`} />
                        <span className="truncate text-slate-300">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Summary & Price Calculator */}
        <div className="px-6 py-5 border-t border-[#23293D] bg-[#141824] flex flex-col sm:flex-row items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Active Modules:</span>
                <span className="text-white font-mono font-black">
                  {activeModules.length} of {SAAS_MODULES.length}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-black font-mono text-emerald-400">
                  ₹{currentMonthly}
                </span>
                <span className="text-xs text-slate-400 font-semibold">/ month</span>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold ml-1">
                  ₹{annualPrice}/yr (Save 20%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => {
                playChime();
                setAddonsModalOpen(false);
                showToast("✨ Restaurant tech stack updated!", "success");
              }}
              className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-glow-emerald transition active:scale-95 cursor-pointer"
            >
              <span>Save &amp; Return to POS</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
