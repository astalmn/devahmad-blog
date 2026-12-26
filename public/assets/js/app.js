const $=(s,root=document)=>root.querySelector(s),all=(s,root=document)=>[...root.querySelectorAll(s)];
const en=document.documentElement.lang==='en',L=Number(en),T=(a,b)=>en?b:a,root=T('/','/en/'),lang=T('ar','en');
const D=async path=>{const res=await fetch(path);if(!res.ok)throw Error(path);return res.json()};
const get=(k,d='')=>{try{return JSON.parse(localStorage.getItem('da:'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('da:'+k,JSON.stringify(v));return true}catch{notify(T('تعذّر الحفظ المحلي','Local storage unavailable'));return false}};
const norm=s=>s.toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').trim();
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
const anchor=(url,title)=>{const a=el('a',title,'link');a.href=url;return a};
let timeout;
function notify(s){const node=$('#notice');node.textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>node.textContent='',2500)}
async function copy(s){
 try{await navigator.clipboard.writeText(s);notify(T('تم النسخ','Copied'))}
 catch{const t=el('textarea');t.value=s;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();if(ok)notify(T('تم النسخ','Copied'));else prompt(T('انسخ النص','Copy text'),s)}
}
const nav=$('#nav'),menu=$('#menu'),modal=$('#modal'),panel=$('#panel'),close=$('#close');
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
const cycle=()=>{
 const values=['dark','light','auto'],next=(values.indexOf(document.documentElement.dataset.pref)+1)%3;
 window.applyTheme(values[next]);paintTheme();notify(T(['داكن','فاتح','تلقائي'],['Dark','Light','Automatic'])[next])
};
const paintTheme=()=>{
 const mode=document.documentElement.dataset.pref||'dark';
 const path={light:'M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10 M12 2v2M12 20v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',dark:'M20.9 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 10.9 11Z',auto:'M3 4h18v13H3zM12 17v4m-5 0h10'};
 $('#theme path').setAttribute('d',path[mode]||path.dark);
 const label=T('تغيير المظهر الحالي · ','Change theme · ')+({dark:T('ليلي','Dark'),light:T('نهاري','Light'),auto:T('تلقائي','Auto')})[mode];
 $('#theme').title=label;$('#theme').setAttribute('aria-label',label);
};
$('#theme').onclick=cycle;paintTheme();
const progress=$('.progress'),up=$('#up');
function scrollUpdate(){if(progress){let r=$('#reader').getBoundingClientRect();progress.style.transform='scaleX('+Math.max(0,Math.min(1,(100-r.top)/Math.max(1,r.height-innerHeight+140)))+')'}}
addEventListener('scroll',scrollUpdate,{passive:true});up.onclick=()=>scrollTo(0,0);scrollUpdate();
function open(title,cls=''){
 $('#dialogtitle').textContent=title;panel.replaceChildren();modal.className=cls;if(!modal.open)modal.showModal();modal.scrollTop=0
}
close.onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
all('[data-zoom]').forEach(b=>b.onclick=()=>{open($('h1').textContent,'image');const im=el('img');im.src=b.dataset.zoom;im.alt=$('h1').textContent;panel.append(im)});
const params=new URLSearchParams(location.search);
if($('.lang')&&!params.has('category'))$('.lang').href+=location.search+location.hash;
const filter=$('#filter'),saved=()=>get('saved',[]);
if(filter){
 const cards=all('[data-group]'),filters=all('[data-filter]');
 let group=filters.some(b=>b.dataset.filter===params.get('category'))?params.get('category'):'';
 function redraw(){
  const q=norm(filter.value);let n=0;
  cards.forEach(c=>{const matches=!group||(group==='saved'?saved().includes(c.dataset.key):c.classList.contains('post')?c.dataset.group===group:c.dataset.group.split(' ').includes(group));
  c.hidden=!matches||!norm(c.textContent+' '+c.dataset.key+' '+(c.dataset.tags||'')).includes(q);if(!c.hidden)n++});
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===group)));$('#none').hidden=!!n
 }
 filters.forEach(b=>b.onclick=()=>{group=b.dataset.filter;redraw()});filter.oninput=redraw;addEventListener('pageshow',redraw);redraw();
}
if($('#reader')){
 const reader=$('#reader'),id=reader.dataset.id,button=$('#save');
 function sync(){const has=saved().includes(id);button.textContent=has?T('إزالة من المفضلة','Unsave'):T('حفظ','Save');button.setAttribute('aria-pressed',String(has))}
 sync();button.onclick=()=>{const s=new Set(saved());if(s.has(id))s.delete(id);else s.add(id);save('saved',[...s]);sync()};
 $('#share').onclick=async()=>{if(!navigator.share)return copy(location.href);try{await navigator.share({title:document.title,url:location.href})}catch(e){if(e.name!=='AbortError')copy(location.href)}};
 $('#copy').onclick=()=>copy(location.href);$('#print').onclick=()=>print();
 $('#read').onclick=()=>{const state=document.body.classList.toggle('focus');$('#read').textContent=state?T('إنهاء القراءة','Exit focus'):T('وضع القراءة','Focus mode');$('#read').setAttribute('aria-pressed',state)};
 const size=step=>{const v=Math.min(30,Math.max(15,get('font',18)+step));reader.style.setProperty('--reading',v+'px');if(step)save('font',v)};
 size(0);$('#bigger').onclick=()=>size(1);$('#smaller').onclick=()=>size(-1);
 all('.prose h2,.prose h3').forEach((h,i)=>{if(!h.id)h.id='part-'+i;const a=anchor('#'+h.id,h.textContent);a.dir='auto';$('#toc').append(a)});
 $('#toc').hidden=!$('#toc a');
 all('pre code').forEach(c=>{const b=el('button',T('نسخ الكود','Copy code'));b.onclick=()=>copy(c.textContent);c.before(b)});
 if($('#comments'))import('./comments.js').then(m=>m.init(id,$('h1').textContent))
}
if(document.body.dataset.tool)import('./tools.js').then(m=>m.start(document.body.dataset.tool,T,copy)).catch(()=>$('#work').textContent=T('تعذّر تحميل الأداة. حدّث الصفحة.','Reload to try again.'));
const config=Promise.all([D('/data/profile.json'),D('/locales/'+lang+'.json')]).catch(()=>null);
if($('#request')){
 const f=$('#request');if(/^[0-5]$/.test(params.get('type')||''))f.elements.type.value=params.get('type');
 f.onsubmit=async event=>{
  event.preventDefault();const data=await config;if(!data)return notify(T('تعذر فتح الطلب','Unable to load'));
  const entries=[...f.elements].filter(c=>c.name);
  if(entries.some(c=>c.required&&!c.value.trim()))return notify(T('أكمل البيانات المطلوبة','Fill out all required fields'));
  const text=T('مرحبًا أحمد، أود مناقشة هذا المشروع','Hi Ahmad, here is my project brief')+'\n\n'+entries.filter(c=>c.value.trim()).map(c=>c.parentElement.firstChild.textContent+' — '+(c.name==='type'?c.selectedOptions[0].textContent:c.value.trim())).join('\n');
  open(T('راجع تفاصيل طلبك','Review your brief'));const msg=el('div',text,'result'),send=anchor(data[0].whatsapp+'?text='+encodeURIComponent(text),T('فتح واتساب','Open WhatsApp'));send.target='_blank';send.rel='noopener noreferrer';const edit=el('button',T('تعديل','Edit'));edit.onclick=()=>modal.close();panel.append(msg,send,edit)
 }
}
async function finder(target,labels){
 const input=el('input'),results=el('div',undefined,'results');input.type='search';input.placeholder=labels.search;input.setAttribute('aria-label',labels.search);
 target.append(input,results);input.focus();input.value=params.get('q')||'';
 const items=(await D('/data/search.json')).filter(i=>i.lang===lang);
 const type=el('select');type.setAttribute('aria-label',T('تصفية النتائج','Filter results'));
 const any=el('option',T('جميع الأقسام','All sections'));any.value='';type.append(any);
 for(const group of new Set(items.map(i=>i.group))){const o=el('option',group);o.value=group;type.append(o)}
 const count=el('small');count.setAttribute('role','status');results.before(type,count);
 
 const show=()=>{const q=norm(input.value).split(/\s+/);results.replaceChildren();
 for(const item of items){
 if((type.value&&type.value!==item.group)||!q.every(w=>norm(item.title+' '+item.description+' '+item.url+' '+item.group+' '+(item.keywords||'')).includes(w)))continue;
 const a=anchor(item.url,item.title);a.prepend(el('small',item.group));results.append(a)
 }
 count.textContent=T('عدد النتائج ','Results ')+results.children.length;if(!results.children.length)results.textContent=labels.empty};type.onchange=show;
 input.oninput=show;input.onkeydown=e=>{if(e.key==='Enter')$('a',results)?.click()};show()
}
async function assistant(p,labels){
 const faq=await D('/data/assistant.json');
 if(!modal.open||modal.dataset.type!=='ask')return;
 const chat=el('div'),form=el('form'),input=el('input'),buttons=el('div',undefined,'actions');chat.id='messages';chat.setAttribute('aria-live','polite');
 input.placeholder=labels.prompt;input.maxLength=250;input.required=true;input.setAttribute('aria-label',labels.prompt);
 const answer=q=>{
  const qn=norm(q);if(!qn)return;
  const item=faq.find(x=>x.q?.[L]===q)||[...faq].reverse().find(x=>x.terms.some(w=>qn.includes(w)));
  chat.append(el('div',q,'question'));
  const response=el('div',item?.text?.[L]||({email:p.email,intro:p.intro[L],skills:p.skills.join(' · ')})[item?.key]||labels.unknown);
  if(item)response.append(el('br'),anchor(root+item.path+'/',T('التفاصيل ←','See details →')));
  chat.append(response);input.value='';chat.scrollTop=chat.scrollHeight;input.focus()
 };
 faq.filter(x=>x.q).forEach(x=>{const b=el('button',x.q[L]);b.onclick=()=>answer(x.q[L]);buttons.append(b)});
 form.append(input,el('button',labels.send,'btn'));form.onsubmit=e=>{e.preventDefault();answer(input.value)};
 panel.append(el('p',labels.local),buttons,chat,form,anchor('/apps/ask-devahmad/',T('فتح تطبيق Ask DevAhmad AI','Launch Ask DevAhmad AI')));input.focus()
}
async function launch(type){
 const data=await config;if(!data)return notify(T('تعذر تحميل المعلومات','Data unavailable'));
 const [p,labels]=data;modal.dataset.type=type;
 open(type==='find'?labels.search:labels[type]);
 try{if(type==='find')await finder(panel,labels);else if(type==='ask')await assistant(p,labels)}catch{panel.textContent=labels.offline}
}
all('[data-open]').forEach(b=>b.onclick=()=>launch(b.dataset.open));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();launch('find')}});
if($('.finder'))config.then(d=>finder($('.finder'),d[1])).catch(()=>$('.finder').textContent=T('تعذّر البحث','Search unavailable'));
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
export {};

/* Android projects */
const trialButton=$('[data-trial]');
if(trialButton){
 let requestNumber=0;
 modal.addEventListener('close',()=>{
  requestNumber++;if(modal.classList.contains('labWindow'))panel.replaceChildren();
 });
 trialButton.onclick=async()=>{
  const key=trialButton.dataset.trial,request=++requestNumber;
  open($('h1').textContent,'labWindow');
  panel.append(el('p',T('جارٍ تجهيز التجربة…','Preparing the trial…')));
  try{
   const data=await D('/data/'+key+'.json');
   if(request!==requestNumber||!modal.open||!modal.classList.contains('labWindow'))return;
   if(typeof data.html!=='string')throw Error();
   const frame=el('iframe');frame.title=$('h1').textContent;
   frame.setAttribute('sandbox','allow-scripts allow-downloads allow-modals');
   frame.referrerPolicy='no-referrer';
   frame.srcdoc=data.html;panel.replaceChildren(frame);
  }catch{
   if(request===requestNumber&&modal.open)panel.replaceChildren(el('p',T('تعذر فتح التجربة. تحقق من الاتصال وحاول مجددًا.','Unable to open the trial. Check the connection and retry.')))
  }
 };
}
const viewport=$('.shots');
if(viewport){
 const shots=all('.shot',viewport);
 const step=()=>Math.abs(shots[1]?.offsetLeft-shots[0].offsetLeft)||shots[0].offsetWidth;
 const slide=direction=>viewport.scrollBy({left:(en?1:-1)*direction*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 $('#nextShot').onclick=()=>slide(1);$('#previousShot').onclick=()=>slide(-1);
 function arrows(){
  const at=Math.abs(viewport.scrollLeft);
  $('#previousShot').disabled=at<2;$('#nextShot').disabled=at+viewport.clientWidth>=viewport.scrollWidth-2
 }
 viewport.addEventListener('scroll',arrows,{passive:true});addEventListener('resize',arrows);arrows();
 function viewShot(i){
  open($('h1').textContent,'shotWindow');
  const picture=el('img'),caption=el('p'),controls=el('div',undefined,'shotSteps');
  const back=el('button',T('السابق','Previous')),next=el('button',T('التالي','Next')),count=el('b');
  count.dir='ltr';caption.setAttribute('aria-live','polite');
  function change(by){
   i=(i+by+shots.length)%shots.length;
   const src=$('img',shots[i]);picture.src=src.src;picture.alt=caption.textContent=src.alt;count.textContent=(i+1)+' / '+shots.length
  }
  back.onclick=()=>change(-1);next.onclick=()=>change(1);
  controls.append(back,count,next);panel.append(picture,caption,controls);change(0);
  let start=null;picture.ontouchstart=e=>start=e.touches[0].clientX;
  picture.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(start!=null&&Math.abs(dx)>42)change((dx>0?1:-1)*(en?-1:1));start=null};
  const keypress=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change((e.key==='ArrowRight'?1:-1)*(en?1:-1))}};
  modal.addEventListener('keydown',keypress);modal.addEventListener('close',()=>modal.removeEventListener('keydown',keypress),{once:true})
 }
 shots.forEach((b,i)=>b.onclick=()=>viewShot(i))
}

if($('#hotspot-guide')){
 const selector=$('#hg-theme'),opts=all('option',selector);
 const showPaths=()=>{
  const opt=opts.find(o=>o.value===selector.value)||opts[0];
  all('[data-dir]').forEach(n=>n.textContent=opt.dataset.folder);
  all('[data-archive]').forEach(n=>n.textContent=opt.dataset.file);
  $('#hg-back').href=root+'hotspot/'+opt.value+'/';
  $('.lang').href=(en?'/':'/en/')+'hotspot/setup/?theme='+opt.value;
  return opt
 };
 selector.value=opts.find(o=>o.value===params.get('theme'))?.value||opts[0].value;
 showPaths();
 selector.onchange=()=>{
  const opt=showPaths();
  if(!document.body.hasAttribute('data-demo'))history.replaceState(null,'',root+'hotspot/setup/?theme='+opt.value)
 };
 $('#hg-print').onclick=()=>window.print();
}
