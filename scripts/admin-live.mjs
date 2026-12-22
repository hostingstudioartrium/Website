// The admin panel on this computer, connected to the LIVE website: for when the online admin is off.
//   pnpm admin:live   then open http://localhost:8800/admin/
// It uses the same settings as Render, from .env.live in the repository root (never committed). `pnpm dev` does not read
// that file: it keeps editing the local content in data/.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";

const PORT = "8800";
const root = resolve(import.meta.dirname, "..");
const file = join(root, ".env.live");

const template = `# Settings for "pnpm admin:live": the admin on this computer, connected to the LIVE website.
# Copy each value from Render (your service -> Environment) and paste it between the quotes.
# These are secrets. This file stays on this computer: git ignores it. Never send it to anyone.
ADMIN_USER="admin"
ADMIN_PASSWORD=""
TURSO_DATABASE_URL=""
TURSO_AUTH_TOKEN=""
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
DEPLOY_HOOK_URL=""
WEBSITE_URL="https://www.artriuminnovations.com"
`;
if (!existsSync(file)) writeFileSync(file, template);

const read = (text) => Object.fromEntries(Object.entries(parseEnv(text)).map(([name, value]) => [name, value.trim()]));
const settings = read(readFileSync(file, "utf8"));

// All of them or nothing. Without the database address, for example, the server would open the local content instead, and
// publishing would then compare the live photos with the wrong content.
const missing = Object.keys(read(template)).filter((name) => !settings[name]);
if (missing.length > 0) {
  console.error(`\nThe live admin is not set up yet. Open this file and fill in the empty settings:\n  ${file}\n`);
  console.error(`Still empty:\n  ${missing.join("\n  ")}\n\nYou find them in Render: your service -> Environment. Save the file, then run this again.\n`);
  process.exit(1);
}

// With WEBSITE_URL set, this builds the server and the admin only. Its output matters only when it fails.
console.log("\nPreparing the admin (about 10 seconds)...");
const build = spawnSync(process.execPath, ["scripts/build.mjs"], {
  cwd: root,
  encoding: "utf8",
  env: { ...process.env, WEBSITE_URL: settings.WEBSITE_URL },
});
if (build.status !== 0) {
  console.error(`${build.stdout ?? ""}${build.stderr ?? ""}\nThe admin could not be built.\n`);
  process.exit(build.status ?? 1);
}

console.log(`\nLIVE admin: what you save here changes the real website.\nOpen http://localhost:${PORT}/admin/ and sign in. Press Ctrl+C here to stop.\n`);
const server = spawn(process.execPath, ["apps/api/dist/server.mjs"], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, ...settings, ENVIRONMENT: "production", PORT },
});
process.on("SIGINT", () => {}); // Ctrl+C reaches the server too: let it finish first
server.on("exit", (code) => {
  if (code) console.error(`\nThe admin could not run. If the message above is about the database, check the two TURSO settings in ${file}.\n`);
  process.exit(code ?? 0);
});
