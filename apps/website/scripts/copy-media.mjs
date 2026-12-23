// Copies videos and photos from Cloudinary into public/media, so visitors download them from the website's own host
// (Vercel, about 100 GB a month) and not from Cloudinary (about 25 GB). next.config.ts tells the pages which files were
// copied; a file that could not be copied keeps its Cloudinary address, so a problem here never stops a build.
// Only for builds that use Cloudinary: locally, files come from the API as before.
import { copyFile, mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const TARGET = "public/media";
// Hosts keep .next/cache between builds, so each file is downloaded from Cloudinary only once. A key never changes content.
const VIDEO_CACHE = ".next/cache/videos";
const PHOTO_CACHE = ".next/cache/photos";

// Videos are copied from every page. Same names as pageIds in packages/shared.
const PAGES = ["global", "home", "what-we-create", "how-we-create", "work", "contact"];
// Photos are copied only from these pages; the other pages keep theirs on Cloudinary. So the two free allowances share
// the visitors, and a browser loads from both at the same time. To move a page, add or remove its name here.
const PHOTO_PAGES = ["what-we-create", "work"];
// The two sizes the pages ask for, and what they ask Cloudinary for: PHOTO and PHONE_PHOTO in src/lib/media.ts.
const PHOTO_WIDTHS = [2000, 1500];
const PHOTO_TYPES = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif" };

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
const api = process.env.CONTENT_API_URL ?? process.env.NEXT_PUBLIC_API_URL;

/** Render's free server can be asleep, so the content is asked for a few times. */
async function readContent(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${api}/api/content/${path}`, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === 6) throw error;
      await sleep(10_000);
    }
  }
}

/** Every key with one of these file types in some content. */
const keysIn = (content, types) => new Set(content.match(new RegExp(`[0-9a-f-]{36}\\.(?:${types})`, "g")) ?? []);

/** Runs a job for every item, a few at the same time. */
async function each(items, lanes, job) {
  const queue = [...items];
  const lane = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await job(item);
  };
  await Promise.all(Array.from({ length: lanes }, lane));
}

/** Reads a whole file from Cloudinary, or throws. */
async function readFile(response) {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  const expected = Number(response.headers.get("content-length"));
  if (data.length === 0 || (expected && expected !== data.length)) throw new Error("incomplete download");
  return data;
}

/** Saves a file. The final name only appears when the file is complete. */
async function save(path, data) {
  await writeFile(`${path}.tmp`, data);
  await rename(`${path}.tmp`, path);
}

async function downloadVideo(key) {
  // A .webm is kept as a raw file, or as a video when it is old or very big (apps/api/src/node/cloudinary-media-store.ts).
  const video = `https://res.cloudinary.com/${cloud}/video/upload/${key}`;
  const raw = key.endsWith(".webm") ? await fetch(video.replace("/video/", "/raw/"), { signal: AbortSignal.timeout(120_000) }) : null;
  await save(`${VIDEO_CACHE}/${key}`, await readFile(raw?.ok ? raw : await fetch(video, { signal: AbortSignal.timeout(120_000) })));
}

/** Downloads one size of a photo and returns its file name: key.width.type. */
async function downloadPhoto(key, width) {
  // The same address as on the pages, so Cloudinary has it ready. It answers with WebP, or with JPEG when that is smaller.
  const response = await fetch(`https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto,c_limit,w_${width}/${key}`, {
    headers: { accept: "image/webp,*/*" },
    signal: AbortSignal.timeout(120_000),
  });
  const data = await readFile(response);
  const type = PHOTO_TYPES[response.headers.get("content-type")];
  if (!type) throw new Error("not a photo");
  const name = `${key}.${width}.${type}`;
  await save(`${PHOTO_CACHE}/${name}`, data);
  return name;
}

async function copyVideos(keys) {
  await mkdir(VIDEO_CACHE, { recursive: true });
  for (const name of await readdir(VIDEO_CACHE)) if (!keys.has(name)) await rm(`${VIDEO_CACHE}/${name}`);
  const cached = new Set(await readdir(VIDEO_CACHE));
  for (const key of keys) {
    try {
      if (!cached.has(key)) await downloadVideo(key);
      await copyFile(`${VIDEO_CACHE}/${key}`, `${TARGET}/${key}`);
      console.log(`[videos] ${key}: ${cached.has(key) ? "kept from the last build" : "downloaded"}`);
    } catch (error) {
      console.warn(`[videos] ${key} stays on Cloudinary (${error.message})`);
    }
  }
}

async function copyPhotos(keys) {
  await mkdir(PHOTO_CACHE, { recursive: true });
  const keyOf = (name) => name.match(/^(.+)\.\d+\.\w+$/)?.[1]; // none for a half-saved .tmp file
  for (const name of await readdir(PHOTO_CACHE)) if (!keys.has(keyOf(name))) await rm(`${PHOTO_CACHE}/${name}`);
  const cached = await readdir(PHOTO_CACHE);
  let copied = 0;
  let downloaded = 0;
  await each(keys, 8, async (key) => {
    try {
      const names = [];
      for (const width of PHOTO_WIDTHS) {
        const known = cached.find((name) => name.startsWith(`${key}.${width}.`));
        names.push(known ?? (await downloadPhoto(key, width)));
        if (!known) downloaded++;
      }
      // Only now, with both sizes there: the pages use a photo's copies together or not at all.
      for (const name of names) await copyFile(`${PHOTO_CACHE}/${name}`, `${TARGET}/${name}`);
      copied++;
    } catch (error) {
      console.warn(`[photos] ${key} stays on Cloudinary (${error.message})`);
    }
  });
  console.log(`[photos] ${copied} of ${keys.size} copied into the website (${downloaded} files downloaded, the others kept from the last build)`);
}

await rm(TARGET, { recursive: true, force: true });
if (cloud && api) {
  try {
    const pages = Object.fromEntries(await Promise.all(PAGES.map(async (page) => [page, await readContent(`sections/${page}`)])));
    const gallery = await readContent("projects"); // the gallery on Our Work
    await mkdir(TARGET, { recursive: true });
    await copyVideos(keysIn(Object.values(pages).join("\n"), "mp4|webm"));
    await copyPhotos(keysIn([...PHOTO_PAGES.map((page) => pages[page]), gallery].join("\n"), "jpg|png|webp|gif"));
  } catch (error) {
    console.warn(`[media] not copied, everything stays on Cloudinary (${error.message})`);
  }
}
