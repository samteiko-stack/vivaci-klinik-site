import { readFileSync } from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";
import { campaignClinic, campaignConsultation, type Campaign } from "./campaign.ts";

const bottomCtaTemplate = readFileSync(path.join(process.cwd(), "public/partials/vivaci-bottom-cta.html"), "utf8");

function renderCampaignCta(c: Campaign, english: boolean) {
  const {document} = parseHTML(`<html><body>${bottomCtaTemplate}</body></html>`);
  const cta = document.querySelector("header")!;
  cta.id = "kampanj";
  cta.setAttribute("data-vivaci-section", "bottomCta");
  if (english) cta.querySelector("h2")!.textContent = "Book your free consultation";
  cta.querySelector("p")!.textContent = [c.offerTitle, c.price].filter(Boolean).join(" · ");
  const link = cta.querySelector("a")!;
  link.setAttribute("href", "#bokning");
  link.querySelector("div")!.textContent = c.cta;
  return cta.outerHTML;
}

const esc = (x: string) => x.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

// Older campaign drafts predate the optional area ID.
const legacyScalpZones: Record<string, string> = {
  'hårfästet':'hairline', 'hairline':'hairline', 'hjässan':'crown', 'crown':'crown',
  'tunnare hår':'diffuse', 'thinning hair':'diffuse',
};

const iconPaths = {
  'calendar-days': '<path d="M8 2v3M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/>',
  'messages-square': '<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',
  'clipboard-check': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2m1 10 2 2 4-4"/>',
  'quote': '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2zM5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'arrow-up-right': '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  'stethoscope': '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  'syringe': '<path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/>',
  'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  'check': '<path d="M20 6 9 17l-5-5"/>',
  'phone': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.79a2 2 0 0 1-.45 2.11L8.09 9.89a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.89.34 1.83.58 2.79.7A2 2 0 0 1 22 16.92Z"/>',
  'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
  'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
};

export function renderCampaign(c: Campaign, options: {preview?: boolean; english?: boolean; localPreview?: boolean; campaignId?: string} = {}) {
  const en = !!options.english;
  const t = (sv: string, english: string) => en ? english : sv;
  const consultation = c.consultation ?? (en ? {title:'We start with your goals',text:'At your free consultation we discuss your hair loss, goals and individual circumstances. There is time for questions before you decide.',image:campaignConsultation.image,points:['Options that may suit your hair','The treatment and realistic outcomes','Risks and limitations','A personal treatment and follow-up plan']} : campaignConsultation);
  const clinic = c.clinic ?? (en ? {title:'A calm setting, focused on you',text:'At Vivaci Clinic in Solna, every treatment journey begins with a personal consultation. We take time to understand your goals and plan around your needs.',image:campaignClinic.image} : campaignClinic);
  const areas = c.areas ?? [];
  const reviewsUrl = 'https://www.bokadirekt.se/places/vivaci-klinik-51774#reviews';
  const icon = (name: keyof typeof iconPaths, size = 'xxsmall') => `<span class="icon-embed-${size} w-embed" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${name}">${iconPaths[name]}</svg></span>`;
  const button = (href = '#bokning', label = c.cta, variant = '') => `<a class="button${variant ? ' '+variant : ''} w-inline-block" href="${esc(href)}"><span>${esc(label)}</span>${icon('chevron-right')}</a>`;
  const heading = (value: string, level = 2, size = 'h3') => `<h${level} class="heading-style-${size}">${esc(value)}</h${level}>`;
  const tag = (value: string) => `<div class="text-style-tagline campaign-eyebrow">${esc(value)}</div>`;
  const paragraphs = (value: string) => value.split(/\n\s*\n/).map(x => `<p class="text-size-regular text-style-muted">${esc(x)}</p>`).join('');
  const image = (src: string, alt: string, eager = false, portrait = false) => `<div class="layout1_image-wrapper${portrait ? ' campaign-portrait' : ''}"><img class="layout1_image" src="${esc(src)}" alt="${esc(alt)}" width="900" height="${portrait ? 1125 : 600}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}></div>`;
  const section = (id: string, body: string, contained = false) => `<section class="section-content-wrap campaign-content-section" id="${id}">${contained ? `<div class="padding-global"><div class="container-large"><div class="padding-section-medium">${body}</div></div></div>` : body}</section>`;
  const sectionHeading = (label: string, title: string) => `<div class="margin-bottom margin-medium">${label ? tag(label) : ''}${heading(title,2,'h3')}</div>`;
  const disclosure = (title: string, answer: string) => `<details class="faq3_accordion"><summary class="faq3_question"><span class="heading-style-h5">${esc(title)}</span><span class="faq3_icon-wrapper" aria-hidden="true">${icon('plus')}</span></summary><div class="campaign-faq-answer">${paragraphs(answer)}</div></details>`;
  const terms = `<p class="text-size-small text-style-muted">${esc(c.offerTerms)}</p>${c.expiresAt ? `<p class="text-size-small text-style-muted">${t('Gäller till','Valid until')} ${esc(c.expiresAt)}</p>` : ''}`;

  // shortcut: the embedded form is a local design preview until an approved booking integration is connected.
  const calendar = !!(options.preview && options.campaignId && c.bookingServiceId);
  const localForm = options.preview && (options.localPreview || calendar);
  const booking = `<div class="layout364_card-content vivaci-contact-form-panel">
    <div class="margin-bottom margin-small">${heading(t('Boka konsultation','Book a consultation'),2,'h5')}<p class="text-size-small text-style-muted margin-top margin-xsmall">${t('Kostnadsfri konsultation i Solna.','A free consultation in Solna.')}</p></div>
    ${localForm ? `<div class="contact6_form-block w-form"><form class="contact6_form is-vivaci-form-tight" data-campaign-form ${calendar ? `data-booking-calendar="/api/campaigns/${encodeURIComponent(options.campaignId!)}/availability"` : ''} data-booking-url="${esc(c.bookingUrl)}" aria-label="${t('Boka konsultation','Book a consultation')}">
        <div class="form_field-wrapper"><label class="form_field-label text-size-small text-style-muted" for="campaign-name">${t('Namn','Name')}</label><input class="form_input w-input" id="campaign-name" autocomplete="name" placeholder="${t('För- och efternamn','Full name')}" required maxlength="160"></div>
        <div class="form_field-wrapper"><label class="form_field-label text-size-small text-style-muted" for="campaign-email">${t('E-post','Email')}</label><input class="form_input w-input" id="campaign-email" type="email" autocomplete="email" placeholder="${t('namn@exempel.se','name@example.com')}" required maxlength="254"></div>
        <div class="form_field-wrapper"><label class="form_field-label text-size-small text-style-muted" for="campaign-phone">${t('Telefon','Phone')}</label><input class="form_input w-input" id="campaign-phone" type="tel" autocomplete="tel" placeholder="070-123 45 67" required maxlength="40"></div>
        ${areas.length ? `<div class="form_field-wrapper campaign-picker">
          <label id="campaign-interest-label" class="form_field-label text-size-small text-style-muted" for="campaign-interest">${t('Område','Area')}</label>
          <button type="button" class="form_input campaign-picker-trigger" id="campaign-interest" aria-haspopup="listbox" aria-expanded="false" aria-controls="campaign-options" aria-labelledby="campaign-interest-label campaign-interest-value"><span id="campaign-interest-value">${esc(areas[0].title)}</span>${icon('chevron-right')}</button>
          <div class="vivaci-nav-lang-menu campaign-picker-menu" id="campaign-options" role="listbox" aria-labelledby="campaign-interest-label" hidden>
            ${areas.map((area,i) => `<button type="button" role="option" class="vivaci-nav-lang-option" tabindex="-1" aria-selected="${i===0}" data-value="${i}"><span>${esc(area.title)}</span>${icon('check')}</button>`).join('')}
          </div></div>` : ''}
      <div class="vivaci-contact-form-actions"><button class="button is-icon w-button vivaci-contact-submit" type="submit" disabled><span>${t('Välj konsultationstid','Choose an appointment')}</span>${icon('chevron-right')}</button></div>
    </form></div>` : `${button(c.bookingUrl,t('Välj konsultationstid','Choose an appointment'))}`}
  </div>`;

  const pins = areas.map((area, i) => {
    const zone = area.id ?? legacyScalpZones[area.title.trim().toLowerCase()];
    return zone && ['hairline','crown','diffuse'].includes(zone)
      ? `<button type="button" class="campaign-pin is-${esc(zone)}" data-campaign-area="${i}" aria-label="${esc(area.title)}" aria-pressed="${i === 0}" aria-controls="area-detail-${i}"><span>${i+1}</span></button>`
      : '';
  }).join('');
  const guide = areas.length ? `<section class="campaign-area-guide" aria-labelledby="campaign-areas-heading">
    <h3 class="heading-style-h6" id="campaign-areas-heading">${t('Behandlingsområden','Treatment areas')}</h3>
    ${pins ? `<div class="campaign-plate"><div class="campaign-scalp"><img src="/images/campaign-scalp.svg" width="300" height="320" alt="${t('Ansikte framifrån med markerade områden vid hårbotten','Front view of the face with marked scalp areas')}">${pins}</div></div>` : ''}
    <div class="campaign-guide-body">
    ${areas.map((a,i) => `<details class="campaign-zone" name="campaign-zones" data-zone="${i}" ${i===0 ? 'open' : ''}><summary><span class="campaign-zone-index" aria-hidden="true">${i+1}</span>${esc(a.title)}${icon('chevron-right')}</summary><p class="text-size-regular text-style-muted" id="area-detail-${i}">${esc(a.text)}</p></details>`).join('')}</div></section>` : '';
  const navLinks = `<a href="#behandlingen">${t('Om behandlingen','Treatment')}</a><a href="#sa-fungerar-det">${t('Så går det till','Your visit')}</a><a href="#omdomen">${t('Omdömen','Reviews')}</a><a href="#faq">${t('Vanliga frågor','FAQ')}</a>`;
  const review = (r: Campaign['reviews'][number]) => `<figure class="information-card campaign-review">${icon('quote','small')}<blockquote class="text-size-medium">${esc(r.text)}</blockquote><figcaption class="text-size-small text-style-muted">${esc(r.name)}</figcaption></figure>`;
  const reviewBody = `${sectionHeading('',t('Patienternas egna ord','Our patients’ own words'))}${c.reviews.length ? `<div class="information-card-grid information-review-grid">${c.reviews.map(review).join('')}</div>` : ''}<div class="button-group">${button(reviewsUrl,t('Läs fler omdömen på Bokadirekt','Read more reviews on Bokadirekt'),'is-secondary')}</div>`;
  return `<!doctype html><html lang="${en ? 'en' : 'sv'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c.heading)} | Vivaci Klinik</title><meta name="description" content="${esc(c.intro)}"><meta name="robots" content="noindex,follow"><link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" as="image" href="${esc(c.heroImage)}">${['vivaci-fonts','normalize','webflow','vivaci-dev.webflow','vivaci','vivaci-campaign'].map(x => `<link rel="stylesheet" href="/css/${x}.css">`).join('')}<script src="/js/vivaci-campaign.js" defer></script>${calendar ? '<script src="/js/vivaci-booking.js" defer></script>' : ''}</head><body data-vivaci-campaign>
  <a class="campaign-skip" href="#content">${t('Till innehållet','Skip to content')}</a>
  <header class="campaign-site-header" id="campaign-header"><div class="padding-global"><div class="container-large campaign-nav">
    <a class="navbar14_logo-link" href="${en ? '/en' : '/'}" aria-label="Vivaci Klinik"><img class="navbar14_logo" src="/images/logo-vivaci-dark.webp" alt="Vivaci Klinik" width="124" height="47"></a>
    <nav class="campaign-nav-links" aria-label="${t('På denna sida','On this page')}">${navLinks}</nav>
    <div class="campaign-nav-actions"><a class="campaign-phone text-size-small" href="tel:+46850927508" aria-label="${t('Ring Vivaci Klinik','Call Vivaci Clinic')}, 08-509 275 08">${icon('phone')}<span>08-509 275 08</span></a>
    ${button('#bokning',t('Boka konsultation','Book consultation'),'is-small')}
    <details class="campaign-menu"><summary aria-label="${t('Sidmeny','Page menu')}">${icon('menu','xsmall')}</summary><nav aria-label="${t('På denna sida','On this page')}">${navLinks}</nav></details></div>
  </div></div></header>
  <header class="text-color-white is-section campaign-hero" data-vivaci-section="hero">
    <div class="padding-global"><div class="container-large"><div class="padding-section-large is-offset is-50vh"><div class="header50_component">
      ${tag(c.tagline)}${heading(c.heading,1,'h2')}
      <div class="campaign-hero-offer text-size-medium"><span>${esc(c.offerTitle)}</span>${c.price ? `<strong>${esc(c.price)}</strong>` : ''}</div>
      <div class="button-group">${button('#bokning',c.cta,'is-alternate')}</div>
    </div></div></div></div>
    <div class="header50_background-image-wrapper"><div class="image-overlay-layer"></div><img class="header50_background-image" src="${esc(c.heroImage)}" alt="" width="1600" height="900" fetchpriority="high"></div>
  </header>
  <main class="is-section section_layout364 campaign-page" id="content"><div class="padding-global"><div class="container-large"><div class="padding-section-medium"><div class="page-shell"><aside class="floating-section campaign-form-rail vivaci-contact-page" id="bokning" aria-label="${t('Boka konsultation','Book a consultation')}">${booking}</aside><div class="page-content">
  ${section('erbjudande',`<div class="margin-bottom margin-small">${heading(t('Det här ingår','What’s included'),2,'h4')}</div>${paragraphs(c.intro)}<ul class="is-vivaci-step-list campaign-included">${c.included.map(x => {
    const name = /konsultation|consultation/i.test(x) ? 'stethoscope' : /PRP/i.test(x) ? 'syringe' : /plan|uppföljning|follow-up/i.test(x) ? 'user' : 'check';
    return `<li class="layout65_item"><span class="layout65_item-icon-wrapper">${icon(name,'xsmall')}</span><span class="text-size-regular">${esc(x)}</span></li>`;
  }).join('')}</ul><div class="campaign-offer-terms">${terms}</div>`)}
  ${section('behandlingen',`<div class="margin-bottom margin-small">${heading(c.aboutTitle,2,'h5')}</div>${paragraphs(c.about)}${guide}${c.benefits.length ? `<div class="faq3_list">${c.benefits.map(b => disclosure(b.title,b.text)).join('')}</div>` : ''}`)}
  </div></div></div></div></div>
  <div class="campaign-story">
  ${section('konsultation',`<div class="campaign-split">${image(consultation.image,t('Konsultation om hår och hårbotten','Hair and scalp consultation'),false,true)}<div>${tag(t('KONSULTATIONEN','YOUR CONSULTATION'))}${heading(consultation.title,2,'h2')}${paragraphs(consultation.text)}<ol class="campaign-consultation-list">${consultation.points.map((x,i) => `<li><span class="text-size-small">${i+1}</span><p class="text-size-regular">${esc(x)}</p></li>`).join('')}</ol></div></div>`)}
  ${section('sa-fungerar-det',`${sectionHeading('',t('Från första besök till uppföljning','From your first visit to follow-up'))}<ol class="vivaci-trust__grid">${c.steps.map((item,i) => `<li class="layout59_item information-card campaign-step"><div class="campaign-step-top">${icon((['calendar-days','messages-square','clipboard-check'] as const)[i] || 'check','small')}<span class="text-size-small text-style-muted">${String(i+1).padStart(2,'0')}</span></div>${heading(item.title,3,'h5')}${paragraphs(item.text)}</li>`).join('')}</ol>`,true)}
  ${section('omdomen',reviewBody,true)}
  ${c.resultsImage ? section('resultat',`${sectionHeading(t('FÖRE & EFTER','BEFORE & AFTER'),t('Personliga resultat','Personal results'))}${paragraphs(c.resultsText)}${image(c.resultsImage,t('Före och efter behandling','Before and after treatment'))}`,true) : ''}
  ${section('kliniken',`<div class="campaign-split campaign-clinic">${image(clinic.image,'Vivaci Klinik',false,true)}<div>${tag('Vivaci Klinik')}${heading(clinic.title,2,'h2')}${paragraphs(clinic.text)}
    <div class="campaign-clinic-contact"><a class="campaign-map-link" href="https://www.google.com/maps/search/?api=1&amp;query=Vivaci%20Klinik%20Solna%20Torg%203"><img src="/images/hitta-oss-map.webp" width="88" height="76" loading="lazy" alt=""><span>Solna Torg 3, plan 2<br><span class="text-style-link">${t('Vägbeskrivning','Directions')}${icon('arrow-up-right')}</span></span></a>
    <address><a href="tel:+46850927508">08-509 275 08</a><a href="mailto:info@vivaci.se">info@vivaci.se</a></address></div>
    </div></div>`)}
  ${section('faq',`<div class="w-layout-grid faq3_content">${heading(t('Vanliga frågor','Frequently asked questions'),2,'h2')}<div class="faq3_list">${c.faqs.map(f => disclosure(f.question,f.answer)).join('')}</div></div>`,true)}
  ${renderCampaignCta(c,en)}
  </div></main><footer class="is-section bg-dark"><div class="padding-global"><div class="container-large"><div class="padding-section-medium"><div class="footer5_bottom-wrapper"><a href="${en ? '/en' : '/'}"><img src="/images/logo-vivaci-white.webp" width="124" height="47" alt="Vivaci Klinik"></a><p class="text-size-small">© ${new Date().getFullYear()} Vivaci Klinik · Solna Torg 3, plan 2</p><a class="footer5_legal-link" href="${en ? '/en' : ''}/integritetspolicy">${t('Integritetspolicy','Privacy policy')}</a></div></div></div></div></footer></body></html>`;
}
