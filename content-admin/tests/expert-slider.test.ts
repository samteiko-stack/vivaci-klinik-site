import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const script=readFileSync(new URL('../public/js/vivaci-swiper-tuesday.js',import.meta.url),'utf8');
function options(columns:number,reduced=false) {
  const controls={classList:{contains:()=>true},parentElement:{},innerHTML:'',hidden:false,querySelector:()=>({})};
  const element={dataset:{},nextElementSibling:controls,classList:{contains:(name:string)=>name==='is-vivaci-experts',add:()=>{}},style:{setProperty:()=>{}},getAttribute:(key:string)=>key==='data-expert-slides'?String(columns):'',closest:()=>null,querySelectorAll:()=>[1,2,3,4]};
  let captured:Record<string,any>={};
  const window:Record<string,any>={addEventListener:()=>{},matchMedia:()=>({matches:reduced})};
  vm.runInNewContext(script,{window,document:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Swiper:function(_element:unknown,settings:Record<string,any>){captured=settings;return {destroyed:false,slides:[],update:()=>{}};}});
  window.vivaciInitSwiperTuesdayEl(element);
  return {captured,controls};
}
test('expert sliders show four homepage portraits and three treatment portraits without carousel effects',()=>{
  for(const columns of [4,3]) {
    const {captured,controls}=options(columns);
    assert.equal(captured.breakpoints[992].slidesPerView,columns);
    assert.equal(captured.breakpoints[768].slidesPerView,2);
    assert.equal(captured.slidesPerView,1.15);
    assert.equal(captured.autoplay,false);
    assert.equal(captured.loop,false);
    assert.equal(captured.speed,200);
    assert.equal(captured.keyboard.onlyInViewport,true);
    captured.on.lock();assert.equal(controls.hidden,true);
    captured.on.unlock();assert.equal(controls.hidden,false);
  }
  assert.equal(options(4,true).captured.speed,0);
});
test('expert slider templates preserve all four portraits and their alternating positions',()=>{
  for(const [file,columns] of [['index.html',4],['treatment-page.html',3]] as const) {
    const html=readFileSync(new URL(`../public/${file}`,import.meta.url),'utf8');
    assert.match(html,new RegExp(`is-vivaci-experts" data-expert-slides="${columns}"`));
    assert.equal((html.match(/class="team8_item is-down swiper-slide"/g)||[]).length,2);
    assert.equal((html.match(/class="team8_item swiper-slide"/g)||[]).length,2);
  }
});

test('the mirrored surgery carousel anchors its stack on the right and preserves readable card text',()=>{
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html.slice(html.indexOf('id="vivaci-home-surgery"'),html.indexOf('</section>',html.indexOf('id="vivaci-home-surgery"'))),/class="swiper-tuesday swiper" dir="rtl"/);
  const controls={classList:{contains:()=>true},parentElement:{},innerHTML:'',querySelector:()=>({})};
  const element={dataset:{},nextElementSibling:controls,classList:{contains:()=>false,add:()=>{}},style:{setProperty:()=>{}},getAttribute:(key:string)=>key==='dir'?'rtl':'',closest:()=>null,querySelectorAll:()=>[1,2,3,4]};
  let captured:Record<string,any>={};
  const window:Record<string,any>={addEventListener:()=>{},matchMedia:()=>({matches:false})};
  vm.runInNewContext(script,{window,document:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Swiper:function(_element:unknown,settings:Record<string,any>){captured=settings;return {destroyed:false};}});
  window.vivaciInitSwiperTuesdayEl(element);
  const card={style:{}};
  const slide={firstElementChild:card,swiperSlideSize:320,swiperSlideOffset:580,style:{}};
  captured.on.setTranslate({translate:160,rtlTranslate:true,width:900,params:{spaceBetween:0},slides:[slide]});
  assert.match((card.style as Record<string,string>).transform,/translate3d\(-160px/);
  assert.equal((card.style as Record<string,string>).opacity,'0.5');
});

test('arrows and horizontal gestures settle one card at a time without autoplay or looping',()=>{
 const {captured}=options(3);
 assert.equal(captured.slidesPerGroup,1);assert.equal(captured.slidesPerGroupAuto,false);assert.equal(captured.simulateTouch,true);assert.equal(captured.allowTouchMove,true);assert.equal(captured.longSwipes,false);assert.equal(captured.shortSwipes,false);assert.equal(captured.autoplay,false);assert.equal(captured.loop,false);
 const targets:number[]=[];
 const sw={activeIndex:2,slides:Array(8),swipeDirection:'next',slideTo:(index:number)=>targets.push(index)};
 captured.on.touchStart(sw,{clientX:700});captured.on.sliderFirstMove(sw);captured.on.touchEnd(sw,{clientX:10});assert.deepEqual(targets,[3]);
 sw.activeIndex=3;sw.swipeDirection='prev';captured.on.touchStart(sw,{clientX:10});captured.on.sliderFirstMove(sw);captured.on.touchEnd(sw,{clientX:700});assert.deepEqual(targets,[3,2]);
 captured.on.touchStart(sw,{clientX:10});captured.on.touchEnd(sw,{clientX:10});assert.equal(targets.length,2);
});
