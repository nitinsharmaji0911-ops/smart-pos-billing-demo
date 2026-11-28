import React, { useState, useMemo } from 'react';
import { Search, X, Utensils, ShoppingBag } from 'lucide-react';
import { usePos } from '../context/PosContext';
import ProductCard from '../components/ProductCard';
import CartSidebar from '../components/CartSidebar';
import { getImageSrc } from '../services/imageService';

export default function PosPage() {
  const { products, categories, orderType, setOrderType } = usePos();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'all' || p.category_id === Number(selectedCategory);
      const matchesSearch = !searchQuery.trim() || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.category_name && p.category_name.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const activeCategoryObj = useMemo(() => {
    if (selectedCategory === 'all') return { name: 'All Dishes' };
    return categories.find((c) => c.id === Number(selectedCategory)) || { name: 'Dishes' };
  }, [categories, selectedCategory]);

  const eventCategory = useMemo(() => {
    return categories.find((c) => c.id === 12 || c.name.toLowerCase().includes('event'));
  }, [categories]);

  return (
    <div className="h-full flex flex-col md:flex-row overflow-hidden bg-[#0A0C10]">
      {/* Main Catalog View (Left Rail + Products) */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header: Search Bar & Dine-In / Takeaway Mode */}
        <div className="bg-[#0D1017] px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-[#1E2333] flex items-center justify-between gap-3 flex-shrink-0 z-10">
          {/* Minimalist Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              placeholder="Search dishes, burgers, pizza... (Ctrl + K)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-[#141824] hover:bg-[#181D2C] border border-[#23293D] rounded-xl text-xs font-medium text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 p-0.5 text-slate-400 hover:text-white rounded-full"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Dine-In / Takeaway Selector */}
          <div className="flex bg-[#141824] p-0.5 rounded-xl border border-[#23293D] text-xs font-medium flex-shrink-0">
            <button
              onClick={() => setOrderType('dine-in')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 text-xs font-bold ${
                orderType === 'dine-in'
                  ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Utensils className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Dine-In</span>
            </button>
            <button
              onClick={() => setOrderType('takeaway')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 text-xs font-bold ${
                orderType === 'takeaway'
                  ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Takeaway</span>
            </button>
          </div>
        </div>

        {/* Split Layout: Left Category Rail + Right Product Grid */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Vertical Category Rail */}
          <aside className="w-20 sm:w-24 md:w-28 bg-[#0D1017] border-r border-[#1E2333] flex flex-col overflow-y-auto no-scrollbar flex-shrink-0 select-none">
            {/* 1. Top Event Menu Category (Priority before All) */}
            {eventCategory && (
              <button
                onClick={() => setSelectedCategory(eventCategory.id)}
                className={`w-full py-2.5 px-1.5 flex flex-col items-center justify-center transition-all relative ${
                  selectedCategory === eventCategory.id
                    ? 'bg-amber-500/15 border-r-2 border-amber-500 text-amber-400 font-bold shadow-glow-amber'
                    : 'text-amber-400/80 hover:bg-white/5 border-r-2 border-transparent font-medium'
                }`}
              >
                <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#141824] overflow-hidden p-0.5 mb-1 transition-all ${
                  selectedCategory === eventCategory.id 
                    ? 'ring-2 ring-amber-500 shadow-glow-amber scale-105' 
                    : 'border border-amber-500/30'
                }`}>
                  <img
                    src={getImageSrc(eventCategory.image || '/dishes/28.jpg')}
                    alt="Event Menu"
                    className="w-full h-full object-cover rounded-lg"
                    loading="lazy"
                  />
                </div>
                <span className="text-[10px] sm:text-[11px] leading-tight text-center font-bold text-amber-400 line-clamp-2 px-0.5">
                  ⭐ Event Menu
                </span>
                <span className="text-[9px] text-amber-500/80 mt-0.5 font-mono font-semibold">
                  {products.filter((p) => p.category_id === eventCategory.id).length}
                </span>
              </button>
            )}

            {/* All Dishes Button */}
            <button
              onClick={() => setSelectedCategory('all')}
              className={`w-full py-2.5 px-1.5 flex flex-col items-center justify-center transition-all ${
                selectedCategory === 'all'
                  ? 'bg-emerald-500/15 border-r-2 border-emerald-500 text-emerald-400 font-black shadow-glow-emerald'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border-r-2 border-transparent font-medium'
              }`}
            >
              <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden p-0.5 mb-1 transition-all ${
                selectedCategory === 'all' ? 'ring-2 ring-emerald-500 shadow-glow-emerald bg-[#141824]' : 'bg-[#141824] border border-[#23293D]'
              }`}>
                <img 
                  src="/logo.png" 
                  alt="All" 
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
              <span className="text-[10px] sm:text-[11px] leading-tight text-center">
                All
              </span>
              <span className="text-[9px] text-slate-500 mt-0.5 font-mono">
                {products.length}
              </span>
            </button>

            {/* Category Items List (excluding pinned Event Menu) */}
            {categories.filter((c) => c.id !== eventCategory?.id && c.name !== 'Event Menu').map((c) => {
              const isSelected = selectedCategory === c.id;
              const catCount = products.filter((p) => p.category_id === c.id).length;
              const catImg = c.image || (products.find((p) => p.category_id === c.id)?.image);

              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`w-full py-2.5 px-1.5 flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-emerald-500/15 border-r-2 border-emerald-500 text-emerald-400 font-black shadow-glow-emerald'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border-r-2 border-transparent font-medium'
                  }`}
                >
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#141824] overflow-hidden p-0.5 mb-1 transition-all ${
                    isSelected ? 'ring-2 ring-emerald-500 shadow-glow-emerald' : 'border border-[#23293D]'
                  }`}>
                    {catImg ? (
                      <img
                        src={getImageSrc(catImg)}
                        alt=""
                        className="w-full h-full object-cover rounded-lg"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextElementSibling) {
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <div className={`w-full h-full bg-[#141824] rounded-lg flex items-center justify-center text-slate-500 ${catImg ? 'hidden' : 'flex'}`}>
                      <Utensils className="w-4 h-4 opacity-40" />
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-[11px] leading-tight text-center line-clamp-2 px-0.5">
                    {c.name}
                  </span>
                  <span className="text-[9px] text-slate-500 mt-0.5 font-mono">
                    {catCount}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Content Area: Category Header + Product Cards */}
          <main className="flex-1 flex flex-col overflow-y-auto bg-[#0A0C10] p-2.5 sm:p-4 pb-32 md:pb-6">
            {/* Category Header */}
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#1E2333]">
              <div>
                <h2 className="font-bold text-white text-sm sm:text-base tracking-tight">
                  {activeCategoryObj.name}
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'} available
                </p>
              </div>

              {selectedCategory !== 'all' && (
                <button
                  onClick={() => setSelectedCategory('all')}
                  className="text-xs font-semibold text-slate-300 hover:text-white bg-[#141824] hover:bg-[#181D2C] border border-[#23293D] px-2.5 py-1 rounded-lg transition"
                >
                  View All
                </button>
              )}
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500">
                <Utensils className="w-8 h-8 opacity-30 mb-2" />
                <p className="text-sm font-semibold text-slate-300">No dishes found</p>
                <p className="text-xs text-slate-500 mt-0.5">Try searching for something else or pick another category</p>
                <button
                  onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                  className="mt-3 px-3 py-1.5 bg-emerald-500 text-slate-950 text-xs font-bold rounded-xl shadow-glow-emerald"
                >
                  Show All Dishes
                </button>
              </div>
            ) : (
              /* Product Grid: 2 columns on mobile, 3-4 on larger displays */
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {filteredProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Cart Tray */}
      <CartSidebar />
    </div>
  );
}
