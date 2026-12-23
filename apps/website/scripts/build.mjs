// Builds the website: gets the content ready, drops the old content cache, copies the videos and photos, then runs Next.js.
//
// Where the pages read their content from:
//   - TURSO_DATABASE_URL set (Vercel): straight from the database. The API's small read-only content server
//     (apps/api/src/content-server.ts) runs here for as long as the build takes, so a build works even while the admin
//     server (Render) is asleep or switched off.
//   - otherwise: from CONTENT_API_URL, or NEXT_PUBLIC_API_URL. `pnpm build` at the repository root sets it.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";

const API_FOLDER = "../api";
const PORT = process.env.CONTENT_PORT || "8791";
const nextCommand = createRequire(import.meta.url).resolve("next/dist/bin/next");

/** Runs a Node script to its end, showing its output. */
function run(script, { args = [], cwd, env = process.env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { cwd, env, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${script} stopped with code ${code}`))));
  });
}

/** Starts the content server and waits until it has read something from the database. */
async function startContentServer() {
  await run("scripts/build.mjs", { cwd: API_FOLDER });
  const server = spawn(process.execPath, ["dist/content-server.mjs"], {
    cwd: API_FOLDER,
    env: { ...process.env, PORT },
    stdio: "inherit",
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let attempt = 0; attempt < 10 && server.exitCode === null; attempt++) {
    await sleep(1000);
    const response = await fetch(`${origin}/api/content/settings`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (response?.ok) return { server, origin };
  }
  server.kill();
  throw new Error("the database did not answer; check TURSO_DATABASE_URL and TURSO_AUTH_TOKEN");
}

// `env` is for the website's own build: it never gets to see the database's address or token.
const { TURSO_DATABASE_URL, ...env } = process.env;
delete env.TURSO_AUTH_TOKEN;
const servedHere = /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(env.CONTENT_API_URL ?? "");
let content = null;
if (TURSO_DATABASE_URL && !servedHere) {
  try {
    content = await startContentServer();
    env.CONTENT_API_URL = content.origin;
    console.log("[content] read straight from the database");
  } catch (error) {
    console.warn(`[content] NOT read from the database: ${error.message}. Trying ${env.CONTENT_API_URL ?? env.NEXT_PUBLIC_API_URL} instead.`);
  }
}

try {
  await run("scripts/clear-content-cache.mjs", { env });
  await run("scripts/copy-media.mjs", { env });
  await run(nextCommand, { args: ["build"], env });
} catch (error) {
  console.error(`Build failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  content?.server.kill();
}
