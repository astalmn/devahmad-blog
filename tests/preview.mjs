import {parseHTML} from 'linkedom';
import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
const page=fs.readFileSync('DevAhmad-Preview.html','utf8');
const wrapper=page.split('<script>\n')[1].split('</script></html>')[0];
const {document}=parseHTML(page);const frame=document.getElementById('site'),size=document.getElementById('width'),stage=document.getElementById('stage');
Object.defineProperties(stage,{clientWidth:{value:1320},clientHeight:{value:900}});
const ctx=vm.createContext({document,console,URL,addEventListener:()=>{}});
vm.runInContext(wrapper,ctx);
for(const width of [320,375,390,430,768,1024,1440,1920]){
 Object.defineProperty(size,'value',{value:String(width),configurable:true});size.onchange();
 assert.equal(frame.style.width,width+'px');
 console.log(frame.style.width,frame.style.height,frame.style.transform)
}
for(let path of ['/','/hotspot/','/track/','/stats/','/reviews/','/manage/','/hotspot/setup/?theme=cyber','/en/hotspot/setup/','/en/hotspot/orbit/','/en/','/projects/athkari/','/projects/logic-design/','/projects/smart-circuit/','/en/projects/smart-circuit/','/tools/json/','/tools/qr/','/tools/play/','/projects/zaka-plus/','/apps/ask-devahmad/','/contact/','/blog/developer-skills-ai-era/','/apps/athkari/','/apps/noor-quran/']){
 ctx.navigate(path);
 let doc=parseHTML(frame.srcdoc).document;
 console.log(path,doc.title,doc.querySelectorAll('script').length);
 if(path.startsWith('/apps/')&&!path.includes('ask-devahmad'))continue;
 assert.ok(doc.querySelector('style').textContent.includes('data:font/woff2'));
 assert.ok(![...doc.querySelectorAll('img')].some(im=>im.src.startsWith('/')));
 const sandbox={document:doc,parent:ctx,console,setInterval,clearInterval,localStorage:{getItem:()=>null,setItem(){}},window:{addEventListener(){}},navigator:{},matchMedia:()=>({matches:true}),addEventListener:()=>{},setTimeout,clearTimeout,scrollY:0,innerHeight:850,location:{protocol:'file:',search:''},URLSearchParams,TextEncoder,TextDecoder,URL,btoa,atob};
 doc.defaultView.HTMLElement.prototype.showModal=function(){this.open=true};doc.defaultView.HTMLElement.prototype.scrollIntoView=()=>{};sandbox.Option=function(text,value){const el=doc.createElement('option');el.textContent=text;el.value=value;return el};Object.defineProperty(doc.defaultView.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this._value??this.querySelector('option')?.value},set(v){this._value=v}});const c=vm.createContext(sandbox);
 for(const sc of doc.querySelectorAll('script'))if(!sc.type||sc.type==='text/javascript')vm.runInContext(sc.textContent,c);
 await new Promise(r=>setTimeout(r,30));if(path.startsWith('/tools/'))assert.ok(doc.querySelector('#run'))
 const q=s=>doc.querySelector(s),ev={preventDefault(){}};
 if(path.includes('hotspot/setup/')){
   assert.equal(doc.querySelectorAll('.hg-steps section').length,5);
   assert.equal(doc.querySelectorAll('.hg-steps figure').length,3);
   assert.equal(q('[data-archive]').textContent,path.includes('cyber')?'HS-007-Cyber.zip':'HS-001-Orbit.zip');
   q('#hg-theme').value='solar';q('#hg-theme').onchange();
   assert.equal(q('[data-archive]').textContent,'HS-020-Solar.zip');
   assert([...doc.querySelectorAll('[data-dir]')].every(n=>n.textContent==='hs020'));
   assert(q('#hg-back').getAttribute('href').endsWith('/hotspot/solar/'));
 }
 if(path==='/track/'){q('.biz input').value='DEMO-0001';await q('.biz form').onsubmit(ev);assert.match(q('.biz').textContent,/تم الاستلام/)}
 if(path==='/manage/'){assert.match(q('.biz').textContent,/DEMO-0001/)}
 if(path==='/stats/'){assert.match(q('.biz').textContent,/HS-001/)}
 if(path==='/reviews/'){assert.match(q('.biz').textContent,/XOR/)}
 if(q('#studio')){
  assert.equal(doc.querySelectorAll('.hsTile').length,20);
  if(path==='/hotspot/'){q('#hs-start').click();q('#hs-name').value='تجربة';q('#hs-name').oninput();q('#hs-order').click();q('#hs-client').value='demo';q('#hs-contact').value='111';q('#hs-orderForm').reportValidity=()=>true;await q('.bizTicket button').onclick();assert.equal(q('.bizTicket code').textContent,'DEMO-0001')}
  assert(q('.hsWindow').open);assert.equal(q('.hsView [data-h=name]').textContent,'تجربة')
 }
 if(path==='/'||path==='/en/'){
  for(const img of doc.querySelectorAll('.hello img,.bio img')){
   assert.deepEqual(Buffer.from(img.src.split(',')[1],'base64'),fs.readFileSync('public/assets/ahmad.webp'));
  }
  assert(q('[data-open=ask]'));assert(!q('[data-open=terminal]'));
 }
 if(q('[data-trial]')){
  const key=q('[data-trial]').dataset.trial;
  const download=q('a[download]').getAttribute('href');
  assert(download.startsWith('data:application/vnd.android.package-archive;base64,'));
  assert.deepEqual(Buffer.from(download.split(',')[1],'base64'),fs.readFileSync('public/downloads/'+key+'.apk'));
  const modal=q('dialog');modal.showModal=()=>modal.open=true;modal.close=()=>{modal.open=false;modal.dispatchEvent(new doc.defaultView.Event('close'))};
  await q('[data-trial]').onclick();
  const f=q('.labWindow iframe');
  assert(f.srcdoc.includes('trialMemory'));assert(f.srcdoc.includes("connect-src 'none'"));assert(!f.srcdoc.includes('mobile.css'));
  assert(!f.getAttribute('sandbox').includes('same-origin'));
  for(const m of f.srcdoc.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)) new vm.Script(m[1]);
  modal.close();assert(!q('#panel iframe'));
  if(key==='smart-circuit'){
   assert(doc.querySelectorAll('.shot').length>=7);q('.shot').click();const first=q('.shotWindow img').src;
   assert(first.startsWith('data:image/webp;'));
   q('.shotSteps button:last-child').click();assert.notEqual(first,q('.shotWindow img').src);
   q('.shotSteps button:first-child').click();assert.equal(first,q('.shotWindow img').src);
   modal.close();
  }
  console.log(key,'APK, trial, inline scripts and gallery OK');
 }
 if(path.includes('ask-devahmad')){
  assert.equal(q('nav').children.length,3);
  q('nav').lastChild.click();q('textarea').value='واحد اثنان ثلاثة';await q('form').onsubmit(ev);
  assert.match(q('article.model').textContent,/الكلمات · 3/);
  assert.match(q('article.model').textContent,/الحروف · 16/);
  q('#remember').click();assert.equal(q('#saved').children.length,1);q('#lang').click();q('#new').click();assert.equal(doc.documentElement.lang,'en');
  assert.equal(q('#messages').children.length,0);
  q('#engine').value='gemini';q('#engine').onchange();assert.equal(q('nav').children.length,6);
  assert(q('#send').disabled);q('textarea').value='example';await q('form').onsubmit(ev);
  assert.equal(q('#messages').children.length,0)
 }
 if(path==='/projects/zaka-plus/'){
  assert.match(q('iframe.phone').srcdoc,/Ask DevAhmad AI/);assert.ok(q('.gallery img').src.includes('image/svg'))
 }
 if(path.startsWith('/blog/')){
  assert(q('#comments form'));assert(!q('.give-heart'));
  const form=q('#comments form');q('#comments input').value='Sarah';q('#comments textarea').value='تعليق تجريبي';
  await form.onsubmit(ev);
  assert(q('.comment'));assert(!q('.give-heart'));await q('.reactions button').onclick();
  assert.match(q('.reactions button').textContent,/1/);
  q('.reactions button:nth-child(2)').click();assert(q('.replying').textContent.includes('ردّ على تعليق Sarah'));q('#comments textarea').value='ردّ تجريبي';await form.onsubmit(ev);
  assert(q('.comment .children .comment'));const quote=q('.children .reply-target');
  assert(quote.textContent.includes('ردّ على تعليق Sarah'));assert(quote.textContent.includes('تعليق تجريبي'));quote.click();
  q('.children .reply-action').click();q('#comments input').value='نور';q('#comments textarea').value='رد على رد';await form.onsubmit(ev);
  assert(q('.nested .reply-target').textContent.includes('ردّ تجريبي'));
  q('.refresh-comments').click();assert.equal(doc.querySelectorAll('.children .reply-target').length,2);
  q('#comments>button').click();await q('.give-heart').onclick();assert(q('.heartmark'));
  q('#comments>button').click();assert(!q('.give-heart'));assert(q('.heartmark'));
  q('#comments>button').click();await q('.give-heart').onclick();assert(!q('.heartmark'))
 }
 if(path==='/tools/qr/'||path==='/tools/play/'){
  const downloads=[];
  sandbox.Blob=Blob;sandbox.setTimeout=fn=>fn();
  doc.defaultView.HTMLAnchorElement.prototype.click=function(){downloads.push(this.download)};
  doc.defaultView.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){}});
  doc.defaultView.HTMLCanvasElement.prototype.toBlob=(cb,type)=>cb(new Blob(['mock'],{type}));
  if(path.includes('qr')){
   q('#qrText').value='السلام عليكم';await q('#run').onclick();assert(q('#output svg'));
   for(const type of ['png','jpg','webp','svg']){
    q('#qrType').value=type;q('#qrType').onchange();q('#qrDownload').click();
    assert.equal(downloads.at(-1),'DevAhmad-QR.'+type)
   }
  }else{
   const files=['index.html','style.css','script.js'].map((name,i)=>({name,size:30,text:async()=>['<p>demo</p>','p{color:red}','console.log(1)'][i]}));
   await q('#files').onchange({target:{files}});
   assert.equal(q('#source').value,'<p>demo</p>');assert(!q('#preview'));
   q('#source').value='<p>edited</p>';q('#source').oninput();q('#run').click();
   const code=q('#preview').srcdoc;assert.match(code,/edited/);assert.match(code,/p{color:red}/);assert.ok(code.includes('console.log(1)'));
   assert.equal(q('#preview').getAttribute('sandbox'),'allow-scripts');
   q('#saveFile').click();q('#bundle').click();assert.deepEqual(downloads,['index.html','DevAhmad-project.html'])
  }
 }
}
console.log('Local comments, author preview, app UI, QR formats and editor passed.')
