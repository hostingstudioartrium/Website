# CLAUDE.md

Guidance for AI assistants and developers working in this repository.

## Architecture (approved, do not change without discussion)

- pnpm workspaces monorepo. The single workspace file and single lockfile live at the root.
- `apps/website`: Next.js 16, App Router, TypeScript, Tailwind CSS v4 via `@tailwindcss/postcss`, **static export** (`output: "export"`).
- `apps/admin`: React, Vite, TypeScript, Tailwind CSS v4 via `@tailwindcss/vite`, shadcn/ui.
- `apps/api`: Hono on Node.js (`@hono/node-server`). One process serves the API at `/api`, the website's static export at `/` and (in development) the admin at `/admin`.
- Storage on the server's disk: SQLite via Node's built-in `node:sqlite` (`data/artrium.db`) and media files in `data/media/`. `DATA_DIR` moves both.
- Hosting: the website is on Vercel (static, rebuilt by pushes and by Publish). Render (free web service) is the admin panel only: with `WEBSITE_URL` set, `scripts/build.mjs` skips the website and the server sends page visits to `WEBSITE_URL` (302). Without `WEBSITE_URL` (local), one server still serves everything. Photos load straight from Cloudinary when the website is built with `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (`apps/website/src/lib/media.ts`).
- Later: Hostinger is no longer planned; the final host will be a cheaper one, not yet chosen. It must run a long-lived Node 22.13+ process. Cloudflare Workers, D1 and R2 are no longer used.
- Publishing: the admin's Publish card (`/api/admin/publish`, `apps/api/src/node/publish-queue.ts`). Online, with `GITHUB_TOKEN` (fine-grained, this repository only, "Contents: read and write") and `GITHUB_REPO`, the server commits `data/artrium.db` and `data/media/` through the GitHub API (`github-publish.ts`) and also publishes by itself `PUBLISH_AUTO_DELAY` seconds (default 120) after the last admin change. Locally (`ENVIRONMENT=development` in a git checkout) the button commits `data/` and pushes with your own git login (`git-publish.ts`); it refuses when the branch is ahead of or behind GitHub. Every publish first deletes uploads no content uses that are over an hour old (`media-cleanup.ts`), on disk and in GitHub. The host rebuilds the website from the commit.
- `packages/shared`: shared TypeScript types and Zod schemas, consumed as source (no build step).
- Admin protection: HTTP Basic Auth in `apps/api/src/server.ts`, with `ADMIN_USER` / `ADMIN_PASSWORD` from the environment (or the root `.env`). It covers `/admin` and `/api/admin`. Without a password of 12+ characters the admin is closed online; local development on localhost works without one. No other login system.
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
- The website reads its content while it builds, so `pnpm build` starts the built server on port 8790 first. Content edits only reach the website after a rebuild. `scripts/build.mjs` deletes `apps/website/.next/cache/fetch-cache` first: Next.js (and Render) keep it between builds, and stale content would be reused. Keep that.
- Next.js requests page data as `__next.a.b.txt` but exports it as `__next.a/b.txt`; `apps/api/src/server.ts` maps one to the other. Keep that if the static serving changes.
- The `esbuild` build script is allowed in the root `pnpm-workspace.yaml` (`allowBuilds`). Keep it there, not in app folders.
- `apps/admin` imports `tslib` directly because `react-remove-scroll` (via Radix) does not declare it. Keep it.
- The website layout uses `next/font/google`. Builds need network access to Google Fonts (Geist, Cormorant Garamond).
- `apps/api/src/middleware/cloudflare-access.ts` (`requireAdmin`) fails closed unless the request is local development or the server's password gate is on. Keep both checks.
- On Render's free plan, files written while running (admin edits, uploads) are lost on every restart or redeploy. Either edit content locally and push `data/`, or edit online and click Publish soon after. The server also commits to `main` when publishing, so `git pull` before pushing.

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

Migrations: add `apps/api/migrations/NNNN_name.sql`, never edit applied ones. The server applies new ones when it starts.
Server settings (environment variables, or the root `.env` for `pnpm start`): `ADMIN_USER`, `ADMIN_PASSWORD`, `PORT`, `ENVIRONMENT` (`development` / `production`), `DATA_DIR`, `WEBSITE_DIR`, `ADMIN_DIR`, `MIGRATIONS_DIR`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH` (default `main`), `PUBLISH_AUTO_DELAY` (seconds, default 120; 0 turns automatic publishing off), `WEBSITE_URL` (the website's address when this server is the admin panel only).

## Folder conventions

- `apps/website/src/app`: routes. `components/layout` (header, footer), `components/sections` (page sections), `components/media` (image placeholders and media), `components/three` (3D), `components/animations` (GSAP), `components/ui`.
- `apps/admin/src`: `routes/` (pages), `components/ui` (shadcn), `components/layout`, `services/` (API client), `hooks/`, `lib/`.
- `apps/api/src`: `routes/` (HTTP handlers), `services/` (business logic), `middleware/`, `db/` (SQLite access; SQL in `migrations/`), `node/` (SQLite, media files and migrations on Node), `server.ts` (entry), `types.ts`.
- `packages/shared/src/schemas`: Zod schemas, with inferred types exported from the same file.

## Commit conventions

- Conventional commit subjects (`feat:`, `fix:`, `chore:`, `docs:`).
- Keep generated files (the lockfile) in the same commit as the change that produced them.
