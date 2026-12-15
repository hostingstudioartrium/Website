// One-time copy of the photos in data/media into the Backblaze B2 bucket. Files already in the bucket are skipped.
// Run from apps/api with B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET and B2_ENDPOINT set.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { b2MediaStore } from "../src/node/b2-media-store";
import { cloudinaryMediaStore } from "../src/node/cloudinary-media-store";

const here = dirname(fileURLToPath(import.meta.url));
const folder = resolve(process.argv[2] ?? join(here, "../../../data/media"));
const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} first.`);
  return value;
};

// Set CLOUDINARY_* to copy into Cloudinary, R2_* for Cloudflare R2, otherwise B2_* for Backblaze.
const store = process.env.CLOUDINARY_CLOUD_NAME
  ? cloudinaryMediaStore({
      cloudName: env("CLOUDINARY_CLOUD_NAME"),
      apiKey: env("CLOUDINARY_API_KEY"),
      apiSecret: env("CLOUDINARY_API_SECRET"),
    })
  : process.env.R2_ACCOUNT_ID
  ? b2MediaStore({
      endpoint: `${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
      region: "auto",
      keyId: env("R2_ACCESS_KEY_ID"),
      applicationKey: env("R2_SECRET_ACCESS_KEY"),
      bucket: env("R2_BUCKET"),
    })
  : b2MediaStore({
      endpoint: env("B2_ENDPOINT"),
      keyId: env("B2_KEY_ID"),
      applicationKey: env("B2_APPLICATION_KEY"),
      bucket: env("B2_BUCKET"),
    });

const existing = new Set(await store.list());
let uploaded = 0;
let skipped = 0;
for (const name of readdirSync(folder)) {
  if (name.startsWith(".") || name.endsWith(".tmp") || !statSync(join(folder, name)).isFile()) continue;
  if (existing.has(name)) {
    skipped++;
    continue;
  }
  const bytes = readFileSync(join(folder, name));
  await store.put(name, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  uploaded++;
  console.log(`uploaded ${name}`);
}
console.log(`Done: ${uploaded} uploaded, ${skipped} already there.`);
