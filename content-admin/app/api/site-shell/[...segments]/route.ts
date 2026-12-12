import { readFile } from "node:fs/promises";
import path from "node:path";

import { getContentDocument, type ContentLocale } from "@/lib/content-db";
import {
  applyHtmlReplacements,
  injectJsonBootstrap,
  injectSiteBootstrap,
} from "@/lib/site-page";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATIC_PAGES: Record<string, string> = {
  "/": "index.html",
  "/behandlingar": "behandlingar.html",
  "/utbildning": "utbildning.html",
  "/nyheter": "nyheter.html",
  "/blogg": "nyheter.html",
  "/om-oss": "om-oss.html",
  "/kontakt": "kontakt.html",
  "/prislista": "prislista.html",
  "/produkter": "produkter.html",
  "/integritetspolicy": "legal/integritetspolicy.html",
  "/villkor": "legal/kopvillkor.html",
  "/avbokning": "legal/avbokning.html",
  "/cookies": "legal/cookies.html",
  "/legal/integritetspolicy": "legal/integritetspolicy.html",
  "/legal/kopvillkor": "legal/kopvillkor.html",
  "/legal/avbokning": "legal/avbokning.html",
  "/legal/cookies": "legal/cookies.html",
};

const PAGE_KEYS: Record<string, string> = {
  home: "/",
  behandlingar: "/behandlingar",
  utbildning: "/utbildning",
  nyheter: "/nyheter",
  blogg: "/blogg",
  "om-oss": "/om-oss",
  kontakt: "/kontakt",
  prislista: "/prislista",
  produkter: "/produkter",
  integritetspolicy: "/integritetspolicy",
  villkor: "/villkor",
  avbokning: "/avbokning",
  cookies: "/cookies",
};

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
  ["Svenska", "English"],
  ["Varukorg", "Cart"],
  ["Av", "By"],
];

const COMMON_CONTENT = [
  "/content/from-production/nav.json",
  "/content/from-production/footer.json",
  "/content/placeholders.json",
];

const PAGE_CONTENT: Record<string, string[]> = {
  "/": [
    "/content/homepage-copy.json",
    "/content/from-production/home-faq.json",
    "/content/from-production/home-brands.json",
    "/content/from-production/home-featured-treatments.json",
    "/content/from-production/home-problems-slider.json",
    "/content/nyheter/index.json",
    "/content/from-production/treatment-images.json",
  ],
  "/behandlingar": [
    "/content/from-production/nav.json",
    "/content/from-production/treatment-images.json",
  ],
  "/utbildning": ["/content/utbildning/index.json"],
  "/nyheter": ["/content/nyheter/index.json", "/content/nyheter/page.json"],
  "/blogg": ["/content/nyheter/index.json", "/content/nyheter/page.json"],
  "/prislista": ["/content/prislista.json"],
  "/produkter": [
    "/content/shopify/products.json",
    "/content/shopify/storefront-config.json",
  ],
};

function pageForPath(requestPath: string) {
  const staticFile = STATIC_PAGES[requestPath];
  if (staticFile) return { file: staticFile } as const;
  const course = requestPath.match(/^\/utbildning\/([^/]+)$/);
  if (course && SLUG.test(course[1]!)) {
    return { file: "course-page.html", kind: "utbildning" as const, slug: course[1]! };
  }
  const post = requestPath.match(/^\/nyheter\/([^/]+)$/);
  if (post && SLUG.test(post[1]!)) {
    return { file: "blog-page.html", kind: "nyheter" as const, slug: post[1]! };
  }
  const product = requestPath.match(/^\/produkter\/([^/]+)$/);
  if (product && SLUG.test(product[1]!)) {
    return { file: "product-detail-page.html", kind: "product" as const, slug: product[1]! };
  }
  return null;
}

function requestedPath(segments: string[]) {
  const [, type = "", value = ""] = segments;
  const page = type === "page" ? value : "";
  if (PAGE_KEYS[page]) return PAGE_KEYS[page]!;
  const slug = value;
  if (!SLUG.test(slug)) return "/__not-found__";
  if (type === "course") return `/utbildning/${slug}`;
  if (type === "post") return `/nyheter/${slug}`;
  if (type === "product") return `/produkter/${slug}`;
  return "/__not-found__";
}

async function readPublicJson(filePath: string, locale: ContentLocale) {
  const localized = locale === "en"
    ? filePath.replace("/content/", "/content/locales/en/")
    : filePath;
  const fullPath = path.join(process.cwd(), "public", localized.replace(/^\//, ""));
  return JSON.parse(await readFile(fullPath, "utf8")) as Record<string, unknown>;
}

async function contentFor(kind: "utbildning" | "nyheter", slug: string, locale: ContentLocale) {
  const stored = await getContentDocument(kind, "", slug, locale);
  if (stored) return stored.data;
  return readPublicJson(`/content/${kind}/${slug}.json`, locale);
}

async function loadBootstrapContent(requestPath: string, locale: ContentLocale) {
  const paths = [...COMMON_CONTENT, ...(PAGE_CONTENT[requestPath] ?? [])];
  if (requestPath.startsWith("/produkter/")) {
    paths.push("/content/shopify/products.json", "/content/shopify/storefront-config.json");
  }
  const entries = await Promise.all(
    [...new Set(paths)].map(async (contentPath) => {
      try {
        return [contentPath, await readPublicJson(contentPath, locale)] as const;
      } catch {
        return null;
      }
    })
  );
  return Object.fromEntries(entries.filter((entry) => entry !== null));
}

type Params = { params: Promise<{ segments: string[] }> };

export async function GET(_request: Request, { params }: Params) {
  const { segments } = await params;
  const locale: ContentLocale = segments[0] === "en" ? "en" : "sv";
  const requestPath = requestedPath(segments);
  const page = pageForPath(requestPath);
  if (!page) return new Response("Not found", { status: 404 });

  let html = await readFile(path.join(process.cwd(), "public", page.file), "utf8");
  if (page.kind === "utbildning" || page.kind === "nyheter") {
    const data = await contentFor(page.kind, page.slug, locale);
    html = injectJsonBootstrap(
      html,
      page.kind === "utbildning" ? "vivaci-course-data" : "vivaci-blog-data",
      data
    );
  }

  let replacements: Array<[string, string]> = [];
  let catalog: Record<string, unknown> = {};
  if (locale === "en") {
    const replacementData = await readPublicJson("/content/replacements.json", "en") as {
      pairs?: Array<[string, string]>;
    };
    replacements = [...(replacementData.pairs ?? []), ...ENGLISH_NAV];
    catalog = await readPublicJson("/content/i18n/en.json", "sv");
    html = applyHtmlReplacements(html, replacements);
  } else {
    catalog = await readPublicJson("/content/i18n/sv.json", "sv");
  }

  html = html.replace(/<html\b([^>]*)\blang=(['"])[^'"]*\2/i, `<html$1lang="${locale}"`);
  html = injectSiteBootstrap(html, {
    locale,
    catalog,
    replacements,
    content: await loadBootstrapContent(requestPath, locale),
  });

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
