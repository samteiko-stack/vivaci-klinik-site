import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { parseHTML } from "linkedom";

type Json = Record<string, unknown>;
type RenderOptions = {
  publicRoot: string;
  pathname: string;
  locale: "sv" | "en";
  content?: Record<string, unknown>;
  catalog?: Json;
  treatment?: Json;
  readContent?: (pathname: string) => Promise<Json>;
};
const scripts = new Map<string, vm.Script>();

/** Run only our content renderers against an inert DOM; never execute HTML scripts or fetch the network. */
export async function renderSiteHtml(html: string, options: RenderOptions): Promise<string> {
  const { document, window: dom } = parseHTML(html);
  document.documentElement.removeAttribute("data-vivaci-rendered");
  document.documentElement.lang = options.locale;
  const location = new URL(options.pathname, "http://vivaci.internal");
  const pending: Promise<unknown>[] = [];
  const warnings: unknown[][] = [];
  const loaded = new Map<string, Promise<Json>>();
  async function content(url: string): Promise<Json> {
    const parsed = new URL(url, location);
    if (parsed.origin !== location.origin || !/^\/content\/[a-zA-Z0-9_./-]+\.json$/.test(parsed.pathname) || parsed.pathname.includes("..")) throw new Error("Unsupported render resource");
    const key = parsed.pathname;
    if (options.content?.[key]) return structuredClone(options.content[key]) as Json;
    if (!loaded.has(key)) loaded.set(key, (async () => {
      if (options.readContent) return options.readContent(key);
      const localized = options.locale === "en" && !key.startsWith("/content/i18n/") ? key.replace("/content/", "/content/locales/en/") : key;
      try { return JSON.parse(await readFile(path.join(options.publicRoot, localized), "utf8")); }
      catch (error) { if (localized === key) throw error; return JSON.parse(await readFile(path.join(options.publicRoot, key), "utf8")); }
    })());
    return structuredClone(await loaded.get(key)!) as Json;
  }
  function t(key: string, variables: Record<string, string> | null, fallback: string) {
    const value = key.split(".").reduce<unknown>((object, part) => object && typeof object === "object" ? (object as Json)[part] : undefined, options.catalog);
    return String(value || fallback || key).replace(/\{(\w+)\}/g, (_, name: string) => variables?.[name] ?? "");
  }
  const noop = () => {};
  const window = {
    document, location, __vivaciServerRendering: true, __vivaciTreatmentBootstrap: options.treatment,
    __vivaciI18nReady: Promise.resolve(),
    VivaciI18n: { whenReady: () => Promise.resolve(), getLocale: () => options.locale, setLocale: noop, fetchContent: content, t },
    vivaciFetchJson: content,
    VivaciShopifyCart: { formatMoney: (amount: string, currency: string) => new Intl.NumberFormat("sv-SE", {style:"currency",currency:currency || "SEK",maximumFractionDigits:0}).format(Number(amount)) },
    vivaciOnLocaleContentReady: (fn: () => Promise<unknown> | unknown) => { const task = Promise.resolve().then(fn); pending.push(task); return task; },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop }),
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    requestAnimationFrame: () => 0, cancelAnimationFrame: noop, setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    innerWidth: 1440, getComputedStyle: () => ({ lineHeight: "24px", fontSize: "16px" }),
  } as Record<string, unknown>;
  window.fetch = async (url: string) => ({ ok: true, status: 200, json: () => content(String(url)) });
  const context = vm.createContext({
    fetch: window.fetch,
    window, document, location, URL, URLSearchParams, Promise, Intl,
    Event: dom.Event, CustomEvent: dom.CustomEvent, Node: dom.Node,
    requestAnimationFrame: window.requestAnimationFrame, cancelAnimationFrame: noop,
    setTimeout: window.setTimeout, clearTimeout: noop, getComputedStyle: window.getComputedStyle,
    localStorage: { getItem: () => null, setItem: noop }, navigator: {},
    console: { warn: (...args: unknown[]) => warnings.push(args), error: (...args: unknown[]) => warnings.push(args), log: noop },
  });
  async function run(name: string) {
    const file = path.join(options.publicRoot, "js", name);
    let script = process.env.NODE_ENV === "production" ? scripts.get(file) : undefined;
    if (!script) { script = new vm.Script(await readFile(file, "utf8"), { filename: name }); if (process.env.NODE_ENV === "production") scripts.set(file, script); }
    script.runInContext(context, { timeout: 1000 });
    await Promise.resolve();
  }
  await run("vivaci-locale-routing.js");
  await run("vivaci-treatment-card-title.js");
  await run("vivaci-treatment-card.js");
  await run("vivaci-treatment-images.js");
  await window.__vivaciTreatmentImagesReady;
  await run("nav-preview.js");
  await window.__vivaciNavContentReady;
  await run("vivaci-placeholders.js");
  await window.__vivaciPlaceholdersReady;
  await run("vivaci-footer.js");
  await window.__vivaciFooterReady;
  await run("vivaci-nav-actions.js");
  await Promise.resolve();
  if (document.getElementById("vivaci-home-hero")) {
    for (const script of ["homepage-copy.js", "homepage-problems-slider.js", "homepage-featured-treatments.js", "homepage-brands-marquee.js", "vivaci-home-blog.js"]) await run(script);
    await Promise.all([window.__vivaciHomeFaqReady, window.__vivaciHomeProblemsReady, window.__vivaciHomeFeaturedReady, window.__vivaciHomeBrandsReady, window.__vivaciHomeBlogReady]);
  }
  if (document.querySelector('[data-vivaci-category-finder], #vivaci-treatment-finder')) {
    await run("treatment-finder.js");
    await window.__vivaciFinderReady;
  }
  if (options.treatment) {
    await run("homepage-featured-treatments.js");
    await run("treatment-page.js");
    await window.__vivaciTreatmentPageReady;
  } else if (document.getElementById("vivaci-course-data")) {
    document.documentElement.removeAttribute("data-vivaci-course-hydrated");
    await run("course-page.js");
    await run("vivaci-course-enroll.js");
  } else if (document.getElementById("vivaci-blog-data")) await run("blog-post-page.js");
  if (document.querySelector('[data-vivaci-field="legal-body"]')) await run("vivaci-legal-page.js");
  if (document.getElementById("vivaci-prislista")) await run("vivaci-prislista.js");
  if (document.getElementById("vivaci-nyheter-hero")) await run("vivaci-nyheter-page.js");
  if (document.getElementById("vivaci-shop") || document.getElementById("vivaci-product")) {
    window.requestAnimationFrame = (fn: () => void) => { fn(); return 0; };
    await run(document.getElementById("vivaci-shop") ? "shopify-webshop.js" : "shopify-product-page.js");
  }
  await Promise.all(pending);
  if (warnings.length) throw new Error(`Content rendering failed: ${warnings.map(args => args.map(String).join(" ")).join(", ")}`);
  (window.VivaciLocaleRouting as {localizeDocumentLinks: (root: Document) => void}).localizeDocumentLinks(document);
  // FAQ content starts in its final state; only the current accordion handler should bind.
  document.querySelectorAll(".faq3_list").forEach(list => {
    list.querySelectorAll(".faq3_accordion").forEach((item, index) => {
      const question = item.querySelector(".faq3_question");
      const answer = item.querySelector<HTMLElement>(".faq3_answer");
      if (!question || !answer) return;
      item.classList.toggle("is-open", index === 0);
      question.setAttribute("role", "button"); question.setAttribute("tabindex", "0");
      question.setAttribute("aria-expanded", String(index === 0));
      answer.style.height = index === 0 ? "auto" : "0px"; answer.style.overflow = "hidden";
      item.removeAttribute("data-w-id");
      item.querySelectorAll("[data-w-id]").forEach(element => element.removeAttribute("data-w-id"));
    });
  });
  // Event listeners are attached in the browser, never serialized as already bound.
  document.querySelectorAll("[data-vivaci-nav-lang-bound], [data-vivaci-nav-actions-bound]").forEach(element => {
    element.removeAttribute("data-vivaci-nav-lang-bound"); element.removeAttribute("data-vivaci-nav-actions-bound");
  });
  document.querySelectorAll('[data-vivaci-share-copy]').forEach(element => element.removeAttribute('data-vivaci-share-copy'));
  document.querySelectorAll("[data-vivaci-product-hydrated], [data-vivaci-qty-bound], [data-vivaci-cart-bound], [data-vivaci-accordion-bound], [data-vivaci-rec-bound], [data-vivaci-rec-cart-bound]").forEach(element => {
    for (const attr of ["data-vivaci-product-hydrated", "data-vivaci-qty-bound", "data-vivaci-cart-bound", "data-vivaci-accordion-bound", "data-vivaci-rec-bound", "data-vivaci-rec-cart-bound"]) element.removeAttribute(attr);
  });
  const bootstrap = document.getElementById("vivaci-site-bootstrap");
  if (bootstrap) {
    const data = JSON.parse(bootstrap.textContent || "{}");
    for (const [key, value] of loaded) data.content[key] = await value;
    bootstrap.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
  }
  const hero = document.querySelector<HTMLImageElement>('.header50_background-image, #vivaci-home-hero .header5_background-image, [data-vivaci-field="hero-image"], [data-vivaci-hero-image], .product-header1_image');
  if (hero?.getAttribute("src")) {
    hero.setAttribute("loading", "eager"); hero.setAttribute("fetchpriority", "high");
  }
  if (document.getElementById('vivaci-course-data')) {
    const dialog = document.createElement('dialog'); dialog.id = options.locale === 'en' ? 'course-application' : 'kursanmalan'; dialog.className = 'vivaci-application-dialog'; document.body.appendChild(dialog);
  }
  if (document.querySelector('.contact6_form, .footer2_form')) {
    document.querySelectorAll('.contact6_form, .footer2_form').forEach(form => {
      form.setAttribute('method', 'post'); form.setAttribute('action', '/api/inquiries');
      form.removeAttribute('data-wf-page-id'); form.removeAttribute('data-wf-element-id');
      const trap = document.createElement('input'); trap.setAttribute('name', 'website'); trap.setAttribute('tabindex', '-1'); trap.setAttribute('autocomplete', 'off'); trap.hidden = true; form.appendChild(trap);
    });
    const forms = document.createElement('script'); forms.src = '/js/vivaci-public-forms.js'; forms.setAttribute('defer',''); document.head.appendChild(forms);
  }
  document.querySelectorAll("h1").forEach((element, index) => {
    if (!index) return;
    const heading = document.createElement("h2");
    for (const attr of Array.from(element.attributes)) heading.setAttribute(attr.name, attr.value);
    while (element.firstChild) heading.appendChild(element.firstChild);
    element.replaceWith(heading);
  });
  document.documentElement.setAttribute("data-vivaci-rendered", "1");
  document.documentElement.classList.remove("vivaci-content-pending");
  return document.toString();
}
