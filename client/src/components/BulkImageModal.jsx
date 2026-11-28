import React, { useState, useRef, useMemo } from 'react';
import { 
  X, UploadCloud, CheckCircle2, Trash2, 
  Loader2, Sparkles, ArrowRight 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { compressImage, uploadImageToFirebase } from '../services/imageService';
import { playClick, playChime } from '../services/soundService';

function findBestMatch(fileName, products) {
  if (!fileName || !products || products.length === 0) return null;
  const baseName = fileName.replace(/\.[^/.]+$/, "");
  const clean = baseName.toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();

  // 1. Direct ID match (e.g., "12.jpg", "#12.png")
  const idMatch = baseName.match(/(?:^|\D)(\d+)(?:\D|$)/);
  if (idMatch) {
    const idNum = Number(idMatch[1]);
    const foundById = products.find(p => p.id === idNum);
    if (foundById) return foundById;
  }

  // 2. Exact match
  const exact = products.find(p => p.name.toLowerCase().trim() === clean);
  if (exact) return exact;

  // 3. Substring match
  const sub = products.find(p => {
    const pClean = p.name.toLowerCase().replace(/[^a-z0-9]/g, " ").trim();
    return clean.includes(pClean) || pClean.includes(clean);
  });
  if (sub) return sub;

  // 4. Token overlap match
  const cleanTokens = clean.split(" ").filter(t => t.length > 2);
  if (cleanTokens.length > 0) {
    let bestScore = 0;
    let bestProd = null;
    for (const p of products) {
      const pClean = p.name.toLowerCase().replace(/[^a-z0-9]/g, " ");
      const pTokens = pClean.split(" ").filter(t => t.length > 2);
      let score = 0;
      for (const t of cleanTokens) {
        if (pTokens.includes(t)) score += 3;
        else if (pTokens.some(pt => pt.includes(t) || t.includes(pt))) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestProd = p;
      }
    }
    if (bestScore >= 3) return bestProd;
  }

  return null;
}

export default function BulkImageModal() {
  const { bulkModalOpen, setBulkModalOpen, products, refreshAllData, showToast } = usePos();
  const fileInputRef = useRef(null);

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'matched' | 'unmatched'
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, currentName: '' });

  // Sorted product options for the dropdown
  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  if (!bulkModalOpen) return null;

  const handleFiles = (files) => {
    if (!files || files.length === 0) return;
    playClick();

    const newItems = Array.from(files).map((file, idx) => {
      const matched = findBestMatch(file.name, products);
      return {
        id: `${Date.now()}_${idx}_${Math.random()}`,
        file,
        fileName: file.name,
        sizeKb: Math.round(file.size / 1024),
        previewUrl: URL.createObjectURL(file),
        productId: matched ? String(matched.id) : '',
        autoMatched: !!matched,
        status: 'pending' // 'pending' | 'uploading' | 'done' | 'error'
      };
    });

    setItems((prev) => [...prev, ...newItems]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const removeItem = (id) => {
    playClick();
    setItems((prev) => {
      const target = prev.find(item => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter(item => item.id !== id);
    });
  };

  const clearAll = () => {
    playClick();
    items.forEach(it => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    setItems([]);
  };

  const updateItemProduct = (itemId, prodId) => {
    playClick();
    setItems((prev) =>
      prev.map(it => it.id === itemId ? { ...it, productId: prodId, autoMatched: false } : it)
    );
  };

  const filteredItems = items.filter(it => {
    if (filter === 'matched') return !!it.productId;
    if (filter === 'unmatched') return !it.productId;
    return true;
  });

  const matchedCount = items.filter(it => !!it.productId).length;

  const handleStartUpload = async () => {
    const validItems = items.filter(it => !!it.productId);
    if (validItems.length === 0) {
      return showToast("Please assign at least one photo to a menu dish", "warning");
    }

    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < validItems.length; i++) {
      const item = validItems[i];
      const prod = products.find(p => String(p.id) === String(item.productId));
      const dishName = prod ? prod.name : item.fileName;

      setProgress({
        current: i + 1,
        total: validItems.length,
        currentName: dishName
      });

      try {
        const { blob, dataUrl } = await compressImage(item.file, 100, 250);

        const finalUrl = await uploadImageToFirebase(
          blob, 
          `${dishName.toLowerCase().replace(/[^a-z0-9]/g, '_')}.jpg`, 
          dataUrl
        );

        if (prod) {
          await api.saveProduct({
            ...prod,
            image: finalUrl
          }, prod.id);
        }

        successCount++;
        setItems(prev => prev.map(it => it.id === item.id ? { ...it, status: 'done' } : it));
      } catch (err) {
        console.error("Failed to upload image for dish:", dishName, err);
        setItems(prev => prev.map(it => it.id === item.id ? { ...it, status: 'error' } : it));
      }
    }

    setUploading(false);
    playChime();
    showToast(`Successfully updated ${successCount} dish photo${successCount === 1 ? '' : 's'}!`, "success");
    refreshAllData();

    if (successCount === validItems.length) {
      clearAll();
      setBulkModalOpen(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-2 sm:p-4 select-none animate-fade-in">
      <div className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden text-slate-100 shadow-glow-emerald/5 animate-scale-in">
        {/* Modal Header */}
        <div className="p-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div>
            <h3 className="font-black text-white text-base flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span>Bulk Upload Menu Photos</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select multiple photos &mdash; automatically compressed &amp; AI matched to menu dishes.
            </p>
          </div>
          <button
            onClick={() => {
              if (!uploading) {
                playClick();
                setBulkModalOpen(false);
              }
            }}
            disabled={uploading}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 bg-[#0F131D]">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-[#23293D] hover:border-emerald-500/50 hover:bg-[#141824] rounded-3xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 group bg-[#101420] shadow-inner"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition shadow-glow-emerald/20">
              <UploadCloud className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-black text-white">
                Click to browse or drop dish photos here
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                PNG, JPG, JPEG, WEBP &bull; Select as many files as you like
              </p>
            </div>
          </div>

          {/* List Controls & Filters */}
          {items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#23293D]">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <span className="font-black text-white">{items.length} photo{items.length === 1 ? '' : 's'}</span>
                <span className="text-slate-500">&bull;</span>
                <span className="text-emerald-400 font-black">{matchedCount} matched</span>
                {items.length - matchedCount > 0 && (
                  <span className="text-amber-400 font-bold">({items.length - matchedCount} unassigned)</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex bg-[#141824] p-1 rounded-2xl text-xs font-bold text-slate-400 border border-[#23293D]">
                  <button
                    onClick={() => {
                      playClick();
                      setFilter('all');
                    }}
                    className={`px-3 py-1 rounded-xl transition cursor-pointer ${filter === 'all' ? 'bg-emerald-500 text-slate-950 font-black shadow-glow-emerald' : 'hover:text-white'}`}
                  >
                    All ({items.length})
                  </button>
                  <button
                    onClick={() => {
                      playClick();
                      setFilter('matched');
                    }}
                    className={`px-3 py-1 rounded-xl transition cursor-pointer ${filter === 'matched' ? 'bg-emerald-500 text-slate-950 font-black shadow-glow-emerald' : 'hover:text-white'}`}
                  >
                    Matched ({matchedCount})
                  </button>
                  <button
                    onClick={() => {
                      playClick();
                      setFilter('unmatched');
                    }}
                    className={`px-3 py-1 rounded-xl transition cursor-pointer ${filter === 'unmatched' ? 'bg-emerald-500 text-slate-950 font-black shadow-glow-emerald' : 'hover:text-white'}`}
                  >
                    Unassigned ({items.length - matchedCount})
                  </button>
                </div>

                <button
                  onClick={clearAll}
                  disabled={uploading}
                  className="text-xs text-rose-400 hover:text-rose-300 font-bold px-3 py-1 rounded-xl hover:bg-rose-500/10 transition cursor-pointer border border-transparent hover:border-rose-500/20"
                >
                  Clear All
                </button>
              </div>
            </div>
          )}

          {/* Photos Review List */}
          {items.length > 0 && (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl border border-[#23293D] bg-[#141824] flex items-center justify-between gap-3 transition shadow-lg"
                >
                  {/* Thumbnail & File Name */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      className="w-12 h-12 rounded-xl object-cover border border-[#23293D] bg-[#0F131D] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate" title={item.fileName}>
                        {item.fileName}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {item.sizeKb} KB
                        {item.autoMatched && (
                          <span className="ml-1.5 text-emerald-400 font-black bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md text-[10px]">
                            Auto-matched
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Dish Selector Dropdown */}
                  <div className="flex items-center gap-2 shrink-0">
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
                    <select
                      value={item.productId}
                      onChange={(e) => updateItemProduct(item.id, e.target.value)}
                      disabled={uploading}
                      className={`text-xs font-bold rounded-xl px-3 py-2 border focus:outline-none focus:border-emerald-500/50 max-w-[170px] sm:max-w-[210px] truncate shadow-inner [color-scheme:dark] ${
                        item.productId 
                          ? 'bg-[#0F131D] border-[#23293D] text-white' 
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      }`}
                    >
                      <option value="">-- Choose Menu Dish --</option>
                      {sortedProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (₹{p.price})
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => removeItem(item.id)}
                      disabled={uploading}
                      className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upload Progress Banner */}
          {uploading && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2 shadow-glow-emerald/10">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-400">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Processing: {progress.currentName}</span>
                </span>
                <span>{progress.current} of {progress.total}</span>
              </div>
              <div className="w-full bg-[#141824] h-2.5 rounded-full overflow-hidden border border-[#23293D]">
                <div
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-[#23293D] bg-[#141824] flex items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={() => {
              playClick();
              setBulkModalOpen(false);
            }}
            disabled={uploading}
            className="px-5 py-2.5 text-xs font-bold text-slate-300 hover:text-white rounded-2xl hover:bg-[#1B2132] border border-[#23293D] transition disabled:opacity-50 cursor-pointer shadow-md"
          >
            Cancel
          </button>

          <button
            onClick={handleStartUpload}
            disabled={uploading || matchedCount === 0}
            className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl text-xs font-black shadow-glow-emerald flex items-center gap-2 transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                <span>Apply {matchedCount} Photo{matchedCount === 1 ? '' : 's'} to Menu</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
