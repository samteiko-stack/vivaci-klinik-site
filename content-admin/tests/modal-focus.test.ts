import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';

test('modal keyboard focus wraps, isolates the background and restores the trigger without unlocking hidden UI',()=>{
 const {document,window:dom}=parseHTML('<html><body><main><button id="trigger">Open</button></main><div id="closed" inert></div><div id="modal"><div role="dialog"><button id="first">Close</button><input id="last"></div></div></body></html>');
 let active=document.getElementById('trigger')!;
 Object.defineProperty(document,'activeElement',{get:()=>active});
 for(const element of document.querySelectorAll<HTMLElement>('button,input')){
   element.focus=()=>{active=element;};element.getClientRects=()=>[{}] as unknown as DOMRectList;
 }
 const window:Record<string,any>={};
 vm.runInNewContext(readFileSync(new URL('../public/js/vivaci-motion.js',import.meta.url),'utf8'),{window});
 const release=window.VivaciMotion.focusDialog(document.querySelector('[role="dialog"]'));
 assert.equal(document.querySelector('main')!.hasAttribute('inert'),true);
 function tab(shiftKey=false){const event=new dom.Event('keydown',{cancelable:true});Object.assign(event,{key:'Tab',shiftKey});document.dispatchEvent(event);return event;}
 active=document.getElementById('last')!;assert.equal(tab().defaultPrevented,true);assert.equal(active.id,'first');
 assert.equal(tab(true).defaultPrevented,true);assert.equal(active.id,'last');
 release();assert.equal(document.querySelector('main')!.hasAttribute('inert'),false);assert.equal(document.getElementById('closed')!.hasAttribute('inert'),true);assert.equal(active.id,'trigger');
});
