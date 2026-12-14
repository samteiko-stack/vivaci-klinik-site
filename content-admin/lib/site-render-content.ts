import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getContentDocument, listContentDocuments, type ContentKind, type ContentLocale } from "./content-db";

/** A request-local snapshot keeps server HTML and browser interactions on the same content revision. */
export function siteContentSnapshot(locale: ContentLocale) {
  const pending = new Map<string, Promise<Record<string, unknown>>>();
  return function load(key: string): Promise<Record<string, unknown>> {
    if (!pending.has(key)) pending.set(key, (async () => {
      if (!/^\/content\/[a-zA-Z0-9_./-]+\.json$/.test(key) || key.includes("..")) throw new Error("Invalid content resource");
      const match = key.match(/^\/content\/(utbildning|nyheter|legal)\/([a-z0-9-]+)\.json$/);
      if (match) {
        const slug = match[2] === "page" && match[1] === "nyheter" ? "blogg-layout" : match[2];
        const stored = await getContentDocument(match[1] as ContentKind, "", slug, locale);
        if (stored) return stored.data;
      }
      const localized = locale === "en" && !key.startsWith("/content/i18n/") ? key.replace("/content/", "/content/locales/en/") : key;
      let data: Record<string, unknown>;
      try { data = JSON.parse(await readFile(path.join(process.cwd(), "public", localized), "utf8")); }
      catch (error) { if (localized === key) throw error; data = JSON.parse(await readFile(path.join(process.cwd(), "public", key), "utf8")); }
      if (key === "/content/from-production/treatment-images.json") {
        const stored = await listContentDocuments("treatment-images");
        data.byHref = { ...(data.byHref as Record<string, string> || {}), ...Object.fromEntries(stored.map(doc => [doc.slug, String(doc.data.imagePath || "")])) };
      }
      return data;
    })());
    return pending.get(key)!;
  };
}
