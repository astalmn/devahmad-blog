// DevAhmad orders, moderated reviews and aggregate counters
const bizDemo=document.body.hasAttribute('data-demo');
const bizLabel=T('معاينة محلية فقط، لا ترسل بيانات حقيقية.','Local preview only. Use sample data.');
const bizMessage=e=>e.status===429?T('طلبات كثيرة، جرّب بعد عشر دقائق.','Try again in ten minutes.'):e.status===404?T('الرمز غير موجود، تأكد منه.','Code not found.'):e.status===403?T('سجّل دخولك بحساب المالك.','Sign in as the owner.'):e.status===409?T('تغيّرت الحالة، حدّث الصفحة.','Status changed. Reload the page.'):T('تعذّر الاتصال بالخدمة. حاول لاحقًا.','Service unavailable. Try again later.');
async function bizCall(d){
 const read=typeof d==='string';
 if(bizDemo){
  let owner=window;
  try{if(parent!==window&&parent.current)owner=parent}catch{}
  const key='devahmad-preview-orders-v7';
  if(!owner.daPreview&&owner===window)try{
    const stored=JSON.parse(sessionStorage.getItem(key)||'null');
    if(Array.isArray(stored?.orders)&&Array.isArray(stored?.reviews))owner.daPreview=stored
  }catch{}
  const store=owner.daPreview??={orders:[],reviews:[]};
  const persistPreview=()=>{if(owner===window)try{sessionStorage.setItem(key,JSON.stringify(store))}catch{}};
  
  if(read&&d.startsWith('reviews')){
   const topic=new URLSearchParams(d).get('subject');
   return {reviews:store.reviews.filter(x=>x.state==='approved'&&(!topic||x.subject===topic))}
  }
  if(read)return {};
  const now=Date.now();
  if(d.action==='order'){
   const code='DEMO-'+String(store.orders.length+1).padStart(4,'0');
   store.orders.unshift({...d,id:store.orders.length+1,state:'new',code,created:now,updated:now});persistPreview();return {code}
  }
  if(d.action==='track')return store.orders.find(o=>o.code===d.code)||Promise.reject({status:404});
  if(d.action==='review'){store.reviews.unshift({...d,id:store.reviews.length+1,state:'pending',created:now});persistPreview();return {}}
  if(d.action==='admin')return store;
  if(['moderate','update'].includes(d.action)){
   const row=store[d.action==='update'?'orders':'reviews'].find(x=>x.id===d.id);
   row.state=d.state;row.updated=now;persistPreview();
  }
  return {}
 }
 const res=await fetch('/api/business'+(read?'?view='+d:''),read?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d),keepalive:d.action==='hit'});
 if(!res.ok)throw res;return res.json()
}
function bindTicket(form,read){
 const box=el('div',undefined,'bizTicket'),message=el('div'),register=el('button',T('تسجيل الطلب والحصول على رمز تتبّع','Register order and get tracking code'),'btn outline');
 register.type='button';message.setAttribute('role','status');
 box.append(el('p',bizDemo?bizLabel:T('خيار إضافي يحفظ اسمك ووسيلة التواصل وتفاصيل الطلب لدى أحمد. يلزم ملء الاسم ووسيلة التواصل. الشعار يُرسل عبر واتساب.','Optional registration stores your name, contact and request with Ahmad. Name and contact are required. Attach logos on WhatsApp.')),register,message,anchor(root+'track/',T('تتبّع طلب سابق','Track an order')));form.append(box);
 form.addEventListener('input',()=>{if(!register.dataset.busy)register.disabled=false});
 if(form.id==='hs-orderForm')form.closest('dialog').addEventListener('close',()=>{if(!register.dataset.busy){register.disabled=false;message.replaceChildren()}});
 register.onclick=async()=>{
  if(register.disabled||!form.reportValidity())return;
  const data=read();
  if(!data.customer.trim()||!data.contact.trim()){message.textContent=T('أدخل اسمك ووسيلة التواصل.','Enter name and contact.');return}
  register.disabled=true;register.dataset.busy='1';message.textContent=T('جارٍ التسجيل…','Registering…');
  try{
   const {code}=await bizCall({action:'order',...data});
   const b=el('button',T('نسخ الرمز','Copy code'),'btn outline');b.type='button';b.onclick=()=>copy(code);
   const c=el('code',code);c.dir='ltr';
   message.replaceChildren(el('p',bizDemo?T('رمز مؤقت حتى إغلاق المعاينة','Temporary preview code'):T('تم التسجيل. احفظ الرمز ولا تشاركه علنًا.','Registered. Keep this code private.')),c,b);
   
  }catch(e){message.textContent=bizMessage(e);register.disabled=false}
  finally{delete register.dataset.busy}
 }
}
(()=>{
 const service=$('[data-service]')?.dataset.service,lab=$('[data-lab]')?.dataset.lab,view=$('.biz'),req=$('#request');
 if(req)bindTicket(req,()=>{const f=new FormData(req),sel=$('select',req);return {customer:f.get('person'),contact:f.get('email'),design:'project',details:[sel.options[sel.selectedIndex].textContent,f.get('brief'),f.get('budget'),f.get('duration')].filter(Boolean).join('\n')}});
 const apps={'logic-design':'Logic Design Lab','smart-circuit':'Smart Circuit Lab'},topics={...apps,hotspot:T('الهوت سبوت','Hotspot'),services:T('الخدمات','Services')};
 const states={new:T('تم الاستلام','Received'),review:T('قيد المراجعة','In review'),working:T('قيد التنفيذ','In progress'),ready:T('جاهز للتسليم','Ready'),done:T('تم التسليم','Delivered'),cancelled:T('ملغى','Cancelled')};
 const moderation={pending:T('بانتظار المراجعة','Pending'),approved:T('منشور','Approved'),rejected:T('مرفوض','Rejected')};
 const hit=(event,asset)=>{if(!bizDemo)bizCall({action:'hit',event,asset}).catch(()=>{})};
 if(service!=='manage'){hit('view','site');if(lab)hit('open',lab)}
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('[data-trial],a[download]');
  if(!link)return;
  const asset=link.dataset.trial||link.getAttribute('download')?.split('.')[0];
  if(Object.hasOwn(apps,asset))hit(link.dataset.trial?'trial':'download',asset)
 },true);
 if(bizDemo&&document.querySelector('.bizNav'))document.querySelector('.bizNav').append(anchor(root+'manage/',T('تجربة الإدارة','Preview dashboard')));
 if(!view)return;
 const node=(tag,txt,cls)=>el(tag,txt,cls),card=()=>node('div',undefined,'card pad'),grid=()=>node('div',undefined,'bizGrid');
 const add=(p,...nodes)=>{p.append(...nodes);return p},title=t=>node('h2',t),btn=t=>node('button',t,'btn'),note=t=>node('p',t,'bizNote');
 const date=n=>new Date(n).toLocaleString(en?'en-GB':'ar-EG');
 const nav=node('div',undefined,'bizNav');
 for(const [p,n] of [['reviews',T('آراء العملاء','Reviews')],['stats',T('الإحصائيات','Activity')],['track',T('تتبّع طلبك','Track order')],['hotspot',T('التصاميم','Designs')]])if(p!==service)nav.append(anchor(root+p+'/',n));
 if(bizDemo&&service!=='manage')nav.append(anchor(root+'manage/',T('تجربة الإدارة','Preview dashboard')));
 view.after(nav);
 const choices=(values,value)=>{const s=node('select');for(const [v,n] of Object.entries(values)){const o=node('option',n);o.value=v;o.selected=v===value;s.append(o)}return s};
 const input=(type,size)=>{const i=node(type);i.required=true;i.maxLength=size;return i};
 const label=(t,i)=>add(node('label',t),i);
 const msg=()=>{const m=node('div');m.setAttribute('role','status');return m};
 const codes={custom:T('تصميم خاص','Custom design'),project:T('مشروع','Project')};
 if(bizDemo)view.append(note(bizLabel));
 if(service==='track'){
  const f=node('form',undefined,'card pad bench'),code=input('input',40),res=msg(),b=btn(T('عرض الحالة','Show status'));
  code.dir='ltr';code.placeholder=bizDemo?'DEMO-0001':'DA-…';code.autocomplete='off';
  f.append(label(T('رمز التتبّع','Tracking code'),code),b,res);view.append(f);
  f.onsubmit=async e=>{e.preventDefault();b.disabled=true;
   try{const r=await bizCall({action:'track',code:code.value.trim().toUpperCase()});
    const line=node('ol',undefined,'bizSteps'),keys=Object.keys(states);
    for(const [i,k] of keys.entries()){
     if(k==='cancelled'&&r.state!==k)continue;
     if(r.state==='cancelled'&&k!=='cancelled')continue;
     const item=node('li',states[k]);if(r.state===k)item.setAttribute('aria-current','step');line.append(item)
    }
    res.replaceChildren(title(codes[r.design]||r.design),line,node('p',T('آخر تحديث · ','Last update · ')+date(r.updated)))
   }catch(x){res.textContent=bizMessage(x)}finally{b.disabled=false}
  }
 }
 const demo=T('بيانات تجريبية للتوضيح','Illustrative sample data');
 const exampleStats=[['view','site',6210],['open','logic-design',842],['trial','logic-design',436],['download','logic-design',218],['open','smart-circuit',1035],['trial','smart-circuit',504],['download','smart-circuit',291]].map(([event,asset,hits])=>({event,asset,hits}));
 async function stats(target){
  let data={};try{data=await bizCall('stats')}catch{target.append(note(T('عدادات الموقع غير متاحة حاليًا.','Live counters unavailable.')))}
  const sample=!data.totals?.length,all=sample?exampleStats:data.totals;
  const metric=(event,id)=>all.find(x=>x.asset===id&&x.event===event)?.hits||0;
  const stat=(count,label)=>add(node('div',undefined,'bizStat'),node('b',count.toLocaleString('en-US')),node('span',label));
  if(sample)target.append(note(demo));
  if(!lab){
   target.append(stat(metric('view','site'),T('مشاهدات الصفحات منذ التفعيل','Page views since activation')));
   const best=card(),top=data.top?.length?data.top:[{design:'HS-001',count:36},{design:'HS-007',count:24},{design:'HS-003',count:16}];
   best.append(title(T('التصاميم الأكثر طلبًا','Most requested designs')));
   if(!data.top?.length)best.append(note(demo+T(' · لا توجد طلبات فعلية معروضة',' · No live orders displayed')));
   const designs=await D('/data/hotspots.json').catch(()=>[]);
   for(const {design,count} of top){
    const d=designs.find(i=>i.id===design),track=node('div',undefined,'bizBar'),bar=node('i');
    bar.style.width=(100*count/top[0].count)+'%';track.append(bar);
    best.append(add(node('div',undefined,'row'),anchor(root+'hotspot/'+(d?d.slug+'/':''),design+' · '+(d?(en?d.latin:d.ar):'')),node('b',String(count))),track)
   }target.append(best)
  }
  for(const [id,n] of Object.entries(apps))if(!lab||lab===id){
   target.append(add(card(),title(n),add(grid(),stat(metric('open',id),T('مشاهدات الصفحة','Page views')),stat(metric('trial',id),T('تجارب المتصفح','Browser trials')),stat(metric('download',id),T('نقرات التحميل','Download clicks'))),anchor(root+'projects/'+id+'/',T('صفحة التطبيق','App page'))))
  }
  target.append(node('small',T('تُحسب النقرات عند الضغط على الزر، ولا تؤكد تثبيت التطبيق.','Clicks are counted on the site. Installations are not measured.')))
 }
 const examples=[
 {subject:'logic-design',author:T('يزن','Yazan'),message:T('جرّبت حالات بوابة XOR الأربع وقارنت الخرج بجدول الحقيقة قبل المختبر.','I tested all four XOR inputs against my truth table before the lab.')},
 {subject:'smart-circuit',author:T('ليان','Layan'),message:T('غيّرت قيمة المقاومة وشفت كيف توزّع الجهد بين المقاومتين. خطوات الحل وضّحت لي وين أخطأت.','Changing resistance helped me see the voltage split and check where my calculation went wrong.')},
 {subject:'hotspot',author:T('سامر','Samer'),message:T('معاينة الشعار على تصميمين جنب بعض سهّلت اختيار الواجهة.','Comparing my logo on two designs helped me decide.')}];
 async function reviews(){
  const list=grid(),panel=node('div');
  const heading=title(lab?T('تجارب الطلاب','Student feedback'):T('تجارب مع المشاريع','Project feedback'));
  view.append(panel);
  panel.append(heading);
  let items=[],available=true;
  try{
   const data=await bizCall('reviews'+(lab?'&subject='+lab:''));
   if(!Array.isArray(data.reviews))throw Error();
   items=data.reviews;
  }catch{
   available=false;
   panel.append(note(T('الآراء المنشورة غير متاحة حاليًا.','Published feedback is temporarily unavailable.')));
  }
  if(available&&!items.length){
   heading.textContent=T('تجارب توضيحية بشخصيات خيالية','Illustrative stories with fictional characters');
   items=examples.filter(r=>!lab||r.subject===lab);
  }
  for(const r of items){
   const entry=card(),byline=node('div'),name=node('b',r.author),topic=node('small',topics[r.subject]);
   const initial=node('span',Array.from(r.author.trim())[0]||'');
   initial.setAttribute('aria-hidden','true');
   initial.style.cssText='display:grid;place-items:center;flex:0 0 40px;height:40px;border-radius:50%;background:var(--tile);color:var(--acc);font-weight:700';
   byline.style.cssText='display:flex;align-items:center;gap:12px';
   name.dir='auto';
   topic.dir='auto';
   topic.style.display='block';
   byline.append(initial,add(node('div'),name,topic));
   const text=node('p',r.message);
   text.dir='auto';
   entry.append(byline,text);
   if(Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=5)entry.append(node('div','★'.repeat(r.stars),'bizStars'));
   list.append(entry);
  }
  if(items.length)panel.append(list);
  const f=node('form',undefined,'card pad bench'),subject=choices(topics,lab||'hotspot'),author=input('input',50),message=input('textarea',650),stars=choices({5:'★★★★★',4:'★★★★',3:'★★★',2:'★★',1:'★'},'5'),check=node('input'),status=msg(),go=btn(T('إرسال للمراجعة','Submit for review'));
  check.type='checkbox';check.required=true;
  f.append(title(T('شارك تجربتك','Share your experience')),label(T('المشروع','Project'),subject),label(T('اسم العرض','Display name'),author),label(T('تقييمك','Rating'),stars),label(T('كيف كانت تجربتك؟','Your feedback'),message),add(node('label',undefined,'bizConsent'),check,node('span',T('أوافق على نشر اسمي وتقييمي ورأيي بعد المراجعة.','I consent to publication of my display name, rating and review after approval.'))),go,status);
  panel.append(f);
  f.onsubmit=async e=>{e.preventDefault();if(!author.value.trim()||!message.value.trim()||!check.checked)return;go.disabled=true;
   try{await bizCall({action:'review',subject:subject.value,author:author.value.trim(),message:message.value.trim(),stars:+stars.value,consent:true});f.reset();status.textContent=bizDemo?bizLabel:T('وصل رأيك، شكرًا لك. بانتظار المراجعة.','Thank you. Your review is pending moderation.')}
   catch(x){status.textContent=bizMessage(x)}finally{go.disabled=false}
  }
 }
 if(service==='reviews'||lab)reviews();
 if(service==='stats'||lab){const group=node('div');view.prepend(group);stats(group)}
 if(service==='manage'){
  const area=node('div'),message=msg();let offset=0;
  view.append(area,message);
  async function load(){
   area.replaceChildren();message.textContent=T('جارٍ التحقق…','Checking…');
   try{
    const data=await bizCall({action:'admin',offset});message.textContent='';
    const buttons=node('div',undefined,'actions');
    for(const step of [-30,0,30]){
     if(step<0&&!offset||step>0&&!data.more)continue;
     const b=btn(step===0?T('تحديث','Refresh'):step<0?T('السابق','Previous'):T('التالي','Next'));b.onclick=()=>{offset+=step;load()};buttons.append(b)
    }
    area.append(buttons);
    for(const isOrder of [true,false]){
     const arr=isOrder?data.orders:data.reviews,labels=isOrder?states:moderation;
     area.append(title(isOrder?T('طلبات العملاء','Orders'):T('مراجعة الآراء','Review queue')));
     if(!arr.length)area.append(node('p',T('لا يوجد عناصر هنا.','Nothing here.')));
     for(const row of arr){
      const c=card(),select=choices(labels,row.state),b=btn(T('حفظ','Save')),status=msg();
      c.append(node('small',date(row.created)),node('h3',isOrder?row.customer+' · '+(codes[row.design]||row.design):row.author+' · '+topics[row.subject]+' · '+row.stars+'/5'));
      if(isOrder)c.append(node('code',row.code),node('p',row.contact));
      c.append(node('p',isOrder?row.details:row.message),add(node('div',undefined,'actions'),label(T('الحالة','Status'),select),b),status);area.append(c);
      b.onclick=async()=>{b.disabled=true;const state=select.value;
       try{await bizCall({action:isOrder?'update':'moderate',id:row.id,state,from:row.state});row.state=state;status.textContent=T('تم الحفظ','Saved')}
       catch(e){status.textContent=bizMessage(e)}finally{b.disabled=false}
      }
     }
    }
   }catch(e){message.replaceChildren(node('p',bizMessage(e)),anchor('/editor/',T('دخول صاحب الموقع عبر GitHub','Owner login with GitHub')))}
  }load();window.addEventListener('pagehide',()=>area.replaceChildren());window.addEventListener('pageshow',e=>{if(e.persisted)load()})
 }
})();
