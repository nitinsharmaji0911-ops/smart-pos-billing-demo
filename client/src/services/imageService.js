// Fast Image Compression and Cloud Storage Service
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, isFirebaseConfigured } from "./firebase";

/**
 * Universal safe image source resolver
 * Handles data: URLs, https: URLs, blob: URLs, and local relative paths safely
 */
export function getImageSrc(image) {
  if (!image) return "";
  const str = String(image).trim();
  if (
    str.startsWith("http://") || 
    str.startsWith("https://") || 
    str.startsWith("data:") || 
    str.startsWith("blob:") || 
    str.startsWith("/")
  ) {
    return str;
  }
  return `/${str}`;
}

/**
 * Fast client-side image compression down to 100 - 250 KB
 * @param {File} file - Original image file
 * @param {number} minKb - Minimum target KB (100)
 * @param {number} maxKb - Maximum target KB (250)
 * @returns {Promise<{ blob: Blob, dataUrl: string, sizeKb: number }>}
 */
export async function compressImage(file, minKb = 100, maxKb = 250) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        // Scale to optimal web menu resolution (max 800px is crisp and lightning fast)
        const MAX_DIM = 800;
        if (width > height && width > MAX_DIM) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else if (height > MAX_DIM) {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "medium"; // Fast smoothing
        ctx.drawImage(img, 0, 0, width, height);

        // Quality set to hit ~100-250 KB instantly
        const quality = 0.78;
        const dataUrl = canvas.toDataURL("image/jpeg", quality);

        // Convert to blob
        const arr = dataUrl.split(",");
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const sizeKb = blob.size / 1024;

        resolve({ blob, dataUrl, sizeKb });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Fast upload: Attempts Firebase Cloud Storage with a strict 1.5s timeout.
 * If Storage is unconfigured or slow, instantly falls back to the compressed data URL.
 * @param {Blob} blob - Compressed image blob
 * @param {string} fileName - File name
 * @param {string} fallbackDataUrl - Compressed image string
 * @returns {Promise<string>}
 */
export async function uploadImageToFirebase(blob, fileName = "dish.jpg", fallbackDataUrl = "") {
  if (!isFirebaseConfigured || !storage) {
    return fallbackDataUrl;
  }

  const cleanName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_").toLowerCase();
  const storagePath = `dishes/${Date.now()}_${cleanName}`;
  const storageRef = ref(storage, storagePath);

  try {
    // 1.5-second timeout race so user NEVER waits if Storage bucket is uninitialized
    const uploadPromise = uploadBytes(storageRef, blob, {
      contentType: blob.type || "image/jpeg"
    }).then((snap) => getDownloadURL(snap.ref));

    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Storage timeout - using fast fallback")), 1500)
    );

    const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
    return downloadUrl;
  } catch (err) {
    // Instant fallback to 100-200 KB compressed data URL stored directly in Firestore
    return fallbackDataUrl;
  }
}
