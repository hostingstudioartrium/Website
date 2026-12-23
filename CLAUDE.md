# CLAUDE.md

Guidance for AI assistants and developers working in this repository.

## Architecture (approved, do not change without discussion)

- pnpm workspaces monorepo. The single workspace file and single lockfile live at the root.
- `apps/website`: Next.js 16, App Router, TypeScript, Tailwind CSS v4 via `@tailwindcss/postcss`, **static export** (`output: "export"`).
- `apps/admin`: React, Vite, TypeScript, Tailwind CSS v4 via `@tailwindcss/vite`, shadcn/ui.
- `apps/api`: Hono on Node.js (`@hono/node-server`). One process serves the API at `/api`, the website's static export at `/` and (in development) the admin at `/admin`.
- Storage: online, content is in Turso (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`) and uploads are in Cloudinary (`CLOUDINARY_*`). Locally, both are on disk: `data/artrium.db` and `data/media/` (`DATA_DIR` moves both). The two are separate: local edits never reach the live site (only `pnpm admin:live` edits the live content from this computer).
- Hosting: the website is on Vercel (static, rebuilt by pushes and by Publish). Render (free web service) is the admin panel only: with `WEBSITE_URL` set, `scripts/build.mjs` skips the website and the server sends page visits to `WEBSITE_URL` (302). Without `WEBSITE_URL` (local), one server still serves everything. Photos load straight from Cloudinary when the website is built with `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (`apps/website/src/lib/media.ts`). In those builds `apps/website/scripts/copy-media.mjs` copies all videos, the gallery photos and the photos of the pages in its `PHOTO_PAGES` list (What We Create and Our Work) into the website, so visitors get them from Vercel (about 100 GB a month) and not from Cloudinary (about 25 GB a month). The other pages keep their photos on Cloudinary, and so does any photo that could not be copied. `apps/website/vercel.json` lets browsers keep these files (`/media`) for a year: a key never gets new content. With `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` set on Vercel, the build reads the content straight from the database: `apps/website/scripts/build.mjs` runs the small read-only `apps/api/src/content-server.ts` on the build machine, so a build works while Render is off. Without them it asks the API (`CONTENT_API_URL`, `NEXT_PUBLIC_API_URL`).
- Admin on Vercel (a second Vercel project, Root Directory `apps/admin`, until the final host is chosen): `apps/admin/vercel.json` runs `apps/admin/scripts/build-vercel.mjs`, which writes `.vercel/output`: the admin pages, the starter photos and one function, `apps/api/src/vercel.ts` (the same API as `server.ts`, bundled by `apps/api/scripts/build-vercel.mjs`). It always uses the live Turso and Cloudinary, applies new migrations (`apps/api/src/migrate-live.ts`) during the build, and publishes only when the Publish button is pressed: `PUBLISH_AUTO_DELAY` is off there, because a waiting publish lives in memory and Vercel may run several copies. Vercel refuses request bodies over 4.5 MB, so uploads over 4 MB go straight from the browser to Cloudinary, with a signature from `POST /api/admin/media/direct`. Sign-in is shared (`apps/api/src/routes/admin-session.ts`). Settings: `ADMIN_USER`, `ADMIN_PASSWORD`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `DEPLOY_HOOK_URL`, `WEBSITE_URL`. Region `bom1` (Mumbai). Not yet deployed or tested against the real Turso and Cloudinary.
- Website fonts: the CMS Settings page picks a font for headings and display text (`headingFont`) and for body text and menus (`bodyFont`), from any Google Font. Empty keeps the built-in fonts. `apps/website/src/app/layout.tsx` loads the chosen font from Google Fonts when the page is visited and sets the font variables. The font list comes from Google's public list (`https://fonts.google.com/metadata/fonts`, no key) through `GET /api/admin/fonts` (`apps/api/src/services/fonts.service.ts`), because the browser is not allowed to read it. That list is not an official API: if it stops working, a Google Fonts API key is the fallback.
- Later: Hostinger is no longer planned; the final host will be a cheaper one, not yet chosen. It must run a long-lived Node 22.13+ process. Cloudflare Workers, D1 and R2 are no longer used.
- Publishing: the admin's Publish card (`/api/admin/publish`, `apps/api/src/node/publish-queue.ts`). The server calls the Vercel deploy hook (`DEPLOY_HOOK_URL`), by hand or by itself `PUBLISH_AUTO_DELAY` seconds (default 120) after the last save; Vercel rebuilds the website with the newest content from the database. A waiting publish survives a restart: on start the server compares the newest content with the live site's `/build.json` (`live-site.ts`), which also tells the card when a publish is live. Every publish first deletes uploads that are over an hour old and used neither by saved content nor by the live pages (`media-cleanup.ts`).
- `packages/shared`: shared TypeScript types and Zod schemas, consumed as source (no build step).
- Admin protection: a sign-in page and a signed session cookie (8 hours, survives restarts, ends when the password changes; `apps/api/src/node/admin-auth.ts`), with `ADMIN_USER` / `ADMIN_PASSWORD` from the environment (or the root `.env`). It covers `/api/admin`. Without a password of 12+ characters the admin is closed online; local development on localhost works without one. No other login system.
- Forbidden: Sanity, WordPress, Strapi, Supabase, Firebase, or any paid CMS.
- Do not activate billing or create paid resources without explicit instruction.

## Rules

- Inspect existing files before modifying them. Preserve working code and dependencies.
- Strict TypeScript everywhere. Do not weaken `strict` or add `any` to get past errors.
- Never put credentials in frontend code. Only `NEXT_PUBLIC_*` (website) and `VITE_*` (admin) reach the browser, and they must be public values.
- Do not deploy (Render or anywhere else) without explicit instruction.
- Do not claim a task is complete without running it.
- Do not build the final website design until Figma designs and assets are provided. The homepage is a placeholder-image build of Figma Page 1.
- Do not downgrade Next.js, React or Tailwind unnecessarily.
- Keep the three applications independently maintainable. Share only via `packages/shared`.
- Avoid unnecessary packages and overengineering.

## Known gotchas

- Tailwind v4 in Next.js needs `postcss.config.mjs` with `@tailwindcss/postcss`. Do not add `@tailwindcss/turbopack`: it is a Turbopack loader that is not wired up, and it breaks `@theme`.
- Node.js 22.13 or newer is required (`node:sqlite`).
- The website reads its content while it builds, so `pnpm build` starts the built server on port 8790 first. Content edits only reach the website after a rebuild. The website's `build` script deletes `.next/cache/fetch-cache` first (so does `scripts/build.mjs`): Next.js and the hosts keep it between builds, and stale content would be reused. Keep that.
- Next.js requests page data as `__next.a.b.txt` but exports it as `__next.a/b.txt`; `apps/api/src/server.ts` maps one to the other. Keep that if the static serving changes.
- The `esbuild` build script is allowed in the root `pnpm-workspace.yaml` (`allowBuilds`). Keep it there, not in app folders.
- `apps/admin` imports `tslib` directly because `react-remove-scroll` (via Radix) does not declare it. Keep it.
- The website layout uses `next/font/google`. Builds need network access to Google Fonts (Geist, Cormorant Garamond).
- `apps/api/src/middleware/cloudflare-access.ts` (`requireAdmin`) fails closed unless the request is local development or the server's password gate is on. Keep both checks.
- Render's free plan sleeps after 15 minutes without requests and restarts on every push. Nothing may be kept only in memory or on its disk.
- Render's free plan also allows only 5 GB of traffic a month, shared by the whole workspace, and switches the service off until the next month when it is used up (2026-12-22: photos had gone through it). Never send photos or videos through this server: `/api/media` redirects to Cloudinary (`MediaStore.publicUrl`), and the admin asks for small copies with `?preview`.

## Commands

From the repository root:

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install all workspace dependencies |
| `pnpm dev` | Run website, admin and API in parallel |
| `pnpm dev:website` / `pnpm dev:admin` / `pnpm dev:api` | Run one app |
| `pnpm typecheck` | Strict TypeScript check for every package |
| `pnpm build` | Build the server bundle, then the website (static export, content read from that server) and the admin |
| `pnpm start` | Run the built site (`apps/api/dist/server.mjs`) on `PORT` (default 8787) |
| `pnpm admin:live` | Run the admin on this computer, connected to the live content (port 8800, settings in the git-ignored `.env.live`), for when Render is off |

Migrations: add `apps/api/migrations/NNNN_name.sql`, never edit applied ones. The server applies new ones when it starts.
Server settings (environment variables, or the root `.env` for `pnpm start`): `ADMIN_USER`, `ADMIN_PASSWORD`, `PORT`, `ENVIRONMENT` (`development` / `production`), `DATA_DIR`, `WEBSITE_DIR`, `ADMIN_DIR`, `MIGRATIONS_DIR`, `DEPLOY_HOOK_URL`, `PUBLISH_AUTO_DELAY` (seconds, default 120; 0 turns automatic publishing off), `WEBSITE_URL` (the website's address when this server is the admin panel only).

## Folder conventions

- `apps/website/src/app`: routes. `components/layout` (header, footer), `components/sections` (page sections), `components/media` (image placeholders and media), `components/three` (3D), `components/animations` (GSAP), `components/ui`.
- `apps/admin/src`: `routes/` (pages), `components/ui` (shadcn), `components/layout`, `services/` (API client), `hooks/`, `lib/`.
- `apps/api/src`: `routes/` (HTTP handlers), `services/` (business logic), `middleware/`, `db/` (SQLite access; SQL in `migrations/`), `node/` (SQLite, media files and migrations on Node), `server.ts` (entry), `content-server.ts` (read-only, only for the website's build), `types.ts`.
- `packages/shared/src/schemas`: Zod schemas, with inferred types exported from the same file.

## Commit conventions

- Conventional commit subjects (`feat:`, `fix:`, `chore:`, `docs:`).
- Keep generated files (the lockfile) in the same commit as the change that produced them.
