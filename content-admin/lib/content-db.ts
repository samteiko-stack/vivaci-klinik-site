import "server-only";

import { neon } from "@neondatabase/serverless";
import { ContentConflictError } from "./content-revision";

export type ContentKind =
  | "campaigns"
  | "treatment-pages"
  | "treatment-images"
  | "utbildning"
  | "nyheter"
  | "legal";
export type ContentLocale = "sv" | "en";

export type ContentDocument = {
  kind: ContentKind;
  category: string;
  slug: string;
  locale: ContentLocale;
  data: Record<string, unknown>;
  revision: string;
  sourceRevision: string | null;
  sourceData?: Record<string, unknown> | null;
  translationStatus: "ready" | "translating" | "failed";
};

let schemaPromise: Promise<void> | null = null;

export function isContentDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function client() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

async function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = client();
      await sql`
        CREATE TABLE IF NOT EXISTS content_documents (
          kind TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT '',
          slug TEXT NOT NULL,
          locale TEXT NOT NULL,
          data JSONB NOT NULL,
          revision TEXT NOT NULL,
          source_revision TEXT,
          source_data JSONB,
          translation_status TEXT NOT NULL DEFAULT 'ready',
          translation_error TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (kind, category, slug, locale)
        )
      `;
      await sql`ALTER TABLE content_documents ADD COLUMN IF NOT EXISTS source_data JSONB`;
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

function rowToDocument(row: Record<string, unknown>): ContentDocument {
  return {
    kind: row.kind as ContentKind,
    category: String(row.category ?? ""),
    slug: String(row.slug),
    locale: row.locale as ContentLocale,
    data: row.data as Record<string, unknown>,
    revision: String(row.revision),
    sourceRevision: row.source_revision ? String(row.source_revision) : null,
    sourceData: (row.source_data as Record<string, unknown> | null) ?? null,
    translationStatus: row.translation_status as ContentDocument["translationStatus"],
  };
}

export async function getContentDocument(
  kind: ContentKind,
  category: string,
  slug: string,
  locale: ContentLocale
): Promise<ContentDocument | null> {
  if (!isContentDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = client();
  const rows = await sql`
    SELECT kind, category, slug, locale, data, revision, source_revision, source_data, translation_status
    FROM content_documents
    WHERE kind = ${kind} AND category = ${category} AND slug = ${slug} AND locale = ${locale}
    LIMIT 1
  `;
  return rows[0] ? rowToDocument(rows[0] as Record<string, unknown>) : null;
}

export async function listContentDocuments(
  kind: ContentKind,
  locale: ContentLocale = "sv"
): Promise<ContentDocument[]> {
  if (!isContentDatabaseConfigured()) return [];
  await ensureSchema();
  const sql = client();
  const rows = await sql`
    SELECT kind, category, slug, locale, data, revision, source_revision, source_data, translation_status
    FROM content_documents
    WHERE kind = ${kind} AND locale = ${locale}
    ORDER BY updated_at DESC
  `;
  return rows.map((row) => rowToDocument(row as Record<string, unknown>));
}

export async function upsertContentDocument(input: ContentDocument): Promise<void> {
  await ensureSchema();
  const sql = client();
  await sql`
    INSERT INTO content_documents (
      kind, category, slug, locale, data, revision, source_revision, source_data, translation_status,
      translation_error, updated_at
    ) VALUES (
      ${input.kind}, ${input.category}, ${input.slug}, ${input.locale},
      ${JSON.stringify(input.data)}::jsonb, ${input.revision}, ${input.sourceRevision},
      ${input.sourceData ? JSON.stringify(input.sourceData) : null}::jsonb,
      ${input.translationStatus}, NULL, NOW()
    )
    ON CONFLICT (kind, category, slug, locale) DO UPDATE SET
      data = EXCLUDED.data,
      revision = EXCLUDED.revision,
      source_revision = EXCLUDED.source_revision,
      source_data = EXCLUDED.source_data,
      translation_status = EXCLUDED.translation_status,
      translation_error = NULL,
      updated_at = NOW()
  `;
}

export async function saveCampaignDocument(slug: string, data: Record<string, unknown>, revision: string, expected: string) {
  await ensureSchema();
  const sql = client();
  const rows = await sql`
    INSERT INTO content_documents (kind, category, slug, locale, data, revision, translation_status)
    VALUES ('campaigns', '', ${slug}, 'sv', ${JSON.stringify(data)}::jsonb, ${revision}, 'ready')
    ON CONFLICT (kind, category, slug, locale) DO UPDATE SET
      data = EXCLUDED.data, revision = EXCLUDED.revision, updated_at = NOW()
    WHERE content_documents.revision = ${expected}
    RETURNING revision
  `;
  if (!rows.length) throw new ContentConflictError();
}

export async function markTranslationFailed(
  kind: ContentKind,
  category: string,
  slug: string,
  message: string
): Promise<void> {
  if (!isContentDatabaseConfigured()) return;
  await ensureSchema();
  const sql = client();
  await sql`
    UPDATE content_documents
    SET translation_status = 'failed', translation_error = ${message.slice(0, 1000)}, updated_at = NOW()
    WHERE kind = ${kind} AND category = ${category} AND slug = ${slug} AND locale = 'en'
  `;
}
