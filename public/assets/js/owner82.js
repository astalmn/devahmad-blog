(()=>{
 'use strict';
 const body=document.body;
 if(!body||body.hasAttribute('data-demo')||!body.dataset.ownerPage)return;
 let generation=0,bar,timer,channel,pending;
 const en=document.documentElement.lang==='en',T=(a,b)=>en?b:a;
 function remove(){
  clearTimeout(timer);bar?.remove();bar=null
 }
 function hide(){
  generation++;pending?.abort();remove()
 }
 function link(target,label,icon){
  const a=document.createElement('a');
  a.href=target;a.textContent=label;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const p=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',icon);
  svg.append(p);a.prepend(svg);return a
 }
 function mount(){
  if(bar)return;
  const host=document.createElement('div');
  host.id='daOwnerBar';
  const root=host.attachShadow({mode:'open'}),style=document.createElement('style');
  style.textContent=`:host{display:block;position:relative;isolation:isolate;z-index:4}
  nav{display:flex;justify-content:center;align-items:center;gap:10px;padding:7px 12px;background:#101d32;font:600 14px/1.45 Inter,Plex,system-ui,sans-serif}
  a{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;border:1px solid #405979;min-height:40px;color:#f6f8ff;text-decoration:none;background:#20334e;border-radius:11px;box-sizing:border-box}
  a:nth-child(2){color:#082c2b;background:#74e3c4;border-color:#74e3c4}
  a:focus-visible{outline:3px solid #ffcd64;outline-offset:2px}a:hover{filter:brightness(1.09)}
  svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
  @media(max-width:550px){nav{gap:7px;padding-inline:10px}a{flex:1;min-height:43px;padding:4px;gap:6px;font-size:13px}}`;
  const nav=document.createElement('nav');
  nav.setAttribute('aria-label',T('أدوات صاحب الموقع','Owner tools'));
  nav.append(link('/editor/?tab=site',T('إدارة الموقع','Site manager'),'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'));
  const q=new URLSearchParams({tab:'site',page:body.dataset.ownerPage,lang:en?'en':'ar'});
  nav.append(link('/editor/?'+q,T('تعديل الصفحة','Edit page'),'M15 5l4 4m-16 12 5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z'));
  root.append(style,nav);
  const head=body.querySelector(':scope > header.bar');
  if(head)head.after(host);else body.prepend(host);
  bar=host
 }
 async function check(){
  if(document.hidden)return hide();
  const pos=++generation;pending?.abort();clearTimeout(timer);
  pending=new AbortController();
  const cancel=setTimeout(()=>{if(pos===generation)pending.abort()},10000);
  try{
   const res=await fetch('/api/editor-status?toolbar=1',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:pending.signal});
   const d=res.ok?await res.json():null;
   if(pos!==generation)return;
   if(!d||d.authenticated!==true||d.owner!==true||!Number.isFinite(d.expires)||d.expires<=Date.now())return remove();
   mount();
   timer=setTimeout(()=>{remove();check()},Math.min(2147483647,Math.max(1,d.expires-Date.now())))
  }catch{if(pos===generation)remove()}finally{clearTimeout(cancel)}
 }
 try{channel=new BroadcastChannel('da-ownership');channel.onmessage=e=>e.data==='logout'?hide():check()}catch{}
 addEventListener('storage',e=>{if(e.key==='da-owner-refresh'){hide();check()}});
 addEventListener('pagehide',hide);
 addEventListener('pageshow',e=>{if(e.persisted)check()});
 addEventListener('online',check);
 addEventListener('offline',hide);
 document.addEventListener('visibilitychange',()=>document.hidden?hide():check());
 check()
})();
