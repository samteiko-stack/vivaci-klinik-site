import { renderSiteHtml } from "@/lib/site-render";
import { siteContentSnapshot } from "@/lib/site-render-content";
import { injectSiteBootstrap } from "@/lib/site-page";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { getContentDocument, type ContentLocale } from "@/lib/content-db";
import { applyHtmlReplacements, injectTreatmentBootstrap, treatmentPageRequest } from "@/lib/site-page";

const ENGLISH_NAV: Array<[string, string]> = [
  ["Plastkirurgi", "Plastic surgery"],
  ["Plastikkirurgi", "Plastic surgery"],
  ["Hud", "Skin"],
  ["Injection", "Injectables"],
  ["Injektion", "Injectables"],
  ["Kropp", "Body"],
  ["Hår", "Hair"],
  ["Mer", "More"],
  ["Produkter", "Products"],
  ["Utbildning", "Education"],
];

async function localContent(category: string, slug: string, locale: ContentLocale) {
  const localeParts = locale === "en" ? ["locales", "en"] : [];
  const file = path.join(
    process.cwd(),
    "public",
    "content",
    ...localeParts,
    "treatment-pages",
    category,
    `${slug}.json`
  );
  return JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
}

export async function GET(request: Request) {
  const parsed = treatmentPageRequest(new URL(request.url));
  if (!parsed) return new Response("Not found", { status: 404 });
  const { category, slug, locale } = parsed;

  const document = await getContentDocument("treatment-pages", category, slug, locale);
  let data: Record<string, unknown>;
  try { data = document?.data ?? (await localContent(category, slug, locale)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response("Not found", { status: 404 }); throw error; }
  let template = await readFile(path.join(process.cwd(), "public", "treatment-page.html"), "utf8");
  if (locale === "en") {
    const replacements = JSON.parse(
      await readFile(
        path.join(process.cwd(), "public", "content", "locales", "en", "replacements.json"),
        "utf8"
      )
    ) as { pairs?: Array<[string, string]> };
    template = applyHtmlReplacements(template, [
      ...(replacements.pairs ?? []),
      ...ENGLISH_NAV,
    ]);
  }
  const loadContent = siteContentSnapshot(locale);
  const catalog = await loadContent(`/content/i18n/${locale}.json`);
  template = injectSiteBootstrap(injectTreatmentBootstrap(template, data), {locale,catalog,replacements:[],content:{}});
  const html = await renderSiteHtml(template, {publicRoot:path.join(process.cwd(),"public"),pathname:`${locale === "en" ? "/en" : ""}/${category}/${slug}`,locale,catalog,treatment:data,readContent:loadContent});
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
