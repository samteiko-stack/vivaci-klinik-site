import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const script=readFileSync(new URL('../public/js/vivaci-treatment-card-title.js',import.meta.url),'utf8');
test('related titles exclude imported descriptions in Swedish and English and keep ampersands readable',()=>{
  const window:Record<string,any>={};
  vm.runInNewContext(script,{window});
  for(const [raw,title] of [
    ['Fina linjer & rynkor Här förklarar vi vad fina linjer är','Fina linjer & rynkor'],
    ['Rynkor Här förklarar vi vad rynkor är','Rynkor'],
    ['Fine lines &amp; wrinkles Here we explain what fine lines are','Fine lines & wrinkles'],
    ['Double chin Here, we explain what a double chin is','Double chin'],
    ['Otoplastik (öronkorrigering)','Otoplastik (öronkorrigering)'],
  ]) assert.equal(window.vivaciResolveTreatmentCardLabel({title:raw}),title);
  window.__vivaciNavCategories=[{items:[{href:'/har/laser-hair-removal',label:'Laserhårborttagning'}]}];
  assert.equal(window.vivaciResolveTreatmentCardLabel({href:'/behandlingar/laser-hair-removal',title:'har Laserhårborttagning Permanent reduktion av oönskat hår med Clarity II på Vivaci Klinik.'}),'Laserhårborttagning');
});
