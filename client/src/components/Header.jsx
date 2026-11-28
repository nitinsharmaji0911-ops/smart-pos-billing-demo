import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, RefreshCw, Smartphone, Settings, 
  BarChart2, Boxes, Receipt, Zap, Printer, MoreVertical, 
  X, CheckCircle2, Utensils, ChefHat, Bike, Layers, 
  ChevronDown, Bell, Calendar, Flame, Wallet, Users, Keyboard, 
  LayoutDashboard, ShoppingBag, ShieldCheck 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { calculateMonthlyPrice } from '../services/modulesConfig';
import { sounds } from '../services/soundService';

export default function Header() {
  const { 
    currentTab, setCurrentTab, 
    todaySales, config, 
    openNewProduct, setWhatsAppModalOpen, 
    setInstallModalOpen, setPrinterModalOpen,
    printerConfig, refreshAllData,
    // SaaS Modularity
    activeModules, isModuleActive, setAddonsModalOpen,
    setTableModalOpen, setOnlineOrdersModalOpen,
    outlets, currentOutlet, setCurrentOutlet,
    // Advanced SaaS features
    setCashDrawerModalOpen, setCustomersModalOpen, 
    setCouponsModalOpen, setShortcutsModalOpen,
    staffList, currentStaff, setCurrentStaff
  } = usePos();

  const [outletMenuOpen, setOutletMenuOpen] = useState(false);
  const [staffMenuOpen, setStaffMenuOpen] = useState(false);
  const [timeString, setTimeString] = useState('');
  const outletRef = useRef(null);
  const staffRef = useRef(null);

  // Live Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const datePart = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      const timePart = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setTimeString(`${datePart}, ${timePart}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close menus when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (outletRef.current && !outletRef.current.contains(e.target)) {
        setOutletMenuOpen(false);
      }
      if (staffRef.current && !staffRef.current.contains(e.target)) {
        setStaffMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const staffName = typeof currentStaff === 'string' ? currentStaff : currentStaff?.name || 'Mason Brooks';
  const staffInitials = staffName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'MB';

  const handleTabSwitch = (tab) => {
    sounds.playClick();
    setCurrentTab(tab);
  };

  return (
    <header className="bg-[#0D1017]/95 backdrop-blur-xl text-white px-3 sm:px-5 py-2.5 flex items-center justify-between border-b border-[#1E2333] flex-shrink-0 z-30 select-none">
      {/* Left: Terminal Profile & Branch Switcher */}
      <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
        {/* Brand Terminal Pill */}
        <div className="flex items-center space-x-2.5 bg-[#141824] border border-[#23293D] px-2.5 sm:px-3 py-1.5 rounded-2xl shadow-pro">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-emerald-500 flex items-center justify-center text-white font-black text-xs shadow-2xs overflow-hidden flex-shrink-0">
            <Flame className="w-4 h-4 fill-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <h1 className="font-black text-xs sm:text-[13px] tracking-tight text-white truncate">
                {config.cafeName ? config.cafeName : "The Spice Table"}
              </h1>
            </div>
            <p className="text-[10px] text-slate-400 font-medium leading-none mt-1">
              Terminal #01 • {currentOutlet?.name?.split(' ')[0] || "Flagship"}
            </p>
          </div>
        </div>

        {/* Branch / Outlet Switcher */}
        <div className="relative hidden md:block" ref={outletRef}>
          <button
            onClick={() => setOutletMenuOpen(!outletMenuOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141824] border border-[#23293D] hover:border-slate-500 text-xs font-semibold text-slate-300 transition active:scale-95"
          >
            <span>{currentOutlet?.name || "Koramangala"}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {outletMenuOpen && (
            <div className="absolute left-0 top-11 w-64 bg-[#141824] border border-[#23293D] rounded-2xl shadow-2xl p-2 z-50 text-xs font-medium space-y-1 animate-scale-in">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Select Active Branch
              </div>
              {outlets.map((outlet) => (
                <button
                  key={outlet.id}
                  onClick={() => {
                    setCurrentOutlet(outlet);
                    setOutletMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition ${
                    currentOutlet?.id === outlet.id
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div>
                    <div className="truncate font-semibold">{outlet.name}</div>
                    <div className="text-[10px] text-slate-400">{outlet.type}</div>
                  </div>
                  {currentOutlet?.id === outlet.id && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Center-Left Plan Badge */}
        <button
          onClick={() => setAddonsModalOpen(true)}
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-900/40 transition text-xs font-bold active:scale-95"
          title="Manage SaaS Plan & Add-ons"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>SaaS Pro Active</span>
        </button>
      </div>

      {/* Center: High-Speed Cockpit View Switcher (Desktop) */}
      <div className="hidden lg:flex items-center p-1 bg-[#141824] border border-[#23293D] rounded-2xl">
        <button
          onClick={() => handleTabSwitch('pos')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
            currentTab === 'pos'
              ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Billing Terminal</span>
        </button>

        <button
          onClick={() => {
            sounds.playClick();
            setTableModalOpen(true);
          }}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5"
        >
          <Utensils className="w-3.5 h-3.5 text-amber-400" />
          <span>Floor Plan</span>
        </button>

        <button
          onClick={() => handleTabSwitch('kitchen')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            currentTab === 'kitchen'
              ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <ChefHat className="w-3.5 h-3.5" />
          <span>Kitchen KDS</span>
        </button>

        <button
          onClick={() => handleTabSwitch('dashboard')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            currentTab === 'dashboard'
              ? 'bg-blue-500 text-white shadow-glow-blue'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>DayBook</span>
        </button>
      </div>

      {/* Right Controls: Sales, Cash Drawer, Staff, Settings */}
      <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
        {/* Live Today Sales Counter */}
        <div className="flex items-center gap-2 bg-[#141824] border border-[#23293D] px-3 py-1.5 rounded-2xl">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider hidden sm:inline">Today Sales:</span>
          <span className="font-mono font-black text-xs sm:text-sm text-emerald-400 tracking-tight">
            ₹{Number(todaySales || 118650).toLocaleString('en-IN')}
          </span>
        </div>

        {/* Cash Drawer Float Button */}
        <button
          onClick={() => {
            sounds.playClick();
            setCashDrawerModalOpen(true);
          }}
          className="h-9 px-2.5 rounded-xl bg-[#141824] hover:bg-[#1A2030] border border-[#23293D] hover:border-emerald-500/50 text-emerald-400 flex items-center gap-1.5 transition active:scale-95 text-xs font-bold"
          title="Cash Drawer Register & Float (F9)"
        >
          <Wallet className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Drawer</span>
        </button>

        {/* Customer CRM Button */}
        <button
          onClick={() => {
            sounds.playClick();
            setCustomersModalOpen(true);
          }}
          className="w-9 h-9 rounded-xl bg-[#141824] hover:bg-[#1A2030] border border-[#23293D] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
          title="Customer CRM & Loyalty Points"
        >
          <Users className="w-4 h-4" />
        </button>

        {/* Keyboard Hotkeys Help */}
        <button
          onClick={() => {
            sounds.playClick();
            setShortcutsModalOpen(true);
          }}
          className="w-9 h-9 rounded-xl bg-[#141824] hover:bg-[#1A2030] border border-[#23293D] text-slate-300 hover:text-white hidden sm:flex items-center justify-center transition active:scale-95"
          title="Keyboard Hotkeys (?)"
        >
          <Keyboard className="w-4 h-4" />
        </button>

        {/* Thermal Printer Button */}
        <button
          onClick={() => {
            sounds.playClick();
            setPrinterModalOpen(true);
          }}
          className={`w-9 h-9 rounded-xl transition border flex items-center justify-center active:scale-95 ${
            printerConfig?.pairedDeviceName 
              ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40 shadow-glow-emerald' 
              : 'bg-[#141824] text-slate-300 border-[#23293D] hover:bg-[#1A2030]'
          }`}
          title="Thermal Printer Setup"
        >
          <Printer className="w-4 h-4" />
        </button>

        {/* Online Orders Bell */}
        <button
          onClick={() => {
            sounds.playClick();
            setOnlineOrdersModalOpen(true);
          }}
          className="w-9 h-9 rounded-xl bg-[#141824] hover:bg-[#1A2030] border border-[#23293D] text-slate-300 hover:text-white flex items-center justify-center transition relative active:scale-95"
          title="Online Orders & Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-2 animate-ping"></span>
          <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-2"></span>
        </button>

        {/* Active Staff Switcher Dropdown */}
        <div className="relative" ref={staffRef}>
          <button
            onClick={() => setStaffMenuOpen(!staffMenuOpen)}
            className="flex items-center gap-1.5 p-1 pl-2 rounded-xl bg-[#141824] border border-[#23293D] hover:border-slate-500 transition active:scale-95"
            title="Switch Cashier / Captain"
          >
            <span className="text-xs font-bold text-slate-200 hidden md:inline max-w-[80px] truncate">
              {staffName.split(' ')[0]}
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center text-xs font-black flex-shrink-0">
              {staffInitials}
            </div>
          </button>

          {staffMenuOpen && (
            <div className="absolute right-0 top-11 w-56 bg-[#141824] border border-[#23293D] rounded-2xl shadow-2xl p-2 z-50 text-xs font-medium space-y-1 animate-scale-in">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Switch Active Cashier / Staff
              </div>
              {staffList.map((member) => (
                <button
                  key={member.id}
                  onClick={() => {
                    setCurrentStaff(member.name);
                    setStaffMenuOpen(false);
                    sounds.playClick();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition ${
                    staffName === member.name
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div>
                    <div className="truncate font-semibold">{member.name}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{member.role}</div>
                  </div>
                  {staffName === member.name && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Settings Gear Pill */}
        <button
          onClick={() => {
            sounds.playClick();
            setWhatsAppModalOpen(true);
          }}
          className="w-9 h-9 rounded-xl bg-[#141824] hover:bg-[#1A2030] border border-[#23293D] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
          title="POS Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
