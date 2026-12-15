// Server-side image upload proxy: phone -> jftstores.shop -> Cloudinary.
// Direct phone->Cloudinary uploads were dropping on some Nigerian mobile
// networks (XHR onerror, "connection dropped"), so the browser now posts
// same-origin and the server forwards to Cloudinary's unsigned preset.
import { createFileRoute } from "@tanstack/react-router";

const CLOUD_NAME = "jftstores";
const UPLOAD_PRESET = "jft-products";
const MAX_BYTES = 10 * 1024 * 1024;

export const Route = createFileRoute("/api/upload-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const form = await request.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File)) {
          return Response.json({ error: { message: "No file" } }, { status: 400 });
        }
        if (file.size > MAX_BYTES) {
          return Response.json(
            { error: { message: "Photo too large" } },
            { status: 413 },
          );
        }
        const body = new FormData();
        body.append("file", file, file.name || "photo.jpg");
        body.append("upload_preset", UPLOAD_PRESET);
        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
          { method: "POST", body },
        );
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.secure_url) {
          return Response.json(
            { error: { message: data?.error?.message || "Upload failed" } },
            { status: 502 },
          );
        }
        return Response.json({ secure_url: data.secure_url });
      },
    },
  },
});
