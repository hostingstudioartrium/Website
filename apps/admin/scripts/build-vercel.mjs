// Builds the admin panel for its own Vercel project (Root Directory: apps/admin; vercel.json runs this file).
// It writes .vercel/output, the folder Vercel publishes as it is (its "Build Output API"):
//   static/admin/        the admin's pages
//   static/api/media/    the photos that ship with the code (the gallery's first photos)
//   functions/api.func/  the API (apps/api/src/vercel.ts)
//   config.json          which address goes where
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const api = resolve(root, "../api");
const starterPhotos = resolve(root, "../website/public/gallery-photos");
const output = resolve(root, ".vercel/output");
const functionFolder = `${output}/functions/api.func`;

const SETTINGS = [
  "ADMIN_USER",
  "ADMIN_PASSWORD",
  "TURSO_DATABASE_URL",
  "TURSO_AUTH_TOKEN",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "DEPLOY_HOOK_URL",
  "WEBSITE_URL",
];

function run(command, cwd, env = process.env) {
  return new Promise((done, reject) => {
    // The commands are fixed strings. A shell is needed on Windows, where pnpm is a .cmd file.
    const child = spawn(command, { cwd, env, stdio: "inherit", shell: true });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? done() : reject(new Error(`"${command}" stopped with code ${code}`))));
  });
}

async function build() {
  // Stop now, with the names, instead of putting an admin online that cannot work. Values are never printed.
  const missing = SETTINGS.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`these settings are missing in Vercel (Settings -> Environment Variables): ${missing.join(", ")}`);
  }
  if (process.env.ADMIN_PASSWORD.trim().length < 12) throw new Error("ADMIN_PASSWORD must have 12 characters or more");

  rmSync(output, { recursive: true, force: true });
  mkdirSync(functionFolder, { recursive: true });

  await run(`node scripts/build-vercel.mjs "${functionFolder}"`, api);
  writeFileSync(
    `${functionFolder}/.vc-config.json`,
    JSON.stringify({
      runtime: "nodejs24.x",
      handler: "index.mjs",
      launcherType: "Nodejs",
      shouldAddHelpers: false,
      supportsResponseStreaming: true,
      maxDuration: 60,
      regions: ["bom1"], // Mumbai
    }),
  );

  // Only VITE_* settings can end up in the pages, and both of these are public.
  const websiteUrl = process.env.WEBSITE_URL.trim().replace(/\/+$/, "");
  await run("pnpm run build", root, { ...process.env, VITE_API_BASE_URL: "", VITE_WEBSITE_URL: websiteUrl });
  cpSync(`${root}/dist`, `${output}/static/admin`, { recursive: true });

  // Same names as KEY_PATTERN in apps/api/src/routes/media.ts, so not the "-thumb" copies, which only the website uses.
  mkdirSync(`${output}/static/api/media`, { recursive: true });
  for (const name of readdirSync(starterPhotos)) {
    if (/^[0-9a-f-]{36}\.\w+$/.test(name)) cpSync(`${starterPhotos}/${name}`, `${output}/static/api/media/${name}`);
  }

  writeFileSync(
    `${output}/config.json`,
    JSON.stringify({
      version: 3,
      routes: [
        { handle: "filesystem" }, // a file that exists is sent as it is; the rest is for everything else
        { src: "^/api(?:/.*)?$", dest: "/api" },
        { src: "^/admin(?:/.*)?$", dest: "/admin/index.html" }, // the admin is a single-page app
        { src: "^/.*$", status: 302, headers: { Location: "/admin/" } },
      ],
    }),
  );

  // Last, so a build that fails earlier changes nothing in the live database. Migrations only add to it (see migrate.ts).
  await run("node dist/migrate-live.mjs", api);
  console.log("\nThe admin is ready for Vercel.");
}

build().catch((error) => {
  console.error(`\nThe admin was not built: ${error.message}\n`);
  process.exit(1);
});
