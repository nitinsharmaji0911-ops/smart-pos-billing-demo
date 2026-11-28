require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const app = express();
const db = new DatabaseSync("cafe.db");

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "item-" + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  }
});

function transaction(fn) {
  return (...args) => {
    db.exec("BEGIN");
    try {
      const res = fn(...args);
      db.exec("COMMIT");
      return res;
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images
app.use("/uploads", express.static(uploadsDir));

// Serve React client dist if built, otherwise public
const clientDist = path.join(__dirname, "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
}
app.use(express.static(path.join(__dirname, "public")));

// Initialize database schema without tables concept
db.exec(`
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER,
  name TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  gst_rate REAL NOT NULL DEFAULT 0,
  stock_qty INTEGER NOT NULL DEFAULT 100,
  available INTEGER NOT NULL DEFAULT 1,
  image TEXT,
  FOREIGN KEY(category_id) REFERENCES categories(id)
);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  phone TEXT UNIQUE,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER,
  order_type TEXT NOT NULL DEFAULT 'dine-in',
  status TEXT NOT NULL DEFAULT 'paid',
  subtotal REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  gst REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  paid REAL NOT NULL DEFAULT 0,
  whatsapp_status TEXT DEFAULT 'pending',
  whatsapp_message_id TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  qty REAL NOT NULL,
  price REAL NOT NULL,
  amount REAL NOT NULL,
  notes TEXT,
  kitchen_status TEXT NOT NULL DEFAULT 'new'
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  method TEXT NOT NULL,
  amount REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

// Migrations
try { db.exec("ALTER TABLE orders ADD COLUMN whatsapp_status TEXT DEFAULT 'pending'"); } catch(e){}
try { db.exec("ALTER TABLE orders ADD COLUMN whatsapp_message_id TEXT"); } catch(e){}
try { db.exec("ALTER TABLE orders ADD COLUMN cancel_reason TEXT"); } catch(e){}

// Seed authentic Ice & Fire Menu Items
function seedIceAndFireMenu() {
  const categoriesList = [
    "Sandwich",
    "Triple Layer Sandwich",
    "Burger",
    "Fries",
    "Maggie",
    "Pizza",
    "Momos",
    "Shakes & Cold Coffee",
    "Combos",
    "Party Saver Combos",
    "Add-ons & Specials",
    "Event Menu"
  ];

  if (db.prepare("SELECT COUNT(*) c FROM categories").get().c === 0) {
    const insertCat = db.prepare("INSERT INTO categories(name) VALUES (?)");
    categoriesList.forEach(c => insertCat.run(c));
  }

  if (db.prepare("SELECT COUNT(*) c FROM products").get().c === 0) {
    const catMap = Object.fromEntries(db.prepare("SELECT id, name FROM categories").all().map(x => [x.name, x.id]));

    const menuItems = [
      // 1. Sandwich
      ["Sandwich", "Cheese Corn Sandwich", 70, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80"],
      ["Sandwich", "Veg Cheese Sandwich", 70, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80"],
      ["Sandwich", "Cheese Chatni Sandwich", 70, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80"],
      ["Sandwich", "Veg Schezwan Sandwich", 80, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80"],
      ["Sandwich", "Peri Peri Sandwich", 80, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80"],
      ["Sandwich", "Paneer Sandwich", 110, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],
      ["Sandwich", "Paneer Tandoori Sandwich", 110, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],
      ["Sandwich", "Paneer Makhani Sandwich", 110, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],
      ["Sandwich", "Paneer Tikka Sandwich", 110, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],
      ["Sandwich", "Paneer Peri Peri Sandwich", 110, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],
      ["Sandwich", "Paneer Corn Sandwich", 100, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],
      ["Sandwich", "Paneer Veggi Sandwich", 100, "https://images.unsplash.com/photo-1619860860774-1e2e17343432?w=500&q=80"],

      // 2. Triple Layer Sandwich
      ["Triple Layer Sandwich", "Veggie Triple Layer Sandwich", 120, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Paneer Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Tandoori Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Schezwan Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Makhani Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Paneer Corn Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Tikka Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],
      ["Triple Layer Sandwich", "Peri Peri Cheese Triple Layer", 150, "https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=500&q=80"],

      // 3. Burger
      ["Burger", "Veg Burger", 80, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80"],
      ["Burger", "Aloo Patty Burger", 80, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80"],
      ["Burger", "Classic Burger", 90, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80"],
      ["Burger", "Mexican Burger", 90, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80"],
      ["Burger", "Fries Burger", 110, "https://images.unsplash.com/photo-1550547660-d9450f859349?w=500&q=80"],

      // 4. Fries
      ["Fries", "Plain Fries", 80, "https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80"],
      ["Fries", "Peri Peri Fries", 110, "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500&q=80"],
      ["Fries", "Pizza French Fries (Special)", 160, "https://images.unsplash.com/photo-1585109649139-366815a0d713?w=500&q=80"],

      // 5. Maggie
      ["Maggie", "Masala Maggie", 70, "https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500&q=80"],
      ["Maggie", "Corn Maggie", 80, "https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500&q=80"],
      ["Maggie", "Veg Maggie", 80, "https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500&q=80"],
      ["Maggie", "Schezwan Maggie", 90, "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80"],
      ["Maggie", "Peri Peri Maggie", 90, "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80"],
      ["Maggie", "Cheese Maggie", 100, "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80"],
      ["Maggie", "Paneer Maggie", 110, "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80"],

      // 6. Pizza
      ["Pizza", "Margherita Pizza", 100, "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"],
      ["Pizza", "Onion Pizza", 120, "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"],
      ["Pizza", "Capsicum Pizza", 120, "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"],
      ["Pizza", "Corn Pizza", 120, "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"],
      ["Pizza", "Tomato Pizza", 120, "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"],
      ["Pizza", "Paneer Pizza", 130, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Paneer Schezwan Pizza", 140, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Paneer Tandoori Pizza", 140, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Paneer Makhani Pizza", 140, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Paneer Tikka Pizza", 140, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Veggie Delight Pizza", 140, "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80"],
      ["Pizza", "Fries Pizza (Special)", 150, "https://images.unsplash.com/photo-1585109649139-366815a0d713?w=500&q=80"],
      ["Pizza", "Maggizza (Special)", 160, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Paneer Peri Peri Pizza", 140, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Paneer Corn Pizza", 140, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],
      ["Pizza", "Kadhai Paneer Pizza", 150, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80"],

      // 7. Momos
      ["Momos", "Veg Momo Steam (8 Pcs)", 80, "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?w=500&q=80"],
      ["Momos", "Veg Momo Fried (8 Pcs)", 90, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80"],
      ["Momos", "Paneer Momo Steam (8 Pcs)", 90, "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?w=500&q=80"],
      ["Momos", "Paneer Momo Fried (8 Pcs)", 100, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80"],
      ["Momos", "Peri Peri Momo Steam (8 Pcs)", 110, "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?w=500&q=80"],
      ["Momos", "Peri Peri Momo Fried (8 Pcs)", 130, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80"],
      ["Momos", "Veg Kurkure Momo (8 Pcs)", 140, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80"],
      ["Momos", "Paneer Kurkure Momo (8 Pcs)", 160, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80"],
      ["Momos", "Makhani Gravy Momo (6 Pcs)", 150, "https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&q=80"],
      ["Momos", "Tandoori Gravy Momo (6 Pcs)", 150, "https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&q=80"],
      ["Momos", "Schezwan Gravy Momo (6 Pcs)", 150, "https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&q=80"],
      ["Momos", "Tikka Gravy Momo (6 Pcs)", 150, "https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&q=80"],
      ["Momos", "Peri Peri Gravy Momo (6 Pcs)", 150, "https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&q=80"],
      ["Momos", "Pizza Gravy Momo (6 Pcs)", 160, "https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&q=80"],

      // 8. Shakes & Cold Coffee
      ["Shakes & Cold Coffee", "Cold Coffee", 90, "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500&q=80"],
      ["Shakes & Cold Coffee", "Chocolate Shake", 90, "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80"],
      ["Shakes & Cold Coffee", "Mango Shake", 100, "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&q=80"],
      ["Shakes & Cold Coffee", "Butterscotch Shake", 100, "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80"],
      ["Shakes & Cold Coffee", "Pineapple Shake", 100, "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&q=80"],
      ["Shakes & Cold Coffee", "Strawberry Shake", 100, "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&q=80"],
      ["Shakes & Cold Coffee", "Kit Kat Shake", 120, "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80"],
      ["Shakes & Cold Coffee", "Oreo Shake", 120, "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80"],
      ["Shakes & Cold Coffee", "Blueberry Shake", 140, "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&q=80"],
      ["Shakes & Cold Coffee", "Gulkand Shake", 150, "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&q=80"],

      // 9. Combos
      ["Combos", "Any Sandwich + Any Fries", 160, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],
      ["Combos", "Any Sandwich + Peri Peri Fries", 180, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],
      ["Combos", "Any Pizza + Any Sandwich", 200, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],
      ["Combos", "Any Pizza + Any Burger", 200, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],
      ["Combos", "Any Pizza + Peri Peri Fries", 200, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],
      ["Combos", "Burger + Any Fries", 200, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],

      // 10. Party Saver Combos
      ["Party Saver Combos", "Any 4 Pizza Combo", 450, "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"],
      ["Party Saver Combos", "Any 4 Sandwich Combo", 350, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&q=80"],
      ["Party Saver Combos", "Any 4 Burger Combo", 350, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80"],
      ["Party Saver Combos", "Any 4 Burger + Fries Combo", 350, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80"],
      ["Party Saver Combos", "Any 2 Pizza + Any 2 Sandwich", 400, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],

      // 11. Add-ons & Specials
      ["Add-ons & Specials", "Extra Cheese", 30, "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=500&q=80"],
      ["Add-ons & Specials", "Parcel Charge (per 2 Item)", 10, "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=80"],
      ["Add-ons & Specials", "Unlimited Combo (Per Person)", 299, "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"],

      // 12. Event Menu (VNIT)
      ["Event Menu", "Salted Fries", 110, "/dishes/26.jpg"],
      ["Event Menu", "Peri Peri Fries", 150, "/dishes/27.jpg"],
      ["Event Menu", "Loaded Fries", 180, "/dishes/28.jpg"],
      ["Event Menu", "Veg Burger", 120, "/dishes/21.jpg"],
      ["Event Menu", "Classic Burger", 150, "/dishes/23.jpg"],
      ["Event Menu", "Schezwan Burger", 150, "/dishes/24.jpg"],
      ["Event Menu", "Fries Burger", 180, "/dishes/25.jpg"],
      ["Event Menu", "Veg Burger + Fries / Peri Peri Fries", 220, "/dishes/28.jpg"],
      ["Event Menu", "Classic Burger + Fries / Peri Peri Fries", 250, "/dishes/28.jpg"],
      ["Event Menu", "Schezwan Burger + Fries / Peri Peri Fries", 250, "/dishes/28.jpg"],
      ["Event Menu", "Fries Burger + Fries / Peri Peri Fries", 280, "/dishes/28.jpg"]
    ];

    const insertProd = db.prepare("INSERT INTO products(category_id, name, price, gst_rate, stock_qty, image) VALUES (?,?,?,?,?,?)");
    for (const [catName, prodName, price, img] of menuItems) {
      insertProd.run(catMap[catName] || null, prodName, Number(price), 0, 100, img);
    }
  }
}
seedIceAndFireMenu();

// Helper to save .env configuration file safely
function saveEnvConfig(newConfig) {
  const envPath = path.join(__dirname, ".env");
  let envContent = "";
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, "utf-8");
  }

  const lines = envContent.split(/\r?\n/);
  const map = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx !== -1) {
      const k = trimmed.substring(0, idx).trim();
      const v = trimmed.substring(idx + 1).trim();
      map[k] = v;
    }
  }

  for (const [k, v] of Object.entries(newConfig)) {
    map[k] = v;
    process.env[k] = v;
  }

  const out = [
    `PORT=${map.PORT || 3000}`,
    `CAFE_NAME=${map.CAFE_NAME || "Ice & Fire"}`,
    `CURRENCY=${map.CURRENCY || "INR"}`,
    `GST_RATE=${map.GST_RATE || 0}`,
    ``,
    `# WhatsApp Cloud API`,
    `WHATSAPP_TOKEN=${map.WHATSAPP_TOKEN || ""}`,
    `WHATSAPP_PHONE_NUMBER_ID=${map.WHATSAPP_PHONE_NUMBER_ID || ""}`,
    `WHATSAPP_API_VERSION=${map.WHATSAPP_API_VERSION || "v23.0"}`,
    `AUTO_SEND_WHATSAPP=${map.AUTO_SEND_WHATSAPP || "true"}`
  ];

  fs.writeFileSync(envPath, out.join("\n"), "utf-8");
}

// Helper function to send WhatsApp message via Meta Cloud API
async function sendWhatsAppMessage(toPhone, messageText) {
  let targetPhone = (toPhone || "").replace(/\D/g, "");
  if (targetPhone.length === 10) targetPhone = "91" + targetPhone;

  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";

  if (!token || !phoneId || !targetPhone) {
    return { ok: false, error: "Missing WhatsApp credentials or phone number" };
  }

  try {
    const url = `https://graph.facebook.com/${version}/${phoneId}/messages`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: targetPhone,
        type: "text",
        text: { preview_url: false, body: messageText }
      })
    });

    const data = await response.json();
    if (response.ok && data.messages && data.messages.length > 0) {
      return { ok: true, messageId: data.messages[0].id, data };
    } else {
      const err = data.error ? (data.error.message || JSON.stringify(data.error)) : JSON.stringify(data);
      return { ok: false, error: err, data };
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// Format Receipt Text for WhatsApp
function buildReceiptText(order, items) {
  const cafeName = process.env.CAFE_NAME || "Ice & Fire";
  const dateStr = new Date(order.created_at || Date.now()).toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  const lines = items.map(i => `• ${i.product_name} x${i.qty} = ₹${Number(i.amount).toFixed(2)}`).join("\n");
  const typeStr = order.order_type ? order.order_type.toUpperCase() : "DINE-IN";

  return `🔥 *${cafeName.toUpperCase()}* ❄️
_The Place of Taste_
Tax Invoice #${order.id}
--------------------------------
📅 Date: ${dateStr}
🍽️ Order: ${typeStr}
👤 Customer: ${order.customer_name || 'Valued Guest'}
--------------------------------
${lines}
--------------------------------
Subtotal: ₹${Number(order.subtotal).toFixed(2)}
Discount: -₹${Number(order.discount).toFixed(2)}
GST: ₹${Number(order.gst).toFixed(2)}
*Total: ₹${Number(order.total).toFixed(2)}*
Payment: ${(order.payment_method || 'CASH').toUpperCase()}
--------------------------------
Thank you for dining at Ice & Fire! ✨
Have a delicious day!`;
}

// ================= API ROUTES =================

// Config
app.get("/api/config", (req, res) => res.json({
  cafeName: process.env.CAFE_NAME || "Ice & Fire",
  currency: process.env.CURRENCY || "INR",
  gstRate: Number(process.env.GST_RATE || 0)
}));

// Categories
app.get("/api/categories", (req, res) => res.json(db.prepare("SELECT * FROM categories ORDER BY id").all()));

// Products (POS View: Only available products)
app.get("/api/products", (req, res) => res.json(db.prepare(`
  SELECT p.*, c.name category_name FROM products p
  LEFT JOIN categories c ON c.id=p.category_id
  WHERE p.available=1 ORDER BY c.id, p.id
`).all()));

// Inventory View (All items)
app.get("/api/inventory", (req, res) => res.json(db.prepare(`
  SELECT p.*, c.name category_name FROM products p
  LEFT JOIN categories c ON c.id=p.category_id
  ORDER BY c.id, p.id
`).all()));

// Image Upload
app.post("/api/upload", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image file provided" });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// Add Product
app.post("/api/products", upload.single("imageFile"), (req, res) => {
  const { category_id, name, price, gst_rate = 0, stock_qty = 100 } = req.body;
  let image = req.body.image || null;
  if (req.file) {
    image = `/uploads/${req.file.filename}`;
  }
  if (!name || price === undefined) return res.status(400).json({ error: "name and price required" });

  const r = db.prepare("INSERT INTO products(category_id, name, price, gst_rate, stock_qty, image) VALUES (?,?,?,?,?,?)")
    .run(category_id ? Number(category_id) : null, name, Number(price), Number(gst_rate), Number(stock_qty), image);
  res.json({ id: r.lastInsertRowid, image });
});

// Update Product
app.patch("/api/products/:id", upload.single("imageFile"), (req, res) => {
  const { name, price, stock_qty, available, category_id } = req.body;
  let image = req.body.image;
  if (req.file) {
    image = `/uploads/${req.file.filename}`;
  }

  const fields = [], params = [];
  if (name !== undefined) { fields.push("name=?"); params.push(name); }
  if (price !== undefined) { fields.push("price=?"); params.push(Number(price)); }
  if (stock_qty !== undefined) { fields.push("stock_qty=?"); params.push(Number(stock_qty)); }
  if (available !== undefined) { fields.push("available=?"); params.push(Number(available)); }
  if (category_id !== undefined) { fields.push("category_id=?"); params.push(Number(category_id)); }
  if (image !== undefined) { fields.push("image=?"); params.push(image); }

  if (!fields.length) return res.status(400).json({ error: "No fields to update" });
  params.push(req.params.id);
  db.prepare(`UPDATE products SET ${fields.join(", ")} WHERE id=?`).run(...params);
  res.json({ ok: true, image });
});

// Delete Product
app.delete("/api/products/:id", (req, res) => {
  const prod = db.prepare("SELECT image FROM products WHERE id=?").get(req.params.id);
  if (prod && prod.image && prod.image.startsWith("/uploads/")) {
    const filePath = path.join(__dirname, "public", prod.image);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (e) {}
    }
  }
  db.prepare("DELETE FROM products WHERE id=?").run(req.params.id);
  res.json({ ok: true });
});

// Orders List (Supports ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD or ?date=YYYY-MM-DD)
app.get("/api/orders", (req, res) => {
  const date = req.query.date;
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;

  if (startDate && endDate) {
    const rows = db.prepare(`
      SELECT o.*, c.name customer_name, c.phone customer_phone
      FROM orders o
      LEFT JOIN customers c ON c.id=o.customer_id
      WHERE date(o.created_at, 'localtime') BETWEEN date(?) AND date(?)
      ORDER BY o.id DESC LIMIT 300
    `).all(startDate, endDate);
    return res.json(rows);
  }

  if (date || startDate) {
    const targetDate = date || startDate;
    const rows = db.prepare(`
      SELECT o.*, c.name customer_name, c.phone customer_phone
      FROM orders o
      LEFT JOIN customers c ON c.id=o.customer_id
      WHERE date(o.created_at, 'localtime') = date(?)
      ORDER BY o.id DESC LIMIT 200
    `).all(targetDate);
    return res.json(rows);
  }

  const rows = db.prepare(`
    SELECT o.*, c.name customer_name, c.phone customer_phone
    FROM orders o
    LEFT JOIN customers c ON c.id=o.customer_id
    ORDER BY o.id DESC LIMIT 100
  `).all();
  res.json(rows);
});

// Single Order
app.get("/api/orders/:id", (req, res) => {
  const order = db.prepare(`
    SELECT o.*, c.name customer_name, c.phone customer_phone
    FROM orders o
    LEFT JOIN customers c ON c.id=o.customer_id WHERE o.id=?
  `).get(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  order.items = db.prepare("SELECT * FROM order_items WHERE order_id=?").all(req.params.id);
  res.json(order);
// Delete All Orders (Clear Sales)
app.delete("/api/orders", (req, res) => {
  db.exec("DELETE FROM order_items;");
  db.exec("DELETE FROM payments;");
  db.exec("DELETE FROM orders;");
  res.json({ ok: true, message: "All orders cleared" });
});

// Create Order (Checkout with Automatic WhatsApp Dispatch)
app.post("/api/orders", (req, res) => {
  const { order_type = "dine-in", customer = null, items = [], discount = 0, payment_method = "cash" } = req.body;
  if (!items.length) return res.status(400).json({ error: "Order must contain items" });

  let customer_id = null;
  if (customer && (customer.name || customer.phone)) {
    const existing = customer.phone ? db.prepare("SELECT id FROM customers WHERE phone=?").get(customer.phone) : null;
    if (existing) {
      customer_id = existing.id;
      if (customer.name && customer.name !== "Guest") {
        db.prepare("UPDATE customers SET name=? WHERE id=?").run(customer.name, customer_id);
      }
    } else {
      customer_id = db.prepare("INSERT INTO customers(name,phone) VALUES (?,?)").run(customer.name || "Guest", customer.phone || null).lastInsertRowid;
    }
  }

  const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
  const disc = Math.max(0, Number(discount || 0));
  const taxable = Math.max(0, subtotal - disc);
  const gstRate = Number(process.env.GST_RATE || 0);
  const gst = taxable * (gstRate / 100);
  const total = Math.round((taxable + gst) * 100) / 100;

  const tx = transaction(() => {
    const order = db.prepare(`INSERT INTO orders(customer_id,order_type,status,subtotal,discount,gst,total,payment_method,paid,whatsapp_status)
      VALUES (?,?,?,?,?,?,?,?,?,'pending')`).run(customer_id, order_type, "paid", subtotal, disc, gst, total, payment_method, total);
    const id = order.lastInsertRowid;
    const ins = db.prepare(`INSERT INTO order_items(order_id,product_id,product_name,qty,price,amount,notes)
      VALUES (?,?,?,?,?,?,?)`);
    const decStock = db.prepare("UPDATE products SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?");

    for (const i of items) {
      ins.run(id, i.product_id, i.name, Number(i.qty), Number(i.price), Number(i.qty) * Number(i.price), i.notes || "");
      decStock.run(Number(i.qty), i.product_id);
    }
    db.prepare("INSERT INTO payments(order_id,method,amount) VALUES (?,?,?)").run(id, payment_method, total);
    return id;
  });

  const orderId = tx();

  // Automatic Background WhatsApp Dispatch if enabled
  const autoSendEnabled = (process.env.AUTO_SEND_WHATSAPP || "true") === "true";
  const hasCreds = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  let targetPhone = customer && customer.phone ? customer.phone.replace(/\D/g, "") : "";
  if (targetPhone.length === 10) targetPhone = "91" + targetPhone;

  if (autoSendEnabled && hasCreds && targetPhone) {
    const fullOrder = db.prepare("SELECT o.*, c.name customer_name, c.phone customer_phone FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.id=?").get(orderId);
    const orderItems = db.prepare("SELECT * FROM order_items WHERE order_id=?").all(orderId);
    const text = buildReceiptText(fullOrder, orderItems);
    sendWhatsAppMessage(targetPhone, text).then(waRes => {
      if (waRes.ok) {
        db.prepare("UPDATE orders SET whatsapp_status='sent', whatsapp_message_id=? WHERE id=?").run(waRes.messageId || null, orderId);
      } else {
        db.prepare("UPDATE orders SET whatsapp_status='failed' WHERE id=?").run(orderId);
      }
    }).catch(() => {
      db.prepare("UPDATE orders SET whatsapp_status='failed' WHERE id=?").run(orderId);
    });
  }

  res.json({ order_id: orderId, subtotal, discount: disc, gst, total });
});

// Cancel Order
app.post("/api/orders/:id/cancel", (req, res) => {
  const reason = req.body?.reason || "Cancelled by cashier";
  try {
    db.prepare("UPDATE orders SET status='cancelled', cancel_reason=? WHERE id=?").run(reason, req.params.id);
  } catch (e) {
    db.prepare("UPDATE orders SET status='cancelled' WHERE id=?").run(req.params.id);
  }
  res.json({ ok: true, reason });
});

// Kitchen Display (KOT)
app.get("/api/kitchen", (req, res) => {
  res.json(db.prepare(`
    SELECT oi.*, o.order_type, o.created_at
    FROM order_items oi JOIN orders o ON o.id=oi.order_id
    WHERE o.status='paid' AND oi.kitchen_status != 'served'
    ORDER BY oi.id ASC
  `).all());
});

app.patch("/api/kitchen/:itemId", (req, res) => {
  const allowed = ["new", "preparing", "ready", "served"];
  const status = req.body.status;
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid status" });
  db.prepare("UPDATE order_items SET kitchen_status=? WHERE id=?").run(status, req.params.itemId);
  res.json({ ok: true });
});

// Dashboard & Sales Reports (Supports specific date queries: /api/reports/summary?date=YYYY-MM-DD or ?period=yesterday|today|week|month|all)
app.get("/api/reports/summary", (req, res) => {
  const period = req.query.period || "today";
  const specificDate = req.query.date; // e.g. "2026-09-25"
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;

  let dateFilter = "date(o.created_at,'localtime') = date('now','localtime')";
  let queryParams = [];

  if (startDate && endDate) {
    dateFilter = "date(o.created_at,'localtime') BETWEEN date(?) AND date(?)";
    queryParams = [startDate, endDate];
  } else if (startDate) {
    dateFilter = "date(o.created_at,'localtime') = date(?)";
    queryParams = [startDate];
  } else if (specificDate) {
    dateFilter = "date(o.created_at,'localtime') = date(?)";
    queryParams = [specificDate];
  } else if (period === "yesterday") {
    dateFilter = "date(o.created_at,'localtime') = date('now','localtime','-1 day')";
  } else if (period === "week") {
    dateFilter = "o.created_at >= date('now', '-7 days')";
  } else if (period === "month") {
    dateFilter = "o.created_at >= date('now', 'start of month')";
  } else if (period === "all") {
    dateFilter = "1=1";
  }

  const summary = db.prepare(`SELECT
    COALESCE(SUM(CASE WHEN o.status='paid' THEN o.total ELSE 0 END),0) sales,
    COUNT(CASE WHEN o.status='paid' THEN 1 END) orders,
    COALESCE(SUM(CASE WHEN o.status='paid' THEN o.gst ELSE 0 END),0) gst,
    COALESCE(AVG(CASE WHEN o.status='paid' THEN o.total END),0) avg_order
    FROM orders o WHERE ${dateFilter}`).get(...queryParams);

  const paymentBreakdown = db.prepare(`SELECT
    o.payment_method,
    COALESCE(SUM(o.total),0) total_amount,
    COUNT(*) count
    FROM orders o
    WHERE o.status='paid' AND ${dateFilter}
    GROUP BY o.payment_method`).all(...queryParams);

  const top = db.prepare(`SELECT
    oi.product_name,
    SUM(oi.qty) qty,
    SUM(oi.amount) amount
    FROM order_items oi
    JOIN orders o ON o.id=oi.order_id
    WHERE o.status='paid' AND ${dateFilter}
    GROUP BY oi.product_id, oi.product_name
    ORDER BY qty DESC LIMIT 10`).all(...queryParams);

  const categoryBreakdown = db.prepare(`SELECT
    COALESCE(c.name, 'Other') category_name,
    SUM(oi.amount) amount,
    SUM(oi.qty) qty
    FROM order_items oi
    JOIN orders o ON o.id=oi.order_id
    LEFT JOIN products p ON p.id=oi.product_id
    LEFT JOIN categories c ON c.id=p.category_id
    WHERE o.status='paid' AND ${dateFilter}
    GROUP BY c.name
    ORDER BY amount DESC`).all(...queryParams);

  // Return the bills of this specific date/period for instant Day Book drill-down
  const ordersList = db.prepare(`
    SELECT o.*, c.name customer_name, c.phone customer_phone
    FROM orders o
    LEFT JOIN customers c ON c.id=o.customer_id
    WHERE o.status='paid' AND ${dateFilter}
    ORDER BY o.id DESC LIMIT 150
  `).all(...queryParams);

  res.json({
    summary,
    paymentBreakdown,
    top,
    categoryBreakdown,
    orders: ordersList,
    period,
    date: specificDate || null,
    startDate: startDate || null,
    endDate: endDate || null
  });
});

// Receipt Text & WhatsApp Link Endpoint
app.get("/api/orders/:id/receipt-text", (req, res) => {
  const order = db.prepare(`
    SELECT o.*, c.name customer_name, c.phone customer_phone
    FROM orders o
    LEFT JOIN customers c ON c.id=o.customer_id WHERE o.id=?
  `).get(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  const items = db.prepare("SELECT * FROM order_items WHERE order_id=?").all(req.params.id);
  const text = buildReceiptText(order, items);
  
  let cleanPhone = (order.customer_phone || "").replace(/\D/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
  const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}` : "";

  res.json({ text, phone: cleanPhone, waUrl, order, items });
});

// ================= WHATSAPP API SETTINGS & TEST ROUTES =================

// Get WhatsApp Settings Status
app.get("/api/whatsapp/settings", (req, res) => {
  const token = process.env.WHATSAPP_TOKEN || "";
  const tokenMasked = token ? (token.length > 10 ? token.substring(0, 6) + "..." + token.substring(token.length - 4) : "******") : "";
  res.json({
    configured: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    hasToken: Boolean(token),
    tokenMasked,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    apiVersion: process.env.WHATSAPP_API_VERSION || "v23.0",
    autoSend: (process.env.AUTO_SEND_WHATSAPP || "true") === "true"
  });
});

// Save WhatsApp API Credentials
app.post("/api/whatsapp/settings", (req, res) => {
  const { token, phoneNumberId, apiVersion, autoSend } = req.body;
  const updates = {};
  if (token !== undefined && token.trim() !== "" && !token.includes("...")) {
    updates.WHATSAPP_TOKEN = token.trim();
  }
  if (phoneNumberId !== undefined) {
    updates.WHATSAPP_PHONE_NUMBER_ID = phoneNumberId.trim();
  }
  if (apiVersion !== undefined) {
    updates.WHATSAPP_API_VERSION = apiVersion.trim() || "v23.0";
  }
  if (autoSend !== undefined) {
    updates.AUTO_SEND_WHATSAPP = String(Boolean(autoSend));
  }

  saveEnvConfig(updates);

  res.json({
    ok: true,
    configured: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    message: "WhatsApp API settings saved successfully"
  });
});

// Send Test Message
app.post("/api/whatsapp/test", async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "Phone number required" });
  if (!process.env.WHATSAPP_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
    return res.status(400).json({ error: "WhatsApp API credentials are not configured. Please save your Token and Phone Number ID first." });
  }

  const testMsg = `🔥 *ICE & FIRE - THE PLACE OF TASTE* ❄️\n\n✅ *WhatsApp API Connected Successfully!*\nYour POS is now ready to automatically send receipts to your customers. ✨`;
  const result = await sendWhatsAppMessage(phone, testMsg);
  if (result.ok) {
    res.json({ ok: true, message: "Test message sent successfully!", messageId: result.messageId });
  } else {
    res.status(400).json({ ok: false, error: result.error || "Failed to send message via Meta API" });
  }
});

// WhatsApp Dispatch (Manual Trigger)
app.post("/api/whatsapp/send-receipt", async (req, res) => {
  const { phone, orderId } = req.body;
  const order = db.prepare(`SELECT o.*, c.name customer_name, c.phone customer_phone FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.id=?`).get(orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  const items = db.prepare("SELECT * FROM order_items WHERE order_id=?").all(orderId);

  const text = buildReceiptText(order, items);
  let targetPhone = (phone || order.customer_phone || "").replace(/\D/g, "");
  if (targetPhone.length === 10) targetPhone = "91" + targetPhone;

  const directWaUrl = targetPhone ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(text)}` : "";

  if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && targetPhone) {
    const result = await sendWhatsAppMessage(targetPhone, text);
    if (result.ok) {
      db.prepare("UPDATE orders SET whatsapp_status='sent', whatsapp_message_id=? WHERE id=?").run(result.messageId || null, orderId);
      return res.json({ ok: true, method: "cloud_api", directWaUrl, text });
    } else {
      return res.json({ ok: false, error: result.error, directWaUrl, text });
    }
  }

  return res.json({
    ok: true,
    method: "direct_link",
    directWaUrl,
    text,
    message: "Direct WhatsApp link ready"
  });
});

app.get("*", (req, res) => {
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
    return res.status(404).json({ error: "Not found" });
  }
  const clientDist = path.join(__dirname, "client", "dist");
  if (fs.existsSync(clientDist)) {
    return res.sendFile(path.join(clientDist, "index.html"));
  }
  return res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Ice & Fire POS running on http://localhost:${PORT}`));
