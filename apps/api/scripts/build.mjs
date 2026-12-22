// Bundles the server and everything it imports (Hono, Zod, the shared schemas) into one file, dist/server.mjs,
// so the server runs with plain `node` and needs no node_modules on the host.
// dist/content-server.mjs is the small read-only one the website's build uses (see src/content-server.ts).
import { build } from "esbuild";

await build({
  entryPoints: ["src/server.ts", "src/content-server.ts"],
  outdir: "dist",
  outExtension: { ".js": ".mjs" },
  bundle: true,
  // libSQL (the Turso client) loads a native library file, which cannot be bundled: load it from node_modules instead.
  external: ["@libsql/*", "libsql", "@aws-sdk/*"],
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  logLevel: "info",
});
