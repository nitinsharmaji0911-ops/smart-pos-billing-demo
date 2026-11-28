import React from 'react';
import { ShoppingBag, BarChart2, Utensils, Receipt, ChefHat } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { playClick } from '../services/soundService';

export default function MobileNav() {
  const { currentTab, setCurrentTab, isModuleActive, setTableModalOpen } = usePos();

  const navItems = [
    { id: 'pos', label: 'Terminal', icon: ShoppingBag, action: () => { playClick(); setCurrentTab('pos'); } },
    ...(isModuleActive('tables_kot') ? [{ id: 'tables', label: 'Floor', icon: Utensils, action: () => { playClick(); setTableModalOpen(true); } }] : []),
    ...(isModuleActive('kitchen_kds') ? [{ id: 'kitchen', label: 'Kitchen', icon: ChefHat, action: () => { playClick(); setCurrentTab('kitchen'); } }] : []),
    ...(isModuleActive('analytics_daybook') ? [{ id: 'dashboard', label: 'DayBook', icon: BarChart2, action: () => { playClick(); setCurrentTab('dashboard'); } }] : []),
    { id: 'orders', label: 'Invoices', icon: Receipt, action: () => { playClick(); setCurrentTab('orders'); } },
  ];

  return (
    <nav className="md:hidden fixed bottom-3 left-4 right-4 bg-[#141824]/95 backdrop-blur-xl border border-[#23293D] shadow-2xl rounded-3xl z-40 safe-bottom">
      <div className="flex items-center justify-around px-2 py-1.5">
        {navItems.map(({ id, label, icon: Icon, action }) => {
          const isActive = currentTab === id;
          return (
            <button
              key={id}
              onClick={action}
              className={`flex-1 flex flex-col items-center justify-center py-2 rounded-2xl transition-all relative ${
                isActive ? 'text-emerald-400 font-black bg-emerald-500/10 border border-emerald-500/20 shadow-glow-emerald/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="relative p-0.5">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'stroke-[2.5] scale-110 text-emerald-400' : 'stroke-[1.8]'}`} />
              </div>
              <span className={`text-[10px] tracking-tight leading-none mt-1 ${isActive ? 'font-black text-emerald-400' : 'font-semibold text-slate-400'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
