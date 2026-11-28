import React, { useState, useEffect, useMemo } from 'react';
import { 
  Boxes, Plus, Search, Edit2, Trash2, UtensilsCrossed, 
  Sparkles, Layers, AlertTriangle, ArrowDownLeft, CheckCircle2, 
  RefreshCw, PackagePlus, DollarSign 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { getImageSrc } from '../services/imageService';
import { playClick, playChime } from '../services/soundService';

export default function InventoryPage() {
  const { products, categories, openNewProduct, openEditProduct, setBulkModalOpen, refreshAllData, showToast } = usePos();
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'raw'
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');

  // Raw inventory state
  const [rawMaterials, setRawMaterials] = useState([]);
  const [loadingRaw, setLoadingRaw] = useState(false);
  const [restockModalItem, setRestockModalItem] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockCost, setRestockCost] = useState('');

  const fetchRawInventory = async () => {
    try {
      setLoadingRaw(true);
      const res = await api.getRawInventory();
      if (res && Array.isArray(res)) {
        setRawMaterials(res);
      }
    } catch (err) {
      console.warn("Failed to load raw inventory", err);
    } finally {
      setLoadingRaw(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'raw') {
      fetchRawInventory();
    }
  }, [activeTab]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCat === 'all' || p.category_id === Number(selectedCat);
      const matchSearch = !search.trim() || 
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.category_name && p.category_name.toLowerCase().includes(search.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [products, selectedCat, search]);

  const filteredRaw = useMemo(() => {
    if (!search.trim()) return rawMaterials;
    return rawMaterials.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));
  }, [rawMaterials, search]);

  const handleDelete = async (id, name) => {
    playClick();
    if (!window.confirm(`Are you sure you want to remove "${name}" from the menu?`)) return;
    try {
      await api.deleteProduct(id);
      showToast(`"${name}" removed successfully`, "info");
      refreshAllData();
    } catch (err) {
      showToast(err.message || "Failed to delete item", "error");
    }
  };

  const handleInwardStock = async (e) => {
    e.preventDefault();
    if (!restockModalItem) return;
    const qty = parseFloat(restockQty);
    if (!qty || qty <= 0) {
      showToast("Enter valid quantity", "warning");
      return;
    }

    try {
      await api.addRawStock(restockModalItem.id, qty, parseFloat(restockCost) || 0);
      playChime();
      showToast(`Added ${qty} ${restockModalItem.unit} to ${restockModalItem.name}`, "success");
      setRestockModalItem(null);
      setRestockQty('');
      setRestockCost('');
      fetchRawInventory();
    } catch (err) {
      showToast(err.message || "Failed to add stock", "error");
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 pb-28 md:pb-12 space-y-6 -webkit-overflow-scrolling-touch bg-[#0A0C10] text-slate-100 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23293D] pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-glow-emerald/20">
              <Boxes className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Menu Catalog &amp; Raw Inventory
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage recipes, pricing, stock deductions, and raw ingredient procurement
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeTab === 'menu' ? (
            <>
              <button
                onClick={() => {
                  playClick();
                  setBulkModalOpen(true);
                }}
                className="px-4 py-2.5 bg-[#141824] hover:bg-[#1B2132] text-slate-200 hover:text-white rounded-2xl text-xs font-bold border border-[#23293D] hover:border-[#35405A] flex items-center gap-2 transition active:scale-95 shrink-0 shadow-lg cursor-pointer"
                title="Bulk Upload Dish Photos"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Bulk Photos</span>
              </button>

              <button
                onClick={() => {
                  playClick();
                  openNewProduct();
                }}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl text-xs font-black flex items-center gap-2 transition active:scale-95 shrink-0 shadow-glow-emerald cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Add Dish</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                playClick();
                fetchRawInventory();
              }}
              className="px-4 py-2.5 bg-[#141824] hover:bg-[#1B2132] text-slate-200 hover:text-white rounded-2xl text-xs font-bold border border-[#23293D] hover:border-[#35405A] flex items-center gap-2 transition active:scale-95 shrink-0 shadow-lg cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingRaw ? 'animate-spin' : ''}`} />
              <span>Refresh Stock</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Toggle: Menu Catalog vs Raw Materials */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            playClick();
            setActiveTab('menu');
          }}
          className={`px-5 py-2.5 rounded-2xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
            activeTab === 'menu'
              ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
              : 'bg-[#141824] text-slate-300 hover:text-white hover:bg-[#1B2132] border border-[#23293D]'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          <span>Menu Dishes ({products.length})</span>
        </button>

        <button
          onClick={() => {
            playClick();
            setActiveTab('raw');
          }}
          className={`px-5 py-2.5 rounded-2xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
            activeTab === 'raw'
              ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
              : 'bg-[#141824] text-slate-300 hover:text-white hover:bg-[#1B2132] border border-[#23293D]'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Raw Materials &amp; BOM ({rawMaterials.length || 10})</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#141824] p-3 sm:p-4 rounded-3xl border border-[#23293D] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder={activeTab === 'menu' ? "Search dishes or categories..." : "Search raw materials..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-[#0F131D] border border-[#23293D] focus:border-emerald-500/50 rounded-2xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none transition shadow-inner"
          />
        </div>

        {activeTab === 'menu' && (
          <div className="w-full sm:w-auto">
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="w-full sm:w-auto px-4 py-2.5 bg-[#0F131D] border border-[#23293D] rounded-2xl text-xs font-bold text-slate-200 focus:outline-none focus:border-emerald-500/50 cursor-pointer shadow-inner [color-scheme:dark]"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* VIEW 1: MENU DISHES */}
      {activeTab === 'menu' && (
        <>
          {/* MOBILE VIEW: Clean Dish Cards */}
          <div className="md:hidden space-y-3">
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-slate-500 text-xs font-medium">
                No dishes found matching your search.
              </div>
            ) : (
              filtered.map((p) => {
                const isOutOfStock = p.stock !== null && p.stock <= 0;
                return (
                  <div
                    key={p.id}
                    className="bg-[#141824] p-4 rounded-3xl border border-[#23293D] shadow-xl flex items-center justify-between gap-3 text-slate-100"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-2xl bg-[#0F131D] border border-[#23293D] overflow-hidden flex items-center justify-center shrink-0">
                        {p.image ? (
                          <img
                            src={getImageSrc(p.image)}
                            alt={p.name}
                            className="w-full h-full object-cover"
                            onError={(e) => (e.currentTarget.style.display = 'none')}
                          />
                        ) : (
                          <UtensilsCrossed className="w-5 h-5 text-slate-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-white truncate">{p.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                            {p.category_name || "General"}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                            isOutOfStock 
                              ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' 
                              : 'text-slate-400 bg-[#0F131D] border-[#23293D]'
                          }`}>
                            {isOutOfStock ? 'Out of stock' : `${p.stock ?? 100} in stock`}
                          </span>
                        </div>
                        <div className="font-mono font-black text-sm text-emerald-400 mt-1">
                          ₹{Number(p.price).toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          playClick();
                          openEditProduct(p);
                        }}
                        className="w-9 h-9 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 border border-[#2D364D] flex items-center justify-center transition active:scale-95"
                      >
                        <Edit2 className="w-4 h-4 text-emerald-400" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id, p.name)}
                        className="w-9 h-9 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 flex items-center justify-center transition active:scale-95"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* DESKTOP TABLE VIEW */}
          <div className="hidden md:block bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl overflow-hidden text-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#23293D] bg-[#101420] text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Dish</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 font-mono">Price</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#23293D]/60 text-xs">
                {filtered.map((p) => {
                  const isOutOfStock = p.stock !== null && p.stock <= 0;
                  return (
                    <tr key={p.id} className="hover:bg-[#181E2E] transition">
                      <td className="py-3 px-5 flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-[#0F131D] border border-[#23293D] overflow-hidden flex items-center justify-center shrink-0">
                          {p.image ? (
                            <img
                              src={getImageSrc(p.image)}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              onError={(e) => (e.currentTarget.style.display = 'none')}
                            />
                          ) : (
                            <UtensilsCrossed className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                        <span className="font-bold text-sm text-white">{p.name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[10px] text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20">
                          {p.category_name || "General"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-black text-emerald-400 text-sm">
                        ₹{Number(p.price).toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`font-bold text-[10px] px-2.5 py-0.5 rounded-lg border ${
                          isOutOfStock 
                            ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' 
                            : 'text-slate-400 bg-[#0F131D] border-[#23293D]'
                        }`}>
                          {isOutOfStock ? 'Out of stock' : `${p.stock ?? 100} units`}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right space-x-2">
                        <button
                          onClick={() => {
                            playClick();
                            openEditProduct(p);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 border border-[#2D364D] font-bold text-xs transition active:scale-95 cursor-pointer shadow-md"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold text-xs transition active:scale-95 cursor-pointer shadow-md"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* VIEW 2: RAW MATERIALS & BOM INVENTORY */}
      {activeTab === 'raw' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Tracked Ingredients</span>
              <span className="font-mono text-2xl font-black text-white mt-1 block">{rawMaterials.length}</span>
              <span className="text-[10px] text-slate-500">Dairy, vegetables, grains, sauces &amp; spices</span>
            </div>

            <div className="p-5 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Low Stock Alerts</span>
              <span className="font-mono text-2xl font-black text-rose-400 mt-1 block">
                {rawMaterials.filter(r => r.isLowStock).length}
              </span>
              <span className="text-[10px] text-rose-400/80 font-semibold">Needs immediate restock</span>
            </div>

            <div className="p-5 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Inventory Valuation</span>
              <span className="font-mono text-2xl font-black text-emerald-400 mt-1 block">
                ₹{rawMaterials.reduce((sum, r) => sum + (Number(r.stock_qty) * Number(r.cost_per_unit || 0)), 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-slate-500">At standard procurement cost</span>
            </div>
          </div>

          {/* Raw Materials Table */}
          <div className="bg-[#141824] rounded-3xl border border-[#23293D] shadow-xl overflow-hidden text-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#23293D] bg-[#101420] text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Raw Material</th>
                  <th className="py-3.5 px-4 font-mono">Current Stock</th>
                  <th className="py-3.5 px-4 font-mono">Reorder Alert</th>
                  <th className="py-3.5 px-4 font-mono">Cost / Unit</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Inward Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#23293D]/60 text-xs">
                {filteredRaw.map((item) => (
                  <tr key={item.id} className="hover:bg-[#181E2E] transition">
                    <td className="py-3 px-5 font-bold text-white">
                      {item.name}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-200">
                      {item.stock_qty} {item.unit}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {item.min_alert_qty} {item.unit}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-300">
                      ₹{item.cost_per_unit || 0} / {item.unit}
                    </td>
                    <td className="py-3 px-4">
                      {item.isLowStock ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-black flex items-center gap-1 w-max">
                          <AlertTriangle className="w-3 h-3" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold w-max block">
                          Adequate
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        onClick={() => {
                          playClick();
                          setRestockModalItem(item);
                          setRestockQty('');
                          setRestockCost('');
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition active:scale-95 shadow-glow-emerald flex items-center gap-1.5 ml-auto cursor-pointer"
                      >
                        <PackagePlus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Add Stock</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inward Stock Modal */}
      {restockModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <form
            onSubmit={handleInwardStock}
            className="bg-[#11141D] rounded-3xl p-6 border border-[#23293D] shadow-2xl w-full max-w-sm space-y-4 text-slate-100 shadow-glow-emerald/5"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-black text-base text-white">
                Inward Stock: {restockModalItem.name}
              </h4>
              <button
                type="button"
                onClick={() => setRestockModalItem(null)}
                className="w-8 h-8 rounded-full bg-[#1B2132] hover:bg-[#252E44] flex items-center justify-center text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Current Stock: <strong className="text-white font-mono">{restockModalItem.stock_qty} {restockModalItem.unit}</strong>
            </p>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Quantity to Add ({restockModalItem.unit}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.1"
                placeholder="e.g. 10"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] font-mono text-sm font-black text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Purchase Incurred Cost (₹) (Optional - auto records petty cash)
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 500"
                value={restockCost}
                onChange={(e) => setRestockCost(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] font-mono text-sm font-black text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRestockModalItem(null)}
                className="flex-1 py-2.5 rounded-2xl border border-[#23293D] text-xs font-bold text-slate-300 hover:text-white hover:bg-[#1B2132]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-glow-emerald transition active:scale-95"
              >
                Confirm Inward
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
