# ARTRIUM

Website, custom CMS and API for ARTRIUM, an architecture and experiential design studio.
Everything runs as one Node.js app: Hostinger in production, a free Render web service while testing.

## Monorepo layout

| Path | Stack | Purpose |
| --- | --- | --- |
| `apps/website` | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, static export | Public marketing website |
| `apps/admin` | React, Vite, TypeScript, Tailwind CSS v4, shadcn/ui | Content management UI (local only until it is protected) |
| `apps/api` | Hono on Node.js, SQLite (`node:sqlite`) | API, and the server for the whole site |
| `packages/shared` | TypeScript, Zod | Shared types and validation schemas |

Storage: `data/artrium.db` (SQLite) for content and `data/media/` for images, videos and GLB models.
Admin: its API only answers local development requests until server basic auth or Cloudflare Access is added. No custom password auth.

## Requirements

- Node.js 22.13 or newer (developed on Node 26)
- pnpm 12.25.1 (pinned in `package.json` via `packageManager`)

## Setup

```bash
pnpm install       # the database and its migrations are set up when the API starts
```

## Development

```bash
pnpm dev            # website (3000), admin (5173), API (8787) in parallel
pnpm dev:website    # Next.js only
pnpm dev:admin      # Vite only; /api is proxied to the local API
pnpm dev:api        # the Node server (tsx watch), with data/ as storage
```

Health checks once running:

- API: `http://127.0.0.1:8787/api/health` and `/api/health/db`
- Admin dashboard: `http://localhost:5173` (shows API status)

## Build and checks

```bash
pnpm typecheck      # strict TypeScript across all packages
pnpm build          # server bundle, then the website (content read from it) and the admin
pnpm start          # the whole site on http://localhost:8787 (PORT, ENVIRONMENT, DATA_DIR to change)
```

## Environment variables

Templates are committed as `.example` files. Real values are never committed.

- `apps/website/.env.example`: public site URL (`NEXT_PUBLIC_*`, exposed to the browser).
- `apps/admin/.env.example`: `VITE_API_BASE_URL` (exposed to the browser; empty uses the dev proxy).
- Server (`.env.example` at the root; copy to `.env`): `ADMIN_USER`, `ADMIN_PASSWORD` (12+ characters; opens the admin online behind a password), `PORT`, `ENVIRONMENT` (`development` / `production`), `DATA_DIR`, `WEBSITE_DIR`, `ADMIN_DIR`, `MIGRATIONS_DIR`, set in the host's environment.

## Status

- Website: homepage (Figma Page 1) built with placeholder images and a locked header. Other pages are pending.
- Admin: shell, shadcn/ui base components, API status dashboard.
- API: content, sections and media; SQLite migrations applied on start; admin routes closed outside local development.
- Shared: health and error schemas, slug validation.

See [CLAUDE.md](CLAUDE.md) for architecture rules and conventions.
