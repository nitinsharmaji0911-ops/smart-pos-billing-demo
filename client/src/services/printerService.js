// Universal ESC/POS & Wireless Thermal Bluetooth Printer Service
// Supports 2-inch (58mm / 32-columns) & 3-inch (80mm / 48-columns) thermal receipt printers

// Known Bluetooth Thermal Printer GATT Services & Characteristics
const PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb", // Standard ESC/POS Service
  "0000ffe0-0000-1000-8000-00805f9b34fb", // Common HM-10 / 58mm BLE (Shreyans, Everycom, POS-58)
  "0000fff0-0000-1000-8000-00805f9b34fb", // Common POS-58 / KP206 BLE
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2", // Common thermal BLE
  "49535343-fe7d-4ae5-8fa9-9fafd205e455", // ISSC transparent
  "0000ff00-0000-1000-8000-00805f9b34fb", // Feasycom / generic
  "0000fee7-0000-1000-8000-00805f9b34fb", // Tencent / handheld
  "0000ae00-0000-1000-8000-00805f9b34fb", // POS-58 / MPT-II
  "0000af00-0000-1000-8000-00805f9b34fb"  // POS-58 alternative
];

let connectedBluetoothDevice = typeof window !== 'undefined' ? (window.__btPrinterDevice || null) : null;
let printerCharacteristic = typeof window !== 'undefined' ? (window.__btPrinterChar || null) : null;
let cachedLogoBytes = { '2inch': null, '3inch': null };

// Auto-reconnect in background when returning to tab from Chrome/WhatsApp
if (typeof document !== 'undefined') {
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState === "visible") {
      const dev = (typeof window !== 'undefined' && window.__btPrinterDevice) || connectedBluetoothDevice;
      if (dev && (!dev.gatt || !dev.gatt.connected)) {
        console.log("[PrinterService] Tab visible again. Reconnecting GATT silently in background...");
        try {
          await connectToGattDevice(dev, 2);
          console.log("[PrinterService] Background reconnection successful!");
        } catch (e) {
          console.log("[PrinterService] Background reconnect deferred until print:", e?.message);
        }
      }
    }
  });
}

export const isWebBluetoothSupported = typeof navigator !== "undefined" && Boolean(navigator.bluetooth);

/**
 * Convert /logo-thermal.png to ESC/POS Monochrome 1-bit Raster Bit Image (GS v 0)
 * Clean, high-contrast, perfectly centered on thermal printer paper (No black puck/blob)
 */
export async function getLogoEscPosBytes(is2Inch = true) {
  const cacheKey = is2Inch ? '2inch' : '3inch';
  if (cachedLogoBytes[cacheKey]) return cachedLogoBytes[cacheKey];

  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          // Printable dot width: 58mm = 384 dots (48 bytes), 80mm = 576 dots (72 bytes)
          const targetWidth = is2Inch ? 384 : 576;
          const targetBytesPerRow = targetWidth / 8; // 48 or 72 bytes

          // Render logo centered with width 140 dots (58mm) or 180 dots (80mm)
          const maxLogoWidth = is2Inch ? 140 : 180;
          const scale = Math.min(1, maxLogoWidth / (img.width || maxLogoWidth));
          const drawWidth = Math.round((img.width || maxLogoWidth) * scale);
          const drawHeight = Math.round((img.height || maxLogoWidth) * scale);

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = drawHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });

          // Pure white background
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, drawHeight);

          // Center logo horizontally
          const xOffset = Math.floor((targetWidth - drawWidth) / 2);
          ctx.drawImage(img, xOffset, 0, drawWidth, drawHeight);

          const imgData = ctx.getImageData(0, 0, targetWidth, drawHeight);
          const pixels = imgData.data;

          // ESC/POS GS v 0 raster bit image: 0x1D, 0x76, 0x30, 0x00, xL, xH, yL, yH
          const xL = targetBytesPerRow & 0xFF;
          const xH = (targetBytesPerRow >> 8) & 0xFF;
          const yL = drawHeight & 0xFF;
          const yH = (drawHeight >> 8) & 0xFF;

          const bytes = [0x1D, 0x76, 0x30, 0x00, xL, xH, yL, yH];

          for (let y = 0; y < drawHeight; y++) {
            for (let byteIdx = 0; byteIdx < targetBytesPerRow; byteIdx++) {
              let byteVal = 0;
              for (let bit = 0; bit < 8; bit++) {
                const px = byteIdx * 8 + bit;
                if (px < targetWidth) {
                  const idx = (y * targetWidth + px) * 4;
                  const r = pixels[idx];
                  const g = pixels[idx + 1];
                  const b = pixels[idx + 2];
                  const a = pixels[idx + 3];

                  // Crisp thermal ink dot: if pixel is opaque and black/dark foreground
                  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
                  if (a > 90 && luminance < 140) {
                    byteVal |= (1 << (7 - bit));
                  }
                }
              }
              bytes.push(byteVal);
            }
          }

          const result = new Uint8Array(bytes);
          cachedLogoBytes[cacheKey] = result;
          resolve(result);
        } catch (err) {
          console.warn('[PrinterService] Logo canvas conversion error:', err);
          resolve(null);
        }
      };

      img.onerror = () => {
        // Fallback to /logo.png if /logo-thermal.png fails
        if (img.src.includes('logo-thermal.png')) {
          img.src = '/logo.png';
        } else {
          resolve(null);
        }
      };

      // Fallback timeout in case image never triggers
      setTimeout(() => resolve(null), 1800);

      img.src = '/logo-thermal.png';
    } catch (e) {
      resolve(null);
    }
  });
}

/**
 * Check if thermal printer is currently connected and active
 */
export function isPrinterConnected() {
  const dev = (typeof window !== 'undefined' && window.__btPrinterDevice) || connectedBluetoothDevice;
  return Boolean(dev && dev.gatt && dev.gatt.connected && printerCharacteristic);
}

/**
 * Get name of connected or saved printer
 */
export function getConnectedDeviceName() {
  const dev = (typeof window !== 'undefined' && window.__btPrinterDevice) || connectedBluetoothDevice;
  return dev?.name || getSavedPrinterConfig().pairedDeviceName || null;
}

/**
 * Get Saved Printer Configuration from LocalStorage
 */
export function getSavedPrinterConfig() {
  try {
    const raw = localStorage.getItem('pos_printer_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        autoPrint: parsed.autoPrint ?? true,
        paperSize: '2inch', // Fixed for Shreyans KP206 58mm
        printerType: parsed.printerType || 'rawbt',
        pairedDeviceName: parsed.pairedDeviceName || '58Printer',
        pairedDeviceId: parsed.pairedDeviceId || null
      };
    }
  } catch (e) {}

  const savedName = localStorage.getItem('pos_paired_printer_name') || '58Printer';
  const savedId = localStorage.getItem('pos_paired_printer_id') || null;

  return {
    autoPrint: true,
    paperSize: '2inch', // Fixed for Shreyans KP206 58mm
    printerType: 'rawbt',
    pairedDeviceName: savedName,
    pairedDeviceId: savedId
  };
}

/**
 * Save Printer Configuration
 */
export function savePrinterConfig(cfg) {
  try {
    const current = getSavedPrinterConfig();
    const updated = { ...current, ...cfg };
    localStorage.setItem('pos_printer_config', JSON.stringify(updated));

    if (updated.paperSize) {
      localStorage.setItem('thermal_paper_size', updated.paperSize);
    }
    if (updated.pairedDeviceName) {
      localStorage.setItem('pos_paired_printer_name', updated.pairedDeviceName);
    } else if (updated.pairedDeviceName === null) {
      localStorage.removeItem('pos_paired_printer_name');
    }
    if (updated.pairedDeviceId) {
      localStorage.setItem('pos_paired_printer_id', updated.pairedDeviceId);
    } else if (updated.pairedDeviceId === null) {
      localStorage.removeItem('pos_paired_printer_id');
    }

    return updated;
  } catch (e) {
    return cfg;
  }
}

/**
 * Disconnect and Forget Saved Printer
 */
export function forgetSavedPrinter() {
  try {
    if (connectedBluetoothDevice?.gatt?.connected) {
      connectedBluetoothDevice.gatt.disconnect();
    }
  } catch (e) {}

  connectedBluetoothDevice = null;
  printerCharacteristic = null;

  return savePrinterConfig({
    pairedDeviceName: null,
    pairedDeviceId: null
  });
}

/**
 * Format string helper for fixed-width columns
 */
function padLine(left, right, width = 32) {
  const leftStr = String(left || "");
  const rightStr = String(right || "");
  const spaces = Math.max(1, width - leftStr.length - rightStr.length);
  return leftStr + " ".repeat(spaces) + rightStr;
}

function truncate(str, maxLen) {
  if (!str) return "";
  return str.length > maxLen ? str.slice(0, maxLen - 1) + "." : str;
}

/**
 * Build Raw ESC/POS Binary Commands for 2-inch / 3-inch thermal printers
 * (Clean sharp Font A, logo bitmap, proper 32-col layout, zero wrapping)
 */
export async function buildEscPosCommands(order, items, config, is2Inch = true) {
  const width = is2Inch ? 32 : 42;
  const encoder = new TextEncoder();
  const chunks = [];

  const addBytes = (...bytes) => chunks.push(new Uint8Array(bytes));
  const addLine = (text) => chunks.push(encoder.encode(text + "\n"));

  // 1. Initialize Printer (ESC @)
  addBytes(0x1B, 0x40);

  // 2. Select Font A (12x24 dots - Standard crisp receipt font)
  addBytes(0x1B, 0x4D, 0x00);

  // 3. Select Standard Character Table (PC437 / Standard USA)
  addBytes(0x1B, 0x74, 0x00);

  // 4. Center Align (ESC a 1)
  addBytes(0x1B, 0x61, 0x01);

  // 5. Logo Image Bitmap (ESC/POS GS v 0)
  try {
    const logoBytes = await getLogoEscPosBytes(is2Inch);
    if (logoBytes && logoBytes.length > 0) {
      chunks.push(logoBytes);
      addBytes(0x1B, 0x64, 0x01); // feed 1 line after logo
    }
  } catch (logoErr) {
    console.warn("[PrinterService] Logo bitmap error:", logoErr);
  }

  // 6. Cafe Brand Header (Double height only, normal width for sharp typography)
  addBytes(0x1B, 0x45, 0x01); // Bold on
  addBytes(0x1D, 0x21, 0x01); // Double height only (sleek & tall)
  addLine(config?.cafeName || "ICE & FIRE");
  addBytes(0x1D, 0x21, 0x00); // Normal height
  addBytes(0x1B, 0x45, 0x00); // Bold off

  addLine("THE PLACE OF TASTE");
  addLine("Tax Invoice / Cash Receipt");

  // 7. Left Align (ESC a 0)
  addBytes(0x1B, 0x61, 0x00);
  addLine("-".repeat(width));

  // 8. Order Meta (cleanly formatted, no wrapping)
  addLine(padLine(`Bill No: #${order.id}`, `${(order.order_type || "DINE-IN").toUpperCase()}`, width));
  const dtStr = new Date(order.created_at || Date.now()).toLocaleString("en-IN", {
    dateStyle: "short",
    timeStyle: "short"
  });
  addLine(`Date: ${dtStr}`);
  addLine(`Customer: ${truncate(order.customer_name || "Guest", 22)}`);
  if (order.customer_phone) {
    addLine(`Phone: ${order.customer_phone}`);
  }
  addLine("-".repeat(width));

  // 9. Table Headers
  if (is2Inch) {
    // 32 cols: Item (16), Qty (4), Amt (12)
    addLine("Item             Qty      Amount");
  } else {
    // 42 cols: Item (24), Qty (6), Amt (12)
    addLine("Item                      Qty     Amount");
  }
  addLine("-".repeat(width));

  // 10. Item Rows
  (items || []).forEach((item) => {
    const name = item.product_name || item.name || "Dish";
    const qty = `x${item.quantity || item.qty || 1}`;
    const priceNum = (Number(item.price || 0) * (item.quantity || item.qty || 1)).toFixed(2);
    const amt = `Rs.${priceNum}`;

    if (is2Inch) {
      // Item: 16 chars, Qty: 4 chars, Amt: 12 chars -> 16 + 4 + 12 = 32 chars
      const itemCol = truncate(name, 16).padEnd(16, " ");
      const qtyCol = qty.padStart(3, " ").padEnd(4, " ");
      const amtCol = amt.padStart(12, " ");
      addLine(itemCol + qtyCol + amtCol);
    } else {
      const itemCol = truncate(name, 24).padEnd(24, " ");
      const qtyCol = qty.padStart(4, " ").padEnd(6, " ");
      const amtCol = amt.padStart(12, " ");
      addLine(itemCol + qtyCol + amtCol);
    }
  });

  addLine("-".repeat(width));

  // 11. Totals Section
  addLine(padLine("Subtotal:", `Rs.${Number(order.subtotal || 0).toFixed(2)}`, width));
  if (Number(order.discount) > 0) {
    addLine(padLine("Discount:", `-Rs.${Number(order.discount).toFixed(2)}`, width));
  }
  if (Number(order.tax) > 0) {
    addLine(padLine("GST:", `Rs.${Number(order.tax).toFixed(2)}`, width));
  }
  addLine("-".repeat(width));

  // 12. Grand Total Bold (Clean bold, no double-height so colon ':' is never corrupted)
  addBytes(0x1B, 0x45, 0x01); // Bold on
  addLine(padLine("TOTAL:", `Rs.${Number(order.total || 0).toFixed(2)}`, width));
  addBytes(0x1B, 0x45, 0x00); // Bold off

  addLine(padLine("Payment Mode:", `${(order.payment_method || "CASH").toUpperCase()}`, width));
  addLine("-".repeat(width));

  // 13. Center Align Footer (3 clean lines <= 23 chars, never wraps!)
  addBytes(0x1B, 0x61, 0x01);
  addLine("Thank You For Visiting!");
  addLine(config?.cafeName || "ICE & FIRE");
  addLine("Please Visit Us Again!");

  // Feed 4 lines & partial cut
  addBytes(0x1B, 0x64, 0x04);
  addBytes(0x1D, 0x56, 0x41, 0x00); // GS V 65 0 (paper cut)

  // Merge Uint8Array chunks into one buffer
  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

/**
 * Connect to device and find writable GATT characteristic (with Android retry)
 */
async function connectToGattDevice(device, maxAttempts = 3) {
  if (!device.gatt) throw new Error("Bluetooth device has no GATT server");

  let server = null;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (device.gatt.connected) {
        server = device.gatt;
        break;
      }
      if (attempt > 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
      server = await device.gatt.connect();
      if (server && server.connected) break;
    } catch (err) {
      lastErr = err;
      console.warn(`[PrinterService] GATT connect attempt ${attempt} notice:`, err?.message);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }
  }

  if (!server || !server.connected) {
    throw lastErr || new Error("Failed to connect to Bluetooth printer GATT server");
  }

  let targetCharacteristic = null;
  // 1. Try known thermal printer service UUIDs
  for (const serviceUuid of PRINTER_SERVICES) {
    try {
      const service = await server.getPrimaryService(serviceUuid);
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties.write || char.properties.writeWithoutResponse) {
          targetCharacteristic = char;
          break;
        }
      }
      if (targetCharacteristic) break;
    } catch (e) {}
  }

  // 2. Fallback to discover all primary services if known UUIDs didn't match
  if (!targetCharacteristic) {
    try {
      const allServices = await server.getPrimaryServices();
      for (const service of allServices) {
        try {
          const characteristics = await service.getCharacteristics();
          for (const char of characteristics) {
            if (char.properties.write || char.properties.writeWithoutResponse) {
              targetCharacteristic = char;
              break;
            }
          }
          if (targetCharacteristic) break;
        } catch (e) {}
      }
    } catch (e) {}
  }

  if (!targetCharacteristic) {
    throw new Error("Could not find print writing channel on this Bluetooth device. Make sure printer is powered ON.");
  }

  connectedBluetoothDevice = device;
  printerCharacteristic = targetCharacteristic;
  if (typeof window !== 'undefined') {
    window.__btPrinterDevice = device;
    window.__btPrinterChar = targetCharacteristic;
  }

  if (device.watchAdvertisements) {
    device.watchAdvertisements().catch(() => {});
  }

  device.addEventListener("gattserverdisconnected", () => {
    console.log("[PrinterService] Printer idle disconnected. Retaining Bluetooth device reference in memory for instant zero-dialog reconnect.");
    printerCharacteristic = null;
    if (typeof window !== 'undefined') {
      window.__btPrinterChar = null;
    }
  });

  return { ok: true, deviceName: device.name || "Bluetooth Thermal Printer" };
}

/**
 * Connect or silently re-connect to Bluetooth Printer WITHOUT asking to choose again
 */
export async function getOrReconnectBluetoothPrinter(forcePicker = false) {
  if (!isWebBluetoothSupported) {
    throw new Error("Web Bluetooth is not supported on this browser. Use Chrome on Android, Windows or Mac.");
  }

  const devInMemory = (typeof window !== 'undefined' && window.__btPrinterDevice) || connectedBluetoothDevice;

  // 1. If currently connected in memory and GATT is still connected:
  if (!forcePicker && devInMemory && printerCharacteristic && devInMemory.gatt?.connected) {
    return { 
      ok: true, 
      deviceName: devInMemory.name || "Bluetooth Thermal Printer",
      alreadyConnected: true 
    };
  }

  // 2. If we have the in-memory device reference, reconnect directly (Zero dialog!)
  if (!forcePicker && devInMemory) {
    try {
      console.log("[PrinterService] Reconnecting directly to in-memory Bluetooth device:", devInMemory.name);
      await connectToGattDevice(devInMemory, 3);
      return { 
        ok: true, 
        deviceName: devInMemory.name || "Bluetooth Thermal Printer",
        reconnected: true 
      };
    } catch (inMemErr) {
      console.warn("[PrinterService] Direct in-memory reconnect failed:", inMemErr);
    }
  }

  const savedCfg = getSavedPrinterConfig();
  const savedId = savedCfg.pairedDeviceId;
  const savedName = savedCfg.pairedDeviceName;

  // 3. If not forcing picker, try to reconnect SILENTLY via navigator.bluetooth.getDevices()
  if (!forcePicker && navigator.bluetooth?.getDevices && (savedId || savedName)) {
    try {
      const devices = await navigator.bluetooth.getDevices();
      let matched = null;
      if (savedId) matched = devices.find(d => d.id === savedId);
      if (!matched && savedName) matched = devices.find(d => d.name === savedName);
      if (!matched && devices.length === 1) matched = devices[0];

      if (matched) {
        console.log("[PrinterService] Auto-reconnecting silently to saved printer:", matched.name);
        await connectToGattDevice(matched, 3);
        return { 
          ok: true, 
          deviceName: matched.name || savedName || "Bluetooth Thermal Printer",
          reconnected: true 
        };
      }
    } catch (err) {
      console.warn("[PrinterService] getDevices silent reconnect notice:", err);
    }
  }

  // 4. CRITICAL FIX: If forcePicker is FALSE (silent print mode), NEVER open browser picker dialog!
  // This eliminates the Chrome "wants to pair" popup when going back from WhatsApp or printing!
  if (!forcePicker) {
    if (savedName) {
      throw new Error(`Printer "${savedName}" is disconnected. Ensure it is ON and in range, then tap Print.`);
    } else {
      throw new Error("No thermal printer paired yet. Open Printer Settings to configure your printer.");
    }
  }

  // 5. ONLY if user explicitly tapped "Add Printer" or "Switch Printer" (forcePicker === true):
  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: PRINTER_SERVICES
    });

    await connectToGattDevice(device, 3);

    const deviceName = device.name || "Bluetooth Thermal Printer";
    // Permanently remember this printer as DEFAULT
    savePrinterConfig({
      printerType: 'bluetooth',
      isDefault: true,
      pairedDeviceName: deviceName,
      pairedDeviceId: device.id || null
    });

    return { 
      ok: true, 
      deviceName, 
      newlyPaired: true 
    };
  } catch (err) {
    if (err.name === "NotFoundError") {
      throw new Error("Bluetooth pairing cancelled");
    }
    throw err;
  }
}

/**
 * Print directly via Bluetooth ESC/POS to saved printer
 * allowPickerFallback = true: If disconnected, open picker (for user clicks like Test Print / Print Bill)
 * allowPickerFallback = false: Never open picker (for silent checkout auto-print)
 */
export async function printDirectBluetooth(order, items, config, is2Inch = true, allowPickerFallback = true) {
  try {
    await getOrReconnectBluetoothPrinter(false);
  } catch (err) {
    if (allowPickerFallback) {
      console.log("[PrinterService] Silent connect not ready; opening Bluetooth picker for user...");
      await getOrReconnectBluetoothPrinter(true);
    } else {
      throw err;
    }
  }

  if (!printerCharacteristic) {
    throw new Error("Printer is not ready. Make sure it is turned ON and in range.");
  }

  const data = await buildEscPosCommands(order, items, config, is2Inch);

  // Send in 100-byte packets to prevent buffer overflow on low-cost thermal heads
  const CHUNK_SIZE = 100;
  for (let i = 0; i < data.length; i += CHUNK_SIZE) {
    const slice = data.slice(i, i + CHUNK_SIZE);
    if (printerCharacteristic.writeValueWithoutResponse) {
      await printerCharacteristic.writeValueWithoutResponse(slice);
    } else {
      await printerCharacteristic.writeValue(slice);
    }
    await new Promise((r) => setTimeout(r, 20));
  }

  return { ok: true, deviceName: connectedBluetoothDevice?.name || "Printer" };
}

/**
 * Print a live Test Receipt
 */
export async function printTestReceipt(is2Inch = true) {
  const sampleOrder = {
    id: 999,
    order_type: "dine-in",
    customer_name: "Test Customer",
    customer_phone: "9876543210",
    created_at: new Date().toISOString(),
    subtotal: 150,
    discount: 0,
    tax: 7.5,
    total: 157.5,
    payment_method: "cash"
  };
  const sampleItems = [
    { name: "Cold Coffee", qty: 1, price: 120 },
    { name: "Grilled Sandwich", qty: 1, price: 30 }
  ];
  const sampleConfig = { cafeName: "ICE & FIRE" };

  return printDirectBluetooth(sampleOrder, sampleItems, sampleConfig, is2Inch, true);
}

/**
 * Automatic Print Bill on Checkout
 */
export async function autoPrintBill(order, items, config) {
  const cfg = getSavedPrinterConfig();
  if (cfg.autoPrint === false) return { skipped: true };

  const is2Inch = cfg.paperSize !== '3inch';

  if (cfg.printerType === 'bluetooth') {
    const dev = (typeof window !== 'undefined' && window.__btPrinterDevice) || connectedBluetoothDevice;
    if (dev) {
      try {
        // Never trigger browser picker modal during background checkout auto-print!
        await printDirectBluetooth(order, items, config, is2Inch, false);
        return { 
          ok: true, 
          method: 'bluetooth', 
          deviceName: dev.name || cfg.pairedDeviceName 
        };
      } catch (err) {
        console.warn("[PrinterService] Auto Bluetooth print notice:", err);
        throw err;
      }
    } else {
      return { skipped: true, reason: 'not_connected_in_memory' };
    }
  } else if (cfg.printerType === 'rawbt') {
    return printViaRawBt(order, items, config, is2Inch);
  } else if (cfg.printerType === 'system') {
    // Standard system print
    window.print();
    return { ok: true, method: 'system' };
  }

  return { skipped: true };
}

/**
 * Print via RawBT (Android Background Print Service)
 * 1st try: Silent WebSocket ws://127.0.0.1:40213/
 * 2nd try fallback: Android Intent URL
 */
export async function printViaRawBt(order, items, config, is2Inch = true) {
  const binaryData = await buildEscPosCommands(order, items, config, is2Inch);
  
  // Try silent local WebSocket first (Zero dialog, completely background!)
  const wsPrinted = await new Promise((resolve) => {
    try {
      const socket = new WebSocket("ws://127.0.0.1:40213/");
      socket.binaryType = "arraybuffer";
      
      const timeout = setTimeout(() => {
        try { socket.close(); } catch(e) {}
        resolve(false);
      }, 1500);

      socket.onopen = () => {
        clearTimeout(timeout);
        try {
          socket.send(binaryData.buffer);
          setTimeout(() => {
            try { socket.close(1000, "Done"); } catch(e) {}
            resolve(true);
          }, 200);
        } catch (sendErr) {
          console.warn("[PrinterService] RawBT WS send error:", sendErr);
          resolve(false);
        }
      };

      socket.onerror = () => {
        clearTimeout(timeout);
        resolve(false);
      };
    } catch (e) {
      resolve(false);
    }
  });

  if (wsPrinted) {
    return { ok: true, method: 'rawbt_ws' };
  }

  // Fallback to RawBT Android Intent
  const intentUrl = await getRawBtIntentUrl(order, items, config, is2Inch);
  window.location.href = intentUrl;
  return { ok: true, method: 'rawbt_intent' };
}

/**
 * Generate Android RawBT Intent URL for instant 1-tap print on Android
 */
export async function getRawBtIntentUrl(order, items, config, is2Inch = true) {
  const binaryData = await buildEscPosCommands(order, items, config, is2Inch);
  let binaryStr = "";
  const len = binaryData.length;
  for (let i = 0; i < len; i += 1024) {
    binaryStr += String.fromCharCode.apply(null, binaryData.subarray(i, Math.min(i + 1024, len)));
  }
  const base64 = btoa(binaryStr);
  return `intent:base64,${base64}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end`;
}
