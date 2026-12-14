import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';
import { renderSiteHtml } from '../lib/site-render.ts';
import { categoryListingHtml, categoryListingContent } from '../lib/category-listing.ts';
import { injectJsonBootstrap, injectSiteBootstrap } from '../lib/site-page.ts';
const publicRoot=fileURLToPath(new URL('../public/',import.meta.url));
const text=(file:string)=>readFile(path.join(publicRoot,file),'utf8');
const json=async(file:string)=>JSON.parse(await text('content/'+file));
async function render(file:string,pathname:string,locale:'sv'|'en'='sv',extra:Record<string,unknown>={}) {
  const catalog=await json(`i18n/${locale}.json`);
  return renderSiteHtml(injectSiteBootstrap(await text(file),{locale,catalog,replacements:[],content:{}}),{publicRoot,pathname,locale,catalog,...extra});
}
test('homepage HTML contains final images, people, copy, cards, footer and navigation before browser scripts',async()=>{
  const html=await render('index.html','/');
  const {document}=parseHTML(html);
  const copy=await json('homepage-copy.json');
  const people=await json('placeholders.json');
  const posts=await json('nyheter/index.json');
  assert.equal(document.querySelector('[data-vivaci-field="hero-title"]')?.textContent,copy.hero.title);
  const cards=document.querySelectorAll('#vivaci-home-team .team8_item');
  people.pools.team.forEach((id:string,index:number)=>{
    const person=people.items[id];
    assert.equal(cards[index].querySelector('img')?.getAttribute('src'),person.path);
    assert.ok(cards[index].textContent.includes(person.name||person.label));
    assert.equal(cards[index].querySelector('img')?.hasAttribute('srcset'),false);
  });
  assert.equal(document.querySelector('#vivaci-home-blog .heading-style-h5')?.textContent,posts.posts[0].title);
  assert.equal(document.querySelectorAll('#vivaci-home-problems .swiper-slide').length,10);
  assert.equal(document.querySelectorAll('#vivaci-home-featured-treatments .swiper-slide').length,10);
  assert.ok(document.querySelectorAll('#vivaci-treatment-finder .treatment-grid a').length>0);
  assert.ok(document.querySelector('.vivaci-nav-actions__cluster [data-vivaci-nav-search-open]'));
  assert.equal(document.querySelector('footer a[href="/fore-och-efter"]')?.textContent,'Före & Efter');
  assert.equal(document.documentElement.getAttribute('data-vivaci-rendered'),'1');
  const snapshot=JSON.parse(document.getElementById('vivaci-site-bootstrap')!.textContent);
  assert.equal(snapshot.content['/content/nyheter/index.json'].posts[0].title,posts.posts[0].title);
});
test('treatment HTML starts with canonical hero imagery and complete page content',async()=>{
  const data=await json('treatment-pages/behandlingar/hydrafacial.json');
  const catalog=await json('from-production/treatment-images.json');
  const html=await render('treatment-page.html','/behandlingar/hydrafacial','sv',{treatment:data});
  const {document}=parseHTML(html);
  assert.equal(document.querySelector('[data-vivaci-field="hero-title"]')?.textContent,data.sections.hero.title||data.title);
  assert.equal(document.querySelector('.header50_background-image')?.getAttribute('src'),catalog.byHref[data.path]);
  assert.equal(document.querySelector('.header50_background-image')?.hasAttribute('srcset'),false);
  assert.match(document.querySelector('[data-vivaci-section="experts"]')!.textContent,/Angelica Hagelberg/);
  assert.doesNotMatch(document.querySelector('[data-vivaci-section="experts"]')!.textContent,/Job title|Erik Johansson/);
  assert.ok(!document.documentElement.classList.contains('vivaci-content-pending'));
  const faq=document.querySelector('[data-vivaci-section="faq"] .faq3_list')!;
  assert.equal(faq.querySelectorAll('[data-w-id]').length,0);
  assert.doesNotMatch(html,/document\.querySelectorAll\("\.faq3_list"\)\.forEach/);
  assert.equal(faq.querySelectorAll('[aria-expanded="true"]').length,1);
  assert.equal(faq.querySelectorAll('.faq3_answer')[1].getAttribute('style')?.includes('height:0px'),true);
});
test('course HTML is populated before scripts and locale renders cannot share mutable state',async()=>{
  const sv=await json('utbildning/botox-grundkurs.json');
  const en=await json('locales/en/utbildning/botox-grundkurs.json');
  const template=await text('course-page.html');
  const pages=await Promise.all([['sv',sv],['en',en]].map(async([locale,data])=>renderSiteHtml(injectJsonBootstrap(template,'vivaci-course-data',data as Record<string,unknown>),{publicRoot,pathname:locale==='en'?'/en/utbildning/botox-grundkurs':'/utbildning/botox-grundkurs',locale:locale as 'sv'|'en'})));
  for(let i=0;i<pages.length;i++) {
    const {document}=parseHTML(pages[i]);
    assert.equal(document.querySelector('[data-vivaci-field="hero-title"]')?.textContent,[sv,en][i].hero.title);
    assert.equal(document.querySelector('[data-vivaci-hero-image]')?.getAttribute('src'),[sv,en][i].hero.image);
    assert.equal(document.documentElement.lang,i?'en':'sv');
  }
});
test('browser content renderers retain server-rendered DOM instead of fetching and replacing it',async()=>{
  const {document}=parseHTML(await render('index.html','/'));
  const before=document.toString();
  const context=vm.createContext({document,window:{},Promise,fetch:()=>{throw new Error('Unexpected content fetch');}});
  for(const name of ['vivaci-placeholders.js','homepage-copy.js','homepage-problems-slider.js','homepage-brands-marquee.js','vivaci-home-blog.js','vivaci-footer.js']) new vm.Script(await text('js/'+name)).runInContext(context);
  await Promise.resolve();
  assert.equal(document.toString(),before);
});

test('pages with before-and-after galleries render without browser timers',async()=>{
  const data=await json('treatment-pages/problem/acne.json');
  const html=await render('treatment-page.html','/problem/acne','sv',{treatment:data});
  assert.match(html,/data-vivaci-rendered="1"/);
});

test('homepage surgery carousel shares the concern layout and renders the real procedure links before paint',async()=>{
  for (const locale of ['sv','en'] as const) {
    const html=await render('index.html',locale==='en'?'/en':'/',locale);
    const {document}=parseHTML(html);
    const root=document.getElementById('vivaci-home-surgery')!;
    assert.ok(root.querySelector('.layout47_content'));
    assert.equal(root.querySelectorAll('.swiper-slide').length,7);
    assert.equal(root.querySelector('[data-vivaci-field="problems-heading"]')?.textContent,locale==='en'?'Plastic surgery':'Plastikkirurgi');
    const links=root.querySelectorAll('.layout527_card-hit');
    assert.equal(links.length,7);
    for (const link of links) assert.match(link.getAttribute('href')||'',locale==='en'?/^\/en\/plastikkirurgi\//:/^\/plastikkirurgi\//);
    assert.equal(root.querySelector('[data-vivaci-field="problems-cta"]')?.getAttribute('href'),locale==='en'?'/en/plastikkirurgi':'/plastikkirurgi');
  }
});
test('surgery overview reuses the all-treatment layout and limits cards and search to real surgical procedures',async()=>{
  for (const locale of ['sv','en'] as const) {
    const key='/content/behandlingar/listing.json';
    const data=await json((locale==='en'?'locales/en/':'')+'behandlingar/listing.json');
    const content=categoryListingContent(data);
    assert.equal(content.categories.length,1);
    assert.equal(content.categories[0].items.length,7);
    const html=await renderSiteHtml(categoryListingHtml(await text('behandlingar.html'),locale),{publicRoot,pathname:locale==='en'?'/en/plastikkirurgi':'/plastikkirurgi',locale,content:{[key]:content}});
    const {document}=parseHTML(html);
    assert.equal(document.querySelector('header h1')?.textContent,locale==='en'?'Plastic surgery':'Plastikkirurgi');
    assert.equal(document.querySelectorAll('.left-treatment-nav-container, .left-treatment-nav-link').length,0);
    assert.ok(document.querySelector('[data-finder-grid-only] .filters5_keyword-search'));
    assert.ok(document.querySelector('header .button.is-alternate'));
    const links=document.querySelectorAll('.treatment-grid a[href*="/plastikkirurgi/"]');
    assert.equal(links.length,7);
    assert.equal(document.querySelectorAll('.treatment-grid a[href*="/behandlingar/"]').length,0);
  }
});

test('search works without a category sidebar and keeps the rendered grid until input changes',async()=>{
  const content=categoryListingContent(await json('behandlingar/listing.json'));
  const html=await renderSiteHtml(categoryListingHtml(await text('behandlingar.html'),'sv'),{publicRoot,pathname:'/plastikkirurgi',locale:'sv',content:{'/content/behandlingar/listing.json':content}});
  const {document,window:dom}=parseHTML(html);
  const window={vivaciFetchJson:async()=>content,__vivaciFinderReady:Promise.resolve(),matchMedia:()=>({matches:true})};
  const context=vm.createContext({document,window,Promise,CustomEvent:dom.CustomEvent,console,setTimeout:(fn:()=>void)=>{fn();return 0;},clearTimeout:()=>{}});
  new vm.Script(await text('js/treatment-finder.js')).runInContext(context);
  await window.__vivaciFinderReady;
  assert.equal(document.querySelectorAll('.treatment-grid a[href*="/plastikkirurgi/"]').length,7);
  const input=document.querySelector('input[type="search"]') as HTMLInputElement;
  input.value='Fettsugning'; input.dispatchEvent(new dom.Event('input'));
  assert.deepEqual(Array.from(document.querySelectorAll('.treatment-grid a[href*="/plastikkirurgi/"]')).map(e=>e.getAttribute('href')),['/plastikkirurgi/liposuction']);
});

test('every treatment and concern page renders a related slider in both languages', async () => {
  const index = await json('treatment-pages/index.json');
  const groups = (await json('behandlingar/listing.json')).categories.concat((await json('from-production/nav.json')).categories);
  for (const locale of ['sv', 'en'] as const) {
    for (const source of index.paths as string[]) {
      const relative = source.replace(/^content\//, '');
      const data = await json((locale === 'en' ? 'locales/en/' : '') + relative);
      const {document} = parseHTML(await render('treatment-page.html', (locale === 'en' ? '/en' : '') + data.path, locale, {treatment:data}));
      const section = document.querySelector('[data-vivaci-section="related"]')!;
      assert.equal(section.hasAttribute('hidden'), false, locale + data.path);
      const cards = Array.from(section.querySelectorAll('.layout527_card-hit'));
      assert.ok(cards.length >= 2 && cards.length <= 8, locale + data.path + ': ' + cards.length);
      const paths = cards.map(card => card.getAttribute('href')!.replace(/^\/en(?=\/)/, ''));
      assert.equal(new Set(paths).size, paths.length, 'Duplicate related pages: ' + data.path);
      assert.ok(!paths.includes(data.path), 'Self link: ' + data.path);
      const category = groups.find((group:{items:{href:string}[]}) => group.items.some(item => item.href === data.path));
      assert.ok(category, 'Missing category: ' + data.path);
      assert.ok(paths.every(href => category.items.some((item:{href:string}) => item.href === href)), 'Unrelated category: ' + data.path);
      assert.equal(section.nextElementSibling?.getAttribute('data-vivaci-section'), 'bottomCta');
      for (const image of section.querySelectorAll('img')) assert.ok(image.getAttribute('src'), data.path);
    }
  }
});

test('related pages come only from the same category, ignoring old manual choices and respecting visibility', async () => {
  const data = await json('treatment-pages/behandlingar/so-check.json');
  data.sections.related = {enabled:true, items:[{title:'Unrelated surgery',href:'/plastikkirurgi/eyebrow-lift'}]};
  let document = parseHTML(await render('treatment-page.html',data.path,'sv',{treatment:data})).document;
  const cards = Array.from(document.querySelectorAll('[data-vivaci-section="related"] .layout527_card-hit'));
  assert.ok(cards.length >= 2);
  assert.ok(cards.every(card => card.getAttribute('href') !== '/plastikkirurgi/eyebrow-lift'));
  assert.ok(cards.some(card => card.getAttribute('href') === '/behandlingar/oligocheck'));
  data.sections.related.enabled = false;
  document = parseHTML(await render('treatment-page.html',data.path,'sv',{treatment:data})).document;
  assert.ok(document.querySelector('[data-vivaci-section="related"]')?.hasAttribute('hidden'));
});

test('all-concerns overview uses real concern documents and no redundant category picker',async()=>{
  const data={categories:[{label:'Problemområden',items:[{label:'Acne',href:'/problem/acne'},{label:'Rynkor',href:'/problem/wrinkles'}]}]};
  const html=await renderSiteHtml(categoryListingHtml(await text('behandlingar.html'),'sv','problem'),{publicRoot,pathname:'/problem',locale:'sv',content:{'/content/behandlingar/listing.json':data}});
  const {document}=parseHTML(html);assert.equal(document.querySelector('h1')?.textContent,'Problemområden');assert.equal(document.querySelectorAll('.treatment-grid a[href*="/problem/"]').length,2);assert.equal(document.querySelectorAll('.left-treatment-nav-link').length,0);
});
test('server HTML contains real navigation destinations and forms have a private POST endpoint',async()=>{
 const {document}=parseHTML(await render('index.html','/'));
 for(const link of document.querySelectorAll('.navbar12_dropdown-link:not([data-nav-hidden]),.navbar10_blog-item'))assert.notEqual(link.getAttribute('href'),'#');
 assert.equal(document.querySelector('footer form')?.getAttribute('action'),'/api/inquiries');assert.equal(document.querySelector('footer form')?.getAttribute('method'),'post');assert.ok(document.querySelector('script[src="/js/vivaci-public-forms.js"]'));
 assert.equal(document.querySelector('#vivaci-home-why a.button')?.getAttribute('href'),'/#vivaci-home-method');
});

test('webshop and product HTML contain real images and keyboard-accessible links before scripts run', async () => {
  for (const locale of ['sv', 'en'] as const) {
    const prefix = locale === 'en' ? '/en' : '';
    const listing = parseHTML(await render('produkter.html', prefix + '/produkter', locale)).document;
    assert.equal(listing.querySelectorAll('#vivaci-shop [data-product-handle]').length, 10);
    assert.equal(listing.querySelectorAll('#vivaci-shop [data-product-handle] img[src*="placeholder"]').length, 0);
    assert.equal(listing.querySelectorAll('#vivaci-shop .product4_image-wrapper[href]').length, 10);
    assert.equal(listing.querySelectorAll('#vivaci-shop .product4_title-wrapper[href]').length, 10);
    assert.equal(listing.querySelector('.footer2_form')?.getAttribute('action'), '/api/inquiries');
    const detail = parseHTML(await render('product-detail-page.html', prefix + '/produkter/boost-him-mens-multinutrient', locale)).document;
    assert.match(detail.querySelector('#vivaci-product h1')?.textContent || '', /Boost Him/);
    assert.doesNotMatch(detail.querySelector('.product-header1_image')?.getAttribute('src') || '', /placeholder/);
    assert.equal(detail.querySelectorAll('[data-vivaci-product-recommended] [data-product-handle]').length, 9);
    assert.equal(detail.querySelectorAll('[data-vivaci-product-hydrated], [data-vivaci-cart-bound], [data-vivaci-qty-bound]').length, 0);
  }
});

test('repeated treatment blocks retain their layout without duplicate IDs or repeated H1 headings',async()=>{
 for(const locale of ['sv','en'] as const){
  const data=await json((locale==='en'?'locales/en/':'')+'treatment-pages/behandlingar/botulinum-toxin.json');
  const {document}=parseHTML(await render('treatment-page.html','/behandlingar/botulinum-toxin',locale,{treatment:data}));
  const ids=Array.from(document.querySelectorAll('[id]')).map(element=>element.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(document.querySelectorAll('h1').length,1);
 }
});

test('article shares rebind after server rendering and copy the real page URL with visible feedback', async () => {
  for (const locale of ['sv','en'] as const) {
    const data = await json((locale === 'en' ? 'locales/en/' : '')+'nyheter/sommarkonsultationer-2026.json');
    const pathname = (locale === 'en' ? '/en' : '')+'/nyheter/sommarkonsultationer-2026';
    const html = await renderSiteHtml(injectJsonBootstrap(await text('blog-page.html'),'vivaci-blog-data',data),{publicRoot,pathname,locale,catalog:await json('i18n/'+locale+'.json')});
    const {document,window:dom} = parseHTML(html);
    assert.equal(document.querySelector("base")?.getAttribute("href"),"/");
    assert.equal(document.querySelector('[data-vivaci-field="excerpt"]')?.textContent,data.excerpt);
    assert.equal(document.querySelector('[data-vivaci-field="hero-image"]')?.getAttribute('src'),'/images/campaign-prp-consultation.webp');
    assert.equal(document.querySelectorAll('.blog-post3-header_share-wrapper').length,0);
    const copy = document.querySelector<HTMLButtonElement>('[data-vivaci-share="copy"]')!;
    assert.equal(copy.tagName,'BUTTON');
    assert.ok(copy.querySelector('svg'));
    const url = 'https://preview.vivaci.se'+pathname;
    const copied:string[] = [];
    let rejectClipboard = false, rejectFallback = false;
    Object.defineProperty(dom.HTMLTextAreaElement.prototype,'select',{configurable:true,value:()=>{}});
    Object.defineProperty(document,'execCommand',{value:(command:string)=>{assert.equal(command,'copy');if(rejectFallback)return false;copied.push((document.querySelector('textarea') as HTMLTextAreaElement).value);return true;}});
    const context = vm.createContext({document,window:{location:{pathname,href:url+'#article'}},navigator:{clipboard:{writeText:async(value:string)=>{if(rejectClipboard)throw new Error('Permission denied');copied.push(value);}}},WeakSet,console});
    new vm.Script(await text('js/blog-post-page.js')).runInContext(context);
    copy.dispatchEvent(new dom.Event('click'));
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(copied,[url]);
    assert.match(document.querySelector('[role="status"]')!.textContent,locale === 'en' ? /Link copied/ : /har kopierats/);
    for (const platform of ['linkedin','x','facebook']) {
      const link = document.querySelector<HTMLAnchorElement>('[data-vivaci-share="'+platform+'"]')!;
      assert.equal(new URL(link.getAttribute('href')!).searchParams.get(platform === 'facebook' ? 'u' : 'url'),url);
      assert.equal(link.getAttribute('target'),'_blank');
      assert.ok(link.querySelector('svg'));
    }
    rejectClipboard = true;
    copy.dispatchEvent(new dom.Event('click'));
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(copied,[url,url]);
    assert.equal(document.querySelectorAll('textarea').length,0);
    rejectFallback = true;
    copy.dispatchEvent(new dom.Event('click'));
    await new Promise(resolve=>setImmediate(resolve));
    assert.match(document.querySelector('[role="status"]')!.textContent,locale === 'en' ? /Could not copy/ : /Kunde inte kopiera/);
  }
});
