// Configuration of modular SaaS tiers & add-ons for Restaurant POS

export const SAAS_MODULES = [
  {
    id: "core_billing",
    name: "Core POS & Billing",
    tagline: "High-speed cashier billing & GST invoicing",
    description: "Numpad-friendly checkout, UPI QR / Cash change calculation, thermal ESC/POS printing, and GST compliance.",
    price: 499,
    isBase: true,
    badge: "Base Tier",
    features: [
      "Sub-second 2-tap billing",
      "Dynamic UPI QR + Cash change calculator",
      "58mm / 80mm ESC/POS Thermal printing",
      "GST compliance & item tax categories",
      "Offline-first billing mode"
    ]
  },
  {
    id: "tables_kot",
    name: "Dine-in Tables & KOT",
    tagline: "Floor plan, table statuses & Kitchen Order Tickets",
    description: "Visual table layout (Ground, AC, Rooftop), running bills, multi-round KOTs, and table transfer.",
    price: 299,
    badge: "Most Popular",
    features: [
      "Visual floor grid with live table timers",
      "Running tables & multi-round order additions",
      "Dedicated 2-inch KOT slip printer support",
      "Table status colors: Vacant, Occupied, Billed",
      "Split bill & table merge options"
    ]
  },
  {
    id: "kitchen_kds",
    name: "Kitchen Display System (KDS)",
    tagline: "Live chef monitor with sound alerts",
    description: "Paperless digital kitchen screen for chefs with order prep countdowns and dish completion tracking.",
    price: 299,
    features: [
      "Real-time order queue for chef prep stations",
      "Color-coded urgency alerts (< 5m, 10m, delayed)",
      "Audio chime on new order punch",
      "Dish-by-dish bump and completion status"
    ]
  },
  {
    id: "inventory",
    name: "Recipe Costing & Inventory",
    tagline: "Raw materials, stock depletion & recipe BOM",
    description: "Auto-deduct raw ingredients (buns, cheese, milk) per dish sale, track shrinkage, and get low-stock SMS.",
    price: 399,
    features: [
      "Bill of Materials (BOM) recipe link to menu items",
      "Auto stock deduction on every bill punch",
      "Low stock warnings & purchase orders",
      "Wastage and shrinkage logging"
    ]
  },
  {
    id: "online_orders",
    name: "Zomato & Swiggy Hub",
    tagline: "Unified online aggregator order feed",
    description: "Auto-accept Zomato & Swiggy orders, print unified KOT, and track rider pickup in one single dashboard.",
    price: 499,
    badge: "Growth",
    features: [
      "Consolidated Zomato + Swiggy order stream",
      "Auto-accept toggle with preparation timers",
      "Rider assignment & pickup status",
      "Aggregator vs Dine-in revenue breakdown"
    ]
  },
  {
    id: "analytics_daybook",
    name: "DayBook & Tally Prime Export",
    tagline: "End-of-day closing (Z-report) & accounting",
    description: "Automated cash drawer reconciliation, expense vouchers, and 1-click XML export to Tally Prime.",
    price: 199,
    features: [
      "Daily DayBook closing & cashier shift handover",
      "Petty cash expense vouchers",
      "Instant Tally Prime XML download (Alt+O compatible)",
      "Category-wise profitability reports"
    ]
  },
  {
    id: "customer_crm",
    name: "WhatsApp Receipts & CRM",
    tagline: "Paperless green billing & repeat customer campaigns",
    description: "Official Meta WhatsApp Cloud API receipt dispatch, customer database, loyalty points, and promo SMS.",
    price: 299,
    features: [
      "Zero-paper instant WhatsApp PDF/text receipts",
      "Customer repeat visit history & favorite dishes",
      "Configurable loyalty cashback points",
      "Bulk festival promotional broadcast"
    ]
  }
];

export const SAAS_PRESETS = [
  {
    id: "qsr",
    title: "Chai Point / Fast Food / QSR",
    description: "Best for quick takeaway counters, bakeries & food trucks.",
    modules: ["core_billing", "customer_crm"],
    recommendedFor: "Quick Takeaway Counters"
  },
  {
    id: "cafe",
    title: "Dine-In Cafe & Bistro",
    description: "Full table service, running KOTs, and kitchen management.",
    modules: ["core_billing", "tables_kot", "kitchen_kds", "analytics_daybook"],
    recommendedFor: "Cafes & Dine-in Restaurants",
    isPopular: true
  },
  {
    id: "cloud_kitchen",
    title: "Cloud & Dark Kitchen",
    description: "Delivery-focused setup with aggregator orders & stock control.",
    modules: ["core_billing", "kitchen_kds", "inventory", "online_orders"],
    recommendedFor: "Delivery-only Kitchens"
  },
  {
    id: "enterprise",
    title: "All-in-One Restaurant ERP",
    description: "Unlocks every capability for high-volume restaurants.",
    modules: ["core_billing", "tables_kot", "kitchen_kds", "inventory", "online_orders", "analytics_daybook", "customer_crm"],
    recommendedFor: "Large Multi-Floor Restaurants"
  }
];

export function getSavedModules() {
  try {
    const saved = localStorage.getItem("saas_active_modules");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.includes("core_billing")) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Could not read saved modules:", e);
  }
  // Default to a rich setup: core_billing + tables_kot + kitchen_kds + analytics_daybook
  return ["core_billing", "tables_kot", "kitchen_kds", "analytics_daybook", "customer_crm"];
}

export function saveModules(modulesArray) {
  try {
    // Ensure base billing is always enabled
    const normalized = Array.from(new Set(["core_billing", ...modulesArray]));
    localStorage.setItem("saas_active_modules", JSON.stringify(normalized));
    return normalized;
  } catch (e) {
    console.error("Could not save modules:", e);
    return modulesArray;
  }
}

export function calculateMonthlyPrice(activeModules) {
  return SAAS_MODULES.reduce((total, mod) => {
    if (activeModules.includes(mod.id)) {
      return total + mod.price;
    }
    return total;
  }, 0);
}
