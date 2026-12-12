import "server-only";

import { contentRevision } from "./content-revision";
import {
  getContentDocument,
  isContentDatabaseConfigured,
  markTranslationFailed,
  upsertContentDocument,
  type ContentKind,
} from "./content-db";

const NON_TRANSLATABLE_KEYS = new Set([
  "id", "slug", "href", "path", "url", "image", "heroImage", "sourceUrl",
  "source", "version", "locale", "network", "sku", "handle", "gid",
  "checkoutUrl", "email",
]);

type Slot = { path: Array<string | number>; text: string };

function looksTranslatable(value: string): boolean {
  const text = value.trim();
  if (!text || text.length < 2) return false;
  if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(text)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(text)) return false;
  return /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(text);
}

function valueAt(value: unknown, path: Array<string | number>): unknown {
  return path.reduce<unknown>((current, key) => {
    if (!current || typeof current !== "object") return undefined;
    return (current as Record<string | number, unknown>)[key];
  }, value);
}

function setAt(value: unknown, path: Array<string | number>, replacement: string): void {
  let current = value as Record<string | number, unknown>;
  for (let index = 0; index < path.length - 1; index += 1) {
    current = current[path[index]!] as Record<string | number, unknown>;
  }
  current[path[path.length - 1]!] = replacement;
}

export function prepareTranslation(
  nextSource: Record<string, unknown>,
  previousSource?: Record<string, unknown> | null,
  previousEnglish?: Record<string, unknown> | null
): { result: Record<string, unknown>; slots: Slot[] } {
  const result = structuredClone(nextSource);
  const slots: Slot[] = [];

  function visit(value: unknown, path: Array<string | number>, key?: string): void {
    if (typeof value === "string") {
      if (key && NON_TRANSLATABLE_KEYS.has(key)) return;
      if (!looksTranslatable(value)) return;
      const oldSource = valueAt(previousSource, path);
      const oldEnglish = valueAt(previousEnglish, path);
      if (oldSource === value && typeof oldEnglish === "string") {
        setAt(result, path, oldEnglish);
      } else {
        slots.push({ path, text: value });
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => visit(item, [...path, index]));
      return;
    }
    if (value && typeof value === "object") {
      Object.entries(value).forEach(([childKey, child]) =>
        visit(child, [...path, childKey], childKey)
      );
    }
  }

  visit(nextSource, []);
  return { result, slots };
}

async function translateBatch(text: string[]): Promise<string[]> {
  if (!text.length) return [];
  const key = process.env.DEEPL_API_KEY;
  if (!key) throw new Error("DEEPL_API_KEY is not configured");
  const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const chunks: string[][] = [];
  for (const value of text) {
    const current = chunks.at(-1);
    const currentSize = current?.reduce((sum, item) => sum + item.length, 0) ?? 0;
    if (!current || current.length >= 50 || currentSize + value.length > 90_000) {
      chunks.push([value]);
    } else {
      current.push(value);
    }
  }
  const output: string[] = [];
  for (const chunk of chunks) {
    const response = await fetch(`https://${host}/v2/translate`, {
      method: "POST",
      headers: {
        Authorization: `DeepL-Auth-Key ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: chunk,
        source_lang: "SV",
        target_lang: "EN-GB",
        preserve_formatting: true,
        tag_handling: "html",
      }),
    });
    if (!response.ok) throw new Error(`DeepL returned ${response.status}`);
    const body = (await response.json()) as { translations?: Array<{ text?: string }> };
    const translated = body.translations?.map((item) => item.text ?? "") ?? [];
    if (translated.length !== chunk.length) throw new Error("DeepL returned an incomplete translation");
    output.push(...translated);
  }
  return output;
}

export async function syncEnglishTranslation(
  kind: ContentKind,
  category: string,
  slug: string,
  source: Record<string, unknown>,
  sourceRevision: string
): Promise<void> {
  if (!isContentDatabaseConfigured() || !process.env.DEEPL_API_KEY) return;
  try {
    const previousEnglish = await getContentDocument(kind, category, slug, "en");
    if (previousEnglish?.sourceRevision === sourceRevision) return;
    const prepared = prepareTranslation(source, previousEnglish?.sourceData, previousEnglish?.data);
    const translated = await translateBatch(prepared.slots.map((slot) => slot.text));
    prepared.slots.forEach((slot, index) => setAt(prepared.result, slot.path, translated[index]!));
    await upsertContentDocument({
      kind,
      category,
      slug,
      locale: "en",
      data: prepared.result,
      revision: contentRevision(prepared.result),
      sourceRevision,
      sourceData: source,
      translationStatus: "ready",
    });
  } catch (error) {
    await markTranslationFailed(
      kind,
      category,
      slug,
      error instanceof Error ? error.message : "Translation failed"
    );
  }
}
