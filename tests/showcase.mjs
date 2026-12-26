import {parseHTML} from 'linkedom';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const {document,window}=parseHTML(fs.readFileSync('Hotspot-v6-Preview.html','utf8'));
const q=s=>document.querySelector(s);
Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this._value??this.querySelector('option')?.value},set(v){this._value=String(v)}});
let tick=()=>{};
const ctx=vm.createContext({document,console,setInterval:f=>{tick=f;return 1},clearInterval:()=>{tick=()=>{}}});
vm.runInContext(q('script').textContent,ctx);
let titles=new Set(),ads=new Set();
for(let i=1;i<=20;i++){
 assert(q('.h'+i+'.orb.o-login'));assert(!q('form,input'));
 titles.add(q('[data-h=name]').textContent);ads.add(q('.o-notice').textContent);
 q('[data-hdo=plans]').click();assert.equal(document.querySelectorAll('.o-ticket').length,4);
 q('.o-shead button').click();assert(q('.o-overlay').hidden);
 q('[data-hdo=help]').click();assert.equal(document.querySelectorAll('.o-note').length,3);q('.o-shead button').click();
 q('[data-hdo=pay]').click();assert(q('.o-note').textContent.includes('لا يتم الدفع'));q('.o-shead button').click();
 q('[data-hdo=success]').click();assert(q('.o-success'));for(let n=0;n<30;n++)tick();
 assert.equal(document.querySelectorAll('.o-stats>div').length,7);
 q('[data-hdo=logout]').click();assert(q('.o-logout'));for(let n=0;n<30;n++)tick();assert(q('.o-login'));q('#next').click();
}
assert.equal(titles.size,20);assert.equal(ads.size,20);
for(const n of ['النور','العمدة','W7W7','الهدى','حمد','devx','غزة تجوال'])assert(titles.has('شبكة '+n));
console.log('20 networks, offers, support, payment preview, sign-in simulation, status, sign-out and redirects passed.')
