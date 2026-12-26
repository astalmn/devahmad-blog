
// Quantize opaque pixels in RGB cubes, discount neutral backgrounds and merge similar swatches.
function hPalette(pixels){
 const bins=new Map(),dist=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i])),sat=x=>Math.max(...x)-Math.min(...x);
 for(let i=0;i<pixels.length;i+=4){
  let [r,g,b,a]=pixels.subarray(i,i+4);if(a<145)continue;
  let id=(r>>4)*256+(g>>4)*16+(b>>4),v=bins.get(id)||[0,0,0,0];v[0]+=r;v[1]+=g;v[2]+=b;v[3]++;bins.set(id,v)
 }
 if(!bins.size)throw Error('empty');
 let groups=[];
 for(const v of [...bins.values()].sort((a,b)=>b[3]-a[3]).slice(0,256)){
  const n=v[3],c=v.slice(0,3).map(x=>x/n);
  const old=groups.find(g=>dist(g.c,c)<46);
  if(old){old.c=old.c.map((x,i)=>(x*old.n+c[i]*n)/(old.n+n));old.n+=n}
  else groups.push({c,n})
 }
 const colorful=groups.filter(g=>sat(g.c)>38&&g.n>1);
 if(colorful.length)groups=groups.filter(g=>sat(g.c)>34||Math.max(...g.c)<200&&Math.max(...g.c)>22);
 else if(groups.some(g=>Math.min(...g.c)<210))groups=groups.filter(g=>Math.min(...g.c)<210);
 const weight=g=>Math.pow(g.n,.8)*(.08+sat(g.c)/160);
 groups.sort((x,y)=>weight(y)-weight(x));const top=groups[0].c;
 let others=groups.slice(1).filter(g=>dist(g.c,top)>78).sort((a,b)=>weight(b)*dist(top,b.c)-weight(a)*dist(top,a.c));
 const mate=others[0]?.c||top.map(c=>Math.max(...top)>145?c*.38:c*.44+140);
 const hex=c=>'#'+c.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
 return {a:hex(top),b:hex(mate),derived:!others.length}
}
function hInk(hex){
 const light=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4);
 return light[0]*.2126+light[1]*.7152+light[2]*.0722>.179?'#080b13':'#ffffff'
}
async function launchStudio(host){
 const [items,profile]=await Promise.all([D('/data/hotspots.json'),D('/data/profile.json')]);
 const q=s=>host.querySelector(s),qs=s=>Array.from(host.querySelectorAll(s)),t=T;
 const opt=(v,s)=>'<option value="'+v+'">'+s+'</option>';
 const guideName=t('دليل التركيب','Installation guide'),guideUrl=root+'hotspot/setup/';
 const manual='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15"/></svg>';
 const guideLink='<a class="hsc hg-link" href="'+guideUrl+'">'+manual+guideName+'</a>';
 const names=items.map((d,i)=>opt(i,d.id+' · '+(en?d.latin:d.ar))).join('');
 const stageNames=t(['تسجيل الدخول','الباقات','الدعم','نقاط البيع','نجاح الدخول','حالة الاتصال','تسجيل الخروج','خطأ'],['Sign in','Packages','Support','Outlets','Success','Status','Logout','Error']);
 const stages=['login','plans','help','shops','success','status','logout','error'];
 const colors={blue:t('أزرق','Blue'),green:t('أخضر','Green'),gold:t('ذهبي','Gold'),red:t('أحمر','Red'),pink:t('وردي','Pink'),orange:t('برتقالي','Orange'),purple:t('بنفسجي','Purple'),neutral:t('محايد','Neutral')};
 const price=t('تواصل لمعرفة السعر','Contact for pricing'),brand=t('جرّب شعارك','Try your logo'),custom=t('اطلب تصميمًا خاصًا','Request a custom design');
 const key='da:hs-brand-1',draft={name:'',latin:'',welcome:'',announcement:'',tel:'',logo:'',a:'',b:'',mode:'both',font:'Plex',packages:'',bg:''};
 let s={...draft},favs=new Set(get('hs-fav',[])),idx=Math.max(0,items.findIndex(d=>d.slug===host.dataset.design)),second=(idx+1)%20,state='login',compare=false,customOrder=false,serial=0,portalEn=en;
 try{Object.assign(s,JSON.parse(sessionStorage.getItem(key)||'{}'))}catch{try{Object.assign(s,parent.studioSession)}catch{}}
 function persist(){try{sessionStorage.setItem(key,JSON.stringify(s))}catch{try{if(parent.studioSession)parent.studioSession={...s}}catch{}}}
 const val=(d,k)=>/^#[0-9a-f]{6}$/i.test(s[k])?s[k]:d[k];
 const field=(k,label,len=50,type='text')=>'<label>'+label+'<input id="hs-'+k+'" type="'+type+'" maxlength="'+len+'" dir="auto"></label>';
 const picker=(k,l)=>'<fieldset class="hsRGB"><legend>'+l+'</legend><div dir="ltr"><i id="hs-chip'+k+'"></i><input dir="ltr" id="hs-'+k+'" type="text" aria-label="'+l+' HEX" maxlength="7" spellcheck="false"></div>'+[0,1,2].map(i=>'<label dir="ltr">'+'RGB'[i]+'<input dir="ltr" type="range" min="0" max="255" id="hs-'+k+i+'" aria-label="'+l+' '+'RGB'[i]+'"><output id="hs-r'+k+i+'"></output></label>').join('')+'</fieldset>';
 function refreshColor(k){
  const input=by(k),hex=input.value,rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
  by('chip'+k).style.backgroundColor=hex;
  for(let i=0;i<3;i++){
   const slider=by(k+i),stop=v=>'rgb('+rgb.map((x,j)=>j===i?v:x).join(',')+')';
   slider.style.setProperty('--track','linear-gradient(to right,'+stop(0)+','+stop(255)+')');
   slider.value=rgb[i];by('r'+k+i).textContent=rgb[i];
   slider.oninput=()=>{rgb[i]=Number(slider.value);input.value='#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');input.oninput()};
  }
  input.onblur=()=>{if(!/^#[0-9a-f]{6}$/i.test(input.value))input.value=hex};
 }
 const wifi='<svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M2 8Q12-1 22 8M5 12Q12 5 19 12M8 16Q12 12 16 16M12 20h.01"/></svg>';
 const action=(id,label,cls='')=>'<button type="button" id="hs-'+id+'" class="hsc '+cls+'">'+label+'</button>';
 host.innerHTML='<div class="hsHead"><div><b dir="ltr">DEVAHMAD / 20 '+t('واجهة','DESIGNS')+'</b><h1 dir="ltr">Hotspot Studio</h1><p>'+t('اختر واجهة، أضف شعارك، وشوف شكل شبكتك قبل الطلب. كل التصاميم مدفوعة.','Pick a paid design and preview it with your logo before ordering.')+'</p><div class="hsLine">'+action('start',brand,'solid')+action('custom',custom)+guideLink+'</div></div><div class="hsSymbol">'+wifi+'</div></div>'+
 '<div class="hsFilters"><input type="search" id="hs-query" aria-label="'+t('بحث','Search')+'" placeholder="'+t('اسم التصميم أو رقمه…','Name or number…')+'"><select id="hs-kind" aria-label="'+t('النمط','Style')+'">'+opt('',t('كل الأنماط','All styles'))+opt('0',t('فاتح','Light'))+opt('1',t('داكن','Dark'))+opt('fav',t('المفضلة','Favorites'))+'</select><select aria-label="'+t('اللون','Color')+'" id="hs-color">'+opt('',t('كل الألوان','All colors'))+Object.keys(colors).map(k=>opt(k,colors[k])).join('')+'</select></div><p id="hs-total" role="status"></p><div class="hsTiles"></div>'+
 '<dialog class="hsWindow" aria-labelledby="hs-caption"><div class="hsTop"><b id="hs-caption" dir="ltr">Hotspot Studio</b><a class="hg-quick" id="hs-guide" href="'+guideUrl+'">'+manual+guideName+'</a>'+action('close' ,t('إغلاق ×','Close ×'))+'</div>'+
 '<div class="hsMain"><div class="hsLive"><div class="hsLine"><select aria-label="'+t('التصميم','Design')+'" id="hs-one">'+names+'</select><select aria-label="'+t('الشاشة','Screen')+'" id="hs-state">'+stages.map((k,i)=>opt(k,stageNames[i])).join('')+'</select></div>'+
 '<div class="hsLine hsOptions">'+action('compare',t('مقارنة','Compare'))+action('viewport',t('كمبيوتر','Desktop'))+action('language',en?'عربي':'EN')+action('expand',t('تكبير','Expand'))+action('share',t('نسخ الرابط','Copy link'))+'</div><div class="hsLine" id="hs-versus" hidden><select aria-label="'+t('التصميم الآخر','Second design')+'" id="hs-two">'+names+'</select></div>'+
 '<div class="hsView"></div><p class="hsHint">'+t('محاكاة ببيانات تجريبية. لا تحتاج إلى رقم بطاقة حقيقي.','Interactive sample. No real sign-in details needed.')+'</p></div>'+
 '<aside class="hsEdit"><h2>'+t('هوية شبكتك','Your brand')+'</h2><label class="hsDrop">'+wifi+'<strong>'+t('اختر شعارك لاستخراج الألوان','Choose a logo to extract colors')+'</strong><small>PNG · JPG · WebP · 5 MB</small><input id="hs-logo" type="file" accept="image/png,image/jpeg,image/webp"></label><small>'+t('تُعالج الصورة على جهازك فقط.','Your logo stays on your device.')+'</small><p id="hs-feedback" role="status"></p>'+
 '<div class="hsColors">'+picker('a',t('الرئيسي','Primary'))+picker('b',t('الثانوي','Secondary'))+'</div><div class="hsLine">'+action('original',t('ألوان القالب','Design colors'))+action('palette',t('ألوان الشعار','Logo colors'))+'</div>'+
 field('name',t('اسم الشبكة بالعربية','Arabic name'),32)+field('latin',t('الاسم بالإنجليزية','English name'),32)+field('welcome',t('الترحيب','Welcome message'),80)+field('announcement',t('العبارة أعلى الشاشة','Network slogan'),100)+
 '<details><summary>'+t('خيارات إضافية','More settings')+'</summary>'+field('tel',t('رقم الدعم','Support number'),24,'tel')+
 '<label>'+t('طريقة الدخول','Access')+'<select id="hs-mode">'+opt('both',t('بطاقة وكلمة مرور','Card and password'))+opt('card',t('بطاقة فقط','Card only'))+'</select></label><label>'+t('الخط','Typeface')+'<select id="hs-font">'+opt('Plex','Plex')+opt('Arial','Arial')+opt('serif',t('تقليدي','Serif'))+'</select></label>'+picker('bg',t('خلفية النموذج','Background'))+
 '<label>'+t('الباقات، سطر لكل باقة','Packages, one per line')+'<textarea id="hs-packages" maxlength="360" placeholder="'+t('8 ساعات · 2 ميجا · 1 ₪','8 hours · 2 Mbps · ₪1')+'"></textarea></label></details>'+
 action('reset',t('مسح الشعار والتعديلات','Clear logo and settings'))+'</aside></div>'+
 '<div class="hsBottom">'+action('edit',t('تخصيص','Customize'))+action('order',price,'solid')+'</div></dialog>'+
 '<dialog class="hsOrder" aria-labelledby="hs-ot"><div class="hsTop"><h2 id="hs-ot"></h2>'+action('cancel',t('إغلاق','Close'))+'</div><form id="hs-orderForm">'+field('client',t('اسمك','Your name'))+field('contact',t('رقم للتواصل (اختياري)','Contact number (optional)'),26,'tel')+field('net',t('اسم الشبكة','Network name'))+
 '<label>'+t('طلبك','Your requirements')+'<textarea maxlength="900" id="hs-notes" placeholder="'+t('الشعار، الألوان، الباقات، وأي إضافات…','Logo, colors and other requirements…')+'"></textarea></label><p>'+t('راجع الرسالة ثم افتح واتساب. أرفق الشعار بنفسك داخل المحادثة قبل الإرسال.','Review the draft, then attach the logo yourself in WhatsApp before sending.')+'</p><div class="result" id="hs-text" dir="auto"></div><a class="btn" id="hs-send" target="_blank" rel="noopener noreferrer">'+t('فتح واتساب','Open WhatsApp')+'</a></form></dialog>';
 const by=k=>q('#hs-'+k),dlg=q('.hsWindow'),ord=q('.hsOrder'),status=by('feedback'),view=q('.hsView');
 let tearDown=[];
 function clearScreens(){tearDown.splice(0).forEach(f=>f())}
 function config(d,live){
  let o=live?s:{},personal=o.name||o.latin;
  return {primary:live?val(d,'a'):d.a,secondary:live?val(d,'b'):d.b,background:o.bg,font:o.font,
   network:personal?(o.name||o.latin):d.ar,latin:personal?o.latin:d.latin,logo:o.logo||'',logoPaper:o.picked?hInk(o.picked.a):null,
   welcome:o.welcome,announcement:o.announcement,phone:o.tel,voucherOnly:o.mode==='card',plans:(o.packages||'').split('\n').filter(x=>x.trim()).slice(0,10)}
 }
 const gallery=q('.hsTiles');
 function fill(){
  const k=by('kind').value,c=by('color').value,query=norm(by('query').value);
  let n=0;
  qs('.hsTile').forEach((tile,i)=>{
   const d=items[i],liked=favs.has(d.slug);
   tile.hidden=!!((k&&(k==='fav'?!liked:k!==String(d.d)))||(c&&d.color!==c)||!norm([d.ar,d.latin,d.name,d.desc,d.eng,d.id,d.slogan].join(' ')).includes(query));
   tile.querySelector('.hsFav').textContent=liked?'♥':'♡';tile.querySelector('.hsFav').setAttribute('aria-pressed',liked?'true':'false');
   if(!tile.hidden)n++
  });
  by('total').textContent=n?n+' / 20':t('ما لقينا تصميم مطابق. جرّب فلتر ثاني.','No matches. Try changing the filters.')
 }
 const resize=el=>{if(el.clientWidth)el.querySelector('.pt').style.transform='scale('+Math.min(el.clientWidth/360,el.clientHeight/816)+')'};
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(list=>list.forEach(e=>resize(e.target))):null;
 items.forEach((d,i)=>{
  const tile=el('article',null,'hsTile');tile.innerHTML='<div class="hsSample" style="--tint:'+d.a+'"><div class="hsMini" inert aria-hidden="true">'+d.html+'</div><button class="hsTap" aria-label="'+(en?d.latin:d.ar)+'"></button><button class="hsFav" aria-label="'+t('المفضلة','Favorite')+' '+(en?d.latin:d.ar)+'">♡</button><span class="hsCode" dir="ltr">'+d.id+'</span></div><div class="hsBody"><div class="hsName"><a href="'+root+'hotspot/'+d.slug+'/">'+(en?d.latin:d.ar)+'</a><i style="background:'+d.a+'"></i><i style="background:'+d.b+'"></i></div><p>'+t(d.slogan,d.tag)+'</p><div class="hsLine"><button class="hsc hsOpen">'+t('معاينة','Preview')+'</button><button class="hsc hsBrand">'+brand+'</button></div><button class="hsPrice">'+price+' ←</button></div>';
  gallery.append(tile);
  const at=selector=>tile.querySelector(selector);wirePortal(at('.pt'),{...config(d,false),mini:true,en,go:()=>{}});
  at('.hsTap').onclick=at('.hsOpen').onclick=()=>show(i,false);at('.hsBrand').onclick=()=>show(i,true);
  at('.hsPrice').onclick=()=>{idx=i;order(false)};
  at('.hsFav').onclick=()=>{if(favs.has(d.slug))favs.delete(d.slug);else favs.add(d.slug);save('hs-fav',[...favs]);fill()};
  ro?.observe(at('.hsMini'));resize(at('.hsMini'))
 });
 by('kind').onchange=by('color').onchange=by('query').oninput=fill;fill();
 function render(){
  const d=items[idx];by('guide').href=guideUrl+'?theme='+d.slug;by('caption').textContent=d.id+' / '+(en?d.latin:d.ar);
  by('one').value=idx;by('two').value=second;by('state').value=state;
  by('a').value=val(d,'a');by('b').value=val(d,'b');by('bg').value=s.bg||(d.d?'#101825':'#f6f8fc');
  ['a','b','bg'].forEach(refreshColor);by('palette').disabled=!s.picked;
  by('versus').hidden=!compare;by('compare').setAttribute('aria-pressed',String(compare));
  view.classList.toggle('pair',compare);clearScreens();view.replaceChildren();
  const panel=['plans','help','shops','pay'].includes(state)?state:null,page=panel?'login':state;
  for(const item of compare?[d,items[second]]:[d]){
   const part=el('div',null,'hsPhone');
   part.innerHTML='<div class="hsMeta" dir="ltr">'+item.id+' · '+item.latin+' <span>DevAhmad / DEMO</span></div>'+(item.views[page]||item.html);
   view.append(part);
   tearDown.push(wirePortal(part.querySelector('.pt'),{...config(item,true),en:portalEn,page,panel,passive:false,
    language:()=>by('language').click(),stage:k=>{state=k;if(k!=='pay')by('state').value=k},
    go:k=>{if(!dlg.open)return;state=k;render()}}))
  }
 }
 function syncEdit(){by('edit').textContent=dlg.classList.contains('editing')?t('عرض كامل','Full view'):t('تخصيص','Customize')}
 function show(i,editing){
  idx=i;second=(i+1)%items.length;compare=false;state='login';dlg.classList.toggle('editing',editing);dlg.classList.remove('expanded');
  by('expand').textContent=t('تكبير','Expand');syncEdit();if(!dlg.open)dlg.showModal();render();q('.hsMain').scrollTop=q('.hsLive').scrollTop=q('.hsEdit').scrollTop=0
 }
 by('one').onchange=()=>{idx=+by('one').value;if(second===idx)second=(idx+1)%20;render()};
 by('two').onchange=()=>{second=+by('two').value;if(second===idx)second=(idx+1)%20;render()};
 by('state').onchange=()=>{state=by('state').value;render()};
 by('compare').onclick=()=>{compare=!compare;view.classList.remove('wide');by('viewport').textContent=t('كمبيوتر','Desktop');render()};
 by('language').onclick=()=>{portalEn=!portalEn;by('language').textContent=portalEn?'عربي':'EN';render()};
 by('viewport').onclick=()=>{compare=false;const wide=view.classList.toggle('wide');by('viewport').textContent=wide?t('هاتف','Phone'):t('كمبيوتر','Desktop');render()};
 by('expand').onclick=()=>{const big=dlg.classList.toggle('expanded');by('expand').textContent=big?t('تصغير','Shrink'):t('تكبير','Expand')};
 by('share').onclick=async()=>{const path=profile.domain+root+'hotspot/'+items[idx].slug+'/';try{await navigator.clipboard.writeText(path);by('share').textContent=t('تم النسخ','Copied');setTimeout(()=>by('share').textContent=t('نسخ الرابط','Copy link'),1700)}catch{prompt(t('رابط التصميم','Design link'),path)}};
 by('edit').onclick=()=>{dlg.classList.remove('expanded');by('expand').textContent=t('تكبير','Expand');dlg.classList.toggle('editing');syncEdit();q('.hsMain').scrollTop=0};
 by('start').onclick=()=>show(idx,true);by('close').onclick=()=>dlg.close();
 dlg.addEventListener('close',clearScreens);
 const keys=['name','latin','welcome','announcement','tel','mode','font','packages','a','b','bg'];
 for(const k of keys){by(k).value=s[k]||draft[k];by(k).oninput=()=>{if(['a','b','bg'].includes(k)&&!/^#[0-9a-f]{6}$/i.test(by(k).value))return;s[k]=by(k).value;if(k==='packages')state='plans';else if(k==='tel')state='help';else if(['name','latin','logo','welcome','mode','announcement'].includes(k))state='login';persist();render()}}
 by('original').onclick=()=>{s.a=s.b=s.bg='';persist();render()};
 by('palette').onclick=()=>{if(s.picked){s.a=s.picked.a;s.b=s.picked.b;s.bg='';persist();render()}};
 by('reset').onclick=()=>{serial++;s={...draft};by('logo').value='';status.textContent='';keys.forEach(k=>by(k).value=draft[k]);state='login';persist();render()};
 by('logo').onchange=async ev=>{
  const file=ev.target.files[0];if(!file)return;const rev=++serial;ev.target.value='';
  let url;
  try{
   if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>5242880)throw Error();
   url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();if(rev!==serial)return;
   const canvas=el('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
   const draw=size=>{const zoom=Math.min(1,size/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*zoom));canvas.height=Math.max(1,Math.round(img.height*zoom));ctx.drawImage(img,0,0,canvas.width,canvas.height)};
   draw(96);const picked=hPalette(ctx.getImageData(0,0,canvas.width,canvas.height).data);
   draw(300);s.logo=canvas.toDataURL('image/png');state='login';s.picked=picked;s.a=picked.a;s.b=picked.b;s.bg='';
   status.textContent=picked.derived?t('استخرجنا اللون الرئيسي واقترحنا درجة ثانية.','Main color extracted. A second shade was suggested.'):t('طبّقنا اللونين الأبرز من شعارك.','Applied two colors from your logo.');
   persist();render()
  }catch{if(rev===serial)status.textContent=t('اختر صورة واضحة بصيغة PNG أو JPG أو WebP حتى 5 ميغابايت.','Choose a visible PNG, JPG or WebP logo up to 5 MB.')}
  finally{if(url)URL.revokeObjectURL(url)}
 };
 function draftOrder(){
  const d=items[idx],lines=[t('مرحبًا أحمد، أود معرفة سعر ','Hi Ahmad, please quote for ')+(customOrder?custom:d.id+' · '+(en?d.latin:d.ar))];
  for(const [label,v] of [[t('العميل','Client'),by('client').value],[t('التواصل','Contact'),by('contact').value],[t('الشبكة','Network'),by('net').value],[t('الاسم الإنجليزي','Brand'),s.latin],[t('الألوان','Colors'),customOrder?[s.a,s.b].filter(Boolean).join(' '):[val(d,'a'),val(d,'b')].join(' ')],[t('الخلفية','Background'),s.bg],[t('الخط','Font'),s.font],[t('الترحيب','Welcome'),s.welcome],[t('العبارة','Slogan'),s.announcement],[t('الدعم','Support'),s.tel],[t('الباقات','Plans'),s.packages],[t('الدخول','Login'),s.mode==='card'?t('بطاقة','Voucher'):t('بطاقة وكلمة مرور','Voucher and password')],[t('طلبات إضافية','Notes'),by('notes').value]]){
   if(v.trim())lines.push(label+' — '+v.trim())
  }
  if(s.logo)lines.push(t('سأرفق الشعار في المحادثة.','I will attach the logo in chat.'));
  by('text').textContent=lines.join('\n');by('send').href=profile.whatsapp+'?text='+encodeURIComponent(by('text').textContent)
 }
 function order(isCustom){ord.dataset.design=isCustom?"custom":items[idx].id;customOrder=isCustom;by('ot').textContent=isCustom?custom:items[idx].ar+' · '+items[idx].id;by('net').value=s.name||s.latin||(!isCustom?items[idx].ar:'');draftOrder();ord.showModal()}
 if(typeof bindTicket==='function')bindTicket(by('orderForm'),()=>({design:ord.dataset.design,customer:by('client').value,contact:by('contact').value,details:by('text').textContent}));
 by('orderForm').oninput=draftOrder;by('orderForm').onsubmit=e=>e.preventDefault();by('custom').onclick=()=>order(true);by('order').onclick=()=>order(false);by('cancel').onclick=()=>ord.close();
 if(host.dataset.design)show(idx,false)
}
if($('#studio'))launchStudio($('#studio')).catch(()=>$('#studio').append(el('p',T('تعذّر تحميل المعرض. أعد المحاولة.','Unable to load gallery. Retry.'))));

