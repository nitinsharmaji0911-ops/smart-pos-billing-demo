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
    <div className="h-full flex flex-col md:flex-row overflow-hidden bg-zinc-50">
      {/* Main Catalog View (Left Rail + Products) */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header: Search Bar & Dine-In / Takeaway Mode */}
        <div className="bg-white px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-zinc-200/80 flex items-center justify-between gap-3 flex-shrink-0 z-10">
          {/* Minimalist Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              placeholder="Search dishes, burgers, pizza..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-zinc-100/70 hover:bg-zinc-100 border border-zinc-200/70 rounded-xl text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 p-0.5 text-zinc-400 hover:text-zinc-600 rounded-full"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Dine-In / Takeaway Selector */}
          <div className="flex bg-zinc-100 p-0.5 rounded-xl border border-zinc-200/70 text-xs font-medium flex-shrink-0">
            <button
              onClick={() => setOrderType('dine-in')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 text-xs ${
                orderType === 'dine-in'
                  ? 'bg-zinc-950 text-white font-semibold shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Dine-In</span>
            </button>
            <button
              onClick={() => setOrderType('takeaway')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 text-xs ${
                orderType === 'takeaway'
                  ? 'bg-zinc-950 text-white font-semibold shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Takeaway</span>
            </button>
          </div>
        </div>

        {/* Split Layout: Left Category Rail + Right Product Grid */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Vertical Category Rail */}
          <aside className="w-20 sm:w-24 md:w-28 bg-zinc-50 border-r border-zinc-200/70 flex flex-col overflow-y-auto no-scrollbar flex-shrink-0 select-none">
            {/* 1. Top Event Menu Category (Priority before All) */}
            {eventCategory && (
              <button
                onClick={() => setSelectedCategory(eventCategory.id)}
                className={`w-full py-2.5 px-1.5 flex flex-col items-center justify-center transition-all relative ${
                  selectedCategory === eventCategory.id
                    ? 'bg-amber-500/15 border-r-2 border-amber-600 text-amber-950 font-bold shadow-2xs'
                    : 'text-amber-800 hover:bg-amber-100/70 border-r-2 border-transparent font-medium bg-amber-50/50'
                }`}
              >
                <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white overflow-hidden p-0.5 mb-1 transition-all ${
                  selectedCategory === eventCategory.id 
                    ? 'ring-2 ring-amber-500 shadow-2xs scale-105' 
                    : 'border-2 border-amber-300/80 shadow-2xs'
                }`}>
                  <img
                    src={getImageSrc(eventCategory.image || '/dishes/28.jpg')}
                    alt="Event Menu"
                    className="w-full h-full object-cover rounded-lg"
                    loading="lazy"
                  />
                </div>
                <span className="text-[10px] sm:text-[11px] leading-tight text-center font-bold text-amber-900 line-clamp-2 px-0.5">
                  ⭐ Event Menu
                </span>
                <span className="text-[9px] text-amber-700 mt-0.5 font-mono font-semibold">
                  {products.filter((p) => p.category_id === eventCategory.id).length}
                </span>
              </button>
            )}

            {/* All Dishes Button */}
            <button
              onClick={() => setSelectedCategory('all')}
              className={`w-full py-2.5 px-1.5 flex flex-col items-center justify-center transition-all ${
                selectedCategory === 'all'
                  ? 'bg-white border-r-2 border-zinc-900 text-zinc-950 font-semibold shadow-2xs'
                  : 'text-zinc-500 hover:bg-zinc-100/70 border-r-2 border-transparent font-medium'
              }`}
            >
              <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden p-0.5 mb-1 transition-all ${
                selectedCategory === 'all' ? 'ring-1 ring-zinc-900/20 shadow-2xs bg-zinc-950' : 'bg-zinc-900'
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
              <span className="text-[9px] text-zinc-400 mt-0.5 font-mono">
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
                      ? 'bg-white border-r-2 border-zinc-900 text-zinc-950 font-semibold shadow-2xs'
                      : 'text-zinc-500 hover:bg-zinc-100/70 border-r-2 border-transparent font-medium'
                  }`}
                >
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white overflow-hidden p-0.5 mb-1 transition-all ${
                    isSelected ? 'ring-1 ring-zinc-900/20 shadow-2xs' : 'border border-zinc-200/50'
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
                    <div className={`w-full h-full bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-400 ${catImg ? 'hidden' : 'flex'}`}>
                      <Utensils className="w-4 h-4 opacity-40" />
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-[11px] leading-tight text-center line-clamp-2 px-0.5">
                    {c.name}
                  </span>
                  <span className="text-[9px] text-zinc-400 mt-0.5 font-mono">
                    {catCount}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Content Area: Category Header + Product Cards */}
          <main className="flex-1 flex flex-col overflow-y-auto bg-zinc-50 p-2.5 sm:p-4 pb-32 md:pb-6">
            {/* Category Header */}
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-zinc-200/70">
              <div>
                <h2 className="font-bold text-zinc-900 text-sm sm:text-base tracking-tight">
                  {activeCategoryObj.name}
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'} available
                </p>
              </div>

              {selectedCategory !== 'all' && (
                <button
                  onClick={() => setSelectedCategory('all')}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-950 bg-white border border-zinc-200 px-2.5 py-1 rounded-lg transition"
                >
                  View All
                </button>
              )}
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-zinc-400">
                <Utensils className="w-8 h-8 opacity-30 mb-2" />
                <p className="text-sm font-semibold text-zinc-700">No dishes found</p>
                <p className="text-xs text-zinc-400 mt-0.5">Try searching for something else or pick another category</p>
                <button
                  onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                  className="mt-3 px-3 py-1.5 bg-zinc-900 text-white text-xs font-semibold rounded-xl"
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
