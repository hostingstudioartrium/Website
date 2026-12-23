// Bundles the API for Vercel, run by apps/admin/scripts/build-vercel.mjs:
//   node scripts/build-vercel.mjs <function folder>
// The function (src/vercel.ts) goes into that folder, the migration script (src/migrate-live.ts) into dist/.
// Both use the part of the Turso client that only speaks HTTP: it needs no native library, so everything fits in one file.
import { build } from "esbuild";

const folder = process.argv[2];
if (!folder) throw new Error("Say where the function goes: node scripts/build-vercel.mjs <function folder>");

const options = {
  bundle: true,
  alias: { "@libsql/client": "@libsql/client/http" },
  platform: "node",
  format: "esm",
  target: "node22",
  // Some bundled packages still use require(), which ES modules do not have by themselves.
  banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
  logLevel: "warning",
};
await build({ ...options, entryPoints: ["src/vercel.ts"], outfile: `${folder}/index.mjs` });
await build({ ...options, entryPoints: ["src/migrate-live.ts"], outfile: "dist/migrate-live.mjs" });
