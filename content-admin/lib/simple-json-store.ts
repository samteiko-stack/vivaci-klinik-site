import fs from "node:fs/promises";
import { resolveContentSubdir } from "./content-path";
import { mirrorPublicContentJson } from "./content-mirror";
import {
  accessContentPath,
  joinContentPath,
  readContentFile,
  resolveContentPath,
  withContentFileLock,
  writeContentFileAtomically,
} from "./fs-path";
import { assertContentWritesAvailable } from "./content-write-guard";
import { ContentConflictError, contentRevision } from "./content-revision";
import {
  getContentDocument,
  isContentDatabaseConfigured,
  listContentDocuments,
  upsertContentDocument,
} from "./content-db";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EXCLUDE = new Set(["index.json", "listing.json", "page.json"]);

const HUB_PAGES: Record<
  "utbildning" | "nyheter",
  { slug: string; title: string; path: string; group: string }
> = {
  utbildning: {
    slug: "index",
    title: "Utbildningsöversikt",
    path: "/utbildning",
    group: "Översikt",
  },
  nyheter: {
    slug: "listing",
    title: "Bloggöversikt",
    path: "/blogg",
    group: "Översikt",
  },
};

const SPECIAL_SLUG_FILE: Record<string, string> = {
  index: "index.json",
  listing: "listing.json",
  "blogg-layout": "page.json",
};

import type { SimpleContentMeta } from "./simple-json-store-types";

export type { SimpleContentMeta };

type SimpleContentKind = "utbildning" | "nyheter" | "legal";

const LEGAL_PUBLIC_PATH: Record<string, string> = {
  integritetspolicy: "/integritetspolicy",
  kopvillkor: "/villkor",
  avbokning: "/avbokning",
  cookies: "/cookies",
};

function contentDir(kind: SimpleContentKind): string {
  return resolveContentSubdir(kind);
}

function fileForSlug(kind: SimpleContentKind, slug: string): string {
  if (SPECIAL_SLUG_FILE[slug]) {
    return joinContentPath(contentDir(kind), SPECIAL_SLUG_FILE[slug]!);
  }
  if (!SLUG_RE.test(slug)) throw new Error("Invalid slug");
  return joinContentPath(contentDir(kind), `${slug}.json`);
}

function fileFor(kind: SimpleContentKind, slug: string): string {
  const file = fileForSlug(kind, slug);
  const resolved = resolveContentPath(file);
  const base = resolveContentPath(contentDir(kind));
  if (!resolved.startsWith(base)) throw new Error("Invalid path");
  return resolved;
}

function pathForMeta(
  kind: SimpleContentKind,
  slug: string,
  data: Record<string, unknown>
): string {
  if (typeof data.path === "string" && data.path.startsWith("/")) return data.path;
  if (kind === "legal") return LEGAL_PUBLIC_PATH[slug] ?? `/legal/${slug}`;
  if (kind === "utbildning") return `/utbildning/${slug}`;
  return `/nyheter/${slug}`;
}

function slugFromHref(href: unknown): string | null {
  if (typeof href !== "string" || !href.startsWith("/")) return null;
  const part = href.split("/").filter(Boolean).pop();
  return part && SLUG_RE.test(part) ? part : null;
}

async function mergeFromHubJson(
  kind: SimpleContentKind,
  pages: SimpleContentMeta[]
): Promise<SimpleContentMeta[]> {
  if (kind === "legal") {
    pages.sort((a, b) => a.title.localeCompare(b.title, "sv"));
    return pages;
  }
  const hubFile = kind === "utbildning" ? "index.json" : "listing.json";
  const dir = contentDir(kind);
  try {
    const raw = await readContentFile(joinContentPath(dir, hubFile));
    const data = JSON.parse(raw) as { categories?: unknown[] };
    const known = new Set(pages.map((p) => p.slug));
    if (!Array.isArray(data.categories)) return pages;
    for (const cat of data.categories) {
      if (!cat || typeof cat !== "object") continue;
      const items = (cat as { items?: unknown[] }).items;
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const row = item as { href?: unknown; label?: unknown };
        const slug = slugFromHref(row.href);
        if (!slug || known.has(slug)) continue;
        known.add(slug);
        pages.push({
          slug,
          title:
            (typeof row.label === "string" && row.label) ||
            slug.replace(/-/g, " "),
          path: String(row.href),
          group: "Sidor",
        });
      }
    }
  } catch {
    /* hub file optional */
  }
  const hubSlug = HUB_PAGES[kind].slug;
  pages.sort((a, b) => {
    if (a.slug === hubSlug) return -1;
    if (b.slug === hubSlug) return 1;
    return a.title.localeCompare(b.title, "sv");
  });
  return pages;
}

export async function listSimpleContent(
  kind: SimpleContentKind
): Promise<SimpleContentMeta[]> {
  const dir = contentDir(kind);
  const pages: SimpleContentMeta[] =
    kind === "utbildning" || kind === "nyheter" ? [HUB_PAGES[kind]] : [];
  const known = new Set(pages.map((page) => page.slug));
  for (const doc of await listContentDocuments(kind)) {
    if (known.has(doc.slug)) continue;
    known.add(doc.slug);
    pages.push({
      slug: doc.slug,
      title: typeof doc.data.title === "string" ? doc.data.title : doc.slug.replace(/-/g, " "),
      path: pathForMeta(kind, doc.slug, doc.data),
      group: "Sidor",
    });
  }

  let files: string[];
  try {
    files = await fs.readdir(dir);
  } catch {
    return mergeFromHubJson(kind, pages);
  }

  const filePages = await Promise.all(
    files
      .filter((file) => file.endsWith(".json") && !EXCLUDE.has(file))
      .map(async (file) => {
        const slug = file.replace(/\.json$/, "");
        const raw = await readContentFile(joinContentPath(dir, file));
        const data = JSON.parse(raw) as Record<string, unknown>;
        const title =
          (typeof data.title === "string" && data.title) ||
          slug.replace(/-/g, " ");
        return known.has(slug) ? null : {
          slug,
          title,
          path: pathForMeta(kind, slug, data),
          group: "Sidor",
        };
      })
  );
  for (const page of filePages) {
    if (page) pages.push(page);
  }

  return mergeFromHubJson(kind, pages);
}

export async function readSimpleContent(kind: SimpleContentKind, slug: string) {
  fileFor(kind, slug);
  const stored = await getContentDocument(kind, "", slug, "sv");
  if (stored) return stored.data;
  const file = fileFor(kind, slug);
  const raw = await readContentFile(file);
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function readSimpleContentWithRevision(kind: SimpleContentKind, slug: string) {
  const data = await readSimpleContent(kind, slug);
  return { data, revision: contentRevision(data) };
}

const RESERVED_SIMPLE_SLUGS = new Set(["index", "listing", "blogg-layout"]);

export async function simpleContentExists(
  kind: SimpleContentKind,
  slug: string
): Promise<boolean> {
  fileFor(kind, slug);
  if (await getContentDocument(kind, "", slug, "sv")) return true;
  try {
    const file = fileFor(kind, slug);
    await accessContentPath(file);
    return true;
  } catch {
    return false;
  }
}

export async function createSimpleContent(
  kind: SimpleContentKind,
  slug: string,
  data: Record<string, unknown>
) {
  if (RESERVED_SIMPLE_SLUGS.has(slug)) {
    throw new Error("Reserved slug");
  }
  if (await simpleContentExists(kind, slug)) {
    throw new Error("Page already exists");
  }
  return writeSimpleContent(kind, slug, data);
}

export async function writeSimpleContent(
  kind: SimpleContentKind,
  slug: string,
  data: Record<string, unknown>,
  expectedRevision?: string | null
) {
  assertContentWritesAvailable();
  const file = fileFor(kind, slug);
  const json = `${JSON.stringify(data, null, 2)}\n`;
  const rel = SPECIAL_SLUG_FILE[slug]
    ? joinContentPath(kind, SPECIAL_SLUG_FILE[slug]!)
    : joinContentPath(kind, `${slug}.json`);
  if (isContentDatabaseConfigured()) {
    const current = await getContentDocument(kind, "", slug, "sv");
    if (expectedRevision && current && current.revision !== expectedRevision) {
      throw new ContentConflictError();
    }
    const revision = contentRevision(data);
    await upsertContentDocument({
      kind,
      category: "",
      slug,
      locale: "sv",
      data,
      revision,
      sourceRevision: null,
      translationStatus: "ready",
    });
    if (process.env.VERCEL === "1") return revision;
  }
  return withContentFileLock(file, async () => {
    if (expectedRevision) {
      const current = JSON.parse(await readContentFile(file));
      if (contentRevision(current) !== expectedRevision) throw new ContentConflictError();
    }
    await writeContentFileAtomically(file, json);
    await mirrorPublicContentJson(rel, json);
    return contentRevision(data);
  });
}
