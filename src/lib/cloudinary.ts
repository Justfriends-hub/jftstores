// Cloudinary for seller product (goods) photos — cloud "jftstores",
// unsigned preset "jft-products" (products folder). No API secret in the browser:
// unsigned uploads only need the cloud name + preset name, both public.
const CLOUD_NAME = "jftstores";
const UPLOAD_PRESET = "jft-products";

export async function uploadProductImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: "POST", body },
  );
  const data = (await res.json().catch(() => null)) as
    | { secure_url?: string; error?: { message?: string } }
    | null;
  if (!res.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || "Image upload failed");
  }
  return data.secure_url;
}

// Store logo / cover photo uploads use the same unsigned preset.
export const uploadStoreImage = uploadProductImage;

// Serve a right-sized, compressed copy from Cloudinary (f_auto = WebP/AVIF when
// the browser supports it, q_auto = smart quality). Non-Cloudinary URLs
// (the old Supabase product photos) pass through unchanged.
export function optimizedImageUrl(url: string, width: number): string {
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  if (url.includes("/image/upload/f_auto")) return url;
  return url.replace(marker, `${marker}f_auto,q_auto,w_${width},c_limit/`);
}
