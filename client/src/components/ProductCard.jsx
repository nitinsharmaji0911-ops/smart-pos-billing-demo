import React from 'react';
import { Plus, Minus, UtensilsCrossed } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { getImageSrc } from '../services/imageService';
import { sounds } from '../services/soundService';

export default function ProductCard({ product }) {
  const { cart, addToCart, updateCartQty, removeFromCart } = usePos();
  const cartItem = cart.find((item) => item.id === product.id);
  const qtyInCart = cartItem ? cartItem.qty : 0;
  const isSelected = qtyInCart > 0;
  const isOutOfStock = product.stock !== null && product.stock !== undefined && product.stock <= 0;

  // Detect non-veg vs veg from name or category
  const isNonVeg = /chicken|mutton|fish|prawn|egg|meat/i.test(product.name || "") ||
                   /chicken|mutton|fish|prawn|egg|meat/i.test(product.category_name || "");

  const handleCardClick = () => {
    if (isOutOfStock) return;
    sounds.playBeep();
    addToCart(product);
  };

  return (
    <div 
      onClick={handleCardClick}
      className={`rounded-2.5xl sm:rounded-3xl border transition-all duration-150 flex flex-col justify-between p-2.5 sm:p-3 select-none cursor-pointer active:scale-[0.98] group relative ${
        isSelected 
          ? 'bg-[#181F30] border-emerald-500/80 ring-2 ring-emerald-500/30 shadow-glow-emerald' 
          : 'bg-[#141824] border-[#23293D] hover:border-slate-500 hover:bg-[#1A2030] shadow-pro'
      }`}
      role="button"
      tabIndex={0}
      aria-label={`${product.name}, ${isSelected ? `${qtyInCart} in bill` : 'Tap to add'}`}
    >
      {/* Product Image Area */}
      <div className="relative aspect-[4/3] w-full rounded-2xl bg-[#0D1017] overflow-hidden flex items-center justify-center mb-2.5 flex-shrink-0">
        {product.image ? (
          <img
            src={getImageSrc(product.image)}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-300 ${isSelected ? 'scale-105' : 'group-hover:scale-105'}`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'flex';
              }
            }}
          />
        ) : null}

        {/* Fallback pattern */}
        <div
          className={`w-full h-full flex flex-col items-center justify-center bg-[#0D1017] text-slate-500 ${
            product.image ? 'hidden' : 'flex'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5 opacity-40 mb-1" />
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {product.category_name || "Dish"}
          </span>
        </div>

        {/* Veg / Non-Veg Indicator (Top-Left) */}
        <div className="absolute top-2 left-2 z-10">
          {isNonVeg ? (
            <span className="bg-slate-950/80 backdrop-blur-md text-rose-400 border border-rose-500/30 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              <span>Non-Veg</span>
            </span>
          ) : (
            <span className="bg-slate-950/80 backdrop-blur-md text-emerald-400 border border-emerald-500/30 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Veg</span>
            </span>
          )}
        </div>

        {/* High-Contrast Price Badge (Top-Right on Image) */}
        <div className="absolute top-2 right-2 z-10">
          <span className="bg-slate-950/85 backdrop-blur-md border border-white/10 text-emerald-400 font-mono font-black text-xs px-2 py-0.5 rounded-xl shadow-sm">
            ₹{Number(product.price).toFixed(0)}
          </span>
        </div>

        {/* In-Cart Pill Badge */}
        {isSelected && (
          <div className="absolute bottom-2 right-2 z-10 bg-emerald-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-lg shadow-glow-emerald">
            {qtyInCart} in cart
          </div>
        )}

        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center z-20">
            <span className="px-3 py-1 rounded-xl bg-rose-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-sm">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Dish Name & Subtitle */}
      <div className="flex-1 min-h-[36px] mb-2 px-0.5">
        <h4 className="font-extrabold text-xs sm:text-[13px] text-white line-clamp-1 leading-snug group-hover:text-emerald-400 transition-colors">
          {product.name}
        </h4>
        <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5 font-medium">
          {product.category_name ? `${product.category_name} specialty` : "Chef recommended selection"}
        </p>
      </div>

      {/* Bottom Bar: Price & Stepper / Add button */}
      <div className="flex items-center justify-between gap-1 pt-2 border-t border-[#1E2333]">
        <div className="font-mono font-black text-xs sm:text-sm text-emerald-400">
          ₹{Number(product.price).toFixed(2)}
        </div>

        {isSelected ? (
          <div 
            className="flex items-center gap-1 bg-[#0D1017] border border-[#23293D] rounded-xl p-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                sounds.playClick();
                updateCartQty(product.id, -1);
              }}
              className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition active:scale-90"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3 h-3 stroke-[2.5]" />
            </button>
            <span className="font-mono text-xs font-black w-4 text-center text-white">
              {qtyInCart}
            </span>
            <button
              onClick={() => {
                sounds.playBeep();
                updateCartQty(product.id, 1);
              }}
              className="w-6 h-6 rounded-lg flex items-center justify-center text-emerald-400 hover:text-emerald-300 hover:bg-white/10 transition active:scale-90"
              aria-label="Increase quantity"
            >
              <Plus className="w-3 h-3 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCardClick();
            }}
            disabled={isOutOfStock}
            className={`w-7 h-7 rounded-xl flex items-center justify-center transition active:scale-90 ${
              isOutOfStock 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-[#1E2436] hover:bg-emerald-500 hover:text-slate-950 text-slate-200 border border-[#2A3147] shadow-sm'
            }`}
            title="Add to current bill"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        )}
      </div>
    </div>
  );
}
