import { createHash } from "node:crypto";
import { extname } from "node:path";
import type { ByteRange, MediaObject, MediaStore, UploadForm } from "../types";
import { CONTENT_TYPES } from "./file-media-store";

type Options = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

type Kind = "image" | "video" | "raw";

// Cloudinary keeps each file in one of three kinds. Images and videos drop their extension from the public id
// (Cloudinary adds it back when delivering); 3D models are stored as raw files with the extension kept in the id.
const KIND_BY_EXTENSION: Record<string, Kind> = {
  ".jpg": "image",
  ".png": "image",
  ".webp": "image",
  ".gif": "image",
  ".mp4": "video",
  ".webm": "video",
  ".glb": "raw",
};

function kindOf(key: string): Kind {
  return KIND_BY_EXTENSION[extname(key).toLowerCase()] ?? "raw";
}

/** The public id Cloudinary uses for a key: without the extension for images and videos, the whole key for raw files. */
function publicIdOf(key: string): string {
  return kindOf(key) === "raw" ? key : key.slice(0, -extname(key).length);
}

// Cloudinary delivers videos re-encoded: a .webm came back as an H.264 MP4, which cannot be transparent. Raw files are
// delivered exactly as uploaded, so .webm files go there. The free plan takes raw files up to 10 MB; a bigger .webm is
// stored as a normal video (it plays, without transparency).
const RAW_MAX_BYTES = 10 * 1024 * 1024;

const isWebm = (key: string) => extname(key).toLowerCase() === ".webm";

/** Cloudinary's signature: SHA-1 of the sorted parameters followed by the API secret. */
function sign(params: Record<string, string>, secret: string): string {
  const text = Object.keys(params)
    .sort()
    .map((name) => `${name}=${params[name]}`)
    .join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}

/**
 * Media files in Cloudinary (free plan). The server keeps the same keys as before (UUID plus extension), so the
 * website's links do not change. Browsers load the files straight from Cloudinary (see publicUrl).
 */
export function cloudinaryMediaStore(options: Options): MediaStore {
  const base = `https://api.cloudinary.com/v1_1/${options.cloudName}`;
  const auth = `Basic ${Buffer.from(`${options.apiKey}:${options.apiSecret}`).toString("base64")}`;

  const deliveryUrl = (key: string, kind = kindOf(key)) => {
    const id = kind === "raw" ? key : publicIdOf(key) + extname(key).toLowerCase();
    return `https://res.cloudinary.com/${options.cloudName}/${kind}/upload/${id}`;
  };

  /** Fetches a file. A .webm is looked for among the raw files first, then among the videos (older or big uploads). */
  const deliver = async (key: string, init: RequestInit): Promise<{ response: Response; raw: boolean }> => {
    if (isWebm(key)) {
      const response = await fetch(deliveryUrl(key, "raw"), init);
      if (response.ok) return { response, raw: true };
      await response.body?.cancel();
    }
    return { response: await fetch(deliveryUrl(key), init), raw: kindOf(key) === "raw" };
  };

  const destroy = async (kind: Kind, publicId: string) => {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const params = { public_id: publicId, timestamp };
    const form = new FormData();
    form.append("public_id", publicId);
    form.append("timestamp", timestamp);
    form.append("api_key", options.apiKey);
    form.append("signature", sign(params, options.apiSecret));
    await fetch(`${base}/${kind}/destroy`, { method: "POST", body: form });
  };

  // The signature only allows storing a file under this one name, and Cloudinary accepts it for an hour.
  const uploadForm = (key: string, size: number): UploadForm => {
    const kind = isWebm(key) && size <= RAW_MAX_BYTES ? "raw" : kindOf(key);
    const params = { public_id: kind === "raw" ? key : publicIdOf(key), timestamp: String(Math.floor(Date.now() / 1000)) };
    return {
      url: `${base}/${kind}/upload`,
      fields: { ...params, api_key: options.apiKey, signature: sign(params, options.apiSecret) },
    };
  };

  return {
    directUpload: uploadForm,

    async put(key, data) {
      const { url, fields } = uploadForm(key, data.byteLength);
      const form = new FormData();
      form.append("file", new Blob([data], { type: CONTENT_TYPES[extname(key).toLowerCase()] ?? "application/octet-stream" }), key);
      for (const [name, value] of Object.entries(fields)) form.append(name, value);
      const response = await fetch(url, { method: "POST", body: form });
      if (!response.ok) throw new Error(`Cloudinary upload failed for ${key}: HTTP ${response.status}`);
    },

    async size(key) {
      const { response } = await deliver(key, { method: "HEAD" });
      if (!response.ok) return null;
      const length = Number(response.headers.get("content-length"));
      return Number.isFinite(length) ? length : null;
    },

    publicUrl(key, preview) {
      // A .webm can be a raw file or a video, and only asking Cloudinary tells which: it keeps coming through the server.
      if (isWebm(key)) return null;
      if (kindOf(key) !== "image") return deliveryUrl(key);
      // The same settings as the website's photos (apps/website/src/lib/media.ts), so Cloudinary makes each copy once.
      return deliveryUrl(key).replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${preview ? 600 : 2000}/`);
    },

    async get(key, range?: ByteRange): Promise<MediaObject | null> {
      const { response, raw } = await deliver(key, {
        headers: range ? { Range: `bytes=${range.start}-${range.end}` } : undefined,
      });
      if (!response.ok || !response.body) return null;
      const total = range
        ? Number(/\/(\d+)$/.exec(response.headers.get("content-range") ?? "")?.[1])
        : Number(response.headers.get("content-length"));
      return {
        body: response.body,
        size: Number.isFinite(total) ? total : 0,
        // Raw files come without a useful type, so theirs is taken from the file name.
        contentType: (raw ? null : response.headers.get("content-type")) ?? CONTENT_TYPES[extname(key).toLowerCase()] ?? "application/octet-stream",
        etag: response.headers.get("etag") ?? `"${key}"`,
      };
    },

    async list() {
      const names: string[] = [];
      for (const kind of ["image", "video", "raw"] as const) {
        let cursor = "";
        do {
          const url = `${base}/resources/${kind}/upload?max_results=500${cursor ? `&next_cursor=${cursor}` : ""}`;
          const response = await fetch(url, { headers: { Authorization: auth } });
          if (!response.ok) throw new Error(`Cloudinary list failed: HTTP ${response.status}`);
          const json = (await response.json()) as { resources: { public_id: string; format?: string }[]; next_cursor?: string };
          for (const item of json.resources) {
            names.push(kind === "raw" ? item.public_id : `${item.public_id}.${item.format ?? ""}`);
          }
          cursor = json.next_cursor ?? "";
        } while (cursor);
      }
      return names;
    },

    async delete(key) {
      if (isWebm(key)) await destroy("raw", key);
      await destroy(kindOf(key), publicIdOf(key));
    },
  };
}
