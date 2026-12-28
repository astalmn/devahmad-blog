(()=>{
'use strict';
const id=k=>document.getElementById(k),main=id('scMain'),msg=id('scMsg'),top=id('scTop'),bottom=id('scBottom'),dialog=id('scDialog');
let data,base,rev,catalog,files=[],pending=new Map(),dirty=false,loading=false,screen='home',current=null,urls=new Map(),locked=false;
const titles={home:'إدارة الموقع',pages:'الصفحات',menus:'القوائم',files:'مكتبة الملفات',profile:'هوية الموقع',projects:'التطبيقات',backup:'النسخ الاحتياطية'};
const kinds={heading:'عنوان فرعي',text:'فقرة',image:'صورة',link:'زر ورابط',file:'ملف للتحميل',quote:'اقتباس',line:'فاصل'};
const el=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
function wrap(cls,...children){const n=el('div',cls);n.append(...children.filter(Boolean));return n}
const row=(...xs)=>wrap('scRow',...xs),apart=(...xs)=>wrap('scRow apart',...xs),box=(...xs)=>wrap('scBox',...xs),stack=(...xs)=>wrap('scSpace',...xs),grid=(...xs)=>wrap('scGrid',...xs);
const title=t=>el('h3','scTitle',t),note=t=>el('p','',t),hint=t=>el('small','',t);
const ask=s=>window.confirm(s);
function btn(t,fn,c='',label=''){let b=el('button',c,t);b.type='button';b.onclick=fn;if(label){b.title=label;b.setAttribute('aria-label',label)}return b}
function show(t='',warn=false){msg.textContent=t;msg.className=warn?'warn':'';if(t)msg.scrollIntoView({block:'nearest'})}
let unopened=null;
function changed(){
 if(unopened){data.pages.push(unopened);unopened=null}
 dirty=true;bar();storeSoon()
}
function bar(){
 bottom.replaceChildren();
 if(!data||!dirty)return;
 const b=btn('مراجعة ونشر',review,'solid');b.disabled=!dirty;
 bottom.append(el('span','',dirty?'تعديلات غير منشورة':'لا توجد تغييرات معلّقة'),btn('تراجع عن الكل',()=>{if(ask('إلغاء كل التغييرات غير المنشورة؟')){forgetDraft();reset();go('home')}},'calm'),b);
 bottom.querySelector('.calm').disabled=!dirty
}
function reset(){data=structuredClone(base);dirty=false;pending.clear();for(const u of urls.values())URL.revokeObjectURL(u);urls.clear()}
function field(o,k,t,kind='',ph=''){
 const n=el('label','',t),i=el(kind==='area'?'textarea':'input');i.value=o[k]||'';i.dir=['url','slug','email','github','whatsapp','photo','logo','cover','cv','accent','en','descEn','introEn','heroEn'].includes(k)?'ltr':'auto';
 if(kind==='area')i.rows=3;else i.type=kind||'text';
 i.placeholder=ph;i.oninput=()=>{o[k]=i.value;changed()};n.append(i);return n
}
function select(t,opts,value,fn){
 const n=el('label','',t),s=el('select');
 for(const [k,v] of Object.entries(opts))s.add(new Option(v,k));
 s.value=value;s.onchange=()=>fn(s.value);n.append(s);return n
}
function toggle(t,...nodes){let d=el('details');d.append(el('summary','',t),stack(...nodes));return d}
function pop(...nodes){dialog.replaceChildren(stack(...nodes));if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
const cancel=()=>btn('إغلاق',()=>dialog.close(),'calm');
const pathOf=k=>k==='home'?'/':'/'+k+'/';
const names=o=>grid(field(o,'ar','العنوان بالعربية'),field(o,'en','العنوان بالإنجليزية (اختياري)'));
const descriptions=o=>grid(field(o,'desc','الوصف بالعربية','area'),field(o,'descEn','الوصف بالإنجليزية','area'));
const fileName=f=>data.labels[f.path]||f.path.split('/').pop();
const imagePath=s=>/\.(?:png|webp|jpe?g|svg|gif)(\?|$)/i.test(s);
const allowed=s=>/^(?:\/(?!\/)|https:\/\/)/i.test(s)&&!/[\\\s<>"']/.test(s);
function image(src){const i=el('img');i.alt='';i.loading='lazy';i.referrerPolicy='no-referrer';if(allowed(src))i.src=urls.get(src)||src;i.onerror=()=>i.hidden=true;return i}
function browse(t,list,holder,draw){
 const q=el('input');q.type='search';q.placeholder=t;q.setAttribute('aria-label',t);
 q.oninput=()=>{holder.replaceChildren();for(const x of list)if(x.search.toLowerCase().includes(q.value.trim().toLowerCase()))holder.append(draw(x));if(!holder.childElementCount)holder.append(hint('لا توجد نتائج'))};q.oninput();return q
}
function item(t,sub,buttons,icon){return wrap('scItem',icon,wrap('',el('b','',t),hint(sub)),buttons)}
function move(a,x,redraw,remove=true){
 const i=a.indexOf(x);
 function by(n){a.splice(i,1);a.splice(i+n,0,x);changed();redraw()}
 const up=btn('↑',()=>by(-1),'smallBtn','تحريك لأعلى'),dn=btn('↓',()=>by(1),'smallBtn','تحريك لأسفل');
 up.disabled=i===0;dn.disabled=i===a.length-1;
 return row(up,dn,remove&&btn('حذف',()=>{if(ask('حذف هذا العنصر من المسودة؟')){a.splice(i,1);changed();redraw()}},'bad'))
}
function allFiles(){
 const arr=new Map(files.map(f=>[f.path,f]));
 for(const [path,op] of pending)if(op.action==='delete')arr.delete(path);else arr.set(path,{path,size:op.file.size});
 return [...arr.values()]
}
const allPages=()=>[...catalog.pages.map(v=>data.pages.find(p=>p.id===v.id)||v),...data.pages.filter(p=>p.id.startsWith('p/'))];
function picker(o,k,t,mode='link'){
 const out=stack(),f=field(o,k,t,'',mode==='image'?'رابط الصورة أو اختر من المكتبة':'/projects/');f.lastChild.dir='ltr';
 function apply(v){if(v){o[k]=v;f.lastChild.value=v;changed();refresh()}}
 const opts={'':'اختيار من المكتبة'};
 if(mode==='link')for(const x of allPages())if(x.mode!=='hidden')opts[pathOf(x.id)]=x.ar;
 for(const a of allFiles())if(mode==='image'?imagePath(a.path):mode!=='cv'||a.path.endsWith('.pdf'))opts[a.path]=fileName(a);
 const preview=wrap('');
 function refresh(){preview.replaceChildren();if(mode==='image'&&o[k]&&allowed(o[k]))preview.append(image(o[k]))}
 f.lastChild.onchange=refresh;
 out.append(f,select(mode==='link'?'صفحة أو ملف':'الملفات المتاحة',opts,'',apply));
 if(mode!=='link')out.append(btn('＋ رفع واختيار',()=>choose(null,mode,path=>{apply(path);show('أُضيف الملف للمسودة. انشر التغييرات لإتاحته.')}),'calm'));
 out.append(preview);refresh();return out
}
const icons=[
'M6 3h8l5 5v13H6z M14 3v6h5M9 13h7M9 17h5',
'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10',
'M3 6h7l2 2h9v12H3zM12 11v6m-3-3h6',
'M3 4h8v7H3zM15 4h6v7h-6zM3 15h8v6H3zM15 15h6v6h-6z',
'M4 6h8m4 0h4M4 12h2m4 0h10M4 18h10m4 0h2M13 4v4M8 10v4m8 2v4',
'M4 10a8 8 0 1 1 2 8M4 4v6h6M12 8v5l3 2'];
let timer,lastDraft=null,dbLink;
function localDraft(action,v){
 if(window.localDemo)return Promise.resolve();
 const db=dbLink??=new Promise((yes,no)=>{
  const r=indexedDB.open('DevAhmadSiteDraft',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('edits');
  r.onerror=()=>no(r.error);r.onsuccess=()=>yes(r.result)
 });
 return db.then(d=>new Promise((yes,no)=>{
  const t=d.transaction('edits',action==='get'?'readonly':'readwrite'),s=t.objectStore('edits');
  const r=action==='put'?s.put(v,'site'):action==='get'?s.get('site'):s.delete('site');
  t.oncomplete=()=>yes(r.result);t.onabort=()=>no(t.error)
 }))
}
function draftInfo(t){for(const n of document.querySelectorAll('.vDraft'))n.textContent=t}
function storeSoon(){
 clearTimeout(timer);if(window.localDemo)return;
 draftInfo('جارٍ حفظ المسودة…');timer=setTimeout(saveLocal,450)
}
async function saveLocal(){
 clearTimeout(timer);if(!dirty||window.localDemo)return;
 try{
  const item={rev,data,ops:[...pending],time:Date.now()};
  await localDraft('put',item);lastDraft=null;
  draftInfo('المسودة محفوظة على هذا الجهاز')
 }catch{draftInfo('تعذّر الحفظ المحلي. نزّل نسخة قبل الخروج.')}
}
function forgetDraft(){
 clearTimeout(timer);lastDraft=null;
 if(!window.localDemo)localDraft('remove').catch(()=>{})
}
async function offer(){
 if(window.localDemo)return;
 try{
  const d=await localDraft('get');
  if(!d||dirty)return;
  lastDraft=d;
  if(screen==='home')go('home')
 }catch{show('الحفظ المحلي غير متاح في هذا المتصفح.',true)}
}
function recall(){
 if(!lastDraft)return;
 const d=lastDraft;
 const current=d.rev===rev;
 const use=btn('استرجاع المسودة',()=>{
  data=structuredClone(d.data);
  pending=new Map(d.ops);for(const [path,op] of pending)if(op.file)urls.set(path,URL.createObjectURL(op.file));
  lastDraft=null;changed();go('home');show('استعدت المسودة من متصفحك.')
 },'solid');
 main.append(box(title('مسودة سابقة · '+new Date(d.time).toLocaleString('ar')),current?use:hint('تغيّرت النسخة المنشورة. نزّل الإعدادات القديمة للمقارنة قبل بدء أي تعديل.'),
 row(btn('تنزيل الإعدادات',()=>download(d.data)),btn('حذف المسودة',()=>{if(ask('حذف المسودة المحفوظة على هذا الجهاز؟')){forgetDraft();go('home')}},'bad')),hint('البدء بتعديلات جديدة يستبدل هذه المسودة.')))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)saveLocal()});

const tones=[
 ['أبيض','#ffffff'],['ثلجي','#e2e8f0'],['رمادي','#64748b'],['كحلي','#111d33'],['أسود','#000000'],['أزرق','#2563eb'],
 ['سماوي','#06b6d4'],['تركوازي','#0d9488'],['أخضر','#16a34a'],['أصفر','#facc15'],['برتقالي','#f97316'],['أحمر','#dc2626'],
 ['وردي','#ec4899'],['بنفسجي','#9333ea'],['نيلي','#4f46e5'],['عنابي','#881337'],['ذهبي','#ca8a04'],['نعناعي','#6ee7b7']
];
function palette(value,change,clear){
 const root=wrap('palette'),grid=wrap('swatches'),sample=el('i'),label=el('b'),mix=el('details'),summary=el('summary','','درجات أخرى');
 let active=value||'',hue=210;
 const bars=wrap('mixers'),bar=[];
 function lined(t,min,max,initial){
  const a=el('input');Object.assign(a,{type:'range',min,max,step:1,value:initial,dir:'ltr'});a.setAttribute('aria-label',t);a.oninput=paint;
  bars.append(wrap('mixLine',el('span','',t),a));bar.push(a);return a
 }
 const h=lined('اللون',0,359,210),s=lined('القوّة',0,100,75),l=lined('الإضاءة',0,100,50);
 function gradients(){
  h.style.setProperty('--track','linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)');
  const c='hsl('+h.value+' 100% 50%)';
  s.style.setProperty('--track','linear-gradient(to right,#888,'+c+')');
  l.style.setProperty('--track','linear-gradient(to right,black,hsl('+h.value+' '+s.value+'% 50%),white)')
 }
 function sync(){
  if(!active)return gradients();
  const [r,g,b]=active.slice(1).match(/../g).map(v=>parseInt(v,16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,light=(max+min)/2;
  if(d)hue=60*((max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d)+6)%360;
  h.value=Math.round(hue);s.value=d?Math.round(d/(1-Math.abs(2*light-1))*100):0;l.value=Math.round(light*100);gradients()
 }
 function paint(){
  hue=+h.value;const L=+l.value/100,a=s.value/100*Math.min(L,1-L);
  const chan=i=>{const k=(i+hue/30)%12;return Math.round(255*(L-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};
  pick('#'+chan(0)+chan(8)+chan(4),true);gradients()
 }
 function mark(){
  sample.style.background=active||'transparent';label.textContent=tones.find(t=>t[1]===active)?.[0]||(active?'لون مخصّص':'تلقائي');
  for(const a of grid.children){a.setAttribute('aria-pressed',String(a.dataset.hex===active));a.innerText=a.dataset.hex===active?'✓':''}
 }
 function pick(hex,mixed){active=hex;mark();if(!mixed)sync();change(hex,!!mixed)}
 for(const [name,hex] of tones){
  const b=btn('',()=>pick(hex),'swatch',name);b.style.setProperty('--tone',hex);b.dataset.hex=hex;grid.append(b)
 }
 mix.append(summary,bars);root.append(grid,wrap('colourFooter',sample,label,btn('استعادة',()=>{active='';mark();clear()},'quiet')),mix);mark();sync();return root
}
function brandPalette(o){
 return toggle('اللون الرئيسي للموقع',palette(o.accent,v=>{o.accent=v;changed()},()=>{o.accent='';changed()}))
}

function freshId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}
function studio(initial='home',language='ar'){
 const shell=wrap('vs'),toolbar=wrap('vbar'),stage=wrap('stage'),side=wrap('vsSide'),ins=wrap('ins'),trail=wrap('trail');
 const frame=el('iframe'),undo=[],redo=[];
 let page=initial,lang=language,theme='light',width=innerWidth<750?390:1280,scope='',doc,selected,css,baseBody='',version=0,previewOnly=false,focused='',tab='edit',mobile=false,drag=null;
 frame.title='معاينة الصفحة';frame.setAttribute('sandbox','allow-same-origin');
 stage.append(frame);side.append(trail,ins);side.append(el('small','vDraft',window.localDemo?'معاينة محلية مؤقتة':'التعديلات لا تظهر للزوار قبل النشر'));shell.append(toolbar,stage,side);id('sitePanel').append(shell);
 const parts=()=>[lang+'/@header',lang+'/'+page,lang+'/@footer'];
 const scopeOf=n=>n.closest('header.bar')?parts()[0]:n.closest('footer')?parts()[2]:parts()[1];
 const key=n=>n.dataset.v,at=k=>doc.querySelector('[data-v="'+k+'"]');
 const $patch=n=>data.visual?.[scopeOf(n)]?.[key(n)]||{};
 const value=n=>(((data.visual??={})[scopeOf(n)]??={})[key(n)]??={});
 const titleMap={H1:'عنوان',H2:'عنوان',H3:'عنوان',P:'فقرة',IMG:'صورة',HEADER:'رأس الموقع',FOOTER:'تذييل الموقع',MAIN:'المحتوى',A:'رابط',SPAN:'نص',SMALL:'نص',SECTION:'قسم',ARTICLE:'بطاقة',DIV:'مجموعة',BUTTON:'زر',NAV:'قائمة',BLOCKQUOTE:'اقتباس',HR:'فاصل'};
 const what=n=>titleMap[n.tagName]||({EM:'نص',STRONG:'نص',B:'نص',UL:'قائمة',OL:'قائمة',LI:'عنصر',FORM:'نموذج'}[n.tagName])||'عنصر';
 const pretty=n=>what(n)+' · '+(n.alt||n.textContent.trim()||'').slice(0,29);
 const boxkids=n=>[...n.children].filter(c=>key(c));
 const direct=n=>[...n.childNodes].filter(c=>c.nodeType===3&&c.data.trim());
 const back=btn('تراجع',()=>step(undo,redo),'','تراجع'),next=btn('إعادة',()=>step(redo,undo),'','إعادة');
 function state(){back.disabled=!undo.length;next.disabled=!redo.length}
 function checkpoint(single=''){
  if(!single||single!==focused){undo.push(structuredClone(data.visual||{}));if(undo.length>45)undo.shift()}
  focused=single;redo.length=0;state();changed()
 }
 function step(a,b){
  if(!a.length)return;
  b.push(structuredClone(data.visual||{}));data.visual=a.pop();focused='';changed();state();paint(selected&&key(selected))
 }
 function fit(){
  const scale=Math.min(1,stage.clientWidth/width);
  Object.assign(frame.style,{width:width+'px',height:Math.max(1,stage.clientHeight/scale)+'px',transform:'translateX(-50%) scale('+scale+')'})
 }
 const observer=new ResizeObserver(fit);observer.observe(stage);
 const exit=()=>{observer.disconnect();shell.remove();document.removeEventListener('keydown',escape);if(screen==='pages')go('pages');else if(screen==='home')go('home');else bar()};
 function escape(e){if(e.key==='Escape'&&!dialog.open)exit()}
 document.addEventListener('keydown',escape);
 function dropdown(items,start,fn,label){
  const s=el('select');s.setAttribute('aria-label',label);
  for(const [k,t] of Object.entries(items))s.add(new Option(t,k));
  s.value=start;s.onchange=()=>fn(s.value);return s
 }
 const pages=dropdown(Object.fromEntries([...allPages(),...(catalog.articles||[])].filter(x=>x.mode!=='hidden').map(x=>[x.id,x.id==='home'?'الرئيسية':x.ar])),page,v=>{page=v;loadFrame()},'الصفحة');
 const device=dropdown({390:'جوال',768:'تابلت',1280:'كمبيوتر'},width,v=>{width=+v;if(width>700&&mobile){mobile=false;openTab(tab)}fit()},'حجم الشاشة');
 const publish=btn(window.localDemo?'حفظ محلي':'نشر الآن',()=>{if(!dirty)return;exit();review(true)},'solid');
 publish.hidden=true;
 const toggleView=btn('معاينة',()=>{previewOnly=!previewOnly;publish.hidden=!previewOnly||!dirty;shell.classList.toggle('vView',previewOnly);toggleView.textContent=previewOnly?'تعديل':'معاينة';if(doc)doc.documentElement.classList.toggle('vClean',previewOnly)});
 const dark=btn('☾',()=>{theme=theme==='dark'?'light':'dark';dark.textContent=theme==='dark'?'☀':'☾';if(doc)doc.documentElement.dataset.mode=theme},'','تبديل المظهر');
 toolbar.append(wrap('vNav',btn('تم',exit,'solid'),pages,dropdown({ar:'عربي',en:'EN'},lang,v=>{lang=v;loadFrame()},'لغة الصفحة'),device),wrap('vOps',back,next,dark,toggleView,publish,btn('＋ إضافة',()=>openTab('add'),'vAdd')));
 state();
 const disable='*{scroll-behavior:auto!important;animation:none!important;transition:none!important}html:not(.vClean) [data-v]{cursor:crosshair}html:not(.vClean) [data-chosen]{outline:2px solid #1473ff!important;outline-offset:-2px;box-shadow:0 0 0 3px #2695ff44!important}html:not(.vClean) [data-v][data-off]{display:revert!important;opacity:.35;outline:1px dashed tomato} [data-off]{display:none!important}';
 async function loadFrame(){
  const request=++version;doc=null;frame.onload=null;frame.srcdoc='';selected=null;tab='edit';focused='';undo.length=redo.length=0;state();trail.replaceChildren();ins.replaceChildren(note('جارٍ تجهيز المعاينة…'));
  try{
   const url='/editor/views/'+lang+'/'+page+'.json';
   const r=await fetch(url,{cache:'no-store'});
   if(!r.ok)throw Error();
   const body=await r.json();if(request!==version||!shell.isConnected)return;
   const parsed=new DOMParser().parseFromString(body,'text/html');
   parsed.querySelectorAll('script,object,embed,iframe,link,meta,base,style,template').forEach(n=>n.remove());
   for(const n of parsed.querySelectorAll('*'))for(const a of [...n.attributes])if(/^on|^srcdoc/i.test(a.name))n.removeAttribute(a.name);
   baseBody=parsed.body.innerHTML;
   frame.onload=()=>{
    if(request!==version)return;
    doc=frame.contentDocument;
    css=doc.getElementById('patch');if(!css)return;
    doc.addEventListener('click',e=>{
     e.preventDefault();e.stopPropagation();if(previewOnly)return;
     const target=e.target.closest('[data-v]');if(!target)return;
     if(e.target.closest('summary')){const d=e.target.closest('details');if(d)d.open=!d.open}
     if(e.target.closest('#menu')){const nav=doc.getElementById('nav');if(nav){nav.style.display=nav.style.display==='flex'?'':'flex';nav.style.flexDirection='column'}}
     chooseElement(target)
    },true);
    doc.addEventListener('submit',e=>e.preventDefault(),true);
    paint();fit()
   };
   const styles=window.offlineStyle?'<style>'+window.offlineStyle+'</style>':'<link rel="stylesheet" href="'+catalog.css+'">';
   frame.srcdoc='<!doctype html><html dir="'+(lang==='ar'?'rtl':'ltr')+'" data-mode="'+theme+'" lang="'+lang+'"><head><meta charset="utf-8">'+styles+'<style>'+disable+'</style><style id="patch"></style></head><body></body></html>'
  }catch{ins.replaceChildren(note('المعاينة البصرية متاحة بعد نشر الصفحة وبناء الموقع. للصفحة الجديدة استخدم معاينة المقاطع قبل النشر.'))}
 }
 const asset=v=>urls.get(v)||window.offlineImages?.[v]||v;
 function rule(n,group){
  const pairs=Object.entries($patch(n)[group]||{}).map(([k,v])=>{
   if(catalog.sizes[k]){if(!/^\d+(\.\d+)?$/.test(v))return '';v+=catalog.sizes[k][2]}
   else if(catalog.colors.includes(k)){if(!/^#[a-f0-9]{6}$/i.test(v))return ''}
   else if(!Object.hasOwn(catalog.enums,k)||!catalog.enums[k].split(' ').includes(v))return '';
   if(k==='box-shadow')v={none:'none',soft:'0 6px 22px #03091b21',deep:'0 16px 38px #03091b45'}[v];
   if(k==='photo-position')return 'display:block!important;margin-left:'+(v==='left'?'0':'auto')+'!important;margin-right:'+(v==='right'?'0':'auto')+'!important;';
   if(k==='photo-height')k='height';else if(k==='height'&&$patch(n)[group]?.['photo-height'])return '';
   return (k==='border-width'&&!$patch(n)[group]?.['border-style']?'border-style:solid!important;':k==='color'?'-webkit-text-fill-color:currentColor!important;':'')+k+':'+v+'!important;'
  }).join('');
  return pairs?'[data-v][data-v][data-v="'+key(n)+'"]{'+pairs+'}':''
 }
 function updateCSS(){
  let common='',small='';
  for(const n of doc.querySelectorAll('[data-v]')){common+=rule(n,'style');small+=rule(n,'mobile')}
  css.textContent=common+'@media(max-width:700px){'+small+'}'
 }
 function paint(keep){
  if(!doc)return;
  const scroll=frame.contentWindow.scrollY;
  doc.body.innerHTML=baseBody;
  doc.documentElement.classList.toggle('vClean',previewOnly);
  const seen=new Set();
  function fill(n,depth=0){
   if(depth>75)return;
   const x=$patch(n);
   if(x.hide)n.setAttribute('data-off','');
   if(n.tagName==='IMG'){
    const src=x.src||n.getAttribute('src');
    if(src&&allowed(src)){n.removeAttribute('srcset');n.src=asset(src)}
    if(x.alt!=null)n.alt=x.alt
   }
   if(n.tagName==='A'&&x.href&&allowed(x.href))n.setAttribute('href',x.href);
   n.vTexts=direct(n);
   n.vTexts.forEach((c,i)=>{if(x.text?.[i]!=null)c.data=x.text[i]});
   for(const k of x.add||[]){
    if(seen.has(k))continue;seen.add(k);
    const type=data.visual?.[scopeOf(n)]?.[k]?.kind;
    if(!['p','h2','h3','a','img','blockquote','hr','section'].includes(type))continue;
    const a=doc.createElement(type);a.dataset.v=k;
    if(type==='a')a.className='btn';
    if(type==='section')a.className='block';
    if(type==='img')a.style.cssText='height:auto;max-width:100%';
    if(!['img','hr','section'].includes(type))a.textContent='_';
    n.append(a)
   }
   if(x.order?.length){
    const list=boxkids(n).filter(c=>x.order.includes(key(c)));
    const holes=list.map(c=>{const marker=doc.createComment('order');c.replaceWith(marker);return marker});
    list.sort((a,b)=>x.order.indexOf(key(a))-x.order.indexOf(key(b))).forEach((c,i)=>holes[i].replaceWith(c))
   }
   for(const c of boxkids(n))fill(c,depth+1)
  }
  for(const n of doc.querySelectorAll('[data-v]'))if(!n.parentElement.closest('[data-v]'))fill(n);
  for(const n of doc.querySelectorAll('[data-v]'))if(!n.vTexts)fill(n);
  updateCSS();frame.contentWindow.scrollTo(0,scroll);
  if(keep&&at(keep))chooseElement(at(keep),tab);else chooseElement(doc.querySelector('main'),'start')
 }
 function chooseElement(n,view='edit'){
  if(!n)return;
  selected?.removeAttribute('data-chosen');selected=n;if(view!=='start')n.setAttribute('data-chosen','');scope=scopeOf(n);focused='';openTab(view)
 }
 function cropPhoto(n){
  const photo=el('img'),original=n.currentSrc||n.src;
  const heading=title('قص الصورة'),help=hint('اسحب الصورة لتحديد الجزء الذي تريد الاحتفاظ به.'),err=el('p','cropError'),surface=wrap('cropWindow',photo,wrap('thirds'));
  const holder=wrap('cropPad',surface),ratios=wrap('cropRatios'),zoom=el('input');
  let r=1,w=0,h=0,scale=1,px=.5,py=.5,point=null,aspect='أصلي';
  photo.alt='';photo.draggable=false;
  Object.assign(zoom,{type:'range',dir:'ltr',min:100,max:500,step:1,value:100});zoom.setAttribute('aria-label','تكبير الصورة');
  function render(){
   if(!w)return;
   const width=Math.max(1,Math.min(holder.clientWidth,holder.clientHeight*r)),height=width/r;
   scale=Math.max(width/w,height/h)*zoom.value/100;
   px=Math.max(width/2/scale/w,Math.min(px,1-width/2/scale/w));py=Math.max(height/2/scale/h,Math.min(py,1-height/2/scale/h));
   Object.assign(surface.style,{width:width+'px',height:height+'px'});
   Object.assign(photo.style,{width:w*scale+'px',height:h*scale+'px',left:(width/2-w*scale*px)+'px',top:(height/2-h*scale*py)+'px'});
   for(const b of ratios.children)b.setAttribute('aria-pressed',String(b.textContent===aspect))
  }
  function reset(){px=py=.5;zoom.value=100;render()}
  for(const [name,ratio] of [['أصلي',0],['مربع',1],['عريض',16/9],['طولي',4/5],['غلاف',40/21]])ratios.append(btn(name,()=>{if(!w)return;aspect=name;r=ratio||w/h;reset()}));
  zoom.oninput=render;
  surface.onpointerdown=e=>{if(!w||point)return;e.preventDefault();surface.setPointerCapture(e.pointerId);point=[e.clientX,e.clientY,px,py,e.pointerId]};
  surface.onpointermove=e=>{if(!point||point[4]!==e.pointerId)return;px=point[2]-(e.clientX-point[0])/scale/w;py=point[3]-(e.clientY-point[1])/scale/h;render()};
  surface.onlostpointercapture=()=>point=null;
  const apply=btn('تطبيق القص',async()=>{
   if(!w||apply.disabled)return;
   apply.disabled=true;
   try{
    const cw=Math.min(w,parseFloat(surface.style.width)/scale),ch=Math.min(h,cw/r);
    const canvas=el('canvas'),f=Math.min(1,2000/Math.max(cw,ch));canvas.width=Math.max(1,Math.round(cw*f));canvas.height=Math.max(1,Math.round(ch*f));
    const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(photo,Math.max(0,w*px-cw/2),Math.max(0,h*py-ch/2),cw,ch,0,0,canvas.width,canvas.height);
    const blob=await new Promise((done,bad)=>canvas.toBlob(b=>b?done(b):bad(), 'image/webp',.94));
    if(blob.size>8388608||![ 'image/png','image/webp'].includes(blob.type))throw Error();
    const ext=blob.type.split('/')[1],path='/uploads/'+freshId()+'.'+ext,file=new File([blob],'صورة مقصوصة.'+ext,{type:blob.type});
    if(!dialog.open||!n.isConnected)return;
    urls.set(path,URL.createObjectURL(file));pending.set(path,{action:'add',file,crop:true});
    data.labels[path]=file.name;
    checkpoint();const v=value(n);v.src=path;v.style??={};v.style['aspect-ratio']='auto';v.style.height='auto';v.style['object-fit']='contain';delete v.style['photo-height'];
    if(v.mobile){delete v.mobile.height;delete v.mobile['aspect-ratio'];delete v.mobile['photo-height']}
    n.removeAttribute('srcset');n.src=urls.get(path);n.onload=()=>{if(n===selected&&doc)openTab('edit');n.onload=null};
    updateCSS();dialog.close();openTab('edit')
   }catch{err.textContent='تعذّر قص هذه الصورة. ارفعها من جهازك أولًا ثم حاول مجددًا.';apply.disabled=false}
  },'solid');
  apply.disabled=true;
  const free=el('input');Object.assign(free,{type:'range',min:40,max:260,value:100,dir:'ltr'});free.setAttribute('aria-label','تغيير شكل القص');
  free.oninput=()=>{r=+free.value/100;aspect='حر';render()};
  const close=cancel();close.textContent='إلغاء';
  dialog.classList.add('cropDialog');pop(heading,help,holder,ratios,wrap('zoomLine',el('span','','−'),zoom,el('span','','＋')),toggle('شكل قص حر',free),err,row(apply,btn('إعادة الضبط',reset),close),hint('تُحفظ نسخة جديدة وتبقى الصورة الأصلية في مكانها.'));
  const ro=new ResizeObserver(render);ro.observe(holder);dialog.addEventListener('close',()=>{ro.disconnect();dialog.classList.remove('cropDialog')},{once:true});
  photo.onload=()=>{w=photo.naturalWidth;h=photo.naturalHeight;r=w/h;apply.disabled=false;reset()};
  photo.onerror=()=>err.textContent='تعذّر فتح الصورة للقص. ارفعها من جهازك أولًا.';
  if(/^https?:/i.test(original)&&new URL(original).origin!==location.origin)photo.crossOrigin='anonymous';
  photo.src=original
 }
 function openTab(view){
  if(!doc||!selected)return;
  const n=selected,up=n.parentElement.closest('[data-v]'),photo=n.tagName==='IMG',typed=!!n.vTexts?.length;
  const tabs=[['edit',photo?'الصورة':typed?'النص':'تعديل'],['color','الألوان'],['frame','الإطار'],['layers','الترتيب'],['more','المزيد']];
  tab=view;const active=view==='style'?'more':view;
  const scopeButton=btn(mobile?'الجوال فقط':'كل الشاشات',()=>{
   mobile=!mobile;if(mobile){width=390;device.value=390;fit()}openTab(view)
  },'quiet','تبديل بين كل الشاشات والجوال فقط');
  trail.replaceChildren();ins.replaceChildren();ins.scrollTop=0;
  if(view==='start'){
   ins.append(title('شو بدك تعدّل؟'),note('اضغط على أي نص أو صورة في الصفحة بالأعلى، أو اختر من هنا.'));
   const find=(label,selector)=>btn(label,()=>{
    const nodes=[...doc.querySelectorAll(selector)].filter(t=>key(t)&&!t.closest('[data-off]'));
    ins.replaceChildren(apart(title(label),btn('رجوع',()=>openTab('start'),'quiet')));
    if(!nodes.length)ins.append(note('ما في عناصر من هذا النوع بالصفحة.'));
    for(const z of nodes){
     const b=btn(z.tagName==='IMG'?(z.alt||'صورة'):z.textContent.trim().slice(0,60)||what(z),()=>{chooseElement(z);z.scrollIntoView({block:'center'})},'pickItem');
     if(z.tagName==='IMG'){const pic=el('img');pic.src=z.src;b.prepend(pic)}
     ins.append(b)
    }
   });
   ins.append(wrap('vFields',find('تعديل نص','main :is(h1,h2,h3,h4,p,blockquote,small,em)'),find('تعديل صورة','img'),find('تعديل زر أو رابط','main :is(a,button)'),find('تعديل قسم','header.bar,main>*,footer')),hint('اختَر الصفحة من الأعلى. عند الانتهاء اضغط «معاينة».'));return
  }
  trail.append(wrap('vPath',el('b','',what(n)),scope.includes('@')?hint('مشترك'):wrap('filler'),up?btn('العنصر الأكبر',()=>chooseElement(up),'quiet'):null,scopeButton,btn('×',()=>chooseElement(doc.querySelector('main'),'start'),'quiet','إغلاق أدوات العنصر')),wrap('vTabs',...tabs.map(([v,t])=>btn(t,()=>openTab(v),active===v?'on':''))));
  if(view==='layers')return layers(n);
  if(view==='add')return add(n);
  if(view==='style')return design(n);
  const group=mobile?'mobile':'style',computed=()=>frame.contentWindow.getComputedStyle(n);
  const prop=k=>$patch(n)[group]?.[k]??(mobile?$patch(n).style?.[k]:undefined);
  const actual=k=>parseFloat(prop(k)??computed().getPropertyValue(k))||0;
  function set(values,continuous=''){
   checkpoint(continuous?key(n)+group+continuous:'');
   const o=value(n)[group]??={};
   for(const [k,v] of Object.entries(values))if(v==null||v==='')delete o[k];else o[k]=String(v);
   updateCSS()
  }
  function range(text,min,max,current,step,apply,suffix=''){
   const a=el('input'),display=el('output');
   Object.assign(a,{type:'range',min,max,step,dir:'ltr',value:Math.round(current/step)*step});
   a.setAttribute('aria-label',text);
   const update=()=>display.textContent=a.value+suffix;update();
   a.oninput=()=>{update();apply(+a.value,true)};a.onchange=()=>focused='';
   const bump=d=>{a.value=+a.value+step*d;update();apply(+a.value,false)};
   return wrap('easyRange',apart(el('b','',text),display),wrap('handle',btn('−',()=>bump(-1),'','أصغر · '+text),a,btn('＋',()=>bump(1),'','أكبر · '+text)))
  }
  function segment(opts,current,apply){
   const host=wrap('segment');
   for(const [v,label] of opts){
    const b=btn(label,()=>{apply(v);for(const a of host.children)a.setAttribute('aria-pressed',String(a===b))});
    b.setAttribute('aria-pressed',String(v===current));host.append(b)
   }
   return host
  }
  function colours(k){
   const old=prop(k)||'';
   const warning=hint('');
   function contrast(c){
    warning.hidden=true;if(!typed||k==='border-color')return;
    let parent=n,back;
    while(parent){
     const cs=frame.contentWindow.getComputedStyle(parent);
     if(cs.backgroundImage!=='none'&&cs.backgroundClip!=='text')return;
     if(!cs.backgroundColor.endsWith(', 0)')){back=cs.backgroundColor;break}
     parent=parent.parentElement
    }
    if(!back)return;
    const lum=v=>v.match(/\d+/g).slice(0,3).map(x=>+x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((t,x,i)=>t+x*[.2126,.7152,.0722][i],0);
    const a=lum(back),b=lum(computed().color);
    if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<3){
     warning.hidden=false;warning.textContent='النص قريب من لون الخلفية. جرّب لونًا أفتح أو أغمق.'
    }
   }
   const pal=palette(old,(c,mix)=>{
    const values={[k]:c};
    if(k==='background'&&typed&&!prop('color')&&computed().color==='rgba(0, 0, 0, 0)'){
     const col=frame.contentWindow.getComputedStyle(n.parentElement).color.match(/\d+/g);
     if(col)values.color='#'+col.slice(0,3).map(i=>(+i).toString(16).padStart(2,'0')).join('')
    }
    if(k==='border-color'&&!actual('border-width'))Object.assign(values,{'border-width':2,'border-style':'solid'});
    set(values,mix?k:'');contrast(c)
   },()=>{set({[k]:null});warning.hidden=true});
   warning.hidden=true;warning.className='warnText';pal.prepend(warning);return pal
  }
  if(view==='color'){
   const block=wrap('');const first=typed?'color':'background';
   const options=typed?[['color','لون النص'],['background','الخلفية']]:[['background','الخلفية']];
   if(!photo&&!typed&&n.textContent.trim())options.push(['color','لون الكتابة']);
   options.push(['border-color','لون الإطار']);
   const show=k=>block.replaceChildren(colours(k));
   ins.append(segment(options,first,show),block);show(first);return
  }
  if(view==='frame'){
   const shape=()=>range('استدارة الزوايا',0,100,actual('border-radius'),1,(v,d)=>set({'border-radius':v},d?'round':''));
   const thickness=()=>range('سماكة الإطار',0,12,actual('border-width'),1,(v,d)=>set({'border-width':v,'border-style':prop('border-style')||'solid'},d?'weight':''));
   ins.append(segment([['off','بدون'],['solid','متصل'],['dashed','متقطّع'],['dotted','نقاط']],actual('border-width')?computed().borderTopStyle:'off',v=>{
    set({'border-width':v==='off'?0:actual('border-width')||2,'border-style':v==='off'?'solid':v});openTab('frame')
   }),thickness(),shape(),title('لون الإطار'),colours('border-color'),btn('استعادة الإطار الأصلي',()=>{set({'border-color':null,'border-width':null,'border-style':null,'border-radius':null});openTab('frame')}));return
  }
  if(view==='more'){
   ins.append(btn('إعدادات متقدّمة',()=>openTab('style')),btn('إضافة عنصر',()=>openTab('add')),btn('مسافات حول العنصر',()=>openTab('edit')),hint('التنسيق يخص الشاشة المختارة. النص ومصدر الصورة مشتركان بين الشاشات.'));
   return extra(n)
  }
  if(photo){
   const pixel=()=>Math.round(n.getBoundingClientRect().width),max=Math.max(48,Math.floor(n.parentElement.clientWidth||width));
   const updateWidth=(v,d)=>set({'width':v,'max-width':null,height:'auto','aspect-ratio':'auto','object-fit':prop('photo-height')?'cover':'contain','photo-position':prop('photo-position')||'center'},d?'width':'');
   const initial=prop('width')??Math.min(100,pixel()*100/max);
   function changePhoto(){
    choose(null,'image',path=>{
     if(n!==selected||!n.isConnected)return;
     checkpoint();value(n).src=path;n.removeAttribute('srcset');n.onload=()=>{if(n===selected&&doc)openTab('edit');n.onload=null};n.src=asset(path)
    })
   }
   ins.append(wrap('vFields',btn('قص الصورة',()=>cropPhoto(n),'solid'),btn('تغيير الصورة',changePhoto)),range('حجم الصورة',2,100,initial,1,updateWidth,'%'),segment([['25','صغيرة'],['50','متوسطة'],['75','كبيرة'],['100','كاملة']],String(initial),v=>{updateWidth(v);openTab('edit')}));
   ins.append(segment([['right','يمين'],['center','وسط'],['left','يسار']],prop('photo-position'),v=>set({'photo-position':v})));
   const fit=el('div');
   const fitMode=()=>fit.replaceChildren(range('ارتفاع الصورة',24,800,actual('height'),4,(v,d)=>set({'photo-height':v,height:null,'object-fit':'cover'},d?'height':'')),btn('حافظ على النسبة الأصلية',()=>{set({'photo-height':null,height:'auto','aspect-ratio':'auto','object-fit':'contain'});openTab('edit')}));
   fitMode();ins.append(toggle('تغيير الارتفاع',fit));
   const files=allFiles().filter(f=>imagePath(f.path));
   if(files.length)ins.append(dropdown({'':'صورة من المكتبة',...Object.fromEntries(files.map(f=>[f.path,fileName(f)]))},'',v=>{if(v){checkpoint();value(n).src=v;n.src=asset(v)}}));
   ins.append(control('وصف الصورة',n.alt,v=>value(n).alt=n.alt=v),btn('استعادة المقاس الأصلي',()=>{set({'width':null,'photo-height':null,height:null,'aspect-ratio':null,'max-width':null,'object-fit':null,'photo-position':null});openTab('edit')}));
  }else{
   for(const [i,c] of n.vTexts.entries()){
    const input=control('تعديل النص',c.data.trim(),v=>{(value(n).text??={})[i]=v;c.data=v},true);input.className='easyText';ins.append(input)
   }
   if(typed){
    ins.append(range('حجم الخط',10,96,actual('font-size'),1,(v,d)=>set({'font-size':v},d?'font':'')),
     segment([['400','عادي'],['600','متوسط'],['800','عريض']],computed().fontWeight,v=>set({'font-weight':v})),
     segment([['right','يمين'],['center','وسط'],['left','يسار']],computed().textAlign,v=>set({'text-align':v,...(computed().display==='inline'?{display:'block'}:{})})),btn('تغيير لون النص',()=>openTab('color')),title('نوع الخط'),segment([['Plex','عصري'],['Arial','بسيط'],['serif','تقليدي']],prop('font-family'),v=>set({'font-family':v})),range('تباعد الأسطر',1,3,actual('line-height')>3?Math.round(10*actual('line-height')/actual('font-size'))/10:actual('line-height')||1.5,.1,(v,d)=>set({'line-height':v.toFixed(1)},d?'lines':'')));
    ins.append(btn('استعادة خط الصفحة',()=>{set({'font-size':null,'font-weight':null,'text-align':null,'font-family':null,'line-height':null});openTab('edit')}))
   }else{
    ins.append(btn('تغيير الخلفية',()=>openTab('color'),'solid'),btn('إضافة محتوى هنا',()=>openTab('add')));
    const children=boxkids(n);if(children.length)ins.append(toggle('ما داخل هذا العنصر',...children.map(c=>btn(pretty(c),()=>{chooseElement(c);c.scrollIntoView({block:'center'})}))))
   }
   const link=n.closest('a[data-v]');
   if(link){
    const href=link.getAttribute('href')||'';
    const use=v=>{if(!v||!allowed(v))return;checkpoint();value(link).href=v;link.setAttribute('href',v);openTab('edit')};
    const edit=control('رابط خارجي',href,v=>{if(allowed(v)){value(link).href=v;link.setAttribute('href',v)}});
    ins.append(title('أين يفتح هذا الرابط؟'),dropdown({'':'اختر صفحة',...Object.fromEntries(allPages().filter(p=>p.mode!=='hidden').map(p=>[pathOf(p.id),p.ar]))},href,use,'اختيار الوجهة'),btn('ربط بملف',()=>choose(null,'',use)),toggle('كتابة رابط',edit))
   }
  }
  ins.append(toggle('المسافات',...['padding','margin-top','margin-bottom'].map((k,i)=>range(['من الداخل','من فوق','من تحت'][i],0,100,actual(k),2,(v,d)=>set({[k]:v},d?k:'')))));
  ins.append(btn('خيارات أخرى',()=>openTab('more'),'quiet'))
 }
 function control(label,v,fn,multiline=false){
  const l=el('label','',label),a=el(multiline?'textarea':'input');a.value=v;a.dir='auto';a.oninput=()=>{checkpoint(label+key(selected));fn(a.value)};a.onblur=()=>focused='';l.append(a);return l
 }
 function extra(n){
 const x=$patch(n),id=key(n);
  if(!n.matches('main'))ins.append(btn(x.hide?'إظهار العنصر':'إخفاء العنصر',()=>{checkpoint();value(n).hide=!x.hide;paint(id)}));
  if(id.startsWith('x'))ins.append(btn('حذف العنصر المضاف',()=>{
   if(!ask('حذف العنصر وكل ما أضفته بداخله؟'))return;
   checkpoint();const parent=n.parentElement,p=value(parent);
   p.add=p.add.filter(k=>k!==id);p.order=p.order?.filter(k=>k!==id);
   for(const child of [n,...n.querySelectorAll('[data-v]')])delete data.visual[scope][key(child)];
   paint(key(parent))
  },'bad'));
  else ins.append(btn('إعادة خصائص العنصر للأصل',()=>{
   checkpoint();const {add,order}=value(n);data.visual[scope][id]={add,order};paint(id)
  },'calm'))
 }
 function design(n){
  const group=mobile?'mobile':'style',props=$patch(n)[group]||{},id=key(n);
  const labels={'background':'الخلفية','color':'النص','border-color':'لون الإطار','font-size':'حجم الخط','line-height':'تباعد الأسطر','font-weight':'سماكة الخط','font-family':'نوع الخط','text-align':'المحاذاة','border-radius':'استدارة الزوايا','padding':'المسافة الداخلية','margin-top':'المسافة أعلى','margin-bottom':'المسافة أسفل','width':'العرض','max-width':'العرض الأقصى','letter-spacing':'تباعد الأحرف','object-fit':'تحجيم الصورة','box-shadow':'الظل',gap:'الفجوة','border-width':'سمك الإطار','align-items':'محاذاة العناصر','justify-content':'توزيع العناصر','display':'الظهور'};
  const captions={start:'البداية',end:'النهاية',center:'وسط',justify:'ضبط',stretch:'تمديد','space-between':'متباعد',none:'بلا',soft:'خفيف',deep:'عميق',contain:'صورة كاملة',cover:'ملء المساحة'};
  function set(k,v){
   checkpoint(id+group+k);const o=value(n)[group]??={};
   if(v==='')delete o[k];else o[k]=v;
   updateCSS()
  }
  ins.append(dropdown({all:'التنسيق العام',mobile:'الجوال فقط حتى 700 بكسل'},mobile?'mobile':'all',v=>{mobile=v==='mobile';if(mobile){device.value=390;width=390;fit()}openTab('style')},'نطاق التصميم'));
  ins.append(btn('الألوان',()=>openTab('color')));
  const fields=wrap('vFields');
  for(const [k,bounds] of Object.entries(catalog.sizes)){
   if(!labels[k])continue;
   const [lo,hi,unit]=bounds,l=el('label','',labels[k]+' '+unit),a=el('input');
   Object.assign(a,{type:'number',min:lo,max:hi,step:k==='line-height'?0.1:1,placeholder:'تلقائي',value:props[k]||''});
   a.oninput=()=>{if(a.validity.valid)set(k,a.value)};
   a.onblur=()=>{if(!a.validity.valid)a.value=$patch(n)[group]?.[k]||'';focused=''};
   l.append(a);fields.append(l)
  }
  for(const [k,opts] of Object.entries(catalog.enums)){
   if(!labels[k]||k==='display')continue;
   const label=el('label','',labels[k]),choice={'':'افتراضي'};
   for(const opt of opts.split(' '))choice[opt]=k==='display'?'إخفاء':captions[opt]||opt;
   label.append(dropdown(choice,props[k]||'',v=>set(k,v),labels[k]));fields.append(label)
  }
  ins.append(fields,btn('مسح التنسيق لهذا النطاق',()=>{checkpoint();delete value(n)[group];paint(id)},'calm'))
 }
 function layers(n){
  let holder=n;
  if(!n.matches('main,header,footer')&&n.parentElement.dataset.v)holder=n.parentElement;
  const list=boxkids(holder),area=wrap('vRows');
  if(!list.length){ins.append(note('اختر مجموعة تضم عناصر متعددة.'));return}
  function moveTo(i,j){
   if(i===j||j<0||j>=list.length)return;
   checkpoint();const ids=list.map(key);ids.splice(j,0,ids.splice(i,1)[0]);value(holder).order=ids;
   const top=ins.scrollTop;paint(key(list[i]));ins.scrollTop=top;
   selected.scrollIntoView({block:'center'})
  }
  list.forEach((child,i)=>{
   const grab=btn('⠿',()=>{},'grab','اسحب لتغيير الترتيب'),up=btn('↑',()=>moveTo(i,i-1),'smallBtn','رفع'),dn=btn('↓',()=>moveTo(i,i+1),'smallBtn','خفض');
   up.disabled=!i;dn.disabled=i===list.length-1;
   const line=wrap('vLine',grab,btn(($patch(child).hide?'مخفي · ':'')+pretty(child),()=>{chooseElement(child);child.scrollIntoView({block:'center'})}),up,dn);
   if(child===n)line.classList.add('here');
   grab.onpointerdown=e=>{e.preventDefault();drag=i;grab.setPointerCapture(e.pointerId);line.classList.add('moving')};
   grab.onpointermove=e=>{
    if(drag===null)return;
    if(e.clientY>ins.getBoundingClientRect().bottom-30)ins.scrollTop+=12;
    if(e.clientY<ins.getBoundingClientRect().top+30)ins.scrollTop-=12;
    const nodes=[...area.children],near=nodes.findIndex(a=>e.clientY<a.getBoundingClientRect().bottom);
    drag=near<0?list.length-1:near;nodes.forEach((a,j)=>a.classList.toggle('target',j===drag))
   };
   grab.onpointercancel=()=>{drag=null;openTab('layers')};
   grab.onpointerup=()=>{const j=drag;drag=null;if(j!=null&&i!==j)moveTo(i,j);else openTab('layers')};area.append(line)
  });
  ins.append(hint('اسحب من المقبض أو استعمل الأسهم لتغيير الترتيب داخل '+what(holder)+'.'),area)
 }
 function add(n){
  const options=[];let start=n;
  while(start){if(start.matches('[data-v]:is(main,section,div,footer,header,article,aside,figure)')&&!start.closest('a,button'))options.push(start);start=start.parentElement}
  if(!options.length)options.push(doc.querySelector('main'));
  const target=dropdown(Object.fromEntries(options.map(x=>[key(x),pretty(x)])),key(options[0]),()=>{},'مكان الإضافة');
  function create(type,src){
   const host=at(target.value),id='x'+freshId().replaceAll('-','').slice(0,16);
   checkpoint();
   const p=value(host);(p.add??=[]).push(id);
   if(p.order)p.order.push(id);
   const x={kind:type};
   if(type==='img'){x.src=src;x.alt=''}
   else if(type==='section')x.style={padding:'24','border-radius':'20',background:theme==='dark'?'#141933':'#eef2ff'};
   else if(type!=='hr'){x.text={0:lang==='ar'?({p:'اكتب فقرتك هنا',a:'اكتشف المزيد',blockquote:'اكتب اقتباسك هنا'}[type]||'عنوان جديد'):'New '+type}}
   if(type==='a')x.href='/';
   data.visual[scopeOf(host)][id]=x;tab='edit';paint(id);selected.scrollIntoView({block:'center'})
  }
  const pick=wrap('vFields');
  for(const [type,label] of Object.entries({section:'قسم',h2:'عنوان',h3:'عنوان فرعي',p:'فقرة',a:'زر رابط',img:'صورة',blockquote:'اقتباس',hr:'فاصل'}))pick.append(btn('＋ '+label,()=>type==='img'?choose(null,'image',p=>create(type,p)):create(type)));
  ins.append(hint('أضف داخل المجموعة المحددة ثم رتّب العنصر من تبويب الترتيب.'),target,pick);
  const images=Object.fromEntries(allFiles().filter(f=>imagePath(f.path)).map(f=>[f.path,fileName(f)]));
  if(Object.keys(images).length)ins.append(dropdown({'':'صورة من المكتبة',...images},'',v=>{if(v)create('img',v)},'إضافة صورة من المكتبة'))
 }
 loadFrame()
}

function home(){
 recall();
 main.append(el('small','vDraft',window.localDemo?'معاينة منفصلة لا تنشر أي تغييرات':dirty?'المسودة على هذا الجهاز':'الحفظ التلقائي على هذا المتصفح'));
 main.append(btn('فتح المحرّر البصري',()=>studio(),'launch'));
 const tiles=wrap('scTiles');
 [['pages',allPages().length+' صفحة · تعديل وإضافة'],['menus','التنقّل والروابط الفرعية'],['files',allFiles().length+' ملفًا · رفع واستبدال'],['projects','الأغلفة والأسماء والأوصاف'],['profile','الشعار والألوان والتواصل'],['backup','تصدير الإعدادات واستعادتها']].forEach(([k,sub],i)=>{
 const b=btn('',()=>go(k)),svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');p.setAttribute('d',icons[i]);p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.7');p.setAttribute('fill','none');p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');svg.append(p);b.append(svg,el('b','',titles[k]),hint(sub));tiles.append(b)});
 main.append(box(apart(title(data.profile.brand),btn('＋ صفحة جديدة',newPage,'solid')),note('عدّل المحتوى هنا، ثم راجع التغييرات وانشرها دفعة واحدة. احفظ إعداداتك قبل الانتقال إلى جهاز آخر.')),tiles)
}
function newPage(listing=''){
 const x={ar:'',slug:''};
 const error=note('');
 pop(title('صفحة جديدة'),field(x,'ar','اسم الصفحة'),toggle('تخصيص الرابط (اختياري)',field(x,'slug','اسم قصير بالإنجليزية','','my-page')),hint('بنجهز رابط الصفحة تلقائيًا. بعدها بتقدر تضيفها للقائمة.'),error,row(btn('إنشاء الصفحة',()=>{
 x.slug=x.slug.trim().toLowerCase()||"page-"+Date.now().toString(36);let key='p/'+x.slug;
 if(!x.ar.trim()||!/^[a-z0-9][a-z0-9-]{0,59}$/.test(x.slug)||data.pages.some(n=>n.id===key)){error.textContent='اكتب عنوانًا ورابطًا صالحًا غير مستخدم.';return}
 data.pages.push({id:key,ar:x.ar,en:'',desc:'',descEn:'',cover:'',blocks:[],mode:'replace',edits:[],listing:typeof listing==='string'?listing:''});changed();dialog.close();go('edit',key)
 },'solid'),cancel()))
}
function pages(){
 const holder=wrap(''),list=allPages().map(p=>({p,search:p.id+' '+p.ar+' '+p.en}));
 const q=browse('ابحث باسم الصفحة أو رابطها',list,holder,({p})=>item(p.ar,(p.mode==='hidden'?'مخفية · ':'')+pathOf(p.id),row(btn('تعديل',()=>go('edit',p.id)),p.mode!=='hidden'&&btn('بصري',()=>studio(p.id),'calm'))));
 main.append(box(apart(title('صفحات الموقع'),btn('＋ صفحة جديدة',newPage,'solid')),q,holder),hint('لإدارة المقالات افتح تبويب المقالات. يمكنك إدراج ملف من المكتبة في أي صفحة جديدة.'))
}
function edit(key){
 const source=catalog.pages.find(x=>x.id===key);let x=data.pages.find(x=>x.id===key);
 if(!x){x={...source,mode:'append',blocks:[],cover:'',edits:[]};delete x.fields;unopened=x}
 const opt={append:'بعد المحتوى الأصلي',prepend:'قبل المحتوى الأصلي',replace:'عرض المقاطع الجديدة فقط',hidden:'إخفاء الصفحة'};
 if(!source){delete opt.append;delete opt.prepend}if(key==='home')delete opt.hidden;
 const base=box(apart(title(pathOf(key)),btn('معاينة',()=>preview(x),'solid')),names(x),toggle('الوصف وصورة المشاركة',descriptions(x),picker(x,'cover','صورة المشاركة','image')),select('طريقة عرض الصفحة',opt,x.mode,v=>{x.mode=v;changed()}));
 if(!source)base.append(select('عرض الصفحة في المشاريع',{'':'صفحة عادية',web:'مشروع ويب',android:'تطبيق أندرويد'},x.listing||'',v=>{x.listing=v;changed()}));
 if(source?.fields.length){
  const list=source.fields.map(f=>({f,search:f.text})),holder=stack();
  const q=browse('ابحث عن النص الذي تريد تعديله',list,holder,({f})=>{
   const a=x.edits.find(e=>e.key===f.key),o={text:a?a.text:f.text};
   const n=field(o,'text',f.lang?'EN':'عربي',f.text.length>52?'area':'');
   n.lastChild.oninput=()=>{x.edits=x.edits.filter(t=>t.key!==f.key);if(n.lastChild.value!==f.text)x.edits.push({key:f.key,text:n.lastChild.value});changed()};
   return n
  });
  base.append(toggle('تعديل النصوص الأصلية',hint('تظهر هنا نصوص الصفحة الثابتة باللغتين. أفرغ الحقل لإزالة نصّه.'),q,holder))
 }
 const blocks=stack();
 function draw(){
  blocks.replaceChildren();
  x.blocks.forEach((b,i)=>{
   const tile=box(apart(title((i+1)+' · '+kinds[b.type]),move(x.blocks,b,draw)));
   if(b.type!=='line'){
    tile.append(field(b,'ar',b.type==='image'?'وصف الصورة':'النص بالعربية',b.type==='text'||b.type==='quote'?'area':''),toggle('الإنجليزية (اختياري)',field(b,'en','English','area')));
    if(['image','link','file'].includes(b.type))tile.append(picker(b,'url','الرابط',b.type))
   }
   blocks.append(tile)
  })
 }
 draw();
 const add=row();
 for(const [k,t] of Object.entries(kinds))add.append(btn('＋ '+t,()=>{x.blocks.push({type:k,ar:'',en:'',url:''});changed();draw();blocks.lastChild.scrollIntoView({block:'center'})}));
 const remove=btn(source?'استعادة الصفحة الأصلية':'حذف الصفحة',()=>{
  if(!ask(source?'إلغاء كل تخصيصات هذه الصفحة والعودة للمحتوى الأصلي؟':'حذف الصفحة وروابطها من القوائم عند النشر؟'))return;
  unopened=null;data.pages=data.pages.filter(p=>p.id!==key);
  for(const l of ['ar','en'])if(data.visual)delete data.visual[l+'/'+key];
  if(!source)for(const m of data.menus)m.items=m.items.filter(i=>i.url!==pathOf(key));
  changed();go('pages')
 },'bad');
 main.append(base,blocks,box(title('إضافة مقطع'),add),row(btn('تم التعديل',()=>go('pages'),'solid'),btn('معاينة',()=>preview(x)),remove))
}
function preview(x){
 let en=false;
 function draw(){
  const out=wrap('scPreview');out.dir=en?'ltr':'rtl';
  out.append(el('h2','',en&&x.en||x.ar),note(en&&x.descEn||x.desc));
  function native(){
   const src=catalog.pages.find(p=>p.id===x.id);
   if(!src)return;
   out.append(el('div','sample','النصوص الأصلية · معاينة المحتوى'));
   for(const f of src.fields.filter(f=>f.lang===+en))out.append(note(x.edits.find(t=>t.key===f.key)?.text??f.text))
  }
  if(x.mode==='append')native();
  for(const b of x.blocks){
   const t=en&&b.en||b.ar;
   if(b.type==='image')out.append(image(b.url),hint(t));
   else if(['link','file'].includes(b.type))out.append(el('a','',t+' ↗'),hint(b.url));
   else out.append(el(({heading:'h3',line:'hr',quote:'blockquote'})[b.type]||'p','',t))
  }
  if(x.mode==='prepend')native();
  pop(apart(title('معاينة المحتوى'),row(btn(en?'عربي':'EN',()=>{en=!en;draw()}),cancel())),x.mode==='hidden'?note('الصفحة مخفية عن الزوار'):out)
 }draw()
}
function menus(){
 const groups=stack();
 function draw(){
  groups.replaceChildren();
  data.menus.forEach(g=>{
   const items=stack();
   function render(){
    items.replaceChildren();
    g.items.forEach((i,n)=>items.append(toggle((n+1)+' · '+(i.ar||'رابط جديد'),names(i),picker(i,'url','عنوان الرابط'),move(g.items,i,render))))
   }
   render();
   const tile=box(apart(title(g.ar||'قائمة جديدة'),move(data.menus,g,draw)),grid(field(g,'ar','اسم القائمة'),field(g,'en','الاسم بالإنجليزية')),select('المكان',{header:'روابط في الشريط العلوي',group:'قائمة منسدلة في الأعلى',footer:'قائمة أسفل الموقع'},g.place,v=>{g.place=v;changed()}),items,btn('＋ إضافة رابط',()=>{g.items.push({ar:'',en:'',url:'/'});changed();render();items.lastChild.open=true;items.lastChild.scrollIntoView({block:'center'})}));
   groups.append(tile)
  })
 }
 draw();main.append(apart(title('ترتيب القوائم'),btn('＋ قائمة جديدة',()=>{data.menus.push({place:'group',items:[],ar:'قائمة جديدة',en:''});changed();draw();groups.lastChild.scrollIntoView({block:'center'})},'solid')),hint('اضغط على أي رابط لتعديله أو نقله. تظهر القوائم المنسدلة عند إضافة روابط إليها.'),groups)
}
function profile(){
 const o=data.profile;
 const layout=stack(),labels={hero:'الواجهة الترحيبية',hotspot:'الهوت سبوت',shortcuts:'الروابط السريعة',android:'تطبيقات أندرويد',featured:'المشاريع المميزة',about:'نبذة عني',services:'الخدمات',tools:'الأدوات',blog:'المقالات',news:'أخبار المشاريع',cta:'التواصل'};
 function arrange(){
  layout.replaceChildren();
  for(const section of data.home)layout.append(apart(hint(labels[section.id]),row(move(data.home,section,arrange,false),btn(section.visible?'إخفاء':'إظهار',()=>{section.visible=!section.visible;changed();arrange()},section.visible?'calm':'solid'))))
 }
 arrange();main.append(toggle('ترتيب أقسام الصفحة الرئيسية وإظهارها',layout));
 main.append(box(title('الهوية البصرية'),field(o,'brand','اسم الموقع'),grid(picker(o,'logo','الشعار','image'),picker(o,'photo','الصورة الشخصية','image')),brandPalette(o),btn('استعادة لون الموقع',()=>{o.accent='';changed();go('profile')})),
 box(title('المحتوى الرئيسي'),field(o,'hero','عنوان الرئيسية · اتركه فارغًا للتصميم الأصلي'),field(o,'heroEn','بالإنجليزية'),field(o,'intro','نبذة عنّي','area'),field(o,'introEn','النبذة بالإنجليزية','area'),field(o,'skills','المهارات مفصولة بفاصلة'),picker(o,'cv','ملف السيرة الذاتية PDF','cv')),
 box(title('معلومات التواصل'),field(o,'email','البريد الإلكتروني','email'),field(o,'whatsapp','رابط واتساب','','https://wa.me/…'),field(o,'github','رابط حساب GitHub')))
}
function projects(){
 main.append(apart(title('المشاريع والتطبيقات'),btn('＋ إضافة مشروع',()=>newPage('android'),'solid')));
 for(const x of data.pages.filter(v=>v.listing))main.append(item(x.ar,pathOf(x.id),btn('تعديل',()=>go('edit',x.id))));
 main.append(hint('هذه البيانات تخص بطاقات المشاريع. لتعديل المحتوى الإضافي افتح صفحة المشروع من «الصفحات».'))
 for(const p of data.projects){
  const thumb=image(p.cover||'/assets/projects/'+p.id+'-78.webp');
  main.append(box(thumb,toggle(p.ar,names(p),descriptions(p),picker(p,'cover','غلاف مخصّص · اتركه فارغًا للصورة الأصلية','image'),btn('تعديل صفحة المشروع',()=>go('edit','projects/'+p.id)))))
 }
}
function choose(old,mode,done){
 const input=el('input');input.type='file';
 input.accept=old?'.'+old.split('.').pop():mode==='image'?'.png,.jpeg,.jpg,.webp':mode==='cv'?'.pdf':'.jpg,.jpeg,.webp,.png,.pdf,.docx,.pptx,.xlsx,.txt,.zip,.apk';
 input.onchange=()=>{
  const f=input.files[0];if(!f)return;
  let ext=f.name.split('.').pop().toLowerCase();
  if(!input.accept.split(',').includes('.'+ext)||!f.size||f.size>8*1024*1024)return show('اختر ملفًا من النوع المطلوب بحجم لا يتجاوز ٨ ميغابايت.',true);
  const path=old||('/'+(imagePath(f.name)?'uploads':'attachments')+'/'+freshId()+'.'+ext);
  if(old&&!ask('استبدال الملف في مكانه؟ سيتغير في كل الصفحات التي تستخدمه عند النشر.'))return;
  if(urls.has(path))URL.revokeObjectURL(urls.get(path));
  urls.set(path,URL.createObjectURL(f));
  pending.set(path,{action:files.some(x=>x.path===path)?'replace':'add',file:f});
  data.labels[path]=f.name.slice(0,170);changed();done(path)
 };
 input.click()
}
function library(){
 const holder=wrap('');
 const q=browse('البحث عن ملف',allFiles().map(f=>({f,search:fileName(f)+' '+f.path})),holder,({f})=>{
  const used=catalog.used.includes(f.path);
  const rowItem=item(fileName(f),Math.ceil(f.size/1024)+' KB'+(used?' · مرتبط بمحتوى أصلي':'')+(pending.has(f.path)?' · بانتظار النشر':''),btn('إدارة',()=>{
   const o={label:fileName(f)};
   const del=btn('حذف',()=>{
    if(used||!ask('حذف الملف عند النشر؟ تأكد من عدم مشاركته في روابط خارجية.'))return;
    const copy=structuredClone(data);delete copy.labels[f.path];
    if(JSON.stringify(copy).includes(f.path)){dialog.close();show('هذا الملف مرتبط بمحتوى في اللوحة. غيّر الارتباط أولًا.',true);return}
    if(files.some(x=>x.path===f.path))pending.set(f.path,{action:'delete'});else pending.delete(f.path);
    delete data.labels[f.path];changed();dialog.close();go('files')
   },'bad');del.disabled=used;
   const link=el('a','', 'فتح الملف ↗');link.href=urls.get(f.path)||f.path;link.target='_blank';link.rel='noopener';
   pop(apart(title('إدارة الملف'),cancel()),field(o,'label','اسم العرض في المكتبة'),hint(f.path),row(btn('حفظ الاسم',()=>{data.labels[f.path]=o.label;changed();dialog.close();go('files')},'solid'),btn('نسخ الرابط',async e=>{try{await navigator.clipboard.writeText(location.origin+f.path);e.target.textContent='تم النسخ'}catch{prompt('انسخ الرابط',location.origin+f.path)}}),link),row(btn('استبدال بنفس الصيغة',()=>{dialog.close();choose(f.path,'',()=>go('files'))}),del),used?hint('أزل رابط الملف من المقال أو المشروع أولًا.'):hint('يحافظ الاستبدال على نفس الرابط.'))
  }),imagePath(f.path)?image(f.path):null);
  return rowItem
 });
 main.append(box(apart(title('الصور والمرفقات'),btn('＋ رفع ملف',()=>choose(null,'',()=>go('files')),'solid')),hint('الملفات عامة عند النشر. الحد ٨ ميغابايت للملف و١٢ ميغابايت للدفعة. لا ترفع أسرارًا أو مفاتيح.'),q,holder))
}
function backup(){
 const input=el('input');input.type='file';input.accept='.json';
 input.onchange=async()=>{
  try{
   if(!input.files.length)return;
   if(input.files[0].size>800000)throw Error();
   const d=JSON.parse(await input.files[0].text());
   if(d.version!==1||!d.profile||!d.labels||!['pages','menus','projects','home'].every(k=>Array.isArray(d[k])))throw Error();
   if(!ask('استعادة المحتوى والإعدادات في المسودة وإلغاء التعديلات الحالية؟'))return;
   reset();data=d;changed();go('home');show('استعدت المسودة. راجعها قبل النشر.')
  }catch{show('تعذّر قراءة النسخة الاحتياطية.',true)}
 };
 main.append(box(title('نسخة من إعدادات الموقع'),note('تشمل الصفحات والقوائم وإعدادات الهوية والروابط. الصور والمرفقات والمقالات والطلبات تُحفظ بشكل منفصل. استخدم نسخة موثوقة فقط.'),btn('تنزيل النسخة المنشورة',()=>download(base),'solid'),btn('تنزيل المسودة الحالية',()=>download(data)),title('استعادة نسخة'),input))
}
function download(d){
 const a=el('a');a.download='DevAhmad-site-'+new Date().toISOString().slice(0,10)+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function review(instant=false){
 const bodyText=JSON.stringify(data.visual||{});
 for(const [p,op] of pending)if(op.crop&&!bodyText.includes(p)&&!JSON.stringify([data.profile,data.pages,data.projects,data.menus]).includes(p)){
  pending.delete(p);delete data.labels[p]
 }
 const summary=stack();
 for(const k of new Set([...Object.keys(base.visual||{}),...Object.keys(data.visual||{})]))if(JSON.stringify(base.visual?.[k])!==JSON.stringify(data.visual?.[k]))summary.append(note('تعديل بصري · '+k));
 
 for(const [k,label] of Object.entries({home:'ترتيب الرئيسية',menus:'القوائم',profile:'الهوية والتواصل',projects:'بطاقات المشاريع',labels:'أسماء الملفات'}))if(JSON.stringify(data[k])!==JSON.stringify(base[k]))summary.append(note('• '+label));
 for(const p of data.pages){
  const orig=base.pages.find(t=>t.id===p.id);
  if(JSON.stringify(p)!==JSON.stringify(orig))summary.append(note((p.mode==='hidden'?'إخفاء':!orig&&p.id.startsWith('p/')?'إضافة':'تعديل')+' · '+p.ar))
 }
 for(const p of base.pages)if(!data.pages.find(t=>t.id===p.id))summary.append(note((p.id.startsWith('p/')?'حذف':'إعادة ضبط')+' · '+p.ar))
 for(const [path,op] of pending)summary.append(note(({add:'رفع',replace:'استبدال',delete:'حذف'})[op.action]+' · '+(op.file?.name||path)));
 if(!summary.childElementCount){forgetDraft();dirty=false;bar();show('لا توجد تغييرات.');return}
 const err=note('');err.style.color='#ffd2ad';
 const send=btn('نشر الآن',async()=>{
  if(locked)return;
  locked=true;dialog.inert=true;send.textContent='جارٍ الحفظ…';
  try{
   const form=new FormData();form.set('rev',rev);form.set('data',JSON.stringify(data));form.set('ops',JSON.stringify([...pending].map(([path,op],i)=>{if(op.file)form.set('file'+i,op.file);return {path,action:op.action}})));
   const d=await request({method:'POST',body:form,headers:{'X-Editor':'site'}});
   forgetDraft();rev=d.rev;files=allFiles();base=structuredClone(data);pending.clear();dirty=false;dialog.close();go('home');show(d.unchanged?'النسخة مطابقة.':'تم الحفظ على GitHub. انتظر اكتمال نشر Cloudflare قبل معاينة الموقع.');
  }catch(e){err.textContent=e.message}
  finally{locked=false;dialog.inert=false;send.textContent='نشر الآن'}
 },'solid');
 pop(title('مراجعة التغييرات'),summary,hint('ستُحفظ التغييرات على الفرع الرئيسي وسيبدأ نشر الموقع. تأكد من المرفقات قبل المتابعة.'),err,row(send,cancel()),btn('تنزيل الإعدادات السابقة',()=>download(base),'calm'));if(instant===true)send.click()
}
async function request(opt={}){
 const r=await fetch('/api/editor-site',{cache:'no-store',credentials:'same-origin',...opt});
 const d=await r.json().catch(()=>({error:'تعذّر قراءة استجابة الخادم.'}));
 if(!r.ok||d.error)throw Error(d.error||'تعذّر الحفظ');return d
}
function go(which,key){
 unopened=null;screen=which;current=key;top.replaceChildren(apart(el('h2','',titles[which]||'تحرير الصفحة'),which==='home'?btn('تحديث',()=>{if(!dirty||ask('إلغاء المسودة وتحميل آخر نسخة؟')){reset();data=null;load()}}):btn(which==='edit'?'رجوع للصفحات':'إدارة الموقع',()=>go(which==='edit'?'pages':'home'),'calm')));
 main.replaceChildren();show();({home,pages,edit,menus,profile,projects,files:library,backup})[which](key);bar();
 if(top.getBoundingClientRect().top<0)top.scrollIntoView({block:'start'})
}
async function load(){
 if(loading||data)return;
 loading=true;main.replaceChildren();bottom.replaceChildren();top.replaceChildren();show('جارٍ تحميل الموقع…');
 try{
  const [d,meta]=await Promise.all([request(),fetch('/editor/catalog.json',{cache:'no-store'}).then(r=>r.json())]);
  base=d.data;files=d.files;rev=d.rev;catalog=meta;reset();go('home');await offer();
  const url=new URL(location.href),page=url.searchParams.get('page'),lang=url.searchParams.get('lang')==='en'?'en':'ar';
  if(page&&url.searchParams.get('tab')==='site'&&screen==='home'&&!id('sitePanel').hidden){
   url.searchParams.delete('page');url.searchParams.delete('lang');history.replaceState(null,'',url);
   const open=()=>{
    if(![...allPages(),...(catalog.articles||[])].some(p=>p.id===page&&p.mode!=='hidden'))return show('هذه الصفحة غير متاحة للتحرير. اختر صفحة أخرى من القائمة.',true);
    studio(page,lang)
   };
   if(!lastDraft)open();
   else if(lastDraft.rev===rev&&!dirty){
    const old=lastDraft;
    main.prepend(box(title('تعديل الصفحة المحددة'),note('لديك مسودة على هذا الجهاز. يمكنك استكمال التعديل دون فقدانها.'),btn('استرجاع المسودة وتعديل الصفحة',()=>{
     if(dirty||old!==lastDraft)return;
     data=structuredClone(old.data);pending=new Map(old.ops);
     for(const [path,op] of pending)if(op.file)urls.set(path,URL.createObjectURL(op.file));
     lastDraft=null;changed();go('home');open()
    },'solid')))
   }else show('راجع المسودة المحفوظة أولًا قبل بدء تعديلات جديدة.',true)
  }
 }catch(e){show(e.message,true);main.append(btn('إعادة المحاولة',load))}
 finally{loading=false}
}
window.openSiteManager=load;
dialog.addEventListener('cancel',e=>{if(locked)e.preventDefault()});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
})();
