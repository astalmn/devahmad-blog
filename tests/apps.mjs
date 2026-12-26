import {parseHTML} from 'linkedom';import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
for(const name of ['noor-quran','athkari']){
 const html=fs.readFileSync('site/apps/'+name+'/index.html','utf8');
 const {window,document}=parseHTML(html);
 const data={};
 const app={document,window,console,localStorage:{getItem:k=>data[k]||null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]},navigator:{onLine:false},Intl,location:{hash:''},scrollTo:()=>{},addEventListener:()=>{},setTimeout,clearTimeout,requestAnimationFrame:f=>f(),URL,TextEncoder,TextDecoder};
 window.scrollTo=()=>{};window.HTMLElement.prototype.scrollIntoView=()=>{};
 Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this._value??this.querySelector('option')?.value},set(v){this._value=String(v)}});
 const ctx=vm.createContext(app);
 for(const sc of document.querySelectorAll('script'))if(!sc.type||sc.type==='text/javascript')vm.runInContext(sc.textContent,ctx,{timeout:2000});
 await new Promise(r=>setTimeout(r,250));
 let q=s=>document.querySelector(s);
 if(name==='athkari'){q('[data-page="tasbih"]').click();q('#tap').click();assert.equal(q('#tasbihCount').textContent,'1');q('#minus').click();assert.equal(q('#tasbihCount').textContent,'0');assert.equal(q('#week').children.length,7);q('#continueDay').click();assert(q('#list article'));console.log(Object.keys(data));q('#theme').click();console.log('theme',document.body.className)}
 else{q('#audio').pause=()=>{};q('#resumeGoal').click();await new Promise(r=>setTimeout(r,100));assert(q('[data-action=read]'));q('[data-action=read]').click();assert.equal(q('#wirdBar').value,1);q('[data-action=read]').click();assert.equal(q('#wirdBar').value,0);q('#quiet').click();assert(q('#view-reader').classList.contains('quiet'));console.log('surahs',q('#homeSurahs').textContent.slice(0,110));q('#themeBtn').click();console.log(document.documentElement.dataset.theme);q('#quranSearch').value='الكوثر';q('#searchBtn').click();await new Promise(r=>setTimeout(r,500));console.log(q('#searchResults').textContent.slice(0,100))}
}
