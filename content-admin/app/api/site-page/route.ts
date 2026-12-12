import { readFile } from "node:fs/promises";
import path from "node:path";

import { getContentDocument, type ContentLocale } from "@/lib/content-db";
import { applyHtmlReplacements, injectTreatmentBootstrap } from "@/lib/site-page";

const CATEGORIES = new Set(["problem", "behandlingar", "plastikkirurgi"]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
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
  const url = new URL(request.url);
  const category = url.searchParams.get("category") ?? "";
  const slug = url.searchParams.get("slug") ?? "";
  const locale: ContentLocale = url.searchParams.get("locale") === "en" ? "en" : "sv";
  if (!CATEGORIES.has(category) || !SLUG.test(slug)) {
    return new Response("Not found", { status: 404 });
  }

  const document = await getContentDocument("treatment-pages", category, slug, locale);
  const data = document?.data ?? (await localContent(category, slug, locale));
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
  return new Response(injectTreatmentBootstrap(template, data), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
