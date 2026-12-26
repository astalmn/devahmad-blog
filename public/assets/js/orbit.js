function wirePortal(p,options){
 const q=k=>p.querySelector(k),all=k=>Array.from(p.querySelectorAll(k)),demo=!!options.go;
 const choose=(a,b)=>en?b:a;
 let en=!!options.en,langButton=q('[data-lang]'),sheet=q('.o-sheet'),mask=q('.o-overlay'),close=q('.o-shead button'),rows=q('.o-rows'),last,active='',clock,elapsed=0;
 function put(parent,tag,value,cls){
  const n=document.createElement(tag);if(value!==null)n.textContent=value;if(cls)n.className=cls;parent.append(n);return n
 }
 function icon(parent,k){const node=q('.o-shead>svg:nth-child('+k+')');if(node)parent.append(node.cloneNode(true))}
 const valid=s=>/^#[0-9a-f]{6}$/i.test(s);
 function lum(s){const a=s.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]}
 const ink=s=>lum(s)>.179?'#0a1525':'#fff';
 const a=options.primary,b=options.secondary;
 if(valid(a)&&valid(b)){
  p.style.setProperty('--one',a);p.style.setProperty('--two',b);
  const classic=p.classList.contains('h1')&&a==='#ed600e'&&b==='#0b1e3c',dark=p.classList.contains('night');
  p.classList.toggle('changed',!classic);
  p.style.setProperty('--on',classic?'white':ink(a));p.style.setProperty('--on2',ink(b));
  p.style.setProperty('--bandtext',classic?'#ff974c':ink(b));
  p.style.setProperty('--ac',classic?'#c64d09':(dark?lum(a)>.28:lum(a)<.21)?a:'var(--tone)');
  p.style.setProperty('--logobg',options.logoPaper||ink(a))
 }
 if(['Arial','Plex','serif'].includes(options.font))p.style.setProperty('--font5',options.font);
 if(valid(options.background)){
  p.style.background=options.background;
  q('.o-main').style.background='var(--paper)';
  q('.o-hero').style.background=options.background;
  q('.o-identity').style.cssText='background:var(--paper);padding:10px;border-radius:16px'
 }
 const hasLogo=demo?/^data:image\/png;base64,/.test(options.logo):/^[a-z0-9_-]{1,50}\.(png|jpe?g|webp)$/i.test(options.logo);
 if(hasLogo)for(const place of all('.o-emblem')){
  const im=document.createElement('img');im.alt=options.network||'';
  const mount=()=>{place.classList.add('custom');place.replaceChildren(im)};
  if(demo)mount();else im.onload=mount;im.src=options.logo
 }
 if(options.voucherOnly&&q('[data-pass]'))q('[data-pass]').hidden=true;
 function translate(){
  p.lang=en?'en':'ar';p.dir=en?'ltr':'rtl';langButton.textContent=en?'عربي':'EN';
  all('[data-en]').forEach(n=>n.textContent=en?n.dataset.en:n.dataset.ar);
  all('[data-ar-placeholder]').forEach(n=>n.placeholder=en?n.dataset.enPlaceholder:n.dataset.arPlaceholder);
  const net=options.network||options.latin,latin=options.latin||'';
  all('[data-oname]').forEach(n=>{if(net)n.textContent=en&&latin&&n.dataset.h!=='name'?latin:net});
  all('[data-olat]').forEach(n=>{if(net)n.textContent=latin?(n.tagName==='STRONG'?latin:latin+' NET'):((n.tagName==='STRONG')?'':net)});
  if(q('.o-hello')&&options.welcome)q('.o-hello').textContent=options.welcome;
  if(q('.o-notice')&&options.announcement)q('.o-notice').textContent=options.announcement;
  if(q('.o-about')&&options.announcement)q('.o-about>span').textContent=options.announcement;
  if(q('.o-date'))q('.o-date').textContent=new Date().toLocaleString(en?'en-US':'ar-PS-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'});
  if(active)open(active)
 }
 translate();
 if(options.mini)return ()=>{};
 langButton.onclick=()=>{if(options.language)return options.language(!en);en=!en;translate();try{sessionStorage.setItem('portal-locale',en?'en':'ar')}catch{}};
 const examples=[
  ['2','8 ساعات','8 hours','صالحة لثماني ساعات متواصلة','Eight consecutive hours','1'],
  ['3','10 ساعات','10 hours','وقت أطول للتصفّح والدراسة','For study and browsing','2'],
  ['5','ساعتان فائقتان','2 fast hours','للألعاب والتنزيل السريع','For games & downloads','2'],
  ['2','يوم كامل','Full day','صلاحية 24 ساعة من التفعيل','24 hours after activation','3']
 ];
 function note(head,body){const n=put(rows,'div',null,'o-note');put(n,'b',head);if(body)put(n,'small',body)}
 function plan(raw){
  let x=String(raw).split(/[|·]/).map(t=>t.trim());
  if(x.length<3)return note(String(raw),'');
  const v=put(rows,'div',null,'o-ticket'),cap=put(v,'aside',null);
  put(cap,'span',choose('السرعة','Speed'));put(cap,'b',x[1].replace(/\s*(ميجا|Mbps)/ig,''));put(cap,'span',choose('ميجا','Mbps'));
  const mid=put(v,'div',null);put(mid,'b',x[0]);if(x[3])put(mid,'small',x[3]);put(v,'em',x[2])
 }
 function open(k,button){
  active=k;last=button||last;mask.hidden=false;sheet.dataset.kind=k;rows.replaceChildren();sheet.scrollTop=0;
  const heading={plans:choose('باقات الإنترنت والأسعار','Internet plans'),help:choose('خدمة العملاء والدعم الفني','Customer support'),shops:choose('نقاط البيع','Outlets'),pay:choose('شراء البطاقات عبر Jawwal Pay','Buy cards via Jawwal Pay')}[k];
  q('.o-shead strong').textContent=heading;sheet.setAttribute('aria-label',heading);
  if(k==='plans'){
   if(options.plans?.length)options.plans.forEach(plan);
   else if(demo)examples.forEach(x=>plan(choose('بطاقة '+x[1],x[2])+'|'+x[0]+'|'+x[5]+' ₪|'+choose(x[3],x[4])));
   else note(choose('اطلب تفاصيل الباقات من مزوّد الخدمة.','Ask your provider about available plans.'));
  }else if(k==='help'){
   const box=put(rows,'div',null,'o-contact'),support=put(box,'strong',null);icon(support,2);put(support,'span',choose('دعم فني','Support'));
   const mid=put(box,'div',null);put(mid,'small',choose('خدمة المشتركين المباشرة','Customer service'));
   const tel=options.phone||'';put(mid,'bdi',tel||choose('رقم الدعم هنا','Support number')).dir='ltr';
   const enabled=!demo&&/^\+?\d{6,16}$/.test(tel);
   const call=put(box,enabled?'a':'em',null);if(enabled)call.href='tel:'+tel;icon(call,2);put(call,'span',enabled||demo?choose('اتصال','Call'):choose('الدعم','Help'));
   if(!demo&&/^\d{7,15}$/.test(options.whatsapp))put(rows,'a','WhatsApp','o-primary').href='https://wa.me/'+options.whatsapp;
   note(choose('الاتصال بتردد 5GHz','Connect on 5 GHz'),choose('جرّب هذا التردد قرب نقطة الوصول إذا كان جهازك يدعمه.','Try this band close to the access point if supported.'));
   note(choose('التحديثات التلقائية','Automatic updates'),choose('جدول تنزيلات التطبيقات الكبيرة لتقليل استهلاك الباقة.','Schedule large downloads to save data.'));
   note(choose('الاحتفاظ بالبطاقة','Keep your card'),choose('احتفظ ببطاقتك في مكان آمن ولا تشارك رقمها مع الآخرين.','Store your card securely. Do not share the code.'));
  }else if(k==='pay'){
   note(choose('معاينة زر الشراء','Payment preview'),choose('بعد ربط الشبكة برابط الدفع المعتمد، يفتح هذا الزر صفحة شراء البطاقات. لا يتم الدفع في المعاينة.','A configured payment link opens the vendor checkout. This is a demo.'));
   put(rows,'button',choose('استعرض الباقات','View plans'),'o-primary').onclick=()=>open('plans')
  }else{
   const outlets=options.shops?.length?options.shops:demo?[choose('المركز الرئيسي · 09:00 – 18:00','Main branch · 09:00 – 18:00'),choose('متجر الحي · 10:00 – 20:00','Local shop · 10:00 – 20:00')]:[choose('استفسر من مزوّد الخدمة عن أقرب نقطة بيع.','Ask your provider for the nearest outlet.')];
   outlets.forEach(x=>note(x))
  }
  if(demo)put(rows,'small',choose('بيانات تجريبية للمعاينة','Sample data for preview'));
  q('.o-scroll').setAttribute('inert','');if(button)close.focus({preventScroll:true});
  if(options.stage)options.stage(k)
 }
 function dismiss(){mask.hidden=true;active='';q('.o-scroll').removeAttribute('inert');if(last)last.focus({preventScroll:true});if(options.stage)options.stage(options.page)}
 close.onclick=dismiss;mask.onclick=e=>{if(e.target===mask)dismiss()};
 p.onkeydown=e=>{if(e.key==='Escape'&&!mask.hidden){e.preventDefault();e.stopPropagation();dismiss()}};
 let startY=0;
 sheet.ontouchstart=e=>{startY=sheet.scrollTop===0?e.touches[0].clientY:0};
 sheet.ontouchend=e=>{if(startY&&e.changedTouches[0].clientY-startY>65&&sheet.scrollTop===0)dismiss()};
 for(const n of all('[data-hdo]'))n.onclick=()=>{
  const k=n.dataset.hdo;
  if(['plans','help','shops','pay'].includes(k))open(k,n);else if(demo)options.go(k)
 };
 if(q('[data-remember]'))q('[data-remember]').onclick=function(){this.setAttribute('aria-pressed',String(this.getAttribute('aria-pressed')!=='true'))};
 if(options.panel)open(options.panel);
 if(q('[data-count]')&&!options.passive){
  const tick=()=>{
   if(active)return;
   elapsed++;q('[data-count]').textContent=String(Math.ceil((30-elapsed)/10));q('.o-progress i').style.width=elapsed/30*100+'%';
   if(elapsed>=30){
    clearInterval(clock);
    if(demo)options.go(options.page==='success'?'status':'login');
    else location.replace(q('[data-redirect]').href)
   }
  };clock=setInterval(tick,100)
 }
 return ()=>{if(clock)clearInterval(clock)}
}
