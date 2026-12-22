// Copies the videos used on the pages from Cloudinary into public/media, so visitors download them from the website's
// own host (Vercel, about 100 GB a month) and not from Cloudinary (about 25 GB). next.config.ts tells the pages which
// videos were copied; a video that could not be copied keeps its Cloudinary address, so a problem here never stops a build.
// Only for builds that use Cloudinary: locally, videos come from the API as before.
import { copyFile, mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const TARGET = "public/media";
// Hosts keep .next/cache between builds, so each video is downloaded from Cloudinary only once. A key never changes content.
const CACHE = ".next/cache/videos";
// Same names as pageIds in packages/shared. A page missing here only means its videos stay on Cloudinary.
const PAGES = ["global", "home", "what-we-create", "how-we-create", "work", "contact"];

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
const api = process.env.CONTENT_API_URL ?? process.env.NEXT_PUBLIC_API_URL;

/** Render's free server can be asleep, so the content is asked for a few times. */
async function readPage(page) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${api}/api/content/sections/${page}`, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === 6) throw error;
      await sleep(10_000);
    }
  }
}

/** Downloads one video into the cache, unless it is there already. The final name only appears when the file is complete. */
async function download(key) {
  const cached = `${CACHE}/${key}`;
  if (await stat(cached).catch(() => null)) return "kept from the last build";
  // A .webm is kept as a raw file, or as a video when it is old or very big (apps/api/src/node/cloudinary-media-store.ts).
  const video = `https://res.cloudinary.com/${cloud}/video/upload/${key}`;
  const raw = key.endsWith(".webm") ? await fetch(video.replace("/video/", "/raw/"), { signal: AbortSignal.timeout(120_000) }) : null;
  const response = raw?.ok ? raw : await fetch(video, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  const expected = Number(response.headers.get("content-length"));
  if (data.length === 0 || (expected && expected !== data.length)) throw new Error("incomplete download");
  await writeFile(`${cached}.tmp`, data);
  await rename(`${cached}.tmp`, cached);
  return "downloaded";
}

await rm(TARGET, { recursive: true, force: true });
if (cloud && api) {
  try {
    const content = (await Promise.all(PAGES.map(readPage))).join("\n");
    const keys = new Set(content.match(/[0-9a-f-]{36}\.(?:mp4|webm)/g) ?? []);
    await mkdir(TARGET, { recursive: true });
    await mkdir(CACHE, { recursive: true });
    for (const name of await readdir(CACHE)) if (!keys.has(name)) await rm(`${CACHE}/${name}`);
    for (const key of keys) {
      try {
        const how = await download(key);
        await copyFile(`${CACHE}/${key}`, `${TARGET}/${key}`);
        console.log(`[videos] ${key}: ${how}`);
      } catch (error) {
        console.warn(`[videos] ${key} stays on Cloudinary (${error.message})`);
      }
    }
  } catch (error) {
    console.warn(`[videos] not copied, they stay on Cloudinary (${error.message})`);
  }
}
