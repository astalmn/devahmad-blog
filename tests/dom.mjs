import {parseHTML} from 'linkedom';
import fs from 'node:fs';import assert from 'node:assert/strict';
const read=f=>fs.readFileSync('site'+f,'utf8');
let store=new Map(), errors=[];
const init=url=>{
const {document,window}=parseHTML(read(url+'index.html'));
Object.assign(globalThis,{document,window,location:new URL('https://local.dev'+url),matchMedia:()=>({matches:true}),addEventListener:()=>{},scrollY:0,scrollTo:()=>{},innerHeight:890,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},fetch:async u=>({ok:true,json:()=>JSON.parse(read(u))})});
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this._value??this.querySelector('option')?.value},set(v){this._value=String(v)}});
Object.defineProperty(window.HTMLSelectElement.prototype,'selectedIndex',{configurable:true,set(v){this.value=this.querySelectorAll('option')[v].value}});
window.applyTheme=x=>document.documentElement.dataset.pref=x;
const q=s=>document.querySelector(s);
window.HTMLElement.prototype.showModal=function(){this.open=true};window.HTMLElement.prototype.close=function(){this.open=false};
const m=q('dialog');m.showModal=()=>m.open=true;m.close=()=>m.open=false;
return q
}
const wait=()=>new Promise(r=>setTimeout(r,35));
let count=0;
for(let path of JSON.parse(read('/data/search.json')).map(r=>r.url).filter(u=>u.startsWith('/'))){
try{
const q=init(path);
await import('../site/assets/js/app.js?'+count++);await wait();
if(document.body.dataset.tool){assert(q('#run'),path);assert(!q('[data-error]'),q('#output')?.textContent);console.log(path,q('#output')?.textContent?.slice(0,35));}
if(path==='/'){
 q('#menu').click();assert(q('#nav.open'));
 q('[data-open=find]').click();await wait();assert(q('.results a'));
 q('#panel input').value='QR';q('#panel input').oninput();assert.equal(q('.results a').href,'/tools/qr/');
 q('[data-open=ask]').click();await wait();q('#panel .actions button').click();assert(q('#messages a'));
 assert.equal(q('[data-open=terminal]'),null);
 assert.equal(document.querySelectorAll('[data-open=ask]').length,2);
 assert.equal(q('.hello img').getAttribute('src'),'/assets/ahmad.webp');
 assert.equal(q('.bio img').getAttribute('src'),'/assets/ahmad.webp');
}
if(q('#studio')){
 assert.equal(document.querySelectorAll('.hsTile').length,20,path);
 assert(!q('#studio').textContent.includes('تعذّر تحميل المعرض'),path);
 assert(q('.hg-link').getAttribute('href').endsWith('/hotspot/setup/'));
 if(q('#studio').dataset.design){assert(q('.hsWindow').open,path);assert(q('#hs-guide').getAttribute('href').endsWith('/hotspot/setup/?theme='+q('#studio').dataset.design))}
}
if(path==='/hotspot/'){
 q('#hs-start').click();assert(q('.hsWindow').open);
 const edit=(k,v)=>{const e=q('#hs-'+k);e.value=v;(e.oninput||e.onchange)()};
 const canvas=Object.getPrototypeOf(document.createElement('canvas'));
 const create=canvas.getContext,oldImage=globalThis.Image;
 globalThis.Image=class{width=4;height=2;async decode(){}};
 const pixels=[255,255,255,255,255,255,255,255,0,0,0,0,250,100,5,255,250,100,5,255,250,100,5,255,20,50,130,255,20,50,130,255];
 canvas.getContext=()=>({drawImage(){},getImageData(){return {data:new Uint8ClampedArray(pixels)}}});canvas.toDataURL=()=>'data:image/png;base64,YQ==';
 const upload=()=>q('#hs-logo').onchange({target:{files:[new Blob(['a'],{type:'image/png'})]}});
 await upload();assert.equal(q('#hs-a').value,'#fa6405');assert.equal(q('#hs-b').value,'#143282');
 assert(q('.hsView .o-emblem img'));q('#hs-original').click();assert.notEqual(q('#hs-a').value,'#fa6405');
 q('#hs-palette').click();assert.equal(q('#hs-a').value,'#fa6405');
 pixels.splice(24);await upload();assert(q('#hs-feedback').textContent.includes('اقترحنا'));
 assert.notEqual(q('#hs-a').value,q('#hs-b').value);canvas.getContext=create;globalThis.Image=oldImage;
 edit('name','شبكة <Test>');edit('a','#113377');assert.equal(q('#hs-a0').value,'17');edit('a0','255');assert.equal(q('#hs-a').value,'#ff3377');edit('a','#113377');edit('one',4);q('#hs-compare').click();
 assert.equal(document.querySelectorAll('.hsView .pt').length,2);
 for(const p of document.querySelectorAll('.hsView .pt')){
  assert.equal(p.querySelector('[data-h=name]').textContent,'شبكة <Test>');
  assert.equal(p.style.getPropertyValue('--one'),'#113377');assert(!p.querySelector('input,form'))
 }
 for(const n of ['plans','help','shops','success','status','logout','error','login'])edit('state',n);
 q('#hs-order').click();const link=decodeURIComponent(q('#hs-send').getAttribute('href'));
 assert(!link.includes('base64'));assert(link.includes('HS-005')&&link.includes('#113377')&&link.includes('شبكة <Test>')&&link.startsWith('https://wa.me/'));
 q('#hs-cancel').click();q('#hs-reset').click();q('#hs-close').click();q('#hs-custom').click();assert(q('.hsOrder').open);
}
if(path==='/contact/'){
 const f=q('#request'),fields=[...f.querySelectorAll('input,select,textarea')];Object.defineProperty(f,'elements',{value:fields});
 for(const c of fields)if(c.tagName==='SELECT')Object.defineProperty(c,'selectedOptions',{value:[c.querySelector('option')]});else c.value='demo';
 await f.onsubmit({preventDefault(){}});assert(q('#panel a').href.startsWith('https://wa.me/'));assert(q('#panel .result').textContent.includes('demo'));
}
if(path==='/blog/'){q('#filter').value='TypeScript';q('#filter').oninput();assert(q('.post:not([hidden])'))}
if(path==='/projects/'){q('[data-filter=android]').click();assert.equal(document.querySelectorAll('.pr:not([hidden])').length,2);q('[data-filter=ai]').click();assert.equal(document.querySelectorAll('.pr:not([hidden])').length,1)}
if(path==='/projects/athkari/'){q('.thumb').click();assert(q('dialog img'))}
if(path==='/blog/ai-coding-agents-2026/'){q('#save').click();assert.equal(q('#save').getAttribute('aria-pressed'),'true');assert(q('#toc a'));q('#bigger').click();assert.equal(store.get('da:font'),'19')}
}catch(e){console.log(path,e.stack.slice(0,330));errors.push(path)}}
console.log(count,'tested',errors);assert.equal(errors.length,0)
