import React from 'react';
import { 
  LayoutDashboard, Receipt, Utensils, BookOpen, 
  Users, Briefcase, FileBarChart, ChefHat 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { sounds } from '../services/soundService';

export default function SidebarNav() {
  const { 
    currentTab, setCurrentTab, 
    setTableModalOpen, setCustomersModalOpen, 
    setAddonsModalOpen, isModuleActive 
  } = usePos();

  const handleNav = (tab) => {
    sounds.playClick();
    setCurrentTab(tab);
  };

  return (
    <aside className="hidden lg:flex w-20 xl:w-22 bg-[#0D1017] border-r border-[#1E2333] flex-col items-center py-3.5 space-y-2 flex-shrink-0 z-20 select-none overflow-y-auto no-scrollbar">
      {/* 1. Menu (Core Billing) */}
      <button
        onClick={() => handleNav('pos')}
        className={`w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 ${
          currentTab === 'pos'
            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-black shadow-glow-emerald'
            : 'text-slate-400 hover:text-white hover:bg-white/5 font-semibold'
        }`}
      >
        <BookOpen className="w-5 h-5 mb-1" />
        <span className="text-[10px] tracking-tight">Billing</span>
      </button>

      {/* 2. Tables (Dine-in Floor Grid) */}
      <button
        onClick={() => {
          sounds.playClick();
          setTableModalOpen(true);
        }}
        className="w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 font-semibold transition-all active:scale-95 relative"
      >
        <Utensils className="w-5 h-5 mb-1 text-amber-400" />
        <span className="text-[10px] tracking-tight">Tables</span>
        <span className="text-[8px] font-bold bg-amber-950 text-amber-400 border border-amber-500/40 px-1 py-0.2 rounded-full absolute top-1 right-1">
          Live
        </span>
      </button>

      {/* 3. Kitchen KDS */}
      <button
        onClick={() => handleNav('kitchen')}
        className={`w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 ${
          currentTab === 'kitchen'
            ? 'bg-amber-500/15 border border-amber-500/40 text-amber-400 font-black shadow-glow-amber'
            : 'text-slate-400 hover:text-white hover:bg-white/5 font-semibold'
        }`}
      >
        <ChefHat className="w-5 h-5 mb-1" />
        <span className="text-[10px] tracking-tight">Kitchen</span>
      </button>

      {/* 4. Orders / Bills */}
      <button
        onClick={() => handleNav('orders')}
        className={`w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 ${
          currentTab === 'orders'
            ? 'bg-blue-500/15 border border-blue-500/40 text-blue-400 font-black shadow-glow-blue'
            : 'text-slate-400 hover:text-white hover:bg-white/5 font-semibold'
        }`}
      >
        <Receipt className="w-5 h-5 mb-1" />
        <span className="text-[10px] tracking-tight">Orders</span>
      </button>

      {/* 5. Guests & CRM */}
      <button
        onClick={() => {
          sounds.playClick();
          setCustomersModalOpen(true);
        }}
        className="w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 font-semibold transition-all active:scale-95"
      >
        <Users className="w-5 h-5 mb-1" />
        <span className="text-[10px] tracking-tight">CRM</span>
      </button>

      {/* 6. Inventory & BOM */}
      <button
        onClick={() => handleNav('inventory')}
        className={`w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 ${
          currentTab === 'inventory'
            ? 'bg-purple-500/15 border border-purple-500/40 text-purple-400 font-black'
            : 'text-slate-400 hover:text-white hover:bg-white/5 font-semibold'
        }`}
      >
        <Briefcase className="w-5 h-5 mb-1" />
        <span className="text-[10px] tracking-tight">Inventory</span>
      </button>

      {/* 7. Reports / DayBook */}
      <button
        onClick={() => handleNav('dashboard')}
        className={`w-16 xl:w-18 py-2.5 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 ${
          currentTab === 'dashboard'
            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-black shadow-glow-emerald'
            : 'text-slate-400 hover:text-white hover:bg-white/5 font-semibold'
        }`}
      >
        <FileBarChart className="w-5 h-5 mb-1" />
        <span className="text-[10px] tracking-tight">DayBook</span>
      </button>
    </aside>
  );
}
