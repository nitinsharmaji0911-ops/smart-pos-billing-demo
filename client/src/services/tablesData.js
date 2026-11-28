// Table management data & local persistence for Dine-in Restaurants

export const INITIAL_SECTIONS = ["All Tables", "Ground Floor", "AC Dining", "Rooftop Garden"];

export const DEFAULT_TABLES = [
  { id: "T-01", name: "Table 01", section: "Ground Floor", capacity: 2, status: "vacant", activeOrder: null },
  { id: "T-02", name: "Table 02", section: "Ground Floor", capacity: 4, status: "occupied", activeOrder: {
      startedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      guestName: "Rahul Sharma",
      guestPhone: "9876543210",
      items: [
        { id: 1, name: "Cheese Corn Sandwich", price: 70, qty: 2 },
        { id: 21, name: "Crispy Veg Burger", price: 80, qty: 2 },
        { id: 66, name: "Cold Coffee with Ice Cream", price: 90, qty: 2 }
      ],
      kotRounds: 1
    }
  },
  { id: "T-03", name: "Table 03", section: "Ground Floor", capacity: 4, status: "vacant", activeOrder: null },
  { id: "T-04", name: "Table 04", section: "Ground Floor", capacity: 6, status: "billed", activeOrder: {
      startedAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      guestName: "Priya & Friends",
      guestPhone: "9988776655",
      items: [
        { id: 36, name: "Margherita Pizza", price: 150, qty: 1 },
        { id: 26, name: "Peri Peri French Fries", price: 90, qty: 1 },
        { id: 52, name: "Fried Paneer Momos", price: 110, qty: 1 }
      ],
      kotRounds: 2
    }
  },
  { id: "T-05", name: "Table 05", section: "Ground Floor", capacity: 2, status: "vacant", activeOrder: null },
  { id: "T-06", name: "Table 06", section: "Ground Floor", capacity: 4, status: "vacant", activeOrder: null },

  // AC Dining
  { id: "AC-01", name: "AC 01 (Family)", section: "AC Dining", capacity: 6, status: "vacant", activeOrder: null },
  { id: "AC-02", name: "AC 02", section: "AC Dining", capacity: 4, status: "vacant", activeOrder: null },
  { id: "AC-03", name: "AC 03", section: "AC Dining", capacity: 4, status: "vacant", activeOrder: null },
  { id: "AC-04", name: "AC 04 (Lounge)", section: "AC Dining", capacity: 8, status: "vacant", activeOrder: null },

  // Rooftop
  { id: "RT-01", name: "Rooftop 01", section: "Rooftop Garden", capacity: 4, status: "vacant", activeOrder: null },
  { id: "RT-02", name: "Rooftop 02", section: "Rooftop Garden", capacity: 4, status: "vacant", activeOrder: null },
  { id: "RT-03", name: "Rooftop 03", section: "Rooftop Garden", capacity: 6, status: "vacant", activeOrder: null },
  { id: "RT-04", name: "Rooftop 04 (Corner View)", section: "Rooftop Garden", capacity: 2, status: "vacant", activeOrder: null }
];

export function getSavedTables() {
  try {
    const saved = localStorage.getItem("pos_restaurant_tables");
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.warn("Could not parse saved tables:", e);
  }
  return DEFAULT_TABLES;
}

export function saveTables(tables) {
  try {
    localStorage.setItem("pos_restaurant_tables", JSON.stringify(tables));
  } catch (e) {
    console.warn("Could not save tables:", e);
  }
}
