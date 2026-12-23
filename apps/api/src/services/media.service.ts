import { directUploadRequestSchema, type DirectUploadResponse, type Media } from "@artrium/shared";
import { AppError } from "../errors";
import { insertMedia, listMedia } from "../db/content-repository";
import type { Bindings, Database } from "../types";

const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const MODEL_MAX_BYTES = 50 * 1024 * 1024;

const RULES: Record<string, { extension: string; maxBytes: number }> = {
  "image/jpeg": { extension: "jpg", maxBytes: IMAGE_MAX_BYTES },
  "image/png": { extension: "png", maxBytes: IMAGE_MAX_BYTES },
  "image/webp": { extension: "webp", maxBytes: IMAGE_MAX_BYTES },
  "image/gif": { extension: "gif", maxBytes: IMAGE_MAX_BYTES },
  "video/mp4": { extension: "mp4", maxBytes: VIDEO_MAX_BYTES },
  "video/webm": { extension: "webm", maxBytes: VIDEO_MAX_BYTES },
  "model/gltf-binary": { extension: "glb", maxBytes: MODEL_MAX_BYTES },
};

type FileInfo = { name: string; type: string; size: number };

/** Browsers often send .glb files with no type or as application/octet-stream, so use the file name. */
function resolveType(file: FileInfo): string {
  const isGlb = file.name.toLowerCase().endsWith(".glb");
  if (isGlb && (file.type === "" || file.type === "application/octet-stream")) return "model/gltf-binary";
  return file.type;
}

/** Checks the type and size of a new file and gives it a name. */
function newMedia(file: FileInfo): Media {
  const contentType = resolveType(file);
  const rule = RULES[contentType];
  if (!rule) {
    throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Allowed types: JPG, PNG, WebP, GIF, MP4, WebM and GLB.");
  }
  if (file.size === 0 || file.size > rule.maxBytes) {
    const limit = rule.maxBytes / (1024 * 1024);
    throw new AppError(413, "FILE_TOO_LARGE", `This file must be between 1 byte and ${limit} MB.`);
  }

  const id = crypto.randomUUID();
  const key = `${id}.${rule.extension}`;
  return {
    id,
    key,
    filename: file.name.slice(0, 200),
    contentType,
    size: file.size,
    url: mediaUrl(key),
    createdAt: new Date().toISOString(),
  };
}

export async function uploadMedia(env: Bindings, formData: FormData): Promise<Media> {
  const file = formData.get("file");
  if (!(file instanceof File)) {
    throw new AppError(400, "VALIDATION_ERROR", "Send the file in a form field named \"file\".");
  }

  const media = newMedia(file);
  try {
    await env.MEDIA.put(media.key, await file.arrayBuffer());
  } catch (error) {
    console.error(error);
    throw new AppError(502, "UPLOAD_FAILED", "The photo storage did not accept this file. Try again, or try a smaller file (under 10 MB for photos and 3D models).");
  }

  await insertMedia(env.DB, media);
  return media;
}

/**
 * For big files, which hosts such as Vercel do not let through (4.5 MB per request): gives the browser a signed form to
 * send the file straight to the photo storage. The file is written down now, not after the upload, so a file that arrives
 * but is never used is still found and deleted by a later publish (see node/media-cleanup.ts).
 */
export async function startDirectUpload(env: Bindings, body: unknown): Promise<DirectUploadResponse> {
  const { filename, contentType, size } = directUploadRequestSchema.parse(body);
  const media = newMedia({ name: filename, type: contentType, size });
  if (!env.MEDIA.directUpload) return { direct: null };
  const form = env.MEDIA.directUpload(media.key, media.size);
  await insertMedia(env.DB, media);
  return { direct: { media, ...form } };
}

export async function listAllMedia(db: Database): Promise<Media[]> {
  const rows = await listMedia(db);
  return rows.map((row) => ({ ...row, url: mediaUrl(row.key) }));
}

export function mediaUrl(key: string): string {
  return `/api/media/${key}`;
}
