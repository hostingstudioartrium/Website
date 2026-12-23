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
 * Videos and photos the build copied into the website itself (scripts/copy-media.mjs), so they do not use Cloudinary's
 * allowance. A video is named after its key. A photo is there in two sizes, named key.width.type.
 */
const COPIED = new Map(
  (process.env.NEXT_PUBLIC_COPIED_MEDIA ?? "")
    .split(",")
    .filter(Boolean)
    .map((name) => [name.replace(/(\.\d+)\.\w+$/, "$1"), `/media/${name}`] as const),
);

/**
 * Photos are uploaded at camera size (up to 6000 px). Cloudinary sends them at most this wide, in the smallest format
 * the browser can show (AVIF or WebP), at a quality the eye cannot tell apart. The widest place on the site (the
 * gallery frame on a 4K screen) is about 2000 px. Phones get a 1500 px copy (see phonePhoto).
 * On one screen every place uses the same size, so a photo is downloaded once and PreloadImages fills the cache with
 * exactly the files the pages ask for.
 */
const PHOTO = "f_auto,q_auto,c_limit,w_2000";
const PHONE_PHOTO = "f_auto,q_auto,c_limit,w_1500";

/**
 * Phones held upright. Their photos are about 350 px wide, but often taller than wide: a wide photo is then enlarged
 * until its height fits, so 1000 px was blurry. 1500 px is sharp in the cards. Full-screen photos need more: see <Photo full>.
 */
export const PHONE_QUERY = "(max-width: 767px)";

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
  const copy = CLOUDINARY ? (COPIED.get(`${key}.2000`) ?? COPIED.get(key)) : undefined;
  if (copy) return copy;
  // The starter photos ship with the code, not in Cloudinary: the API serves them.
  const direct = CLOUDINARY && !starterPhotoKeys.has(key) ? cloudinaryUrl(CLOUDINARY, key) : null;
  return direct ?? `${MEDIA_BASE}/${key}`;
}

/** The smaller copy of a photo, for phones. A photo from the API has only one size: unchanged. */
export function phonePhoto(url: string): string {
  const copiedKey = url.match(/^\/media\/(.+)\.2000\.\w+$/)?.[1];
  if (copiedKey) return COPIED.get(`${copiedKey}.1500`) ?? url;
  return url.replace(`/image/upload/${PHOTO}/`, `/image/upload/${PHONE_PHOTO}/`);
}

/** The copy of a photo this screen uses: the same one <Photo> picks. Only call it in the browser. */
export function photoForScreen(url: string): string {
  return window.matchMedia(PHONE_QUERY).matches ? phonePhoto(url) : url;
}
