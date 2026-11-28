import React, { useState, useEffect } from 'react';
import { X, Image as ImageIcon, Check, Loader2, Utensils } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { compressImage, uploadImageToFirebase } from '../services/imageService';
import { playClick, playChime } from '../services/soundService';

export default function ProductModal() {
  const { 
    productModalOpen, setProductModalOpen, 
    editingProduct, categories, 
    refreshAllData, showToast 
  } = usePos();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('100');
  
  // Image handling
  const [compressedBlob, setCompressedBlob] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name || '');
      setCategoryId(editingProduct.category_id || (categories[0]?.id || ''));
      setPrice(editingProduct.price || '');
      setStock(editingProduct.stock ?? '100');
      setImageUrl(editingProduct.image?.startsWith('http') ? editingProduct.image : '');
      setImagePreview(editingProduct.image || '');
      setCompressedBlob(null);
    } else {
      setName('');
      setCategoryId(categories[0]?.id || '');
      setPrice('');
      setStock('100');
      setImageUrl('');
      setImagePreview('');
      setCompressedBlob(null);
    }
  }, [editingProduct, categories, productModalOpen]);

  if (!productModalOpen) return null;

  // Instant fast image selection & compression
  const handleFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    try {
      const { blob, dataUrl } = await compressImage(file, 100, 250);
      setCompressedBlob(blob);
      setImagePreview(dataUrl);
      setImageUrl('');
    } catch (err) {
      console.error("Compression error:", err);
      showToast("Error processing image. Please try another photo.", "error");
    }
  };

  const handleUrlChange = (val) => {
    setImageUrl(val);
    setCompressedBlob(null);
    setImagePreview(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return showToast("Dish name is required", "warning");
    if (!price || Number(price) <= 0) return showToast("Enter a valid price", "warning");

    setSaving(true);
    playClick();
    try {
      let finalImageUrl = imageUrl.trim();

      // If a file was selected, fast upload with fallback
      if (compressedBlob) {
        finalImageUrl = await uploadImageToFirebase(
          compressedBlob, 
          `${name.trim().toLowerCase()}.jpg`, 
          imagePreview
        );
      }

      // Preserve existing image or fallback default
      if (!finalImageUrl) {
        finalImageUrl = editingProduct?.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=80";
      }

      // Save product immediately
      await api.saveProduct({
        name: name.trim(),
        category_id: categoryId,
        price: Number(price),
        stock: Number(stock),
        image: finalImageUrl
      }, editingProduct?.id);

      playChime();
      showToast(editingProduct ? "Dish updated successfully!" : "New dish added to menu!", "success");
      setProductModalOpen(false);
      refreshAllData();
    } catch (err) {
      console.error("Save product error:", err);
      showToast(err.message || "Failed to save dish", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 select-none animate-fade-in">
      <div className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] max-w-md w-full overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5">
        {/* Header */}
        <div className="p-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Utensils className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-black text-white text-base">
                {editingProduct ? "Edit Menu Dish" : "Add New Dish"}
              </h3>
              <p className="text-[11px] text-slate-400">Configure catalog price &amp; food photo</p>
            </div>
          </div>
          <button
            onClick={() => {
              playClick();
              setProductModalOpen(false);
            }}
            className="w-9 h-9 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs bg-[#0F131D]">
          {/* Image Upload Area */}
          <div>
            <label className="block mb-1.5 text-slate-300 font-bold">Dish Image</label>
            <div className="flex items-center gap-3">
              {/* Image Preview Box */}
              <div className="w-16 h-16 rounded-2xl bg-[#141824] border border-[#23293D] flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-500" />
                )}
              </div>

              {/* Upload Input & URL fallback */}
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={saving}
                  className="block w-full text-xs text-slate-400 file:mr-2 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-[11px] file:font-black file:bg-[#1B2132] file:text-emerald-400 hover:file:bg-[#252E44] cursor-pointer transition"
                />
                <input
                  type="url"
                  placeholder="Or paste image web link..."
                  value={imageUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  disabled={saving}
                  className="w-full px-3 py-1.5 bg-[#141824] border border-[#23293D] rounded-xl text-xs text-white placeholder:text-slate-500 focus:border-emerald-500/50 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Dish Name */}
          <div>
            <label className="block mb-1 text-slate-300 font-bold">Dish Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Cheese Burst Momos"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#141824] border border-[#23293D] rounded-2xl focus:border-emerald-500/50 focus:outline-none text-xs font-bold text-white placeholder:text-slate-500 shadow-inner"
            />
          </div>

          {/* Category & Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-300 font-bold">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#141824] border border-[#23293D] rounded-2xl focus:border-emerald-500/50 focus:outline-none text-xs font-bold text-white shadow-inner [color-scheme:dark]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 text-slate-300 font-bold">Price (₹) *</label>
              <input
                type="number"
                step="1"
                min="0"
                required
                placeholder="120"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#141824] border border-[#23293D] rounded-2xl focus:border-emerald-500/50 focus:outline-none text-xs font-mono font-black text-emerald-400 placeholder:text-slate-500 shadow-inner"
              />
            </div>
          </div>

          {/* Stock */}
          <div>
            <label className="block mb-1 text-slate-300 font-bold">Stock Quantity</label>
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#141824] border border-[#23293D] rounded-2xl focus:border-emerald-500/50 focus:outline-none text-xs font-mono font-bold text-white shadow-inner"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#23293D] flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400">
              {saving ? "Uploading..." : ""}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setProductModalOpen(false);
                }}
                disabled={saving}
                className="px-5 py-2.5 bg-[#141824] hover:bg-[#1B2132] border border-[#23293D] text-slate-300 hover:text-white rounded-2xl font-bold transition disabled:opacity-50 cursor-pointer shadow-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-black shadow-glow-emerald transition flex items-center gap-1.5 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Save Dish</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
