(()=>{
const $=s=>document.querySelector(s),text=$('textarea'),engine=$('#engine'),send=$('#send'),box=$('#messages'),alertBox=$('#alert'),consent=$('#consent');
let en=location.search.includes('lang=en')||document.documentElement.lang==='en',ready=false,online=false,mode='prompt',regionBlocked=false,history=[],active=null;
if(window.self!==window.top&&!document.body.hasAttribute('data-demo'))$('footer').hidden=true;
const demo=document.body.hasAttribute('data-demo');
const T=(a,b)=>en?b:a;
const modes={chat:['محادثة','Chat'],code:['برمجة','Code'],write:['كتابة','Write'],summary:['تلخيص','Summarize'],translate:['ترجمة','Translate'],prompt:['بناء برومبت','Prompt'],count:['تحليل نص','Analyze'],clean:['تنسيق نص','Clean text']};
function node(tag,s,c){const n=document.createElement(tag);if(s!=null)n.textContent=s;if(c)n.className=c;return n}
function btn(s,fn){const b=node('button',s);b.type='button';b.onclick=fn;return b}
let transcript=[],saved=[];
const archiveKey='da:ask:archive1';
try{const a=JSON.parse(localStorage.getItem(archiveKey)||'[]');if(Array.isArray(a))saved=a.filter(x=>Array.isArray(x)&&x.length&&x.every(m=>typeof m.value==='string'&&['user','model'].includes(m.role))).slice(0,10)}catch{}
function count(){ $('#count').textContent=text.value.length.toLocaleString('en')+' / 8,000' }
function saveArchive(a){
 try{localStorage.setItem(archiveKey,JSON.stringify(a));saved=a;drawArchive();alertBox.textContent=T('تم تحديث المحفوظات','Archive updated')}
 catch{alertBox.textContent=T('الحفظ غير متاح، نزّل نسخة نصية.','Storage unavailable. Export as text.')}
}
function drawArchive(){
 $('#recent').textContent=T('محادثات محفوظة','Saved conversations')+' · '+saved.length;
 $('#remember').textContent=T('حفظ المحادثة هنا','Save on device');
 $('#forget').textContent=T('مسح المحفوظات','Clear archive');$('#forget').hidden=!saved.length;
 $('#explain').textContent=T('الحفظ اختياري على هذا الجهاز لآخر 10 نسخ. فتح نسخة للقراءة لا يرسلها إلى Gemini.','Save up to 10 snapshots on this device. Reopening a snapshot does not send it to Gemini.');
 $('#saved').replaceChildren();
 saved.forEach((items,i)=>{
  const row=node('div');row.append(btn(items[0].value.slice(0,55),()=>{
   if(active)return;
   if((text.value||transcript.length)&&!confirm(T('استبدال المحادثة الحالية؟','Replace current conversation?')))return;
   reset();for(const m of items)display(m.role,m.value,m.ai);$('.archive').open=false
  }),btn(T('حذف','Delete'),()=>saveArchive(saved.filter((_,j)=>j!==i))));
  $('#saved').append(row)
 })
}
$('#remember').onclick=()=>{
 if(active||!transcript.length){alertBox.textContent=T('أكمل رسالة أولاً','Complete a message first');return}
 saveArchive([transcript.slice(),...saved].slice(0,10))
};
$('#forget').onclick=()=>{if(confirm(T('حذف كل النسخ المحفوظة؟','Delete all saved snapshots?')))saveArchive([])};
$('#loadText').onclick=()=>$('#document').click();
$('#document').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>32000)throw Error();
  const t=await f.text();if(t.includes('\0')||t.length+text.value.length+Number(!!text.value)>8000)throw Error();
  text.value+=(text.value?'\n':'')+t;count();text.focus();alertBox.textContent=T('تم إدراج النص للمراجعة.','Text inserted for review.')
 }catch{alertBox.textContent=T('اختر ملفًا نصيًا ضمن حد ٨٠٠٠ حرف.','Choose a text file within the 8,000 character limit.')}
};
$('#saveText').onclick=()=>{
 const content=transcript.map(m=>(m.role==='user'?T('أنت','You'):m.ai?'Ask DevAhmad AI':T('محلي','Local'))+'\n'+m.value).join('\n\n')+(text.value?'\n\n'+text.value:'');
 if(!content.trim()){alertBox.textContent=T('ما في نص للتنزيل بعد.','Nothing to export yet.');return}
 const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'})),a=node('a');a.href=url;a.download='Ask-DevAhmad.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
};
text.oninput=count;
function render(){
 $('#loadText').textContent=T('إدراج ملف','Import text');$('#saveText').textContent=T('تنزيل النص','Export text');count();drawArchive();
 document.documentElement.lang=T('ar','en');document.documentElement.dir=T('rtl','ltr');
 $('h1').textContent=T('شو بدّك ننجز اليوم؟','What are we working on?');
 $('.intro p').textContent=online?T('من مراجعة سطر برمجي إلى تحرير مسودّة كاملة.','From reviewing one line of code to polishing a full draft.'):T('حضّر برومبت أو رتّب نصك وحلّله على جهازك.','Prepare prompts, clean up text and count words locally.');
 $('#lang').textContent=T('EN','عربي');$('#new').textContent=T('جديد','New');
 $('#stop').textContent=T('إيقاف','Stop');send.textContent=online?T('إرسال ↑','Send ↑'):T('تنفيذ ↑','Run ↑');
 $('#state').textContent=online?T('متصل بخادم Gemini · الحصة محدودة','Gemini connected · Usage limits apply'):ready?T('وضع محلي · اختر Gemini للمحادثة','Local mode · Choose Gemini for chat'):regionBlocked?T('الأدوات المحلية متاحة. المحادثة المجانية غير متاحة في منطقتك.','Local tools only. Free chat is unavailable in your region.'):T('وضع محلي · المحادثة تحتاج خدمة Gemini مفعّلة في منطقة مدعومة.','Local mode · Chat requires a configured Gemini service in a supported region.');
 engine.replaceChildren(new Option(T('أدوات محلية','Local tools'),'local'),new Option(demo?T('معاينة Gemini','Preview Gemini'):'Gemini 3.1 Flash-Lite','gemini'));
 engine.options[1].disabled=!ready&&!demo;engine.value=online?'gemini':'local';
 $('#notice').hidden=!online;$('#notice').style.display=online?'block':'none';
 if(demo){
  send.disabled=online;
  if(online){
   $('#state').textContent=T('معاينة الواجهة فقط. يتطلب الإرسال تفعيل Gemini على الخادم.','Interface preview only. Sending requires Gemini on the server.');
   $('#notice').hidden=true;$('#notice').style.display='none';
   send.textContent=T('الإرسال غير متاح','Sending unavailable')
  }
 }
 $('#notice span').textContent=T('عمري 18 عامًا أو أكثر وأستخدم الخدمة مهنيًا. أوافق على إرسال السؤال والسياق الأخير إلى Google، وقد تُراجع البيانات لتحسين الخدمة المجانية. لن أشارك معلومات خاصة.','I am 18+ and using this professionally. I agree to send the prompt and recent context to Google. Free-tier data may be reviewed to improve services. I will not share private information.');
 $('small').textContent=T('تبقى المحادثة مؤقتة ما لم تحفظ نسخة على جهازك. راجع النتائج قبل الاعتماد عليها.','Chats are temporary unless saved on this device. Check important results.');
 $('nav').replaceChildren();
 for(const k of online?['chat','code','write','summary','translate','prompt']:['prompt','clean','count']){
  const b=btn(T(...modes[k]),()=>{mode=k;render();text.focus()});b.classList.toggle('active',k===mode);b.setAttribute('aria-pressed',String(k===mode));$('nav').append(b)
 }
 text.placeholder=mode==='prompt'?T('ما المهمة التي تريد تحويلها إلى برومبت؟','What should your prompt accomplish?'):online?T('اكتب طلبك هنا…','Write a message…'):T('ألصق نصك هنا…','Paste your text here…');
 text.setAttribute('aria-label',text.placeholder);
 const samples=online?[['code','راجع هذا الكود','Review my code','راجع الكود التالي واشرح اقتراحاتك مع مثال.','Review this code and explain your suggestions.'],['write','اكتب رسالة عمل','Draft an email','اكتب رسالة مختصرة لمتابعة عرض مشروع.','Draft a short follow-up email about a proposal.'],['summary','لخّص نصًا','Summarize text','لخّص النقاط المهمة من النص التالي.','Summarize the key points below.']]:[['prompt','برومبت لموقع','Website prompt','بناء موقع شخصي سريع يدعم العربية والإنجليزية','Build a fast bilingual portfolio in Arabic and English'],['clean','رتّب الفقرات','Clean text','  أهلاً   بك   في DevAhmad  ','   Welcome   to   DevAhmad  '],['count','احسب الكلمات','Count words','هذه تجربة لتحليل النصوص العربية.','A short example to analyze.']];
 $('.presets').replaceChildren(...samples.map(([m,a,b,x,y])=>btn(T(a,b),()=>{mode=m;render();text.value=T(x,y);count();text.focus()})));
 $('.intro').hidden=!!box.children.length
}
function display(role,value,ai=online){
 transcript.push({role,value,ai});
 const n=node('article',null,role);n.dir='auto';n.append(node('b',role==='user'?T('أنت','You'):ai?'Ask DevAhmad AI':T('أداة محلية','Local tool')));
 async function copy(s){try{await navigator.clipboard.writeText(s);alertBox.textContent=T('تم النسخ','Copied')}catch{prompt(T('انسخ النص','Copy'),s)}}
 value.split('\x60\x60\x60').forEach((part,i)=>{if(i%2){const code=part.replace(/^\w*\n/,'');n.append(node('pre',code),btn(T('نسخ الكود','Copy code'),()=>copy(code)))}else n.append(document.createTextNode(part))});
 const tools=node('div',null,'tools');tools.append(btn(T('نسخ','Copy'),()=>copy(value)));
 if(role==='user')tools.append(btn(T('تعديل كسؤال جديد','Edit as new'),()=>{text.value=value;count();text.focus()}));
 n.append(tools);box.append(n);$('.intro').hidden=true;n.scrollIntoView({block:'nearest'})
}
function local(s){
 if(mode==='count')return T('الكلمات','Words')+' · '+(s.match(/\S+/g)||[]).length+'\n'+T('الحروف','Characters')+' · '+[...s].length+'\n'+T('الأسطر','Lines')+' · '+s.split('\n').length+'\n'+T('وقت القراءة التقريبي','Estimated reading time')+' · '+Math.max(1,Math.ceil(s.trim().split(/\s+/).length/200))+T(' دقيقة',' min');
 if(mode==='clean')return s.split('\n').map(x=>x.trim().replace(/[ \t]+/g,' ')).join('\n').replace(/\n{3,}/g,'\n\n');
 return T('المهمة المطلوبة\n','Task\n')+s+T('\n\nحدّد أولًا المدخلات الناقصة واسأل عن الضروري فقط. اذكر الافتراضات بإيجاز، ثم نفّذ المطلوب وقدّم مثالًا عمليًا وطريقة للتحقق من النتيجة. احترم القيود المذكورة ولا تفترض بيانات غير متاحة.','\n\nIdentify missing inputs and ask only essential questions. State assumptions briefly, complete the task and give a working example with a verification step. Respect the constraints and do not invent missing data.')
}
function reset(){if(active)active.abort();box.replaceChildren();transcript=[];history=[];text.value='';alertBox.textContent='';render()}
$('#new').onclick=reset;$('#lang').onclick=()=>{en=!en;render()};
engine.onchange=()=>{online=(demo||ready)&&engine.value==='gemini';alertBox.textContent='';mode=online?'chat':'prompt';history=[];consent.checked=false;render()};
$('#stop').onclick=()=>active?.abort();
text.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))$('form').requestSubmit()};
$('form').onsubmit=async e=>{
 e.preventDefault();const s=text.value.trim();if(!s||active)return;
 if(online&&demo)return;
 if(online&&!consent.checked){alertBox.textContent=T('اقرأ شروط الإرسال وأكّد موافقتك أولًا.','Please review and accept the disclosure first.');consent.focus();return}
 alertBox.textContent='';display('user',s);text.value='';count();
 if(!online){display('model',local(s));return}
 active=new AbortController();send.disabled=engine.disabled=$('#new').disabled=true;$('#stop').hidden=false;
 const messages=[...history.slice(-8),{role:'user',text:s}];
 while(messages.length>1&&messages.reduce((n,m)=>n+m.text.length,0)>18000)messages.splice(0,2);
 alertBox.textContent=T('جارٍ إعداد الرد…','Working…');
 try{
  const r=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,mode,adultProfessional:true}),signal:active.signal});
  if(!r.ok)throw Error(String(r.status));const d=await r.json();if(!d.text)throw Error();
  history=[...messages,{role:'model',text:d.text.slice(0,8000)}];display('model',d.text);
  alertBox.textContent=d.cut?T('بلغ الرد حد الطول. اطلب المتابعة.','Output limit reached. Ask to continue.'):''
 }catch(err){
  if(!text.value)text.value=s;
  alertBox.textContent=err.name==='AbortError'?T('أُوقف الطلب.','Stopped.'):err.message==='429'?T('بلغت حد الاستخدام. حاول لاحقًا.','Usage limit reached. Try later.'):T('تعذّر الحصول على رد. تحقق من الاتصال وإعداد الخدمة.','No reply. Check the connection and service configuration.')
 }finally{count();active=null;send.disabled=engine.disabled=$('#new').disabled=false;$('#stop').hidden=true}
};
render();
if(/^https?:$/.test(location.protocol)&&!document.body.hasAttribute('data-demo'))fetch('/api/ask',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.reason==='region'){regionBlocked=true;render()}if(d.ready){ready=true;if(!box.children.length&&!text.value){online=true;mode='chat'}render()}}).catch(()=>{});
})();
