// Bundles the server and everything it imports (Hono, Zod, the shared schemas) into one file, dist/server.mjs,
// so the server runs with plain `node` and needs no node_modules on the host.
import { build } from "esbuild";

await build({
  entryPoints: ["src/server.ts"],
  outfile: "dist/server.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  logLevel: "info",
});
