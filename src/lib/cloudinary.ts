// Cloudinary for seller product (goods) photos — cloud "jftstores",
// unsigned preset "jft-products" (products folder). No API secret in the browser:
// unsigned uploads only need the cloud name + preset name, both public.
//
// Phone photos are several MB and mobile data here is slow, so every upload
// is shrunk on the phone first (max 1600px, JPEG ~0.82) and sent with XHR so
// the UI can show real progress %. A 60s timeout turns a stuck upload into a
// clear error the seller can retry, instead of an endless "…".
const CLOUD_NAME = "jftstores";
const UPLOAD_PRESET = "jft-products";

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;
// Already-small files skip the canvas round-trip entirely.
const SKIP_BELOW_BYTES = 400 * 1024;
const UPLOAD_TIMEOUT_MS = 60_000;

export type UploadOptions = {
  /** 0–100 as bytes leave the phone. */
  onProgress?: (percent: number) => void;
  /** Fired once the photo has been shrunk and bytes start moving. */
  onUploadStart?: () => void;
  /** Keep PNG transparency (store logos). Product photos flatten to JPEG. */
  preserveAlpha?: boolean;
};

export function isHeic(file: File): boolean {
  return (
    /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
  );
}

const HEIC_MESSAGE =
  "This photo is in HEIC format, which this browser can't open. " +
  "On iPhone: Settings → Camera → Formats → Most Compatible, then retake " +
  "or screenshot the photo and upload that instead.";

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // imageOrientation honours EXIF rotation so portrait shots stay upright.
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Shrink a photo before upload: longest side ≤1600px, JPEG quality 0.82.
 * Returns the original file untouched when it is already small, when
 * compression would make it bigger, or when the browser can't decode it
 * (non-HEIC) — Cloudinary still gets a chance either way.
 */
export async function prepareImageForUpload(
  file: File,
  { preserveAlpha = false }: { preserveAlpha?: boolean } = {},
): Promise<Blob> {
  const keepPng = preserveAlpha && file.type === "image/png";
  if (file.size <= SKIP_BELOW_BYTES && !isHeic(file)) return file;

  let bitmap: ImageBitmap | HTMLImageElement;
  try {
    bitmap = await decode(file);
  } catch {
    if (isHeic(file)) throw new Error(HEIC_MESSAGE);
    return file;
  }

  const srcW = "naturalWidth" in bitmap ? bitmap.naturalWidth : bitmap.width;
  const srcH = "naturalHeight" in bitmap ? bitmap.naturalHeight : bitmap.height;
  if (!srcW || !srcH) return file;
  const scale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(srcW * scale);
  canvas.height = Math.round(srcH * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  if (!keepPng) {
    // JPEG has no transparency — flatten onto white, not black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if ("close" in bitmap) bitmap.close();

  const blob = await canvasToBlob(
    canvas,
    keepPng ? "image/png" : "image/jpeg",
    keepPng ? undefined : JPEG_QUALITY,
  );
  if (!blob) return file;
  // Never send something bigger than what the seller picked (unless the
  // original was HEIC, which must be converted regardless).
  if (blob.size >= file.size && !isHeic(file)) return file;
  return blob;
}

function uploadWithProgress(
  blob: Blob,
  filename: string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", blob, filename);
    body.append("upload_preset", UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    );
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
      }
    };
    xhr.onload = () => {
      let data: { secure_url?: string; error?: { message?: string } } | null =
        null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* fall through to generic error */
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) {
        onProgress?.(100);
        resolve(data.secure_url);
      } else {
        reject(
          new Error(
            data?.error?.message ||
              `Image upload failed (${xhr.status}). Tap retry.`,
          ),
        );
      }
    };
    xhr.ontimeout = () =>
      reject(
        new Error(
          "Upload timed out after 60 seconds — network too slow. " +
            "Move to better signal/Wi-Fi and tap retry.",
        ),
      );
    xhr.onerror = () =>
      reject(
        new Error("Upload failed — connection dropped. Tap retry."),
      );
    xhr.send(body);
  });
}

export async function uploadProductImage(
  file: File,
  options: UploadOptions = {},
): Promise<string> {
  const blob = await prepareImageForUpload(file, {
    preserveAlpha: options.preserveAlpha,
  });
  const filename =
    blob === file
      ? file.name
      : file.name.replace(/\.[^.]+$/, "") +
        (blob.type === "image/png" ? ".png" : ".jpg");
  options.onUploadStart?.();
  return uploadWithProgress(blob, filename, options.onProgress);
}

// Store logo / cover photo uploads use the same unsigned preset, keeping
// PNG transparency for logos.
export function uploadStoreImage(
  file: File,
  options: UploadOptions = {},
): Promise<string> {
  return uploadProductImage(file, { preserveAlpha: true, ...options });
}

// Serve a right-sized, compressed copy from Cloudinary (f_auto = WebP/AVIF when
// the browser supports it, q_auto = smart quality). Non-Cloudinary URLs
// (the old Supabase product photos) pass through unchanged.
export function optimizedImageUrl(url: string, width: number): string {
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  if (url.includes("/image/upload/f_auto")) return url;
  return url.replace(marker, `${marker}f_auto,q_auto,w_${width},c_limit/`);
}
