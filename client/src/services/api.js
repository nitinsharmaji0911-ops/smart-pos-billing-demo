// API Client for Ice & Fire POS with Full Firebase Firestore Cloud Sync & Offline Fallback
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from "./initialData";
import { db, isFirebaseConfigured } from "./firebase";
import { 
  collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, 
  query, where, orderBy, limit, serverTimestamp, onSnapshot 
} from "firebase/firestore";

const BASE_URL = "/api";

// Local Storage Keys for Instant Offline Response
const STORAGE_KEYS = {
  PRODUCTS: "ice_fire_products_v3",
  CATEGORIES: "ice_fire_categories_v2",
  ORDERS: "ice_fire_orders_v3",
  CONFIG: "ice_fire_config_v2",
  WHATSAPP: "ice_fire_wa_config_v2",
  FIRESTORE_SEEDED: "ice_fire_firestore_seeded_v1"
};

// Seed Local Storage if empty or invalid
export function getLocalProducts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter out any stale test items
        let cleaned = parsed.filter(p => !p.name?.toLowerCase().includes('ppppp'));
        // Ensure Event Menu items (category 12) are always present
        const existingIds = new Set(cleaned.map(p => p.id));
        const missingEventProds = INITIAL_PRODUCTS.filter(p => p.category_id === 12 && !existingIds.has(p.id));
        if (missingEventProds.length > 0) {
          cleaned = [...cleaned, ...missingEventProds];
          try {
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(cleaned));
          } catch (e) {}
        }
        return cleaned.length > 0 ? cleaned : INITIAL_PRODUCTS;
      }
    }
  } catch (e) {}
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
  } catch (e) {}
  return INITIAL_PRODUCTS;
}

export function getLocalCategories() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Ensure Event Menu is included
        if (!parsed.some(c => c.id === 12 || c.name === "Event Menu")) {
          const eventCat = INITIAL_CATEGORIES.find(c => c.id === 12);
          if (eventCat) {
            parsed.push(eventCat);
            localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(parsed));
          }
        }
        return parsed;
      }
    }
  } catch (e) {}
  try {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
  } catch (e) {}
  return INITIAL_CATEGORIES;
}

export function getLocalOrders() {
  try {
    const resetKey = "ice_fire_sales_reset_v2";
    if (!localStorage.getItem(resetKey)) {
      localStorage.setItem(resetKey, "true");
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
      return [];
    }
    const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return [];
}

export function getLocalConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return { cafeName: "Ice & Fire", currency: "INR", gstRate: 0 };
}

// Background seeder for Firestore
let seedInProgress = false;
async function autoSeedFirestore() {
  if (!isFirebaseConfigured || !db || seedInProgress) return;
  try {
    const alreadySeeded = localStorage.getItem(STORAGE_KEYS.FIRESTORE_SEEDED);
    if (alreadySeeded) return;

    seedInProgress = true;
    const prodSnapshot = await getDocs(query(collection(db, "products"), limit(1)));
    if (prodSnapshot.empty) {
      console.log("Seeding initial 89 products and 11 categories to Firestore...");
      // Seed Categories
      for (const cat of INITIAL_CATEGORIES) {
        await setDoc(doc(db, "categories", String(cat.id)), cat);
      }
      // Seed Products in batches/chunks
      for (const prod of INITIAL_PRODUCTS) {
        await setDoc(doc(db, "products", String(prod.id)), prod);
      }
      localStorage.setItem(STORAGE_KEYS.FIRESTORE_SEEDED, "true");
      console.log("Firestore successfully populated!");
    } else {
      localStorage.setItem(STORAGE_KEYS.FIRESTORE_SEEDED, "true");
    }
  } catch (err) {
    console.warn("Firestore auto-seed notice:", err.message);
  } finally {
    seedInProgress = false;
  }
}

// Trigger background seed on startup
if (typeof window !== "undefined") {
  setTimeout(() => autoSeedFirestore(), 1500);
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  try {
    const response = await fetch(url, options);
    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    // Backend offline / running on static Vercel
  }
  return null;
}

export const api = {
  // Synchronous Instant Cache Getters (0ms latency for instant startup)
  getLocalProducts,
  getLocalCategories,
  getLocalConfig,
  getLocalOrders,

  // Config
  getConfig: async () => {
    // 1. Try Firestore
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDoc(doc(db, "config", "settings"));
        if (snap.exists()) {
          const cfg = snap.data();
          localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(cfg));
          return cfg;
        }
      } catch (e) {}
    }
    // 2. Try Node REST
    const remote = await request("/config");
    if (remote) return remote;
    return getLocalConfig();
  },

  updateConfig: async (data) => {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(data));
    // Firestore
    if (isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, "config", "settings"), data, { merge: true });
      } catch (e) {}
    }
    // Remote
    await request("/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    return data;
  },

  // Categories & Products
  getCategories: async () => {
    // 1. Try Firestore
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDocs(collection(db, "categories"));
        if (!snap.empty) {
          const cats = snap.docs.map(d => ({ id: Number(d.id), ...d.data() }));
          if (!cats.some(c => c.id === 12 || c.name === "Event Menu")) {
            const eventCat = INITIAL_CATEGORIES.find(c => c.id === 12);
            if (eventCat) cats.push(eventCat);
          }
          cats.sort((a, b) => a.id - b.id);
          localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
          return cats;
        }
      } catch (e) {}
    }
    // 2. Try Node REST
    const remote = await request("/categories");
    if (remote && Array.isArray(remote) && remote.length > 0) return remote;
    return getLocalCategories();
  },

  getProducts: async () => {
    // 1. Try Firestore
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDocs(collection(db, "products"));
        if (!snap.empty) {
          let prods = snap.docs.map(d => ({ id: Number(d.id), ...d.data() }));
          const existingIds = new Set(prods.map(p => p.id));
          const missing = INITIAL_PRODUCTS.filter(p => p.category_id === 12 && !existingIds.has(p.id));
          if (missing.length > 0) {
            prods = [...prods, ...missing];
          }
          prods.sort((a, b) => a.id - b.id);
          try {
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
          } catch (storageErr) {
            console.warn("LocalStorage caching notice:", storageErr);
          }
          return prods;
        }
      } catch (e) {
        console.warn("Firestore getProducts error:", e);
      }
    }
    // 2. Try Node REST
    const remote = await request("/products");
    if (remote && Array.isArray(remote) && remote.length > 0) return remote;
    return getLocalProducts();
  },

  // Real-time listener for instant multi-device dish & image sync
  subscribeProducts: (callback) => {
    if (!isFirebaseConfigured || !db) return () => {};
    try {
      const unsub = onSnapshot(collection(db, "products"), (snap) => {
        if (!snap.empty) {
          const prods = snap.docs.map(d => ({ id: Number(d.id), ...d.data() }));
          prods.sort((a, b) => a.id - b.id);
          try {
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
          } catch (e) {}
          callback(prods);
        }
      }, (err) => {
        console.warn("Firestore live product listener notice:", err.message);
      });
      return unsub;
    } catch (e) {
      return () => {};
    }
  },

  saveProduct: async (productData, id = null) => {
    const products = getLocalProducts();
    const categories = getLocalCategories();

    const isFormData = typeof productData?.get === 'function';
    const name = (isFormData ? productData.get("name") : productData.name) || "";
    const category_id = Number(isFormData ? productData.get("category_id") : productData.category_id);
    const price = Number(isFormData ? productData.get("price") : productData.price);
    const stock = Number(isFormData ? (productData.get("stock") || 100) : (productData.stock || 100));
    const imageUrl = (isFormData ? (productData.get("imageUrl") || productData.get("image") || "") : (productData.image || productData.imageUrl || "")) || "";

    const cat = categories.find((c) => c.id === category_id);

    let updatedProd = null;
    let targetId = id ? Number(id) : null;

    if (targetId) {
      const index = products.findIndex((p) => p.id === targetId);
      if (index !== -1) {
        products[index] = {
          ...products[index],
          name,
          category_id,
          category_name: cat ? cat.name : (products[index].category_name || "Dish"),
          price,
          stock,
          image: imageUrl || products[index].image
        };
        updatedProd = products[index];
      }
    } else {
      targetId = products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;
      updatedProd = {
        id: targetId,
        name,
        category_id,
        category_name: cat ? cat.name : "Dish",
        price,
        stock,
        image: imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=80",
        available: 1
      };
      products.push(updatedProd);
    }

    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    } catch (e) {
      console.warn("localStorage quota notice, continuing to Firestore cloud:", e.message);
    }

    // Real-Time Cloud Sync to Firestore
    if (isFirebaseConfigured && db && updatedProd) {
      try {
        await setDoc(doc(db, "products", String(targetId)), updatedProd, { merge: true });
        console.log(`[Firestore] Dish #${targetId} (${updatedProd.name}) synced to Firebase!`);
      } catch (e) {
        console.warn("Firestore saveProduct notice:", e.message);
      }
    }

    // Try Node REST if available
    try {
      const url = id ? `${BASE_URL}/products/${id}` : `${BASE_URL}/products`;
      const method = id ? "PUT" : "POST";
      if (isFormData) {
        await fetch(url, { method, body: productData });
      } else {
        await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(productData)
        });
      }
    } catch (e) {}

    return { ok: true, product: updatedProd };
  },

  deleteProduct: async (id) => {
    const products = getLocalProducts().filter((p) => p.id !== Number(id));
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));

    // Delete in Firestore
    if (isFirebaseConfigured && db) {
      try {
        await deleteDoc(doc(db, "products", String(id)));
      } catch (e) {}
    }

    await request(`/products/${id}`, { method: "DELETE" });
    return { ok: true };
  },

  // Orders & Billing
  createOrder: async (orderData) => {
    const orders = getLocalOrders();
    const newOrderId = orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 101;
    const now = new Date().toISOString();

    const newOrder = {
      id: newOrderId,
      order_type: orderData.orderType || "dine-in",
      payment_method: orderData.paymentMethod || "cash",
      customer_name: orderData.customerName || "Guest",
      customer_phone: orderData.customerPhone || "",
      items: orderData.items || [],
      subtotal: orderData.subtotal,
      discount: orderData.discount || 0,
      tax: orderData.tax || 0,
      total: orderData.total,
      status: "paid",
      whatsapp_status: "not_sent",
      created_at: now
    };

    // 1. Instant local persistence
    orders.unshift(newOrder);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

    // 2. Cloud Firestore Real-Time Sync
    if (isFirebaseConfigured && db) {
      try {
        setDoc(doc(db, "orders", String(newOrderId)), {
          ...newOrder,
          server_timestamp: serverTimestamp()
        }).catch(err => console.warn("Firestore order sync background notice:", err));
      } catch (err) {
        console.warn("Firestore order sync error:", err);
      }
    }

    // 3. Optional Node REST
    request("/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData)
    }).catch(() => {});

    // Direct WhatsApp Link
    let directWaUrl = "";
    if (orderData.customerPhone) {
      const itemsList = orderData.items.map((i) => `• ${i.name} x${i.qty} = ₹${i.price * i.qty}`).join("\n");
      const msg = `*ICE & FIRE POS - BILL #${newOrderId}*\nDate: ${new Date().toLocaleDateString()}\nCustomer: ${orderData.customerName || 'Guest'}\n\n${itemsList}\n\n*Total: ₹${orderData.total}*\nPayment: ${orderData.paymentMethod?.toUpperCase()}\n\nThank you for visiting Ice & Fire!`;
      directWaUrl = `https://wa.me/91${orderData.customerPhone.slice(-10)}?text=${encodeURIComponent(msg)}`;
    }

    return {
      ok: true,
      orderId: newOrderId,
      whatsapp: { ok: true, directWaUrl }
    };
  },

  getOrders: async (params = {}) => {
    // 1. Try Firestore
    if (isFirebaseConfigured && db) {
      try {
        const q = query(collection(db, "orders"), orderBy("created_at", "desc"), limit(100));
        const snap = await getDocs(q);
        if (!snap.empty) {
          let fsOrders = snap.docs.map(d => d.data());
          if (params.startDate) fsOrders = fsOrders.filter(o => o.created_at >= params.startDate);
          if (params.endDate) fsOrders = fsOrders.filter(o => o.created_at <= params.endDate + "T23:59:59");
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(fsOrders));
          return fsOrders;
        } else {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
          return [];
        }
      } catch (e) {
        console.warn("Firestore getOrders fallback to local:", e);
      }
    }

    // 2. Try Node REST
    const queryStr = new URLSearchParams(params).toString();
    const remote = await request(`/orders${queryStr ? `?${queryStr}` : ""}`);
    if (remote && Array.isArray(remote)) return remote;

    // 3. Local storage
    let orders = getLocalOrders();
    if (params.startDate) {
      orders = orders.filter((o) => o.created_at >= params.startDate);
    }
    if (params.endDate) {
      orders = orders.filter((o) => o.created_at <= params.endDate + "T23:59:59");
    }
    return orders;
  },

  clearAllOrders: async () => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
    } catch (e) {}

    // Firestore purge
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDocs(collection(db, "orders"));
        for (const d of snap.docs) {
          await deleteDoc(doc(db, "orders", d.id));
        }
      } catch (e) {}
    }

    // Node REST
    await request("/orders", { method: "DELETE" }).catch(() => {});
    return { ok: true };
  },

  cancelOrder: async (orderId, reason = "Cancelled by cashier") => {
    const idNum = Number(orderId);
    const cancelReason = String(reason || "Cancelled by cashier").trim();
    const cancelledAt = new Date().toISOString();

    // 1. Update in Local Storage
    const orders = getLocalOrders();
    const updatedOrders = orders.map((o) => {
      if (Number(o.id) === idNum) {
        return { 
          ...o, 
          status: "cancelled", 
          cancel_reason: cancelReason,
          cancelled_at: cancelledAt 
        };
      }
      return o;
    });
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updatedOrders));

    // 2. Update in Cloud Firestore
    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(doc(db, "orders", String(idNum)), {
          status: "cancelled",
          cancel_reason: cancelReason,
          cancelled_at: serverTimestamp()
        });
      } catch (e) {
        try {
          await setDoc(doc(db, "orders", String(idNum)), { 
            status: "cancelled",
            cancel_reason: cancelReason,
            cancelled_at: serverTimestamp() 
          }, { merge: true });
        } catch (err) {
          try {
            const q = query(collection(db, "orders"), where("id", "==", idNum), limit(1));
            const snap = await getDocs(q);
            if (!snap.empty) {
              await updateDoc(snap.docs[0].ref, {
                status: "cancelled",
                cancel_reason: cancelReason,
                cancelled_at: serverTimestamp()
              });
            }
          } catch (qErr) {
            console.warn("Firestore cancelOrder query fallback error:", qErr);
          }
        }
      }
    }

    // 3. Node REST Backend sync
    try {
      await request(`/orders/${idNum}/cancel`, { 
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason })
      });
    } catch (e) {}

    return { ok: true, message: `Bill #${idNum} marked cancelled` };
  },

  getOrderReceipt: async (orderId) => {
    // 1. Try Firestore
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDoc(doc(db, "orders", String(orderId)));
        if (snap.exists()) {
          const ord = snap.data();
          const cfg = await api.getConfig();
          return {
            order: ord,
            items: ord.items || [],
            config: cfg
          };
        }
      } catch (e) {}
    }

    // 2. Try Node REST
    const remote = await request(`/orders/${orderId}/receipt`);
    if (remote) return remote;

    // 3. Local fallback
    const orders = getLocalOrders();
    const order = orders.find((o) => o.id === Number(orderId));
    const config = getLocalConfig();

    return {
      order: order || {
        id: orderId,
        order_type: "dine-in",
        payment_method: "cash",
        customer_name: "Walk-in Guest",
        total: 0,
        subtotal: 0,
        tax: 0,
        discount: 0,
        created_at: new Date().toISOString()
      },
      items: order ? order.items : [],
      config
    };
  },

  // Sales Summary & Reports
  getSummary: async ({ period = "today", startDate, endDate } = {}) => {
    const orders = await api.getOrders();
    const now = new Date();

    // 2:00 AM Closing Time Logic:
    // Any order between 00:00:00 and 02:59:59 IST belongs to the previous night's business shift
    const toBusinessDateString = (inputDate) => {
      try {
        const d = new Date(inputDate || now);
        const formatter = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          hour12: false
        });
        const parts = formatter.formatToParts(d);
        const map = {};
        parts.forEach(p => map[p.type] = p.value);
        
        let year = parseInt(map.year, 10);
        let month = parseInt(map.month, 10) - 1; // 0-indexed
        let day = parseInt(map.day, 10);
        let hour = parseInt(map.hour, 10);

        // Cafe closes at 2:00 AM. Up to 03:00 AM counts as previous business day
        if (hour < 3) {
          const rolled = new Date(year, month, day - 1);
          year = rolled.getFullYear();
          month = rolled.getMonth();
          day = rolled.getDate();
        }

        const yStr = String(year);
        const mStr = String(month + 1).padStart(2, '0');
        const dStr = String(day).padStart(2, '0');
        return `${yStr}-${mStr}-${dStr}`;
      } catch (e) {
        return (new Date(inputDate || now)).toISOString().split("T")[0];
      }
    };

    const todayStr = toBusinessDateString(now);

    // Calculate yesterday's business shift date
    const [tY, tM, tD] = todayStr.split('-').map(Number);
    const prevDate = new Date(tY, tM - 1, tD - 1);
    const yesterdayStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`;

    let filtered = orders;
    if (startDate && endDate) {
      filtered = orders.filter((o) => {
        const d = toBusinessDateString(new Date(o.created_at || now));
        return d >= startDate && d <= endDate;
      });
    } else if (startDate) {
      filtered = orders.filter((o) => toBusinessDateString(new Date(o.created_at || now)) === startDate);
    } else if (period === "today") {
      filtered = orders.filter((o) => toBusinessDateString(new Date(o.created_at || now)) === todayStr);
    } else if (period === "yesterday") {
      filtered = orders.filter((o) => toBusinessDateString(new Date(o.created_at || now)) === yesterdayStr);
    } else if (period === "week") {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filtered = orders.filter((o) => new Date(o.created_at || now) >= weekAgo);
    } else if (period === "month") {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      filtered = orders.filter((o) => new Date(o.created_at || now) >= startOfMonth);
    }

    const paidOrders = filtered.filter((o) => o.status !== "cancelled");
    const totalRevenue = paidOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const totalOrders = paidOrders.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    let cashTotal = 0;
    let upiTotal = 0;
    let cardTotal = 0;
    let dueTotal = 0;
    let dineInCount = 0;
    let takeawayCount = 0;

    const itemMap = {};

    paidOrders.forEach((o) => {
      const amt = Number(o.total || 0);
      const method = String(o.payment_method || "cash").toLowerCase();
      if (method === "upi") upiTotal += amt;
      else if (method === "card") cardTotal += amt;
      else if (method === "due") dueTotal += amt;
      else cashTotal += amt;

      const type = String(o.order_type || "dine-in").toLowerCase();
      if (type === "takeaway" || type === "delivery") takeawayCount++;
      else dineInCount++;

      (o.items || []).forEach((item) => {
        const name = item.product_name || item.name || "Dish";
        const qty = Number(item.quantity || item.qty || 1);
        const itemAmt = Number(item.amount || (Number(item.price || 0) * qty));
        if (!itemMap[name]) itemMap[name] = { name, qty: 0, revenue: 0 };
        itemMap[name].qty += qty;
        itemMap[name].revenue += itemAmt;
      });
    });

    const topItems = Object.values(itemMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    return {
      totalRevenue,
      totalOrders,
      avgOrderValue,
      dineInCount,
      takeawayCount,
      cashTotal,
      upiTotal,
      cardTotal,
      dueTotal,
      payments: {
        cash: cashTotal,
        upi: upiTotal,
        card: cardTotal,
        due: dueTotal
      },
      topItems,
      orders: paidOrders,
      businessDate: todayStr
    };
  },

  // WhatsApp Config & Manual 1-Tap Delivery
  sendOrderWhatsApp: async (orderId, targetPhone = '') => {
    const receipt = await api.getOrderReceipt(orderId);
    const order = receipt?.order || { id: orderId };
    const items = receipt?.items || [];
    const config = receipt?.config || await api.getConfig();

    const phone = targetPhone || order.customer_phone || '';
    const message = formatOrderWhatsAppMessage(order, items, config);
    const directWaUrl = getWhatsAppDirectUrl(phone, message);

    // Update order status in local storage & Firestore
    try {
      const orders = getLocalOrders();
      const idx = orders.findIndex(o => o.id === Number(orderId));
      if (idx !== -1) {
        orders[idx].whatsapp_status = 'sent';
        if (phone && !orders[idx].customer_phone) orders[idx].customer_phone = phone;
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
      }
      if (isFirebaseConfigured && db) {
        updateDoc(doc(db, "orders", String(orderId)), { 
          whatsapp_status: 'sent',
          ...(phone ? { customer_phone: phone } : {})
        }).catch(() => {});
      }
    } catch (e) {}

    return {
      ok: true,
      method: 'manual',
      directWaUrl,
      message,
      phone
    };
  },

  testWhatsApp: async (phone) => {
    const sampleMsg = `*ICE & FIRE - THE PLACE OF TASTE*\n*TAX INVOICE / CASH RECEIPT*\n----------------------------------------\nHello! This is a test receipt from Ice & Fire POS system.\nDate: ${new Date().toLocaleDateString('en-IN')}\n\n*Total: Rs. 150.00*\nStatus: Paid (Cash)\n----------------------------------------\nThank you for dining with us!\nPlease visit us again.`;
    const clean = String(phone || "").replace(/\D/g, "");
    const target = clean.length === 10 ? `91${clean}` : clean;
    const directWaUrl = `https://wa.me/${target}?text=${encodeURIComponent(sampleMsg)}`;
    return { ok: true, directWaUrl };
  },

  getWhatsAppStatus: async () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WHATSAPP);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return { manualMode: true, configured: true, autoSendOnCheckout: true };
  },

  saveWhatsAppConfig: async (data) => {
    try {
      localStorage.setItem(STORAGE_KEYS.WHATSAPP, JSON.stringify(data));
    } catch (e) {}
    return { ok: true };
  },

  updateWhatsAppConfig: async (data) => {
    try {
      localStorage.setItem(STORAGE_KEYS.WHATSAPP, JSON.stringify(data));
    } catch (e) {}
    return { ok: true };
  },

  // Staff & Captains
  getStaff: async () => {
    const remote = await request("/staff");
    if (remote && Array.isArray(remote)) return remote;
    return [
      { id: 1, name: 'Mason Brooks', role: 'Store Manager', pin: '1234' },
      { id: 2, name: 'Captain Ramesh', role: 'Floor Captain', pin: '2345' },
      { id: 3, name: 'Sunita K.', role: 'Head Cashier', pin: '3456' },
      { id: 4, name: 'Chef Anand', role: 'Kitchen Chef', pin: '4567' }
    ];
  },

  // CRM & Customer Loyalty
  getCustomers: async (search = "") => {
    const remote = await request(`/customers?search=${encodeURIComponent(search)}`);
    if (remote && Array.isArray(remote)) return remote;
    try {
      const saved = localStorage.getItem("ice_fire_customers");
      const list = saved ? JSON.parse(saved) : [
        { id: 1, name: "Rahul Sharma", phone: "9876543210", visits: 12, loyalty_points: 340, total_spent: 4200 },
        { id: 2, name: "Priya Patel", phone: "9823456789", visits: 8, loyalty_points: 190, total_spent: 2850 },
        { id: 3, name: "Amit Verma", phone: "9811223344", visits: 5, loyalty_points: 120, total_spent: 1750 }
      ];
      if (!saved) localStorage.setItem("ice_fire_customers", JSON.stringify(list));
      if (!search) return list;
      return list.filter(c => c.phone?.includes(search) || c.name?.toLowerCase().includes(search.toLowerCase()));
    } catch (e) {
      return [];
    }
  },

  createCustomer: async (customerData) => {
    const remote = await request("/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(customerData)
    });
    if (remote) return remote;
    try {
      const saved = localStorage.getItem("ice_fire_customers");
      const list = saved ? JSON.parse(saved) : [];
      const newCust = {
        id: Date.now(),
        name: customerData.name || "Guest",
        phone: customerData.phone || "",
        visits: 1,
        loyalty_points: customerData.loyalty_points || 50,
        total_spent: 0
      };
      list.unshift(newCust);
      localStorage.setItem("ice_fire_customers", JSON.stringify(list));
      return { ok: true, customer: newCust };
    } catch (e) {
      return { ok: true, customer: customerData };
    }
  },

  // Offers & Coupons
  getCoupons: async () => {
    const remote = await request("/coupons");
    if (remote && Array.isArray(remote)) return remote;
    return [
      { id: 1, code: "FLAT50", discount_type: "flat", discount_value: 50, min_order_value: 200, description: "Flat ₹50 OFF on orders above ₹200", active: 1 },
      { id: 2, code: "EZO10", discount_type: "percent", discount_value: 10, min_order_value: 150, description: "10% Instant Discount on billing above ₹150", active: 1 },
      { id: 3, code: "VIP20", discount_type: "percent", discount_value: 20, min_order_value: 300, description: "VIP 20% OFF for corporate diners", active: 1 }
    ];
  },

  validateCoupon: async (code, subtotal) => {
    const remote = await request("/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal })
    });
    if (remote) return remote;
    const defaultCoupons = [
      { code: "FLAT50", discount_type: "flat", discount_value: 50, min_order_value: 200 },
      { code: "EZO10", discount_type: "percent", discount_value: 10, min_order_value: 150 },
      { code: "VIP20", discount_type: "percent", discount_value: 20, min_order_value: 300 }
    ];
    const found = defaultCoupons.find(c => c.code.toUpperCase() === String(code).trim().toUpperCase());
    if (!found) return { ok: false, error: "Invalid coupon code" };
    if (subtotal < found.min_order_value) {
      return { ok: false, error: `Minimum order value ₹${found.min_order_value} required` };
    }
    const discount = found.discount_type === "percent" 
      ? (subtotal * found.discount_value) / 100 
      : found.discount_value;
    return { ok: true, coupon: found, discount: Math.min(discount, subtotal) };
  },

  // Cash Register Drawer
  getCashDrawer: async () => {
    const remote = await request("/cash-drawer");
    if (remote) return remote;
    try {
      const saved = localStorage.getItem("ice_fire_cash_drawer");
      return saved ? JSON.parse(saved) : {
        openingBalance: 2000,
        currentBalance: 2300,
        entries: [
          { id: 1, type: "opening", category: "opening", amount: 2000, staff_name: "Mason Brooks", notes: "Shift morning float", created_at: new Date().toISOString() }
        ]
      };
    } catch (e) {
      return { openingBalance: 2000, currentBalance: 2000, entries: [] };
    }
  },

  addCashDrawerEntry: async (entry) => {
    const remote = await request("/cash-drawer/entry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    if (remote) return remote;
    try {
      const saved = localStorage.getItem("ice_fire_cash_drawer");
      const data = saved ? JSON.parse(saved) : { openingBalance: 2000, currentBalance: 2000, entries: [] };
      const amount = Number(entry.amount || 0);
      if (entry.type === "in") data.currentBalance += amount;
      else if (entry.type === "out") data.currentBalance -= amount;
      data.entries.unshift({ id: Date.now(), ...entry, created_at: new Date().toISOString() });
      localStorage.setItem("ice_fire_cash_drawer", JSON.stringify(data));
      return { ok: true, data };
    } catch (e) {
      return { ok: true };
    }
  },

  reconcileCashDrawer: async (reconciliation) => {
    const remote = await request("/cash-drawer/reconcile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reconciliation)
    });
    if (remote) return remote;
    return { ok: true, message: "Cash drawer balanced successfully" };
  },

  // Inventory & Raw Materials BOM
  getRawInventory: async () => {
    const remote = await request("/inventory/raw");
    if (remote && Array.isArray(remote)) return remote;
    return [
      { id: 1, name: "Amul Cheese Block", unit: "kg", stock_qty: 14.5, min_alert_qty: 5, cost_per_unit: 480 },
      { id: 2, name: "Paneer Fresh Malai", unit: "kg", stock_qty: 8.2, min_alert_qty: 4, cost_per_unit: 360 },
      { id: 3, name: "Jumbo Sandwich Bread", unit: "packets", stock_qty: 24, min_alert_qty: 10, cost_per_unit: 45 },
      { id: 4, name: "Burger Buns Sesame", unit: "packets", stock_qty: 18, min_alert_qty: 8, cost_per_unit: 35 },
      { id: 5, name: "French Fries McCain 9mm", unit: "kg", stock_qty: 12.0, min_alert_qty: 5, cost_per_unit: 160 },
      { id: 6, name: "Pizza Sauce Italian", unit: "kg", stock_qty: 6.5, min_alert_qty: 3, cost_per_unit: 220 },
      { id: 7, name: "Mozzarella Diced Cheese", unit: "kg", stock_qty: 9.0, min_alert_qty: 4, cost_per_unit: 540 },
      { id: 8, name: "Maggie Noodles Bricks", unit: "units", stock_qty: 45, min_alert_qty: 15, cost_per_unit: 14 }
    ];
  },

  addRawStock: async (id, qty, cost) => {
    const remote = await request("/inventory/raw/restock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, qty, cost })
    });
    if (remote) return remote;
    return { ok: true };
  },

  // Kitchen Status Update
  updateKitchenStatus: async (orderId, itemId, status) => {
    const remote = await request(`/kitchen/item/${itemId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if (remote) return remote;
    try {
      const orders = getLocalOrders();
      const ord = orders.find(o => o.id === Number(orderId));
      if (ord && ord.items) {
        const item = ord.items.find(i => i.id === Number(itemId));
        if (item) item.kitchen_status = status;
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
      }
    } catch (e) {}
    return { ok: true, status };
  }
};

/**
 * Format clean professional WhatsApp bill receipt text with bolding and dividers (No emojis)
 */
export function formatOrderWhatsAppMessage(order, items, config) {
  const cafeName = config?.cafeName || "ICE & FIRE";
  const formattedDate = new Date(order.created_at || Date.now()).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });

  const itemsList = (items || []).map((item) => {
    const name = item.product_name || item.name || "Dish";
    const qty = item.quantity || item.qty || 1;
    const price = Number(item.price || 0);
    return `- *${name}* x ${qty} = Rs. ${(price * qty).toFixed(2)}`;
  }).join("\n");

  let summary = `Subtotal: Rs. ${Number(order.subtotal || 0).toFixed(2)}`;
  if (Number(order.discount) > 0) {
    summary += `\nDiscount: -Rs. ${Number(order.discount).toFixed(2)}`;
  }
  if (Number(order.tax) > 0) {
    summary += `\nGST: Rs. ${Number(order.tax).toFixed(2)}`;
  }
  summary += `\n*TOTAL: Rs. ${Number(order.total || 0).toFixed(2)}*`;
  summary += `\nPayment Mode: ${(order.payment_method || "CASH").toUpperCase()}`;

  return `*${cafeName.toUpperCase()}*
*THE PLACE OF TASTE*
*TAX INVOICE / CASH RECEIPT*
----------------------------------------
*Bill No:* #${order.id}
*Date:* ${formattedDate}
*Order Type:* ${(order.order_type || "DINE-IN").toUpperCase()}
*Customer:* ${order.customer_name || "Guest"}${order.customer_phone ? ` (${order.customer_phone})` : ""}
----------------------------------------
*ITEMS ORDERED:*
${itemsList}
----------------------------------------
${summary}
----------------------------------------
*Thank you for visiting ${cafeName}!*
*Please visit us again. Have a great day!*`;
}

/**
 * Generate 1-tap WhatsApp direct click-to-chat URL
 */
export function getWhatsAppDirectUrl(phone, message) {
  const clean = String(phone || "").replace(/\D/g, "");
  const target = clean.length === 10 ? `91${clean}` : clean;
  const encoded = encodeURIComponent(message);
  return target ? `https://wa.me/${target}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

/**
 * 2:00 AM Closing Business Date calculation
 */
export function toBusinessDateString(inputDate = new Date(), cutoffHour = 3) {
  try {
    const d = new Date(inputDate);
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      hour12: false
    });
    const parts = formatter.formatToParts(d);
    const map = {};
    parts.forEach(p => map[p.type] = p.value);
    
    let year = parseInt(map.year, 10);
    let month = parseInt(map.month, 10) - 1;
    let day = parseInt(map.day, 10);
    let hour = parseInt(map.hour, 10);

    if (hour < cutoffHour) {
      const rolled = new Date(year, month, day - 1);
      year = rolled.getFullYear();
      month = rolled.getMonth();
      day = rolled.getDate();
    }

    const yStr = String(year);
    const mStr = String(month + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    return `${yStr}-${mStr}-${dStr}`;
  } catch (e) {
    return (new Date(inputDate)).toISOString().split("T")[0];
  }
}

/**
 * Generate standard Tally Prime Sales Voucher XML (Compatible with Tally Prime & ERP 9)
 */
export function generateTallySalesXml(orders, config = {}) {
  const validOrders = (orders || []).filter(o => o.status !== "cancelled");

  let vouchersXml = "";
  validOrders.forEach(o => {
    const bDate = toBusinessDateString(o.created_at || new Date());
    const tallyDate = bDate.replace(/-/g, "");
    const vchNo = String(o.id || "");
    const totalAmt = Number(o.total || 0).toFixed(2);
    const isUpi = String(o.payment_method || "").toLowerCase() === "upi";
    const partyLedger = isUpi ? "Bank Accounts" : "Cash";
    const customer = o.customer_name ? String(o.customer_name).replace(/[<>&]/g, "") : "Walk-in Guest";
    const narration = `POS Bill #${vchNo} - ${customer} - ${(o.order_type || "Dine-in").toUpperCase()}`;

    const subtotal = Number(o.subtotal || totalAmt).toFixed(2);
    const tax = Number(o.tax || 0).toFixed(2);
    const discount = Number(o.discount || 0).toFixed(2);

    vouchersXml += `
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="Sales" ACTION="Create">
            <DATE>${tallyDate}</DATE>
            <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
            <VOUCHERNUMBER>#${vchNo}</VOUCHERNUMBER>
            <REFERENCE>#${vchNo}</REFERENCE>
            <PARTYLEDGERNAME>${partyLedger}</PARTYLEDGERNAME>
            <PERSISTEDVIEW>Invoice View</PERSISTEDVIEW>
            <BASICBUYERNAME>${customer}</BASICBUYERNAME>
            <NARRATION>${narration}</NARRATION>

            <!-- Debit Payment Ledger (Negative in Tally convention) -->
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${partyLedger}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <ISPARTYLEDGER>Yes</ISPARTYLEDGER>
              <AMOUNT>-${totalAmt}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>

            <!-- Credit Sales Account (Positive in Tally convention) -->
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Restaurant Sales</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${subtotal}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            ${Number(tax) > 0 ? `
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output CGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${(Number(tax) / 2).toFixed(2)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output SGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${(Number(tax) / 2).toFixed(2)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>` : ""}
            ${Number(discount) > 0 ? `
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Discount Allowed</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-${discount}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>` : ""}
          </VOUCHER>
        </TALLYMESSAGE>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>##SVCurrentCompany</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>${vouchersXml}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}

/**
 * 1-Click Browser Download for Tally Prime XML
 */
export function downloadTallyXml(orders, config = {}, filename = "tally_sales_vouchers.xml") {
  const xmlContent = generateTallySalesXml(orders, config);
  const blob = new Blob([xmlContent], { type: "application/xml;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
