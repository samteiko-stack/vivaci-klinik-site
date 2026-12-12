# Vivaci — single Vercel project (marketing + content admin)

One GitHub repo and one Vercel project serves the static Vivaci site and the Next.js content admin on the same domain.

## Vercel project settings

| Setting | Value |
|--------|--------|
| **Root Directory** | `content-admin` |
| **Framework Preset** | Next.js (auto) |
| **Build / Install** | Leave default — `content-admin/vercel.json` overrides |

**Git import:** Vercel may list extra folders; import **`content-admin` only** (sole deployable app in this repo).

## Environment variables

Set these on the Vercel project (Production and Preview as needed):

| Variable | Required | Purpose |
|----------|----------|---------|
| `VIVACI_ADMIN_PASSWORD` | Yes | Admin sign-in password |
| `VIVACI_ADMIN_SESSION_SECRET` | Yes | Session cookie signing (≥ 32 random characters) |
| `DATABASE_URL` | Yes for production editing | Neon Postgres connection string for durable content |
| `DEEPL_API_KEY` | Yes for automatic English | DeepL API key; translates only new or changed strings |
| `AWS_ENDPOINT_URL_S3` | Yes for uploads | Neon Object Storage branch endpoint |
| `AWS_REGION` | Yes for uploads | Neon Object Storage region |
| `AWS_ACCESS_KEY_ID` | Yes for uploads | Server-only Neon storage credential ID |
| `AWS_SECRET_ACCESS_KEY` | Yes for uploads | Server-only Neon storage credential secret |
| `VIVACI_REPO_ROOT` | Usually no | Absolute repo root if content cannot be resolved automatically |
| `VIVACI_TRANSLATE_EN` | No | Set to `1` to run live EN translation during build |

Optional local-only (legacy Python dev server):

| Variable | Purpose |
|----------|---------|
| `CONTENT_ADMIN_ORIGIN` | Default `same-origin` — `/content-admin` → `/treatment-pages` on the same host (`scripts/dev-server.py`) |

On production, `/content-admin` redirects to `/treatment-pages` on the same host (Next `redirects` in `next.config.ts`).

## Build flow

1. `scripts/vercel-build.py` pre-renders HTML into `content-admin/public/` (`VIVACI_PUBLIC_DIR`).
2. `next build` in `content-admin` deploys admin routes and serves static files from `public/`.
3. Marketing pretty URLs are handled by `beforeFiles` rewrites in `next.config.ts` (same rules as the old root `vercel.json`).

## URLs after deploy

Replace `https://your-domain.vercel.app` with your production domain:

| Path | What |
|------|------|
| `/` | Marketing home (static) |
| `/login` | Admin sign-in |
| `/admin/treatment-pages` | Treatment page editor |
| `/api/treatment-pages/*` | Admin JSON API |
| `/content-admin` | Redirect → `/admin/treatment-pages` |

## Content persistence on Vercel

With `DATABASE_URL` configured, admin JSON is stored durably in Neon and served
to the marketing site at runtime. Without it, production writes fail closed with
`503` because Vercel's filesystem is ephemeral. Local development continues to
use the git-tracked JSON files.

Image uploads use the public-read `vivaci-uploads` bucket in Neon Object Storage.
Only the server receives write credentials; browsers receive public object URLs.

The app also limits failed logins per process. Keep platform or reverse-proxy
rate limiting enabled for multi-instance deployments.

## Local development

One command, one URL (matches production: marketing + admin on the same origin):

```bash
cd content-admin && npm run dev        # http://localhost:4000
```

This bundles CSS, syncs marketing static into `content-admin/public/`, then starts Next.js. Try `/`, `/login`, `/admin/treatment-pages`, and `/content-admin`.

Legacy Python site-only server (optional):

```bash
cd content-admin && npm run dev:legacy # http://localhost:8765 — no Next admin UI
```

## Deploy

```bash
# From repo root (requires Vercel CLI linked to this project)
vercel --prod
```

Or push to the connected Git branch; Vercel runs the combined build automatically.
