// Client-safe: no server-only imports. NEXT_PUBLIC_ values are inlined at build time, so the
// server render and the browser always build the same URL.
const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8787";

/**
 * Where photos and videos are read from: the public Backblaze bucket (for example
 * https://artrium-media.s3.eu-central-003.backblazeb2.com). Without it, files come through the API.
 */
const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_BASE?.replace(/\/+$/, "") || `${PUBLIC_API_URL}/api/media`;

/** Public URL of a stored image or video, or null when no file is set. */
export function mediaUrl(key: string | null | undefined): string | null {
  return key ? `${MEDIA_BASE}/${key}` : null;
}
