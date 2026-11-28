import React, { lazy, Suspense } from 'react';
import { PosProvider, usePos } from './context/PosContext';
import Header from './components/Header';
import MobileNav from './components/MobileNav';
import SidebarNav from './components/SidebarNav';
import PosPage from './pages/PosPage';
import ToastContainer from './components/ToastContainer';
import { Smartphone, X } from 'lucide-react';

// Lazy load secondary routes & heavy modals for instant POS loading
const DayBookPage = lazy(() => import('./pages/DayBookPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const KitchenPage = lazy(() => import('./pages/KitchenPage'));

const ProductModal = lazy(() => import('./components/ProductModal'));
const BulkImageModal = lazy(() => import('./components/BulkImageModal'));
const WhatsAppModal = lazy(() => import('./components/WhatsAppModal'));
const ThermalReceiptModal = lazy(() => import('./components/ThermalReceiptModal'));
const PrinterModal = lazy(() => import('./components/PrinterModal'));
const InstallModal = lazy(() => import('./components/InstallModal'));
const AddonsStoreModal = lazy(() => import('./components/AddonsStoreModal'));
const TableSelectorModal = lazy(() => import('./components/TableSelectorModal'));
const TenderCashModal = lazy(() => import('./components/TenderCashModal'));
const OnlineOrdersModal = lazy(() => import('./components/OnlineOrdersModal'));

// Enterprise SaaS Modals
const CashDrawerModal = lazy(() => import('./components/CashDrawerModal'));
const CouponsModal = lazy(() => import('./components/CouponsModal'));
const CustomersModal = lazy(() => import('./components/CustomersModal'));
const SplitBillModal = lazy(() => import('./components/SplitBillModal'));
const TransferTableModal = lazy(() => import('./components/TransferTableModal'));
const ShortcutsModal = lazy(() => import('./components/ShortcutsModal'));

function AppContent() {
  const { currentTab, showPwaBanner, setShowPwaBanner, setInstallModalOpen, config } = usePos();

  const handleDismissBanner = () => {
    setShowPwaBanner(false);
    sessionStorage.setItem("pwaBannerDismissed", "true");
  };

  return (
    <div className="bg-[#0A0C10] text-slate-100 flex flex-col h-screen overflow-hidden select-none antialiased">
      {/* Top Header */}
      <Header />

      {/* Minimal PWA Install Banner */}
      {showPwaBanner && (
        <div className="mx-4 my-2 px-4 py-2 bg-[#141824]/95 backdrop-blur-md rounded-2xl border border-[#23293D] shadow-pro text-slate-200 flex items-center justify-between text-xs z-20 transition">
          <div className="flex items-center gap-3 overflow-hidden">
            <img src="/icon-192.png" alt="App Icon" className="w-8 h-8 rounded-xl border border-white/10 shadow-2xs flex-shrink-0" />
            <div className="truncate">
              <p className="font-bold text-xs text-white flex items-center gap-1.5">
                {config.cafeName || "The Spice Table"}
                <span className="text-[9px] bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded-full font-semibold">SAAS PRO</span>
              </p>
              <p className="text-[11px] text-slate-400 font-normal">Add to desktop for sub-second keyboard cashier billing</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setInstallModalOpen(true)}
              className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black text-xs flex items-center gap-1.5 transition active:scale-95 shadow-glow-emerald"
            >
              <Smartphone className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Install</span>
            </button>
            <button
              onClick={handleDismissBanner}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace with Permanent Left Navigation Rail */}
      <div className="flex-1 flex overflow-hidden">
        <SidebarNav />
        <main className="flex-1 overflow-hidden relative pb-14 md:pb-0">
          {currentTab === 'pos' && <PosPage />}
          <Suspense fallback={<div className="h-full flex items-center justify-center text-zinc-400 text-xs">Loading module...</div>}>
            {currentTab === 'dashboard' && <DayBookPage />}
            {currentTab === 'inventory' && <InventoryPage />}
            {currentTab === 'orders' && <OrdersPage />}
            {currentTab === 'kitchen' && <KitchenPage />}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Modals & Overlays (Loaded on demand) */}
      <Suspense fallback={null}>
        <ProductModal />
        <BulkImageModal />
        <WhatsAppModal />
        <ThermalReceiptModal />
        <PrinterModal />
        <InstallModal />
        <AddonsStoreModal />
        <TableSelectorModal />
        <TenderCashModal />
        <OnlineOrdersModal />
        <CashDrawerModal />
        <CouponsModal />
        <CustomersModal />
        <SplitBillModal />
        <TransferTableModal />
        <ShortcutsModal />
      </Suspense>
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <PosProvider>
      <AppContent />
    </PosProvider>
  );
}
