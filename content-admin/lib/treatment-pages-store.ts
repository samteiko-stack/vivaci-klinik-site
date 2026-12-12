import fs from "node:fs/promises";
import { TREATMENT_PAGES_DIR } from "./content-path";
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
import { mirrorPublicContentJson } from "./content-mirror";
import {
  ensureAllSections,
  validateTreatmentPageBody,
  type TreatmentPageDoc,
} from "./treatment-page-schema";
import { scaffoldTreatmentPage } from "./content-scaffolds";
import {
  getContentDocument,
  isContentDatabaseConfigured,
  listContentDocuments,
  upsertContentDocument,
} from "./content-db";

import { TREATMENT_PAGE_CATEGORIES } from "./treatment-page-categories";

const CATEGORIES = TREATMENT_PAGE_CATEGORIES;

export { TREATMENT_PAGE_CATEGORIES };
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type TreatmentPageMeta = {
  category: string;
  slug: string;
  title: string;
  path: string;
};

export async function listTreatmentPages(): Promise<TreatmentPageMeta[]> {
  const pages: TreatmentPageMeta[] = (await listContentDocuments("treatment-pages")).map(
    (doc) => ({
      category: doc.category,
      slug: doc.slug,
      title: typeof doc.data.title === "string" ? doc.data.title : doc.slug,
      path: typeof doc.data.path === "string" ? doc.data.path : `/${doc.category}/${doc.slug}`,
    })
  );
  const known = new Set(pages.map((page) => `${page.category}/${page.slug}`));
  for (const category of CATEGORIES) {
    const dir = joinContentPath(TREATMENT_PAGES_DIR, category);
    let files: string[];
    try {
      files = await fs.readdir(dir);
    } catch {
      continue;
    }
    const categoryPages = await Promise.all(
      files.filter((file) => file.endsWith(".json")).map(async (file) => {
        const slug = file.replace(/\.json$/, "");
        const raw = await readContentFile(joinContentPath(dir, file));
        const data = JSON.parse(raw) as { title?: string; path?: string };
        return known.has(`${category}/${slug}`) ? null : {
          category,
          slug,
          title: data.title ?? slug,
          path: data.path ?? `/${category}/${slug}`,
        };
      })
    );
    for (const page of categoryPages) {
      if (page) pages.push(page);
    }
  }
  pages.sort((a, b) => a.title.localeCompare(b.title, "sv"));
  return pages;
}

function pagePath(category: string, slug: string) {
  if (!(CATEGORIES as readonly string[]).includes(category)) throw new Error("Invalid category");
  if (!SLUG_RE.test(slug)) throw new Error("Invalid slug");
  const file = joinContentPath(TREATMENT_PAGES_DIR, category, `${slug}.json`);
  const resolved = resolveContentPath(file);
  if (!resolved.startsWith(resolveContentPath(TREATMENT_PAGES_DIR))) throw new Error("Invalid path");
  return resolved;
}

export async function readTreatmentPage(category: string, slug: string) {
  pagePath(category, slug);
  const stored = await getContentDocument("treatment-pages", category, slug, "sv");
  if (stored) return stored.data;
  const file = pagePath(category, slug);
  const raw = await readContentFile(file);
  return JSON.parse(raw);
}

export async function readTreatmentPageWithRevision(category: string, slug: string) {
  const data = await readTreatmentPage(category, slug);
  return { data, revision: contentRevision(data) };
}

export async function treatmentPageExists(
  category: string,
  slug: string
): Promise<boolean> {
  pagePath(category, slug);
  if (await getContentDocument("treatment-pages", category, slug, "sv")) return true;
  try {
    const file = pagePath(category, slug);
    await accessContentPath(file);
    return true;
  } catch {
    return false;
  }
}

export async function createTreatmentPage(
  category: string,
  slug: string,
  title: string
) {
  if (await treatmentPageExists(category, slug)) {
    throw new Error("Page already exists");
  }
  const doc = scaffoldTreatmentPage(category, slug, title);
  const normalized = ensureAllSections(doc) as TreatmentPageDoc;
  await writeTreatmentPage(category, slug, normalized);
}

export async function writeTreatmentPage(
  category: string,
  slug: string,
  data: unknown,
  expectedRevision?: string | null
) {
  assertContentWritesAvailable();
  validateTreatmentPageBody(data, category, slug);
  const body = data as Record<string, unknown>;
  const file = pagePath(category, slug);
  const json = `${JSON.stringify(body, null, 2)}\n`;
  if (isContentDatabaseConfigured()) {
    const current = await getContentDocument("treatment-pages", category, slug, "sv");
    if (expectedRevision && current && current.revision !== expectedRevision) {
      throw new ContentConflictError();
    }
    const revision = contentRevision(body);
    await upsertContentDocument({
      kind: "treatment-pages",
      category,
      slug,
      locale: "sv",
      data: body,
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
    await mirrorPublicContentJson(
      joinContentPath("treatment-pages", category, `${slug}.json`),
      json
    );
    return contentRevision(body);
  });
}
