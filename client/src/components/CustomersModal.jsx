import React, { useState, useEffect } from 'react';
import { 
  X, Users, Search, Plus, Award, Phone, Mail, 
  MessageCircle, CheckCircle2, DollarSign, Calendar 
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { playClick, playChime } from '../services/soundService';

export default function CustomersModal() {
  const { 
    customersModalOpen, setCustomersModalOpen, 
    setCustomerPhone, setCustomerName, setSelectedCustomer, 
    config, showToast 
  } = usePos();

  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // New customer inputs
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const fetchCustomers = async (query = '') => {
    try {
      setLoading(true);
      const res = await api.getCustomers(query);
      if (res && Array.isArray(res)) {
        setCustomers(res);
      }
    } catch (err) {
      console.warn("Failed to fetch customers", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customersModalOpen) {
      fetchCustomers(search);
    }
  }, [customersModalOpen, search]);

  if (!customersModalOpen) return null;

  const handleSelectCustomer = (cust) => {
    playChime();
    setCustomerPhone(cust.phone || '');
    setCustomerName(cust.name || '');
    setSelectedCustomer(cust);
    showToast(`Loaded ${cust.name} (${cust.loyalty_points || 0} pts)`, "success");
    setCustomersModalOpen(false);
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) {
      showToast("Name and phone number are required", "warning");
      return;
    }

    try {
      const res = await api.createCustomer({
        name: newName.trim(),
        phone: newPhone.trim(),
        email: newEmail.trim() || null
      });

      if (res && res.customer) {
        playChime();
        showToast(`Customer "${newName}" registered!`, "success");
        handleSelectCustomer(res.customer);
        setShowAddForm(false);
        setNewName('');
        setNewPhone('');
        setNewEmail('');
      }
    } catch (err) {
      showToast(err.message || "Failed to create customer", "error");
    }
  };

  const handleSendWhatsAppPromo = (cust) => {
    playClick();
    const cafe = config.cafeName || "The Spice Table";
    const pts = cust.loyalty_points || 0;
    const msg = `Namaste ${cust.name}! 🌟\nThank you for being our valued patron at *${cafe}*.\n\nYou currently have *${pts} Loyalty Points* available in your account!\nShow this message on your next visit to redeem special perks & discounts.\n\nSee you soon! 🍽️`;
    const clean = String(cust.phone || "").replace(/\D/g, "");
    const target = clean.length === 10 ? `91${clean}` : clean;
    const url = `https://wa.me/${target}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div 
        className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-scale-in text-slate-100 shadow-glow-emerald/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824] flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-glow-emerald/20">
              <Users className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Customer Directory &amp; Loyalty CRM
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2 py-0.5 rounded-full uppercase">
                  CRM Pro
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Lifetime spend metrics, loyalty balance accrual &amp; WhatsApp marketing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                playClick();
                setShowAddForm(!showAddForm);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition flex items-center gap-1.5 shadow-glow-emerald active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{showAddForm ? "View Directory" : "Add Customer"}</span>
            </button>
            <button
              onClick={() => {
                playClick();
                setCustomersModalOpen(false);
              }}
              className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 -webkit-overflow-scrolling-touch bg-[#0F131D]">
          {showAddForm ? (
            /* Add Customer Form */
            <form onSubmit={handleCreateCustomer} className="max-w-md mx-auto bg-[#141824] p-6 rounded-3xl border border-[#23293D] shadow-xl space-y-4">
              <h4 className="font-black text-base text-white text-center">
                Create New Customer Profile
              </h4>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Arjun Sharma"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] text-xs font-bold text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Phone Number (10 digits) *</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] font-mono text-xs font-bold text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="e.g. arjun@example.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#23293D] bg-[#0F131D] text-xs text-white focus:outline-none focus:border-emerald-500/50 shadow-inner"
                />
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-[#23293D] text-xs font-bold text-slate-300 hover:text-white hover:bg-[#1B2132]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-glow-emerald transition active:scale-95 cursor-pointer"
                >
                  Save &amp; Select
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                <input
                  type="text"
                  placeholder="Search customer by name or 10-digit mobile number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-[#141824] rounded-2xl border border-[#23293D] text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50 shadow-xl"
                />
              </div>

              {/* Customer Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {customers.length === 0 ? (
                  <div className="col-span-full py-16 text-center text-slate-500 text-xs">
                    {loading ? "Searching customer records..." : "No customers found. Click \"Add Customer\" to register."}
                  </div>
                ) : (
                  customers.map((cust) => (
                    <div
                      key={cust.id}
                      className="p-4 rounded-3xl bg-[#141824] border border-[#23293D] shadow-xl hover:border-emerald-500/30 transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-black text-sm text-white">
                              {cust.name}
                            </h4>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                              <Phone className="w-3 h-3 text-slate-500" />
                              <span>{cust.phone}</span>
                            </div>
                          </div>

                          {/* Loyalty Badge */}
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black">
                            <Award className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{cust.loyalty_points || 0} pts</span>
                          </div>
                        </div>

                        {/* Customer Lifetime Metrics */}
                        <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 rounded-2xl bg-[#0F131D] border border-[#23293D] text-[11px]">
                          <div>
                            <span className="text-slate-400 block text-[10px] font-bold">Lifetime Visits</span>
                            <span className="font-bold text-white">{cust.visit_count || 1} orders</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-bold">Total Spend</span>
                            <span className="font-mono font-black text-emerald-400">
                              ₹{Number(cust.total_spend || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-4 pt-3 border-t border-[#23293D]/60 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleSendWhatsAppPromo(cust)}
                          className="px-3 py-1.5 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-emerald-400 border border-[#2D364D] text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer"
                          title="Send loyalty promo on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                          <span>WhatsApp Deal</span>
                        </button>

                        <button
                          onClick={() => handleSelectCustomer(cust)}
                          className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-glow-emerald transition active:scale-95 flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Select for Bill</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#23293D] bg-[#141824] flex items-center justify-between text-xs text-slate-400 flex-shrink-0">
          <span>Points earn rate: <strong className="text-emerald-400">1 point per ₹20 spent</strong> (1 pt = ₹1 discount on checkout).</span>
          <button
            onClick={() => {
              playClick();
              setCustomersModalOpen(false);
            }}
            className="px-5 py-2 rounded-xl bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white font-bold transition border border-[#2D364D] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
