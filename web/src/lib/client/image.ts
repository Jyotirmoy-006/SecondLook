"use client";

const MAX_EDGE = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FILE_BYTES = 12 * 1024 * 1024;

export interface PreparedImage {
  /** Downscaled JPEG as base64 (no data: prefix). */
  data: string;
  mimeType: "image/jpeg";
  previewUrl: string;
  /** Text payload of a QR code found in the image, if any. */
  qr?: string;
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Please choose a JPEG, PNG or WebP image.");
  if (file.size > MAX_FILE_BYTES) throw new Error("That image is larger than 12 MB.");
  return createImageBitmap(file);
}

/** Looks for a QR code. jsQR is loaded only when an image is chosen. */
async function findQr(canvas: HTMLCanvasElement): Promise<string | undefined> {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return undefined;
  const { default: jsQR } = await import("jsqr");
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
  return code?.data?.trim() || undefined;
}

/** Shrinks the image in the browser (keeps uploads small) and scans it for a QR code. */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not read this image.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const qr = await findQr(canvas);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  return { data: dataUrl.slice(dataUrl.indexOf(",") + 1), mimeType: "image/jpeg", previewUrl: dataUrl, qr };
}
