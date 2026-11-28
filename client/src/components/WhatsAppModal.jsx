import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Check, Send, HelpCircle, ChevronDown, Play, Copy, Smartphone, ShieldCheck, Zap } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { api } from '../services/api';
import { playClick, playChime } from '../services/soundService';

export default function WhatsAppModal() {
  const { whatsAppModalOpen, setWhatsAppModalOpen, whatsAppConfig, setWhatsAppConfig, showToast } = usePos();

  const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'cloud'
  const [phoneId, setPhoneId] = useState('');
  const [token, setToken] = useState('');
  const [autoSend, setAutoSend] = useState(true);
  const [testPhone, setTestPhone] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sampleCopied, setSampleCopied] = useState(false);

  useEffect(() => {
    if (whatsAppConfig) {
      setPhoneId(whatsAppConfig.phoneNumberId || '');
      setToken(whatsAppConfig.hasToken ? '••••••••••••••••' : '');
      setAutoSend(whatsAppConfig.autoSendOnCheckout !== false);
    }
  }, [whatsAppConfig, whatsAppModalOpen]);

  if (!whatsAppModalOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    playClick();
    try {
      const payload = {
        phoneNumberId: phoneId.trim(),
        autoSendOnCheckout: autoSend
      };
      if (token && !token.startsWith('••••')) {
        payload.token = token.trim();
      }
      await api.updateWhatsAppConfig(payload);
      playChime();
      showToast("WhatsApp settings saved!", "success");
      const updated = await api.getWhatsAppStatus();
      setWhatsAppConfig(updated);
      setWhatsAppModalOpen(false);
    } catch (err) {
      showToast(err.message || "Failed to save WhatsApp config", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleTestManual = async () => {
    const cleanPhone = testPhone.replace(/\D/g, "");
    setTesting(true);
    setTestResult(null);
    playClick();
    try {
      const res = await api.testWhatsApp(cleanPhone);
      if (res.directWaUrl) {
        window.open(res.directWaUrl, '_blank');
        showToast("Opening WhatsApp test chat...", "info");
        setTestResult({ ok: true, msg: "✅ WhatsApp chat opened! Check your WhatsApp window to send the test receipt." });
      }
    } catch (err) {
      setTestResult({ ok: false, msg: `❌ Error: ${err.message}` });
    } finally {
      setTesting(false);
    }
  };

  const handleCopySample = async () => {
    playClick();
    const sampleMsg = `*ICE & FIRE*
*THE PLACE OF TASTE*
*TAX INVOICE / CASH RECEIPT*
----------------------------------------
*Bill No:* #101
*Date:* ${new Date().toLocaleDateString('en-IN')}
*Order Type:* DINE-IN
*Customer:* Rahul Sharma
----------------------------------------
*ITEMS ORDERED:*
- *Cold Coffee* x 1 = Rs. 120.00
- *Grilled Sandwich* x 1 = Rs. 140.00
----------------------------------------
Subtotal: Rs. 260.00
GST (5%): Rs. 13.00
*TOTAL: Rs. 273.00*
Payment Mode: UPI
----------------------------------------
*Thank you for visiting Ice & Fire!*
*Please visit us again. Have a great day!*`;

    try {
      await navigator.clipboard.writeText(sampleMsg);
      setSampleCopied(true);
      playChime();
      showToast("Sample bill copied to clipboard!", "success");
      setTimeout(() => setSampleCopied(false), 2500);
    } catch (err) {
      showToast("Failed to copy sample: " + err.message, "warning");
    }
  };

  const handleTestCloud = async () => {
    const cleanPhone = testPhone.replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      return showToast("Enter a valid 10-digit mobile number for test", "warning");
    }

    setTesting(true);
    setTestResult(null);
    playClick();
    try {
      const res = await api.testWhatsApp(cleanPhone);
      if (res.ok) {
        playChime();
        setTestResult({ ok: true, msg: "✅ Test message sent successfully via Meta WhatsApp Cloud API!" });
        showToast("WhatsApp test message delivered!", "success");
      } else {
        setTestResult({ ok: false, msg: `❌ Cloud API Error: ${res.error}` });
      }
    } catch (err) {
      setTestResult({ ok: false, msg: `❌ Request Error: ${err.message}` });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 select-none animate-fade-in">
      <div className="bg-[#11141D] rounded-3xl shadow-2xl border border-[#23293D] max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col text-slate-100 shadow-glow-emerald/5 animate-scale-in">
        {/* Header */}
        <div className="p-5 border-b border-[#23293D] flex items-center justify-between bg-[#141824]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-glow-emerald/20 shrink-0">
              <MessageSquare className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-black text-white text-base leading-tight">
                WhatsApp Billing &amp; CRM Setup
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Send digital receipts directly to customer WhatsApp
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playClick();
              setWhatsAppModalOpen(false);
            }}
            className="w-10 h-10 rounded-2xl bg-[#1B2132] hover:bg-[#252E44] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95 border border-[#2D364D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-3 bg-[#101420] border-b border-[#23293D] flex gap-2">
          <button
            type="button"
            onClick={() => { 
              playClick();
              setActiveTab('manual'); 
              setTestResult(null); 
            }}
            className={`flex-1 py-2.5 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'manual'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'bg-[#141824] text-slate-400 border border-[#23293D] hover:text-white hover:bg-[#1B2132]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>1-Tap WhatsApp (Instant)</span>
          </button>
          <button
            type="button"
            onClick={() => { 
              playClick();
              setActiveTab('cloud'); 
              setTestResult(null); 
            }}
            className={`flex-1 py-2.5 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'cloud'
                ? 'bg-emerald-500 text-slate-950 shadow-glow-emerald'
                : 'bg-[#141824] text-slate-400 border border-[#23293D] hover:text-white hover:bg-[#1B2132]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Meta Cloud API</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs bg-[#0F131D]">
          {activeTab === 'manual' ? (
            <div className="space-y-4">
              {/* Feature highlight banner */}
              <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 space-y-1 shadow-glow-emerald/10">
                <div className="flex items-center gap-2 font-black text-xs text-emerald-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>100% Free • Zero Meta Developer Setup Needed</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  Send receipts instantly from any phone, tablet, or terminal using WhatsApp Web or the native WhatsApp app. No Facebook verification or per-message fees required!
                </p>
              </div>

              {/* How it works */}
              <div className="bg-[#141824] p-4 rounded-3xl border border-[#23293D] space-y-3 shadow-md">
                <h4 className="font-black text-white text-xs">How 1-Tap WhatsApp Works:</h4>
                <div className="space-y-2 text-xs text-slate-400">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 font-black flex items-center justify-center text-[10px] shrink-0 border border-emerald-500/20">1</span>
                    <span>Enter customer's 10-digit mobile number at billing tender or directly on the receipt screen.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 font-black flex items-center justify-center text-[10px] shrink-0 border border-emerald-500/20">2</span>
                    <span>Click <strong>WhatsApp</strong>. The terminal automatically opens WhatsApp with the full receipt pre-typed.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 font-black flex items-center justify-center text-[10px] shrink-0 border border-emerald-500/20">3</span>
                    <span>Tap <strong>Send</strong>. The patron receives their tax invoice with line items, GST breakdown &amp; totals!</span>
                  </div>
                </div>
              </div>

              {/* Auto open toggle */}
              <div className="flex items-center justify-between p-4 bg-[#141824] rounded-2xl border border-[#23293D] shadow-md">
                <div>
                  <div className="font-black text-white text-xs">Auto-Launch WhatsApp on Checkout</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Open WhatsApp immediately when customer phone is entered</div>
                </div>
                <input
                  type="checkbox"
                  checked={autoSend}
                  onChange={(e) => {
                    setAutoSend(e.target.checked);
                    api.updateWhatsAppConfig({ autoSendOnCheckout: e.target.checked });
                  }}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
                />
              </div>

              {/* Interactive Test */}
              <div className="border border-[#23293D] rounded-3xl p-4 bg-[#141824] space-y-3 shadow-xl">
                <h4 className="font-black text-white text-xs flex items-center gap-1.5">
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>Try 1-Tap WhatsApp Test</span>
                </h4>
                <p className="text-xs text-slate-400">
                  Type your mobile number below to see how customer bills appear on WhatsApp.
                </p>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-2.5 text-[11px] font-bold text-slate-500 font-mono">+91</span>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="Enter test mobile"
                      value={testPhone}
                      onChange={(e) => setTestPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full pl-10 pr-3 py-2.5 bg-[#0F131D] border border-[#23293D] rounded-xl text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50 shadow-inner"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleTestManual}
                    disabled={testing}
                    className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-glow-emerald transition flex items-center gap-1.5 shrink-0 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Test WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopySample}
                    className="px-3.5 py-2.5 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 font-bold text-xs rounded-xl transition flex items-center gap-1 shrink-0 active:scale-95 border border-[#2D364D] cursor-pointer"
                    title="Copy sample receipt text"
                  >
                    {sampleCopied ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {testResult && (
                  <div className={`p-3 rounded-2xl text-xs font-medium border leading-relaxed ${
                    testResult.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}>
                    {testResult.msg}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Cloud API Status */}
              <div className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                whatsAppConfig?.configured ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}>
                <span className={`w-2.5 h-2.5 rounded-full ${whatsAppConfig?.configured ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                <div className="text-xs font-semibold">
                  {whatsAppConfig?.configured ? (
                    <span><strong>Meta Cloud API Active:</strong> Bills will auto-send silently from background servers.</span>
                  ) : (
                    <span><strong>Not Configured:</strong> Using Instant 1-Tap WhatsApp by default. Fill credentials below to connect Meta Cloud API.</span>
                  )}
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block mb-1 text-slate-300 font-bold">
                    WhatsApp Phone Number ID *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 523829107481923"
                    value={phoneId}
                    onChange={(e) => setPhoneId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F131D] border border-[#23293D] rounded-xl focus:border-emerald-500/50 focus:outline-none font-mono text-xs text-white shadow-inner"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-slate-300 font-bold">
                    Meta System User / Access Token *
                  </label>
                  <input
                    type="password"
                    required={!whatsAppConfig?.hasToken}
                    placeholder={whatsAppConfig?.hasToken ? "Enter new token to replace..." : "EAAG..."}
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F131D] border border-[#23293D] rounded-xl focus:border-emerald-500/50 focus:outline-none font-mono text-xs text-white shadow-inner"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setWhatsAppModalOpen(false);
                    }}
                    className="px-5 py-2 bg-[#141824] hover:bg-[#1B2132] border border-[#23293D] text-slate-300 hover:text-white rounded-xl font-bold transition cursor-pointer shadow-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black shadow-glow-emerald transition flex items-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>{saving ? "Saving..." : "Save API Credentials"}</span>
                  </button>
                </div>
              </form>

              {/* Cloud API Test */}
              <div className="border-t border-[#23293D] pt-4">
                <h4 className="font-black text-white text-xs mb-1.5 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Test Meta Cloud API Delivery</span>
                </h4>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="tel"
                    placeholder="Enter 10-digit mobile"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 px-3.5 py-2 bg-[#0F131D] border border-[#23293D] rounded-xl focus:border-cyan-500/50 focus:outline-none text-xs font-mono text-white shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={handleTestCloud}
                    disabled={testing}
                    className="px-4 py-2 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 border border-[#2D364D] font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 shrink-0 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{testing ? "Testing..." : "Send Test"}</span>
                  </button>
                </div>
              </div>

              {/* Guide */}
              <details className="group bg-[#141824] rounded-2xl border border-[#23293D] text-xs overflow-hidden shadow-md">
                <summary className="px-4 py-3 font-bold text-slate-200 cursor-pointer flex items-center justify-between select-none hover:bg-[#181E2E] transition">
                  <span className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-slate-400" />
                    How to get Meta WhatsApp credentials?
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition" />
                </summary>
                <div className="p-4 pt-0 text-xs font-normal text-slate-400 space-y-2 leading-relaxed border-t border-[#23293D]/60 mt-1">
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>Go to <strong>developers.facebook.com</strong> and click <strong>"My Apps" → "Create App"</strong>.</li>
                    <li>Choose <strong>"Other"</strong> as use case, and select <strong>"Business"</strong> app type.</li>
                    <li>Add the <strong>WhatsApp</strong> product to your app.</li>
                    <li>Go to <strong>WhatsApp → API Setup</strong> in the left sidebar.</li>
                    <li>Copy the <strong>Phone Number ID</strong> and <strong>Permanent System User Access Token</strong>.</li>
                  </ol>
                </div>
              </details>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#141824] border-t border-[#23293D] flex justify-between items-center text-xs">
          <span className="text-[11px] text-slate-400">
            {activeTab === 'manual' ? "⚡ Instant WhatsApp Web & Mobile 1-Tap Active" : "Meta Cloud API Mode"}
          </span>
          <button
            onClick={() => {
              playClick();
              setWhatsAppModalOpen(false);
            }}
            className="px-5 py-2 bg-[#1B2132] hover:bg-[#252E44] text-slate-200 hover:text-white rounded-xl font-bold transition border border-[#2D364D] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
