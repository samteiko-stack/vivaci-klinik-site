export type Campaign = {
  title: string; published: boolean; offerConfirmed: boolean; expiresAt: string;
  tagline: string; heading: string; intro: string; heroImage: string;
  offerTitle: string; price: string; offerTerms: string; included: string[];
  bookingServiceId?: number;
  bookingUrl: string; cta: string; aboutTitle: string; about: string;
  benefits: { title: string; text: string }[];
  steps: { title: string; text: string }[];
  resultsImage: string; resultsText: string;
  reviews: { name: string; text: string }[];
  faqs: { question: string; answer: string }[];
  consultation?: { title: string; text: string; image: string; points: string[] };
  clinic?: { title: string; text: string; image: string };
  areas?: { id?: string; title: string; text: string }[];
};

export const campaignConsultation = {
  title: "Berätta vad du har märkt.",
  text: "När började håret kännas tunnare? Har hårfästet förändrats? Under konsultationen tittar vi på din hårbotten och pratar om vad du kan förvänta dig av PRP. Du får ställa dina frågor innan du bestämmer dig för att gå vidare.",
  image: "/images/campaign-prp-consultation.webp",
  points: ["Vilka alternativ som kan passa ditt hår", "Vad behandlingen innebär och vilka resultat som är rimliga", "Vilka risker och begränsningar som finns", "En personlig plan för behandling och uppföljning"],
};
export const campaignClinic = {
  title: "Välkommen till Solna Torg 3.",
  text: "Du hittar Vivaci Klinik på plan 2 i Solna centrum. Här träffar du oss för konsultation, behandling och uppföljning. Har du frågor inför ditt besök är du välkommen att ringa oss.",
  image: "/images/campaign-vivaci-reception.webp",
};

export const prpCampaign: Campaign = {
  title: "PRP mot håravfall", published: false, offerConfirmed: false, expiresAt: "",
  tagline: "PRP FÖR HÅR · VIVACI KLINIK · SOLNA",
  heading: "PRP för hår",
  intro: "Har håret blivit tunnare eller hårfästet förändrats? På Vivaci börjar vi med en kostnadsfri konsultation. Vi tittar på din hårbotten, lyssnar på dina frågor och bedömer om PRP kan passa dig.",
  heroImage: "/images/campaign-prp-treatment.webp",
  offerTitle: "5 PRP-behandlingar för hår", price: "7 995 kr",
  offerTerms: "Gäller nya kunder. Ett erbjudande per person. Behandlingsplan och lämplighet fastställs vid konsultation.",
  included: ["Kostnadsfri konsultation", "Fem PRP-behandlingar för hår", "Individuell behandlingsplan och uppföljning"],
  bookingUrl: "https://www.bokadirekt.se/places/vivaci-klinik-51774", cta: "Boka kostnadsfri konsultation",
  aboutTitle: "Vad är PRP för hår?",
  about: "PRP använder plasma från ditt eget blod, som separeras genom centrifugering och injiceras i hårbotten. Målet är att stimulera hårsäckarna och förbättra förutsättningarna för hårväxt. Vid konsultationen bedömer vi om behandlingen passar dig och vilka resultat som är rimliga.",
  benefits: [
    { title: "Plasma från ditt eget blod", text: "PRP använder kroppens eget material. En liten mängd blod tas och plasman separeras innan behandlingen." },
    { title: "Fem behandlingar i kuren", text: "Kampanjpaketet innehåller fem PRP-behandlingar för hår. Vi går igenom intervall och uppföljning tillsammans." },
    { title: "Kostnadsfri konsultation", text: "Du får veta om behandlingen passar dig, vilka resultat som är rimliga och vilka risker som finns." },
  ],
  steps: [
    { title: "Välj din tid", text: "Gå vidare till Bokadirekt och välj en tid för din kostnadsfria konsultation." },
    { title: "Personlig konsultation", text: "Vi går igenom ditt håravfall, dina mål och om PRP är ett lämpligt alternativ för dig." },
    { title: "Din behandlingsplan", text: "Om behandlingen passar dig planerar vi din kur och uppföljning. Du får tydlig information om pris, upplägg och eftervård." },
  ],
  resultsImage: "", resultsText: "Resultat och tid till förbättring varierar mellan individer. Vid konsultationen bedömer vi vad du kan förvänta dig.",
  reviews: [
    { name: "Anahita", text: "Trevlig personal och professionellt bemötande under hela behandlingen! Väldigt fina lokaler också!" },
    { name: "Claudia", text: "Fantastiskt! Jättetrevlig personal, fint mottagande och jättebra behandling. Jag kommer gärna tillbaka!" },
    { name: "Alexandra", text: "Otroligt bra service! Man blir väldigt väl omhändertagen. De gjorde ett fantastiskt jobb och jag kommer absolut att komma tillbaka!" },
  ],
  areas: [
    { id: "hairline", title: "Hårfästet", text: "Har hårfästet förändrats? Vi går igenom dina förutsättningar och om PRP kan vara ett alternativ." },
    { id: "crown", title: "Hjässan", text: "Upplever du glesare hår på hjässan? Vi börjar med att bedöma ditt hår och dina önskemål." },
    { id: "diffuse", title: "Tunnare hår", text: "Känns håret tunnare över ett större område? En konsultation hjälper dig att förstå vilka alternativ som kan passa." },
  ],
  consultation: campaignConsultation,
  clinic: campaignClinic,
  faqs: [
    { question: "Passar PRP för mitt håravfall?", answer: "Det beror på orsaken till håravfallet och dina individuella förutsättningar. Vi börjar alltid med en konsultation för att bedöma om PRP är ett lämpligt alternativ." },
    { question: "Hur går behandlingen till?", answer: "Vi tar en liten mängd blod, separerar plasman i en centrifug och injicerar den i hårbotten. Du får information om varje steg vid konsultationen." },
    { question: "Hur många behandlingar behöver jag?", answer: "Antal behandlingar och intervall bestäms efter en individuell bedömning. Kampanjpaketet innehåller fem behandlingar; vi går igenom upplägget innan du bokar." },
    { question: "Gör behandlingen ont?", answer: "Injektionerna kan ge stickande obehag. Tillfällig ömhet, svullnad eller blåmärken kan förekomma. Vi går igenom risker och komfortåtgärder vid besöket." },
    { question: "När kan jag se resultat?", answer: "Hårets tillväxtcykel innebär att förändringar tar tid. Resultatet varierar, och vi följer upp din utveckling enligt din behandlingsplan." },
  ],
};

export function validCampaignUrl(value: string, image = false): boolean {
  if (value.startsWith("/") && !value.startsWith("//") && !/[\\\s]/.test(value)) return true;
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password && (!image || !!u.hostname); } catch { return false; }
}

export function validateCampaign(value: unknown, publishing = false): Campaign {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Ogiltig kampanj");
  const c = value as Campaign;
  for (const key of ["title", "expiresAt", "tagline", "heading", "intro", "heroImage", "offerTitle", "price", "offerTerms", "bookingUrl", "cta", "aboutTitle", "about", "resultsImage", "resultsText"] as const) {
    if (typeof c[key] !== "string" || c[key].length > 12000) throw new Error(`Ogiltigt fält: ${key}`);
  }
  if (c.bookingServiceId !== undefined && (!Number.isSafeInteger(c.bookingServiceId) || c.bookingServiceId <= 0)) throw new Error("Välj en giltig Bokadirekt-tjänst");
  if (!c.title.trim() || !c.heading.trim() || !c.cta.trim()) throw new Error("Titel, rubrik och knapptext behövs");
  if (typeof c.published !== "boolean" || typeof c.offerConfirmed !== "boolean") throw new Error("Ogiltig publiceringsstatus");
  if (!validCampaignUrl(c.bookingUrl) || !validCampaignUrl(c.heroImage, true) || (c.resultsImage && !validCampaignUrl(c.resultsImage, true))) throw new Error("Använd en lokal sökväg eller en säker HTTPS-adress");
  if (c.bookingUrl.startsWith("/admin") || c.bookingUrl.startsWith("/api")) throw new Error("Ogiltig bokningsadress");
  if (c.expiresAt && (!/^\d{4}-\d{2}-\d{2}$/.test(c.expiresAt) || !Number.isFinite(Date.parse(c.expiresAt)) || new Date(c.expiresAt).toISOString().slice(0,10) !== c.expiresAt)) throw new Error("Ogiltigt slutdatum");
  if (!Array.isArray(c.included) || c.included.length > 20 || c.included.some(x => typeof x !== "string" || x.length > 1000)) throw new Error("Ogiltigt erbjudandeinnehåll");
  for (const [key, a, b] of [["benefits", "title", "text"], ["steps", "title", "text"], ["reviews", "name", "text"], ["faqs", "question", "answer"]] as const) {
    const items = c[key];
    if (!Array.isArray(items) || items.length > 30 || items.some(item => !item || typeof item !== "object" || [a,b].some(k => typeof (item as unknown as Record<string, unknown>)[k] !== "string" || String((item as unknown as Record<string, unknown>)[k]).length > 12000))) throw new Error(`Ogiltig lista: ${key}`);
  }
  if (c.areas !== undefined && (!Array.isArray(c.areas) || c.areas.length > 12 || c.areas.some(x => !x || (x.id !== undefined && !['hairline','crown','diffuse'].includes(x.id)) || typeof x.title !== "string" || typeof x.text !== "string" || x.title.length > 200 || x.text.length > 2000))) throw new Error("Ogiltiga behandlingsområden");
  for (const key of ["consultation", "clinic"] as const) {
    const section = c[key];
    if (!section) continue;
    if (typeof section !== "object" || [section.title,section.text,section.image].some(x=>typeof x!=="string"||x.length>12000) || !validCampaignUrl(section.image,true)) throw new Error("Ogiltig klinik- eller konsultationssektion");
  }
  if(c.consultation && (!Array.isArray(c.consultation.points)||c.consultation.points.length>12||c.consultation.points.some(x=>typeof x!=="string"||x.length>1000))) throw new Error("Ogiltiga konsultationspunkter");
  if (publishing && c.published && !c.offerConfirmed) throw new Error("Bekräfta erbjudandets pris, villkor och innehåll före publicering");
  if (publishing && c.published && c.expiresAt && c.expiresAt < new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })) throw new Error("Kampanjens slutdatum har passerat");
  return structuredClone(c);
}
