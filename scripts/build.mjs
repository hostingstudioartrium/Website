// Builds the whole site for the one Node server (Render for now):
//   1. the server bundle (apps/api/dist/server.mjs)
//   2. the website, as static files, with its content read from that server (apps/website/out)
//   3. the admin, as static files (apps/admin/dist)
// The website and admin are built for the same origin as the server, so their API and media URLs are relative.
//
// With WEBSITE_URL set (Render: the admin panel only), the website lives on another host (Vercel), so step 2 is skipped
// and the admin's "view page" links point there. The server then sends page visits to WEBSITE_URL.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const BUILD_PORT = process.env.BUILD_API_PORT || "8790";
const isWindows = process.platform === "win32";

function run(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    // On Windows pnpm is a .cmd script, which only starts through a shell. The arguments are fixed strings here.
    const child = isWindows
      ? spawn([command, ...args].join(" "), { stdio: "inherit", shell: true, env: { ...process.env, ...env } })
      : spawn(command, args, { stdio: "inherit", env: { ...process.env, ...env } });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")} exited with ${code}`))));
  });
}

await run("pnpm", ["--filter", "@artrium/api", "build"]);

const websiteUrl = process.env.WEBSITE_URL?.replace(/\/+$/, "");
if (websiteUrl) {
  await run("pnpm", ["--filter", "@artrium/admin", "build"], { VITE_API_BASE_URL: "", VITE_WEBSITE_URL: websiteUrl });
  console.log(`\nBuild complete (server and admin; the website is on ${websiteUrl}). Start it with: pnpm start`);
  process.exit(0);
}

// The website reads its content while it builds, so start the freshly built server against the real data.
const server = spawn(process.execPath, ["apps/api/dist/server.mjs"], {
  stdio: "inherit",
  env: { ...process.env, PORT: BUILD_PORT, ENVIRONMENT: "build" },
});
const stopServer = () => server.exitCode === null && server.kill();
process.on("exit", stopServer);

try {
  const origin = `http://127.0.0.1:${BUILD_PORT}`;
  let healthy = false;
  for (let attempt = 0; attempt < 50 && !healthy; attempt++) {
    await sleep(200);
    healthy = await fetch(`${origin}/api/health/db`)
      .then(async (response) => response.ok && (await response.json()).status === "ok")
      .catch(() => false);
  }
  // Without the API the website would build with default text and no images, so stop here instead.
  if (!healthy) throw new Error(`The server did not become healthy at ${origin}.`);

  // Next.js keeps fetched content in .next/cache/fetch-cache and reuses it on later builds (hosts such as Render keep
  // that folder between builds too), so content edits would never reach the site. Drop it: every build reads fresh.
  rmSync("apps/website/.next/cache/fetch-cache", { recursive: true, force: true });
  await run("pnpm", ["--filter", "website", "build"], { CONTENT_API_URL: origin, NEXT_PUBLIC_API_URL: "" });
  await run("pnpm", ["--filter", "@artrium/admin", "build"], { VITE_API_BASE_URL: "", VITE_WEBSITE_URL: "" });
} finally {
  stopServer();
}
console.log("\nBuild complete. Start the site with: pnpm start");
