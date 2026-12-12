# Vivaci content admin

Vivaci's treatment-page editor, built with Next.js, Tailwind CSS and shadcn/ui.
The application shell, navigation, forms, dialogs and feedback components all use
the local shadcn component registry. DM Sans and the monochrome admin palette are
mapped to shadcn's semantic theme tokens in `app/shadcn-admin.css`.

This is a separate app inside the Vivaci repo. It does not use external CRM APIs.

## Run

From the **repo root** (recommended — site + admin on one port):

```bash
npm run dev
```

Open **http://localhost:4000/** — home, **/login** — admin sign-in, **/treatment-pages** — editor.
The footer link **/content-admin** redirects to **/treatment-pages** on the same host.

Or from this directory (runs `sync:public` via `predev`, then Next on port 4000):

```bash
npm install && npm run dev
```

## Vercel (single project)

Marketing static HTML and this admin app deploy together. See [../docs/VERCEL.md](../docs/VERCEL.md) for Root Directory, env vars, and persistence limits.

## Authentication

Copy `.env.example` to `.env.local` and set a strong password and session secret
(at least 32 characters) before deployment. Sign-in is password-only; the editor
and its content APIs require a signed admin session. Logging out clears the
HTTP-only session cookie.

Five failed password attempts block that client for 15 minutes. Keep a host-level
rate limit enabled when deploying more than one server instance, because the
application limiter is intentionally process-local.

## Data, production writes, and translation

Locally, content remains file-backed and writes are atomic. In production, set
`DATABASE_URL` to store admin content in Neon Postgres. The marketing site reads
the latest saved database document through `/api/site-content` and falls back to
the bundled JSON when a document has not been edited yet.

Set `DEEPL_API_KEY` to translate saved Swedish content to English after the save
response. Only new or changed strings are sent to DeepL. The last completed
English version remains live if translation fails.
