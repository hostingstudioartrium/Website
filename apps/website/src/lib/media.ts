import { starterPhotoKeys } from "@artrium/shared";

// Client-safe: no server-only imports. NEXT_PUBLIC_ values are inlined at build time, so the
// server render and the browser always build the same URL.
const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8787";

/**
 * Where photos and videos are read from: the public Backblaze bucket (for example
 * https://artrium-media.s3.eu-central-003.backblazeb2.com). Without it, files come through the API.
 */
const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_BASE?.replace(/\/+$/, "") || `${PUBLIC_API_URL}/api/media`;

/**
 * The Cloudinary account the server uploads to (its "cloud name", a public value: it is part of every Cloudinary
 * link). When set, files are loaded straight from Cloudinary's worldwide servers instead of through the API, which
 * on Render's free plan is slow and falls asleep. Unset (local development): through the API, from data/media.
 */
const CLOUDINARY = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();

/**
 * Photos are uploaded at camera size (up to 6000 px). Cloudinary sends them at most this wide, in the smallest format
 * the browser can show (AVIF or WebP), at a quality the eye cannot tell apart. The widest place on the site (the
 * gallery frame on a 4K screen) is about 2000 px. Every place uses this one size, so a photo is downloaded once and
 * PreloadImages fills the cache with exactly the files the pages ask for.
 */
const PHOTO = "f_auto,q_auto,c_limit,w_2000";

/**
 * A key's address on Cloudinary, or null when it must come through the API. It matches where the server's
 * Cloudinary store (apps/api/src/node/cloudinary-media-store.ts) puts each kind of file.
 * A .webm may be stored as either a raw file or a video, and only the server knows which, so it stays on the API.
 */
function cloudinaryUrl(cloud: string, key: string): string | null {
  const extension = key.slice(key.lastIndexOf(".") + 1).toLowerCase();
  const base = `https://res.cloudinary.com/${cloud}`;
  if (["jpg", "png", "webp", "gif"].includes(extension)) return `${base}/image/upload/${PHOTO}/${key}`;
  if (extension === "mp4") return `${base}/video/upload/${key}`;
  if (extension === "glb") return `${base}/raw/upload/${key}`;
  return null;
}

/** Public URL of a stored image or video, or null when no file is set. */
export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  // The starter photos ship with the code, not in Cloudinary: the API serves them.
  const direct = CLOUDINARY && !starterPhotoKeys.has(key) ? cloudinaryUrl(CLOUDINARY, key) : null;
  return direct ?? `${MEDIA_BASE}/${key}`;
}
