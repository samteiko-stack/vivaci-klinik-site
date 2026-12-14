import { categoryListingHtml, categoryListingContent } from "@/lib/category-listing";
import { renderSiteHtml } from "@/lib/site-render";
import { siteContentSnapshot } from "@/lib/site-render-content";
import { readSimpleContent } from "@/lib/simple-json-store";
import { englishCourseDates } from "@/lib/course-dates";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { informationPageIds, renderInformationPage, type InformationPage, type InformationPageId, type InformationSources, type GalleryTreatment } from "@/lib/information-pages";

import { getContentDocument, listContentDocuments, type ContentLocale } from "@/lib/content-db";
import {
  applyHtmlReplacements,
  injectJsonBootstrap,
  injectSiteBootstrap,
} from "@/lib/site-page";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATIC_PAGES: Record<string, string> = {
  "/": "index.html",
  "/behandlingar": "behandlingar.html",
  "/plastikkirurgi": "behandlingar.html",
  "/problem": "behandlingar.html",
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
  ...Object.fromEntries(informationPageIds.map(id => [id, `/${id}`])),
  home: "/",
  behandlingar: "/behandlingar",
  plastikkirurgi: "/plastikkirurgi",
  problem: "/problem",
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
  const informationId = requestPath.slice(1) as InformationPageId;
  if (informationPageIds.includes(informationId)) return { file: "om-oss.html", kind: "information" as const, slug: informationId };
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
  const localized = stored?.data ?? await readPublicJson(`/content/${kind}/${slug}.json`, locale);
  if (kind !== "utbildning") return localized;
  const canonical = await readSimpleContent("utbildning", slug);
  return locale === "en" ? { ...localized, dates: englishCourseDates(canonical.dates) } : canonical;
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

async function loadTreatmentDocuments(locale: ContentLocale, categories = ["behandlingar", "plastikkirurgi"]): Promise<GalleryTreatment[]> {
  const groups = await Promise.all(categories.map(async category => {
    const names = await readdir(path.join(process.cwd(),'public/content/treatment-pages',category));
    return names.filter(name=>/^[a-z0-9-]+\.json$/.test(name)).map(name=>`content/treatment-pages/${category}/${name}`);
  }));
  const files = groups.flat();
  const stored = await listContentDocuments('treatment-pages','sv');
  const translated = locale==='en' ? await listContentDocuments('treatment-pages','en') : [];
  const pages = new Map<string,GalleryTreatment>();
  const translations = new Map(translated.map(doc=>[`${doc.category}/${doc.slug}`,doc.data as unknown as GalleryTreatment]));
  await Promise.all(files.map(async file => {
    if (!/^content\/treatment-pages\/[a-z0-9-]+\/[a-z0-9-]+\.json$/.test(file)) return;
    const data = await readPublicJson('/'+file,'sv') as unknown as GalleryTreatment;
    const key = `${data.category}/${data.slug}`;
    pages.set(key,data);
    if (locale==='en' && !translations.has(key)) {
      try { translations.set(key,await readPublicJson('/'+file,'en') as unknown as GalleryTreatment); } catch { /* New treatments may still await translation. */ }
    }
  }));
  for (const doc of stored) pages.set(`${doc.category}/${doc.slug}`,doc.data as unknown as GalleryTreatment);
  return Array.from(pages.entries()).filter(([,data])=>categories.includes(data.category)).map(([key,data])=>{
    const localized = translations.get(key);
    if (locale!=='en') return data;
    const title = localized?.title || data.title;
    const gallery = data.sections?.beforeAfterGallery;
    return {...data,title,sections:{...data.sections,beforeAfterGallery:gallery?{...gallery,items:gallery.items?.map(item=>{
      const match = localized?.sections?.beforeAfterGallery?.items?.find(candidate=>candidate.beforeImage===item.beforeImage && candidate.afterImage===item.afterImage);
      return {...item,title:match?.title || title || ''};
    })}:undefined}};
  });
}

type Params = { params: Promise<{ segments: string[] }> };

export async function GET(_request: Request, { params }: Params) {
  const { segments } = await params;
  const locale: ContentLocale = segments[0] === "en" ? "en" : "sv";
  const requestPath = requestedPath(segments);
  const page = pageForPath(requestPath);
  if (!page) return new Response("Not found", { status: 404 });

  let html = await readFile(path.join(process.cwd(), "public", page.file), "utf8");
  if (page.kind === "information") {
    const pages = await readPublicJson("/content/site-pages.json", locale) as unknown as Record<InformationPageId,InformationPage>;
    const sources = {
      faq: await readPublicJson("/content/from-production/home-faq.json", locale),
      reviews: await readPublicJson("/content/patient-reviews.json", locale),
      gallery: await readPublicJson("/content/from-production/before-after-gallery.json", locale),
      treatments: page.slug === "fore-och-efter" ? await loadTreatmentDocuments(locale) : undefined,
    } as unknown as InformationSources;
    html = renderInformationPage(html, page.slug, pages[page.slug], sources, locale === "en", new URL(_request.url).searchParams.get("behandling") || "");
  }
  if (page.kind === "utbildning" || page.kind === "nyheter") {
    let data: Record<string, unknown>;
    try { data = await contentFor(page.kind, page.slug, locale); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response("Not found", {status:404}); throw error; }
    html = injectJsonBootstrap(
      html,
      page.kind === "utbildning" ? "vivaci-course-data" : "vivaci-blog-data",
      data
    );
  }

  if (page.kind === "product") {
    const catalog = await readPublicJson("/content/shopify/products.json", "sv") as {products?: Array<{handle:string}>};
    if (!catalog.products?.some(product => product.handle === page.slug)) return new Response("Not found", {status:404});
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
  const bootstrapContent = await loadBootstrapContent(requestPath, locale);
  if (requestPath === "/plastikkirurgi") {
    html = categoryListingHtml(html, locale);
    bootstrapContent["/content/behandlingar/listing.json"] = categoryListingContent(await readPublicJson("/content/behandlingar/listing.json", locale));
  }
  if (requestPath === "/problem") {
    html = categoryListingHtml(html, locale, "problem");
    const pages = await loadTreatmentDocuments(locale, ["problem"]);
    bootstrapContent["/content/behandlingar/listing.json"] = {categories:[{label:locale === "en" ? "Concerns" : "Problemområden",items:pages.map(page=>({label:page.title,href:`/problem/${page.slug}`}))}]};
  }
  html = injectSiteBootstrap(html, {
    locale,
    catalog,
    replacements,
    content: bootstrapContent,
  });

  html = await renderSiteHtml(html, {
    publicRoot:path.join(process.cwd(),"public"),pathname:(locale === "en" ? "/en" : "")+(requestPath === "/" ? "/" : requestPath),
    locale,catalog,content:bootstrapContent,readContent:siteContentSnapshot(locale),
  });
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": page.kind === "utbildning" ? "no-store" : "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
