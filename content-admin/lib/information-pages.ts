export const informationPageIds = ['betalningsalternativ', 'faq', 'recensioner', 'fore-och-efter'] as const;
export type InformationPageId = typeof informationPageIds[number];
export const informationSectionIds = {
  sv: {betalningsalternativ:'betalningssatt',faq:'fragor-och-svar',recensioner:'patientrecensioner','fore-och-efter':'behandlingsresultat'},
  en: {betalningsalternativ:'payment-options',faq:'questions-and-answers',recensioner:'patient-reviews','fore-och-efter':'treatment-results'},
} as const;
export type InformationPage = {
  title: string; intro: string; heroImage: string; sectionTitle: string; sectionIntro: string;
  cards?: {title:string;text:string;icon:string}[];
  groups?: {id:string;legacyId?:string;title:string;indexes:number[]}[];
  bookingAnswer?: string; reviewsLink?: string;
  galleryTitle?: string; beforeLabel?: string; afterLabel?: string; disclaimer?: string;
  detailTitle?: string; detailText?: string; detailImage?: string; detailLink?: string; detailHref?: string;
  secondaryLink?: string; secondaryHref?: string;
};
type Result = {title:string;beforeImage:string;afterImage:string;treatmentSlug?:string};
export type InformationSources = {
  faq: {items:{question:string;answer:string}[]};
  reviews: {items:{name:string;text:string}[];sourceUrl:string};
  gallery: {items:Result[]};
  treatments?: GalleryTreatment[];
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
function url(value: string) {
  if ((value.startsWith('/') && !value.startsWith('//') && !/[\\\s]/.test(value)) || /^https:\/\//.test(value)) return escapeHtml(value);
  return '#';
}
const icons: Record<string,string> = {
  'chevron-right':'<path d="m9 18 6-6-6-6"/>',
  'plus':'<path d="M5 12h14M12 5v14"/>',
  'credit-card':'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 10h20"/>',
  'smartphone':'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  'calendar':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  'user':'<circle cx="12" cy="7" r="4"/><path d="M20 21v-2a7 7 0 0 0-14 0v2"/>',
  'message':'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
};
const icon = (name:string, size='xsmall') => `<span class="icon-embed-${size} w-embed" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name] || icons['chevron-right']}</svg></span>`;
const button = (href:string,label:string,variant='') => `<a href="${/^#[a-zA-Z][\w-]*$/.test(href) ? escapeHtml(href) : url(href)}" class="button ${variant} w-inline-block"><span>${escapeHtml(label)}</span>${icon('chevron-right','xxsmall')}</a>`;
const paragraph = (text:string) => `<p class="text-size-regular text-style-muted">${escapeHtml(text)}</p>`;
const section = (body:string, extra='', id='') => `<section${id?` id="${escapeHtml(id)}"`:''} class="is-section ${extra}"><div class="padding-global"><div class="container-large"><div class="padding-section-medium">${body}</div></div></div></section>`;

export function displayableResults(items:Result[]) {
  return items.filter(item => item && [item.beforeImage,item.afterImage].every(image => typeof image === 'string' && !/\/images\/photoshoot\/frame-|\/assets\/seed\//.test(image) && url(image) !== '#') && item.beforeImage !== item.afterImage);
}

export type GalleryTreatment = {
  category: string; slug: string; title?: string;
  sections?: {beforeAfterGallery?: {enabled?: boolean; items?: Result[]}};
};
export function collectTreatmentResults(treatments: GalleryTreatment[]) {
  return treatments.filter(treatment=>['behandlingar','plastikkirurgi'].includes(treatment.category)).flatMap(treatment => {
    const gallery = treatment.sections?.beforeAfterGallery;
    if (!gallery || gallery.enabled === false || !Array.isArray(gallery.items)) return [];
    return displayableResults(gallery.items).map(item => ({
      ...item,
      treatmentKey: `${treatment.category}/${treatment.slug}`,
      treatmentTitle: treatment.title || treatment.slug,
    }));
  });
}
function renderResultsPage(data: InformationPage, treatments: GalleryTreatment[], english: boolean, requested: string) {
  const t = (sv:string,en:string) => english ? en : sv;
  const options = treatments.filter(item => ['behandlingar','plastikkirurgi'].includes(item.category) && item.slug).sort((a,b)=>(a.title || a.slug).localeCompare(b.title || b.slug,english?'en':'sv'));
  const selected = options.find(item => `${item.category}/${item.slug}` === requested);
  const key = selected ? requested : '';
  const cases = collectTreatmentResults(treatments);
  const count = cases.filter(item => !key || item.treatmentKey === key).length;
  const all = t('Alla behandlingar','All treatments');
  const empty = cases.length ? t('Inga resultatbilder för den här behandlingen.','No results for this treatment.') : t('Inga resultatbilder att visa ännu.','No results to display yet.');
  const choice = (value:string,label:string) => `<button type="button" data-result-filter="${escapeHtml(value)}" aria-pressed="${value===key}">${escapeHtml(label)}</button>`;
  return section(`<div class="results-page" id="${informationSectionIds[english?'en':'sv']['fore-och-efter']}" data-section-alias="information-content" data-results-gallery>
    <h1 class="heading-style-h2">${escapeHtml(data.title)}</h1>
    <div class="results-toolbar"><details class="results-filter"><summary class="button is-secondary"><span data-results-selection>${escapeHtml(selected?.title || all)}</span>${icon('chevron-right','xxsmall')}</summary><div class="results-filter-menu">${choice('',all)}${options.map(item=>choice(`${item.category}/${item.slug}`,item.title || item.slug)).join('')}</div></details><p class="text-size-small text-style-muted" role="status" data-results-count data-singular="${t('resultat','result')}" data-plural="${t('resultat','results')}">${count} ${t('resultat',count===1?'result':'results')}</p></div>
    <div class="information-results-grid">${cases.map(item=>`<figure class="information-result" data-result-treatment="${escapeHtml(item.treatmentKey)}"${key && item.treatmentKey!==key?' hidden':''}><div class="information-result-pair">${[[data.beforeLabel,item.beforeImage],[data.afterLabel,item.afterImage]].map(([label,image])=>`<div><img src="${url(image!)}" alt="${escapeHtml(`${item.treatmentTitle} · ${label}`)}" loading="lazy" width="800" height="800"><span class="text-size-small">${escapeHtml(label || '')}</span></div>`).join('')}</div><figcaption><span class="heading-style-h6">${escapeHtml(item.treatmentTitle)}</span>${item.title && item.title!==item.treatmentTitle?`<span class="text-size-small text-style-muted">${escapeHtml(item.title)}</span>`:''}</figcaption></figure>`).join('')}</div>
    <p class="results-empty text-style-muted" data-results-empty${count?' hidden':''}>${empty}</p>
    ${cases.length?`<p class="text-size-small text-style-muted results-disclaimer">${escapeHtml(data.disclaimer || '')}</p>`:''}
  </div>`);
}

export function renderInformationPage(shell:string, pageId:InformationPageId, data:InformationPage, sources:InformationSources, english=false, selectedTreatment='') {
  const t = (sv:string,en:string) => english ? en : sv;
  const local = (path:string) => english ? `/en${path}` : path;
  const contact = local('/kontakt');
  const contentId = informationSectionIds[english?'en':'sv'][pageId];
  const heading = (text:string, level=2, style='h3') => `<h${level} class="heading-style-${style}">${escapeHtml(text)}</h${level}>`;
  let body = pageId === 'fore-och-efter' ? renderResultsPage(data,sources.treatments || [],english,selectedTreatment) : '';
  if (pageId !== 'fore-och-efter') {
    body = `<header class="is-section text-color-white information-hero"><div class="padding-global"><div class="container-large"><div class="padding-section-large offset"><div class="header50_component"><div class="max-width-medium"><div class="margin-bottom margin-small">${heading(data.title,1,'h2')}</div><p class="text-size-regular">${escapeHtml(data.intro)}</p><div class="margin-top margin-medium"><div class="button-group">${button(contact,t('Kontakta oss','Contact us'),'is-alternate')}${button('#'+contentId,t('Läs mer','Read more'),'is-secondary is-alternate')}</div></div></div></div></div></div></div><div class="header50_background-image-wrapper"><div class="image-overlay-layer"></div><img class="header50_background-image" src="${url(data.heroImage)}" alt="" width="1600" height="900" fetchpriority="high"></div></header>`;
  const intro = `<div class="information-section-intro">${heading(data.sectionTitle)}${data.sectionIntro?paragraph(data.sectionIntro):''}</div>`;
  if (pageId === 'faq') {
    const groups = data.groups ?? [];
    const nav = `<nav class="information-topics" aria-label="${t('Frågeområden','Question topics')}">${groups.map(group=>`<a href="#${escapeHtml(group.id)}" class="information-topic-link">${escapeHtml(group.title)}${icon('chevron-right','xxsmall')}</a>`).join('')}</nav>`;
    const questions = groups.map(group=>`<section class="information-question-group" id="${escapeHtml(group.id)}" data-section-alias="${escapeHtml(group.legacyId || '')}">${heading(group.title,2,'h4')}<div class="faq3_list">${group.indexes.map(index=>{
      const item = sources.faq.items[index];
      if (!item) return '';
      const answer = index === 0 ? data.bookingAnswer || item.answer : item.answer;
      return `<details class="faq3_accordion" data-vivaci-disclosure><summary class="faq3_question"><span class="heading-style-h6">${escapeHtml(item.question)}</span><span class="faq3_icon-wrapper">${icon('plus','xxsmall')}</span></summary><div class="information-faq-answer">${paragraph(answer)}${index===1?`<a class="text-style-link" href="${local('/betalningsalternativ')}">${t('Läs om betalningsalternativ','Read about payment options')}</a>`:''}</div></details>`;
    }).join('')}</div></section>`).join('');
    body += section(`<div class="w-layout-grid faq3_content information-faq-layout" id="${contentId}" data-section-alias="information-content"><aside>${intro}${nav}</aside><div>${questions}</div></div>`);
  } else if (pageId === 'recensioner') {
    const reviews = sources.reviews.items;
    const quote = (item:{name:string;text:string}) => `<figure class="layout59_item is-alt-bg information-card information-review"><blockquote class="text-size-regular">“${escapeHtml(item.text)}”</blockquote><figcaption class="text-size-small text-style-muted">${escapeHtml(item.name)}</figcaption></figure>`;
    body += section(`<div id="${contentId}" data-section-alias="information-content">${intro}<div class="information-card-grid information-review-grid">${reviews.map(quote).join('')}</div><div class="button-group">${button('https://www.bokadirekt.se/places/vivaci-klinik-51774#reviews',data.reviewsLink || '', 'is-secondary')}</div></div>`);
  } else {
    const cards = `<div class="information-card-grid">${(data.cards??[]).map(card=>`<article class="layout59_item is-alt-bg information-card">${icon(card.icon)}${heading(card.title,3,'h5')}${paragraph(card.text)}</article>`).join('')}</div>`;
    body += section(`<div id="${contentId}" data-section-alias="information-content">${intro}${cards}</div>`);
    if (data.detailTitle) {
      const detail = `<div>${heading(data.detailTitle)}${paragraph(data.detailText || '')}<div class="button-group">${data.detailHref?button(local(data.detailHref),data.detailLink || ''):''}${data.secondaryHref?button(local(data.secondaryHref),data.secondaryLink || '', 'is-secondary'):''}</div></div>`;
      body += section(data.detailImage ? `<div class="information-split"><div class="layout1_image-wrapper"><img class="layout1_image" src="${url(data.detailImage)}" loading="lazy" alt="${t('Konsultation på Vivaci Klinik','Consultation at Vivaci Clinic')}" width="900" height="900"></div>${detail}</div>` : `<div class="information-detail">${detail}</div>`,'bg-light',english?'prices-and-terms':'priser-och-villkor');
    }
  }
  const sharedCta = (shell.match(/<header\b[^>]*>[\s\S]*?<\/header>/gi) || []).find(header => header.includes('header6_content'));
  if (sharedCta) body += sharedCta.replace(/<header\b/, `<header id="${english?'book-consultation':'boka-konsultation'}"`);
  }
  let html = shell.replace(/<main\b[^>]*>[\s\S]*?<\/main>/i, `<main class="main-wrapper information-page" data-information-page="${pageId}">${body}</main>`);
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(data.title)} | Vivaci Klinik</title>`);
  html = html.replace(/<meta\b[^>]*(?:name="description"|property="og:title"|property="og:description"|name="twitter:title"|name="twitter:description")[^>]*>/gi,'');
  html = html.replace('</head>',`<meta name="description" content="${escapeHtml(data.intro)}"><meta property="og:title" content="${escapeHtml(data.title)} | Vivaci Klinik"><meta property="og:description" content="${escapeHtml(data.intro)}"><script src="/js/vivaci-information.js" defer></script></head>`);
  // Shared shell assets also work under the English prefix and trailing-slash URLs.
  html = html.replace(/\b(src|href)=(['"])(js\/|css\/|images\/|fonts\/)/g,'$1=$2/$3');
  html = html.replace(/<html\b/, '<html data-vivaci-information-page');
  html = html.replace(/<html\b([^>]*)\blang=(['"])[^'"]*\2/i,`<html$1lang="${english?'en':'sv'}"`);
  // Webflow scroll navigation resolves history fragments against the document base.
  html = html.replace(/<base\b[^>]*>/gi,'');
  html = html.replace(/<head\b[^>]*>/i, head => `${head}<base href="${local('/'+pageId)}">`);
  // Section links also work before the navigation scripts initialize.
  html = html.replace(/\bhref=(["'])#([^"']+)\1/g, (_match, quote, fragment) => `href=${quote}${local('/'+pageId)}#${fragment}${quote}`);
  return html.replace(/[ \t]+$/gm, '');
}
