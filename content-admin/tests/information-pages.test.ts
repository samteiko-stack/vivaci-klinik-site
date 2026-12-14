import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { informationPageIds, informationSectionIds, renderInformationPage, displayableResults, collectTreatmentResults, type GalleryTreatment, type InformationPage, type InformationPageId, type InformationSources } from '../lib/information-pages.ts';
const load = (name:string) => JSON.parse(readFileSync(new URL(`../public/content/${name}`,import.meta.url),'utf8'));
const shell = '<html lang="sv"><head><base href="/"><title>Om oss</title><meta name="description" content="old"></head><body><nav>Navigation</nav><main class="main-wrapper">Old page<header class="shared-cta"><div class="header6_content">Existing CTA</div></header></main><footer>Footer</footer></body></html>';
function sources(english=false): InformationSources {
  const prefix=english?'locales/en/':'';
  return {faq:load(prefix+'from-production/home-faq.json'),reviews:load(prefix+'patient-reviews.json'),gallery:load(prefix+'from-production/before-after-gallery.json')};
}

test('all four pages render their own Swedish and English content inside the shared shell', () => {
  for (const english of [false,true]) {
    const pages = load((english?'locales/en/':'')+'site-pages.json') as Record<InformationPageId,InformationPage>;
    for (const id of informationPageIds) {
      const html = renderInformationPage(shell,id,pages[id],sources(english),english);
      assert.ok(html.includes('Navigation'));
      assert.ok(html.includes(`<base href="${english?'/en':''}/${id}">`));
      assert.equal((html.match(/<base\b/g)||[]).length,1);
      const sectionId = informationSectionIds[english?'en':'sv'][id];
      const sectionHref = `${english?'/en':''}/${id}#${sectionId}`;
      assert.ok(html.includes(`id="${sectionId}"`));
      assert.ok(!html.includes('id="information-content"'));
      assert.equal(html.includes(`href="${sectionHref}"`), id!=='fore-och-efter');
      if (id!=='fore-och-efter') assert.equal(new URL(sectionHref,'https://vivaci.se/').pathname,`${english?'/en':''}/${id}`);
      if (id==='faq') assert.ok(html.includes(`href="${english?'/en':''}/faq#${english?'booking-and-visits':'bokning-och-besok'}"`));
      assert.ok(html.includes('<footer>Footer</footer>'));
      assert.ok(html.includes(`data-information-page="${id}"`));
      assert.equal((html.match(/<h1\b/g)||[]).length,1);
      assert.ok(!html.includes('Old page'));
      assert.equal(html.includes('Existing CTA'),id!=='fore-och-efter');
      assert.ok(!html.includes('information-contact'));
      if (id==='recensioner') assert.ok(!html.includes(sources(english).reviews.sourceUrl));
      if (id!=='fore-och-efter') assert.ok(html.includes(english?'href="/en/kontakt"':'href="/kontakt"'));
      assert.ok(!html.includes('/images/photoshoot/frame-'));
    }
  }
});
test('result galleries exclude the known stock placeholders and unsafe image URLs', () => {
  const genuine={title:'Patient example',beforeImage:'/images/patient-before.jpg',afterImage:'/images/patient-after.jpg'};
  assert.deepEqual(displayableResults([
    genuine,
    {...genuine,beforeImage:'/images/photoshoot/frame-01.jpg'},
    {...genuine,afterImage:'/assets/seed/before-after/after-01.jpg'},
    {...genuine,beforeImage:'javascript:alert(1)'},
    {...genuine,afterImage:genuine.beforeImage},
  ]),[genuine]);
});
test('page content is escaped and only real supplied review quotes are displayed', () => {
  const page=load('site-pages.json').recensioner;
  const content=sources();
  content.reviews.items=[{name:'<script>name</script>',text:'<img src=x onerror=alert(1)>'}];
  const html=renderInformationPage(shell,'recensioner',{...page,title:'<script>title</script>'},content);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>title'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('Anahita'));
});
test('footer destinations and the home FAQ CTA lead to the dedicated pages', () => {
  for (const english of [false,true]) {
    const prefix=english?'locales/en/':'';
    const path=english?'/en/':'/';
    const footer=load(prefix+'from-production/footer.json');
    const links=footer.linkColumns[0].links.map((link:{href:string})=>link.href);
    for (const id of informationPageIds) assert.ok(links.includes(path+id));
    assert.equal(load(prefix+'from-production/home-faq.json').cta.href,path+'faq');
  }
});

test('results come from enabled treatment galleries and filter by treatment identity', () => {
  const pair={title:'Patient example',beforeImage:'/images/patient-before.jpg',afterImage:'/images/patient-after.jpg'};
  const treatments:GalleryTreatment[]=[
    {category:'behandlingar',slug:'hydrafacial',title:'HydraFacial',sections:{beforeAfterGallery:{enabled:true,items:[pair]}}},
    {category:'behandlingar',slug:'dermapen-4',title:'Dermapen 4',sections:{beforeAfterGallery:{enabled:true,items:[{...pair,beforeImage:'/images/dermapen-before.jpg'}]}}},
    {category:'behandlingar',slug:'hidden',title:'Hidden',sections:{beforeAfterGallery:{enabled:false,items:[pair]}}},
  ];
  assert.equal(collectTreatmentResults(treatments).length,2);
  const page=load('site-pages.json')['fore-och-efter'];
  const data={...sources(),treatments};
  const html=renderInformationPage(shell,'fore-och-efter',page,data,false,'behandlingar/hydrafacial');
  assert.ok(html.includes('data-result-treatment="behandlingar/hydrafacial"'));
  assert.ok(html.includes('data-result-treatment="behandlingar/dermapen-4" hidden'));
  assert.ok(html.includes('1 resultat'));
  assert.ok(!html.includes('information-hero'));
  assert.ok(!html.includes('information-card-grid'));
  assert.ok(!html.includes('information-contact'));
  assert.ok(!html.includes('Läs mer'));
  assert.ok(!html.includes('data-result-filter="behandlingar/hidden" aria-pressed="true"'));
  const english=renderInformationPage(shell,'fore-och-efter',page,data,true,'invalid');
  assert.ok(english.includes('2 results'));
  assert.ok(english.includes('All treatments'));
});

test('native page anchors bypass the export scroll handler without intercepting other links', () => {
  let click: ((event:unknown)=>void) | undefined;
  const page={addEventListener:(_name:string,handler:typeof click)=>{click=handler;}};
  const document={querySelectorAll:()=>[],querySelector:(selector:string)=>selector==='.information-page'?page:null,getElementById:(id:string)=>id==='questions-and-answers'?{}:null};
  const location=new URL('https://vivaci.se/faq');
  vm.runInNewContext(readFileSync(new URL('../public/js/vivaci-information.js',import.meta.url),'utf8'),{document,location,URL,addEventListener:()=>{}});
  for (const [href,expected] of [['https://vivaci.se/faq#questions-and-answers',true],['https://vivaci.se/kontakt',false],['https://vivaci.se/faq#missing',false],['https://other.example/faq#questions-and-answers',false]] as const) {
    let stopped=false;
    click!({target:{closest:()=>({href})},stopPropagation:()=>{stopped=true;}});
    assert.equal(stopped,expected,href);
  }
});

test('legacy section bookmarks resolve to descriptive names and respect reduced motion', () => {
  for (const reduced of [false,true]) {
    let destination='';
    let behavior='';
    const target={id:'questions-and-answers',dataset:{sectionAlias:'information-content'},scrollIntoView:(options:{behavior:string})=>{behavior=options.behavior;}};
    const page={addEventListener:()=>{}};
    const document={querySelectorAll:(selector:string)=>selector==='[data-section-alias]'?[target]:[],querySelector:(selector:string)=>selector==='.information-page'?page:null};
    const location=new URL('https://vivaci.se/en/faq#information-content');
    const history={state:null,replaceState:(_state:unknown,_title:string,address:string)=>{destination=address;}};
    vm.runInNewContext(readFileSync(new URL('../public/js/vivaci-information.js',import.meta.url),'utf8'),{document,location,history,URL,matchMedia:()=>({matches:reduced}),addEventListener:()=>{}});
    assert.equal(destination,'/en/faq#questions-and-answers');
    assert.equal(behavior,reduced?'auto':'smooth');
  }
});
