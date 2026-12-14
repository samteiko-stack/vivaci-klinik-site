import { parseHTML } from "linkedom";

type Item = { href?: string };
type Listing = { categories?: Array<{ label: string; items?: Item[] }> };

export function categoryListingContent(data: Listing, categoryName = "plastikkirurgi") {
  return { categories: (data.categories || []).map(category => ({ ...category, items: (category.items || []).filter(item => (item.href || "").startsWith(`/${categoryName}/`)) })).filter(category => category.items.length) };
}

/** Keep the same listing, hero and cards as the all-treatments page. */
export function categoryListingHtml(html: string, locale: "sv" | "en", category = "plastikkirurgi") {
  const { document } = parseHTML(html);
  const english = locale === "en";
  const problems = category === "problem";
  const title = problems ? (english ? "Concerns" : "Problemområden") : english ? "Plastic surgery" : "Plastikkirurgi";
  const intro = problems ? (english
    ? "Explore common skin, hair and body concerns. Read about our assessments and treatment options, or book a consultation for personalised advice."
    : "Utforska vanliga besvär med hud, hår och kropp. Läs om vår bedömning och möjliga behandlingar, eller boka en konsultation för personlig rådgivning.") : english
    ? "Explore our surgical procedures. During a consultation, we discuss your goals, suitability and what to expect before and after surgery."
    : "Utforska våra kirurgiska ingrepp. Under en konsultation går vi igenom dina önskemål, förutsättningar och vad du kan förvänta dig före och efter operationen.";
  document.title = `${title} — Vivaci Klinik`;
  const heading = document.querySelector("header h1");
  if (heading) heading.textContent = title;
  const paragraph = document.querySelector("header p");
  if (paragraph) paragraph.textContent = intro;
  document.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').forEach(meta => meta.setAttribute("content", intro));
  document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach(meta => meta.setAttribute("content", `${title} — Vivaci Klinik`));
  const hero = document.querySelector(".header50_background-image");
  hero?.setAttribute("src", problems ? "/images/ak/treatments/hydrafacial.jpg" : "/images/ak/sections/section-plastikkirurgi.jpg");
  hero?.removeAttribute("srcset"); hero?.removeAttribute("sizes");
  const finder = document.querySelector("[data-vivaci-category-finder]");
  finder?.setAttribute("data-category-order", title);
  finder?.setAttribute("data-finder-grid-only", "");
  const searchLabel = problems ? (english ? "Search concerns" : "Sök problemområde") : (english ? "Search procedures" : "Sök ingrepp");
  finder?.setAttribute("data-search-label", searchLabel);
  const layout = finder?.querySelector(".treatments-grid-outer");
  layout?.classList.replace("is-vivaci-listing", "is-vivaci-grid-only");
  const search = finder?.querySelector(".filters5_keyword-search");
  if (search && layout) {
    const toolbar = document.createElement("div");
    toolbar.className = "max-width-small margin-bottom margin-medium";
    toolbar.appendChild(search);
    layout.insertBefore(toolbar, layout.firstChild);
    search.querySelector("input")?.setAttribute("aria-label", searchLabel);
    search.querySelector("input")?.setAttribute("placeholder", searchLabel);
  }
  finder?.querySelector(".left-treatment-nav-container")?.remove();
  document.querySelector("header .button")?.classList.add("is-alternate");
  return document.toString();
}
