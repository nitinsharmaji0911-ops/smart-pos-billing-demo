import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { getSavedPrinterConfig, autoPrintBill } from '../services/printerService';
import { getSavedModules, saveModules, calculateMonthlyPrice } from '../services/modulesConfig';
import { getSavedTables, saveTables } from '../services/tablesData';

const PosContext = createContext();

export function PosProvider({ children }) {
  // Navigation with URL Deep-Linking & History Support
  const getInitialTab = () => {
    if (typeof window === 'undefined') return 'pos';
    const path = window.location.pathname.replace(/^\//, '').toLowerCase();
    if (path === 'kitchen' || path === 'kds') return 'kitchen';
    if (path === 'daybook' || path === 'dashboard' || path === 'reports') return 'dashboard';
    if (path === 'orders' || path === 'bills') return 'orders';
    if (path === 'inventory' || path === 'stock') return 'inventory';
    return 'pos';
  };

  const [currentTab, setCurrentTabState] = useState(getInitialTab);

  const setCurrentTab = useCallback((tab) => {
    setCurrentTabState(tab);
    if (typeof window !== 'undefined') {
      const targetPath = tab === 'pos' ? '/' : `/${tab}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tab }, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentTabState(getInitialTab());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // SaaS Multi-Branch / Outlet Context
  const [outlets] = useState([
    { id: 'b1', name: 'Koramangala Flagship', city: 'Bengaluru', type: 'Dine-In & QSR' },
    { id: 'b2', name: 'Indiranagar 100ft Rd', city: 'Bengaluru', type: 'Takeaway Counter' },
    { id: 'b3', name: 'HSR Sector 4', city: 'Bengaluru', type: 'Cloud Kitchen' }
  ]);
  const [currentOutlet, setCurrentOutlet] = useState(outlets[0]);

  // Modular SaaS Entitlements (Pay-for-what-you-need)
  const [activeModules, setActiveModulesState] = useState(() => getSavedModules());
  const [addonsModalOpen, setAddonsModalOpen] = useState(false);

  const isModuleActive = useCallback((moduleId) => {
    return activeModules.includes(moduleId);
  }, [activeModules]);

  const toggleModule = useCallback((moduleId) => {
    if (moduleId === 'core_billing') return; // Core billing is non-removable
    setActiveModulesState((prev) => {
      const next = prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId];
      return saveModules(next);
    });
  }, []);

  const applyModulesPreset = useCallback((presetModules) => {
    const updated = saveModules(presetModules);
    setActiveModulesState(updated);
  }, []);

  // Staff & Captains
  const [staffList, setStaffList] = useState([
    { id: 1, name: 'Mason Brooks', role: 'Store Manager', pin: '1234' },
    { id: 2, name: 'Captain Ramesh', role: 'Floor Captain', pin: '2345' },
    { id: 3, name: 'Sunita K.', role: 'Head Cashier', pin: '3456' },
    { id: 4, name: 'Chef Anand', role: 'Kitchen Chef', pin: '4567' }
  ]);
  const [currentStaff, setCurrentStaff] = useState('Mason Brooks');

  // Customer Loyalty & CRM
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loyaltyPointsToRedeem, setLoyaltyPointsToRedeem] = useState(0);

  // Coupons & Offers
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // Delivery Specifics
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(40);

  // Data State - Instant 0ms first paint from local cache
  const [config, setConfig] = useState(() => api.getLocalConfig());
  const [categories, setCategories] = useState(() => api.getLocalCategories());
  const [products, setProducts] = useState(() => api.getLocalProducts());
  const [todaySales, setTodaySales] = useState(0);
  const [whatsAppConfig, setWhatsAppConfig] = useState({ configured: false, autoSendOnCheckout: true });

  // Table Management (Dine-in Tables & KOT)
  const [tables, setTables] = useState(() => getSavedTables());
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [transferTableModalOpen, setTransferTableModalOpen] = useState(false);
  const [transferSourceTable, setTransferSourceTable] = useState(null);

  // Cart / Bill State
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('dine-in'); // 'dine-in' | 'takeaway' | 'delivery'
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'upi' | 'card' | 'due'
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [printerConfig, setPrinterConfig] = useState(() => getSavedPrinterConfig());
  const [tenderModalOpen, setTenderModalOpen] = useState(false);
  const [onlineOrdersModalOpen, setOnlineOrdersModalOpen] = useState(false);
  const [cashDrawerModalOpen, setCashDrawerModalOpen] = useState(false);
  const [couponsModalOpen, setCouponsModalOpen] = useState(false);
  const [customersModalOpen, setCustomersModalOpen] = useState(false);
  const [splitBillModalOpen, setSplitBillModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState([]);

  // PWA Prompt
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showPwaBanner, setShowPwaBanner] = useState(false);

  const showToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  // Sync tables to localStorage whenever they change
  useEffect(() => {
    saveTables(tables);
  }, [tables]);

  // Background non-blocking sync for freshest cloud data
  const refreshAllData = useCallback(() => {
    api.getCategories().then((cats) => {
      if (cats && cats.length > 0) setCategories(cats);
    }).catch(() => {});

    api.getProducts().then((prods) => {
      if (prods && prods.length > 0) setProducts(prods);
    }).catch(() => {});

    api.getConfig().then((cfg) => {
      if (cfg) setConfig(cfg);
    }).catch(() => {});

    api.getWhatsAppStatus().then((wa) => {
      if (wa) setWhatsAppConfig(wa);
    }).catch(() => {});

    api.getSummary({ period: 'today' }).then((sum) => {
      if (sum) setTodaySales(sum.totalRevenue || 0);
    }).catch(() => {});

    api.getStaff().then((st) => {
      if (st && st.length > 0) setStaffList(st);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    refreshAllData();

    // Live Real-Time Firestore Sync for Products & Images
    const unsubProducts = api.subscribeProducts((liveProds) => {
      if (liveProds && liveProds.length > 0) {
        setProducts(liveProds);
      }
    });

    // Check PWA Standalone Mode
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setIsStandalone(standalone);

    // Listen for PWA Install Prompt
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!standalone && !sessionStorage.getItem("pwaBannerDismissed")) {
        setShowPwaBanner(true);
      }
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowPwaBanner(false);
      showToast("🎉 POS added to home screen!", "success");
    };
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (typeof unsubProducts === 'function') unsubProducts();
    };
  }, [refreshAllData, showToast]);

  // Customer Loyalty Auto-Lookup when 10-digit number is typed
  useEffect(() => {
    const clean = customerPhone.replace(/\D/g, '');
    if (clean.length >= 10) {
      const tenDigits = clean.slice(-10);
      api.getCustomers(tenDigits).then((res) => {
        if (res && res.length > 0) {
          const match = res.find((c) => c.phone.replace(/\D/g, '').endsWith(tenDigits));
          if (match) {
            setSelectedCustomer(match);
            if (!customerName) setCustomerName(match.name);
          }
        }
      }).catch(() => {});
    } else {
      setSelectedCustomer(null);
      setLoyaltyPointsToRedeem(0);
    }
  }, [customerPhone]);

  // Keyboard Shortcuts Handler (F1: Dine-in, F2: Takeaway, F3: Delivery, F4: Tender, F8: Tables, F9: Drawer, F10: Coupons, Esc: Close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        setTableModalOpen(false);
        setTenderModalOpen(false);
        setReceiptModalOpen(false);
        setCashDrawerModalOpen(false);
        setCouponsModalOpen(false);
        setCustomersModalOpen(false);
        setSplitBillModalOpen(false);
        setTransferTableModalOpen(false);
        setShortcutsModalOpen(false);
        setPrinterModalOpen(false);
        setWhatsAppModalOpen(false);
        setOnlineOrdersModalOpen(false);
        return;
      }

      if (isInput) return;

      if (e.key === 'F1') {
        e.preventDefault();
        setOrderType('dine-in');
        showToast("Switched to Dine-In (F1)", "info", 1500);
      } else if (e.key === 'F2') {
        e.preventDefault();
        setOrderType('takeaway');
        setSelectedTableId(null);
        showToast("Switched to Takeaway (F2)", "info", 1500);
      } else if (e.key === 'F3') {
        e.preventDefault();
        setOrderType('delivery');
        setSelectedTableId(null);
        showToast("Switched to Delivery (F3)", "info", 1500);
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0) setTenderModalOpen(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        setTableModalOpen(true);
      } else if (e.key === 'F9') {
        e.preventDefault();
        setCashDrawerModalOpen(true);
      } else if (e.key === 'F10') {
        e.preventDefault();
        setCouponsModalOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Search dishes"]');
        if (searchInput) searchInput.focus();
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsModalOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart.length, showToast]);

  // Cart Calculations with Coupons, Loyalty, Manual Discount & Delivery Fee
  const cartSubtotal = cart.reduce((acc, item) => acc + (Number(item.price) * item.qty), 0);

  let couponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discount_type === 'percentage') {
      couponDiscount = (cartSubtotal * Number(appliedCoupon.discount_value)) / 100;
    } else {
      couponDiscount = Number(appliedCoupon.discount_value);
    }
  }

  const loyaltyDiscount = Number(loyaltyPointsToRedeem || 0);
  const manualDiscount = Number(discountAmount || 0);
  const totalDiscount = Math.min(cartSubtotal, couponDiscount + loyaltyDiscount + manualDiscount);

  const taxableAmount = Math.max(0, cartSubtotal - totalDiscount);
  const cartGst = (config.gstRate > 0) ? (taxableAmount * config.gstRate / 100) : 0;
  const deliveryFeeAmt = (orderType === 'delivery') ? Number(deliveryFee || 0) : 0;
  const cartTotal = Math.max(0, Math.round(taxableAmount + cartGst + deliveryFeeAmt));

  // Cart Actions
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateCartQty = (productId, delta) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item.id === productId) {
          const newQty = item.qty + delta;
          return newQty > 0 ? { ...item, qty: newQty } : null;
        }
        return item;
      }).filter(Boolean);
    });
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerPhone('');
    setCustomerName('');
    setDiscountAmount(0);
    setAppliedCoupon(null);
    setLoyaltyPointsToRedeem(0);
    setSelectedCustomer(null);
    setSelectedTableId(null);
    setDeliveryAddress('');
  };

  // Coupons Engine Actions
  const applyCouponCode = async (code) => {
    try {
      const res = await api.validateCoupon(code, cartSubtotal);
      if (res && res.valid) {
        setAppliedCoupon(res.coupon);
        showToast(`Coupon "${code}" applied! Saved ₹${res.discount.toFixed(0)}`, "success");
        return true;
      }
    } catch (err) {
      showToast(err.message || "Invalid coupon code", "error");
      return false;
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast("Coupon removed", "info");
  };

  const redeemLoyaltyPoints = (points) => {
    if (!selectedCustomer) {
      showToast("Select a customer with loyalty points first", "warning");
      return;
    }
    const maxAvailable = selectedCustomer.loyalty_points || 0;
    const pts = Math.min(points, maxAvailable, Math.floor(cartSubtotal));
    setLoyaltyPointsToRedeem(pts);
    showToast(`Redeemed ${pts} loyalty points (₹${pts} off)!`, "success");
  };

  // Table Management Actions
  const selectTable = (tableId) => {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;

    setSelectedTableId(tableId);
    setOrderType('dine-in');

    if (table.activeOrder && table.activeOrder.items && table.activeOrder.items.length > 0) {
      setCart(table.activeOrder.items);
      setCustomerName(table.activeOrder.guestName || '');
      setCustomerPhone(table.activeOrder.guestPhone || '');
      showToast(`Loaded Table ${table.name} running bill`, "info", 1500);
    } else {
      showToast(`Assigned to Table ${table.name}`, "info", 1500);
    }
  };

  // Send KOT (Kitchen Order Ticket) for active table
  const sendKotForTable = (tableId = selectedTableId) => {
    if (!tableId) {
      showToast("Please choose a table before sending KOT", "warning");
      setTableModalOpen(true);
      return;
    }
    if (cart.length === 0) {
      showToast("No items in cart to send to kitchen!", "warning");
      return;
    }

    setTables((prev) =>
      prev.map((t) => {
        if (t.id === tableId) {
          const currentRounds = t.activeOrder?.kotRounds || 0;
          return {
            ...t,
            status: 'occupied',
            activeOrder: {
              startedAt: t.activeOrder?.startedAt || new Date().toISOString(),
              guestName: customerName || t.activeOrder?.guestName || 'Guest',
              guestPhone: customerPhone || t.activeOrder?.guestPhone || '',
              items: [...cart],
              kotRounds: currentRounds + 1
            }
          };
        }
        return t;
      })
    );

    const tbl = tables.find((t) => t.id === tableId);
    showToast(`👨‍🍳 KOT sent to Kitchen for ${tbl ? tbl.name : tableId}!`, "success", 3000);
  };

  // Mark table as Billed (bill printed, waiting for payment)
  const markTableBilled = (tableId = selectedTableId) => {
    if (!tableId) return;
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'billed' } : t))
    );
    showToast(`Bill printed for Table ${tableId}`, "info");
  };

  // Release table after payment
  const releaseTable = (tableId) => {
    if (!tableId) return;
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId ? { ...t, status: 'vacant', activeOrder: null } : t
      )
    );
  };

  // Transfer Table (shift whole bill to another table)
  const transferTable = (sourceTableId, targetTableId) => {
    if (!sourceTableId || !targetTableId || sourceTableId === targetTableId) return;
    setTables((prev) => {
      const source = prev.find((t) => t.id === sourceTableId);
      const target = prev.find((t) => t.id === targetTableId);
      if (!source || !target) return prev;

      const orderToMove = source.activeOrder;
      return prev.map((t) => {
        if (t.id === sourceTableId) {
          return { ...t, status: 'vacant', activeOrder: null };
        }
        if (t.id === targetTableId) {
          return {
            ...t,
            status: 'occupied',
            activeOrder: orderToMove
          };
        }
        return t;
      });
    });

    if (selectedTableId === sourceTableId) {
      setSelectedTableId(targetTableId);
    }
    showToast(`Transferred bill from Table ${sourceTableId} to Table ${targetTableId}`, "success");
  };

  // Merge Tables (combine two tables' running orders into one)
  const mergeTables = (sourceTableId, targetTableId) => {
    if (!sourceTableId || !targetTableId || sourceTableId === targetTableId) return;
    setTables((prev) => {
      const source = prev.find((t) => t.id === sourceTableId);
      const target = prev.find((t) => t.id === targetTableId);
      if (!source || !target) return prev;

      const sourceItems = source.activeOrder?.items || [];
      const targetItems = target.activeOrder?.items || [];
      
      const combined = [...targetItems];
      sourceItems.forEach((sItem) => {
        const existing = combined.find((ci) => ci.id === sItem.id);
        if (existing) {
          existing.qty += sItem.qty;
        } else {
          combined.push({ ...sItem });
        }
      });

      return prev.map((t) => {
        if (t.id === sourceTableId) {
          return { ...t, status: 'vacant', activeOrder: null };
        }
        if (t.id === targetTableId) {
          return {
            ...t,
            status: 'occupied',
            activeOrder: {
              ...(target.activeOrder || source.activeOrder),
              items: combined,
              kotRounds: Math.max(target.activeOrder?.kotRounds || 1, source.activeOrder?.kotRounds || 1) + 1
            }
          };
        }
        return t;
      });
    });

    if (selectedTableId === sourceTableId) {
      setSelectedTableId(targetTableId);
    }
    showToast(`Merged Table ${sourceTableId} into Table ${targetTableId}`, "success");
  };

  // Place Order / Checkout
  const checkoutOrder = async () => {
    if (cart.length === 0) {
      showToast("Cart is empty! Add items to create a bill.", "warning");
      return;
    }

    try {
      const selectedTable = tables.find((t) => t.id === selectedTableId);
      const staffVal = typeof currentStaff === 'string' ? currentStaff : currentStaff?.name || 'Mason Brooks';

      const orderPayload = {
        orderType,
        tableId: selectedTableId || null,
        tableName: selectedTable ? selectedTable.name : (selectedTableId || null),
        staffName: staffVal,
        paymentMethod,
        customerName: customerName || "Guest",
        customerPhone: customerPhone.replace(/\D/g, ""),
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          qty: item.qty
        })),
        subtotal: cartSubtotal,
        discount: totalDiscount,
        tax: cartGst,
        total: cartTotal,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
        deliveryFee: orderType === 'delivery' ? deliveryFeeAmt : 0,
        loyaltyPointsUsed: loyaltyPointsToRedeem,
        couponCode: appliedCoupon ? appliedCoupon.code : null
      };

      const result = await api.createOrder(orderPayload);
      showToast(`Bill #${result.orderId} created successfully!`, "success");

      // Release table if this was a dine-in table checkout
      if (selectedTableId) {
        releaseTable(selectedTableId);
      }

      // Auto WhatsApp Bill notification
      if (result.whatsapp && result.whatsapp.ok) {
        showToast("WhatsApp receipt sent to customer!", "success");
      } else if (result.whatsapp && result.whatsapp.directWaUrl) {
        showToast("Direct WhatsApp link ready on receipt", "info");
      }

      // Fetch Printable Receipt
      const receipt = await api.getOrderReceipt(result.orderId);
      setReceiptData(receipt);
      setReceiptModalOpen(true);

      // Auto-Print to saved printer silently if autoPrint is enabled
      const pCfg = getSavedPrinterConfig();
      if (pCfg.autoPrint !== false && (pCfg.pairedDeviceName || pCfg.printerType === 'system')) {
        setTimeout(async () => {
          try {
            await autoPrintBill(receipt.order, receipt.items, receipt.config);
            showToast(`🖨️ Auto-printed bill to ${pCfg.pairedDeviceName || 'printer'}`, "success");
          } catch (printErr) {
            console.warn("Auto-print notice:", printErr);
          }
        }, 300);
      }

      // Refresh today sales
      clearCart();
      setMobileCartOpen(false);
      api.getSummary({ period: 'today' }).then(s => setTodaySales(s.totalRevenue || 0)).catch(() => {});
    } catch (err) {
      showToast(err.message || "Failed to place order", "error");
    }
  };

  const openReceipt = async (orderId) => {
    try {
      const data = await api.getOrderReceipt(orderId);
      setReceiptData(data);
      setReceiptModalOpen(true);
    } catch (err) {
      showToast("Failed to load receipt: " + err.message, "error");
    }
  };

  const openEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductModalOpen(true);
  };

  const openNewProduct = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  return (
    <PosContext.Provider
      value={{
        currentTab, setCurrentTab,
        // SaaS Multi-outlet
        outlets, currentOutlet, setCurrentOutlet,
        // Modular SaaS Entitlements
        activeModules, isModuleActive, toggleModule, applyModulesPreset,
        addonsModalOpen, setAddonsModalOpen,
        // Staff & Captain
        staffList, setStaffList, currentStaff, setCurrentStaff,
        // Tables & KOT
        tables, selectedTableId, selectTable, sendKotForTable, markTableBilled, releaseTable,
        tableModalOpen, setTableModalOpen,
        transferTable, mergeTables,
        transferTableModalOpen, setTransferTableModalOpen,
        transferSourceTable, setTransferSourceTable,
        // Loyalty & Coupons
        selectedCustomer, setSelectedCustomer,
        loyaltyPointsToRedeem, setLoyaltyPointsToRedeem, redeemLoyaltyPoints,
        appliedCoupon, setAppliedCoupon, applyCouponCode, removeCoupon,
        couponDiscount, loyaltyDiscount, totalDiscount,
        // Delivery
        deliveryAddress, setDeliveryAddress,
        deliveryFee, setDeliveryFee, deliveryFeeAmt,
        // Core POS Data
        config, setConfig,
        categories, setCategories,
        products, setProducts,
        todaySales, setTodaySales,
        whatsAppConfig, setWhatsAppConfig,
        // Cart / Bill
        cart, addToCart, updateCartQty, removeFromCart, clearCart,
        cartSubtotal, cartGst, cartTotal,
        orderType, setOrderType,
        paymentMethod, setPaymentMethod,
        customerPhone, setCustomerPhone,
        customerName, setCustomerName,
        discountAmount, setDiscountAmount,
        mobileCartOpen, setMobileCartOpen,
        checkoutOrder,
        // Modals
        productModalOpen, setProductModalOpen,
        bulkModalOpen, setBulkModalOpen,
        editingProduct, setEditingProduct,
        openEditProduct, openNewProduct,
        whatsAppModalOpen, setWhatsAppModalOpen,
        installModalOpen, setInstallModalOpen,
        printerModalOpen, setPrinterModalOpen,
        printerConfig, setPrinterConfig,
        receiptModalOpen, setReceiptModalOpen,
        receiptData, openReceipt,
        tenderModalOpen, setTenderModalOpen,
        onlineOrdersModalOpen, setOnlineOrdersModalOpen,
        cashDrawerModalOpen, setCashDrawerModalOpen,
        couponsModalOpen, setCouponsModalOpen,
        customersModalOpen, setCustomersModalOpen,
        splitBillModalOpen, setSplitBillModalOpen,
        shortcutsModalOpen, setShortcutsModalOpen,
        // Feedback & Toasts
        toasts, showToast,
        deferredPrompt, setDeferredPrompt,
        isStandalone,
        showPwaBanner, setShowPwaBanner,
        refreshAllData
      }}
    >
      {children}
    </PosContext.Provider>
  );
}

export function usePos() {
  return useContext(PosContext);
}
