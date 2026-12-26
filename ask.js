(()=>{
const $=s=>document.querySelector(s),text=$('textarea'),engine=$('#engine'),send=$('#send'),box=$('#messages'),alertBox=$('#alert'),consent=$('#consent');
let en=location.search.includes('lang=en')||document.documentElement.lang==='en',ready=false,online=false,mode='prompt',regionBlocked=false,history=[],active=null;
if(window.self!==window.top&&!document.body.hasAttribute('data-demo'))$('footer').hidden=true;
const demo=document.body.hasAttribute('data-demo');
const T=(a,b)=>en?b:a;
const modes={diagram:['رسم PNG','Diagram'],file:['إنشاء ملف','Create file'],photo:['توليد صورة','Generate image'],chat:['محادثة','Chat'],code:['برمجة','Code'],write:['كتابة','Write'],summary:['تلخيص','Summarize'],translate:['ترجمة','Translate'],prompt:['بناء برومبت','Prompt'],count:['تحليل نص','Analyze'],clean:['تنسيق نص','Clean text']};
function node(tag,s,c){const n=document.createElement(tag);if(s!=null)n.textContent=s;if(c)n.className=c;return n}
function btn(s,fn){const b=node('button',s);b.type='button';b.onclick=fn;return b}
let transcript=[],saved=[];
const archiveKey='da:ask:archive1';
try{const a=JSON.parse(localStorage.getItem(archiveKey)||'[]');if(Array.isArray(a))saved=a.filter(x=>Array.isArray(x)&&x.length&&x.every(m=>typeof m.value==='string'&&['user','model'].includes(m.role))).slice(0,10)}catch{}
function count(){ $('#count').textContent=text.value.length.toLocaleString('en')+' / 8,000' }
function saveArchive(a){
 try{localStorage.setItem(archiveKey,JSON.stringify(a));saved=a;drawArchive();alertBox.textContent=T('تم تحديث المحفوظات','Archive updated');panel.close()}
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
   if(active||reading)return;
   if((pending.length||text.value||transcript.length)&&!confirm(T('استبدال المحادثة الحالية؟','Replace current conversation?')))return;
   reset();for(const m of items)display(m.role,m.value,m.ai);panel.close()
  }),btn(T('حذف','Delete'),()=>saveArchive(saved.filter((_,j)=>j!==i))));
  $('#saved').append(row)
 })
}
$('#remember').onclick=()=>{
 if(active||reading||!transcript.length){panel.close();alertBox.textContent=T('أكمل رسالة أولاً','Complete a message first');return}
 saveArchive([transcript.slice(),...saved].slice(0,10))
};
$('#forget').onclick=()=>{if(confirm(T('حذف كل النسخ المحفوظة؟','Delete all saved snapshots?')))saveArchive([])};
const panel=$('#panel'),picker=$('#document'),systemDark=matchMedia('(prefers-color-scheme:dark)');
const paths={panel:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M5 19l1.5-1.5M19 5l-1.5 1.5M17 12a5 5 0 1 0-10 0a5 5 0 1 0 10 0',moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',plus:'M5 12h14M12 5v14',clip:'M20 11 11 20a6 6 0 0 1-8-8L13 2a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3l9-9'};
function label(id,icon,title,show=true){
 const button=$(id),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','icon');svg.setAttribute('aria-hidden','true');p.setAttribute('d',paths[icon]);svg.append(p);
 button.title=title;button.setAttribute('aria-label',title);button.replaceChildren(svg);if(show)button.append(node('span',title))
}
let theme=document.documentElement.dataset.theme||'auto',photoEnabled=false,reading=false,pending=[],downloads=[],objectUrls=new Set(),generation=0;
function applyTheme(value){
 theme=['light','dark','auto'].includes(value)?value:'auto';
 const dark=theme==='dark'||(theme==='auto'&&systemDark.matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 try{localStorage.setItem('da:ask:theme',theme)}catch{}
 label('#theme',dark?'sun':'moon',dark?T('تفعيل الفاتح','Switch to light'):T('تفعيل الداكن','Switch to dark'),false);
 $('#theme').onclick=()=>applyTheme(dark?'light':'dark');
 $('.choices').replaceChildren(...[['auto','تلقائي','System'],['light','فاتح','Light'],['dark','داكن','Dark']].map(([v,a,b])=>{
  const k=btn(T(a,b),()=>applyTheme(v));k.classList.toggle('active',theme===v);k.setAttribute('aria-pressed',String(theme===v));return k
 }))
}
systemDark.addEventListener('change',()=>applyTheme(theme));
function dashboard(){
 $('#panelTitle').textContent=T('لوحة التحكم','Dashboard');$('#close').setAttribute('aria-label',T('إغلاق','Close'));
 $('#fresh').textContent=T('محادثة جديدة','New conversation');$('#fresh').disabled=!!active||reading;
 $('#themeTitle').textContent=T('مظهر المحادثة','Appearance');
 $('#metricsTitle').textContent=T('في هذه المحادثة','This conversation');
 const questions=transcript.filter(m=>m.role==='user').length;
 $('.stats').replaceChildren(...[[questions,'أسئلة','Requests'],[transcript.length-questions,'ردود','Replies'],[downloads.length,'ملفات','Files']].map(([n,a,b])=>{
  const cell=node('div',T(a,b));cell.prepend(node('b',n));return cell
 }));
 $('#filesTitle').textContent=T('ملفات الجلسة','Session files');
 $('#files').replaceChildren(...downloads.map(d=>fileRow(d,false)));
 $('#fileNote').textContent=T('الملفات مؤقتة. نزّلها قبل إغلاق الصفحة أو بدء محادثة جديدة. تُحفظ نصوص المحادثات المختارة فقط.','Download files before leaving or starting a new chat. Only selected chat text is saved.');
}
$('#dashboard').onclick=()=>{dashboard();panel.showModal();panel.scrollTop=0};
$('#close').onclick=()=>panel.close();
$('#fresh').onclick=()=>{panel.close();reset()};
function mediaUI(){
 label('#dashboard','panel',T('لوحة التحكم','Dashboard'));label('#new','plus',T('جديد','New'));
 label('#loadText','clip',online?T('إرفاق','Attach'):T('إدراج نص','Import text'));applyTheme(theme);dashboard();
 picker.accept=(online?(mode==='photo'?'image/jpeg,image/png,image/webp':'image/jpeg,image/png,image/webp,.pdf,.docx,'):'')+(online&&mode==='photo'?'':'.txt,.md,.html,.css,.js,.ts,.csv,.json,.py,.xml,.sql');
 $('#tip').textContent=online?(mode==='photo'?T('صور فقط · طلب مدفوع من حصة الموقع · الرسالة الحالية فقط','Images only · Paid site quota · Current message only'):T('صور JPG وPNG وWebP، PDF، نص Word وملفات الكود · ٣ مرفقات حتى ٥ ميغابايت معًا. يُرسل المرفق مرة واحدة.','JPG, PNG, WebP, PDF, Word text and code · 3 files, 5 MB total. Sent once.')):T('يُدرج النص للمراجعة على جهازك فقط.','Import text locally for review.');
 $('#saveText').textContent=T('تنزيل المحادثة','Export chat');
 refreshFiles();
}
function saveBlob(file,name){
 const url=URL.createObjectURL(file),a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function asFile(blob,name){
 const d={blob,name};if(blob.type.startsWith('image/')){d.url=URL.createObjectURL(blob);objectUrls.add(d.url)}return d
}
function fileRow(d,remove){
 const row=node('div',null,'item');
 if(d.url){const im=node('img');im.src=d.url;im.alt='';row.append(im)}
 const name=node('span',d.name+' · '+Math.ceil(d.blob.size/1024)+' KB');name.dir='auto';row.append(name);
 const b=btn(remove?'×':T('تنزيل','Download'),()=>{if(!remove)return saveBlob(d.blob,d.name);
  pending=pending.filter(x=>x!==d);if(d.url){URL.revokeObjectURL(d.url);objectUrls.delete(d.url)}refreshFiles()});
 if(remove){b.disabled=reading||!!active;b.setAttribute('aria-label',T('إزالة ','Remove ')+d.name)}
 row.append(b);return row
}
function refreshFiles(){
 $('#pending').replaceChildren(...pending.map(d=>fileRow(d,true)));
 const busy=!!active||reading;
 $('#loadText').disabled=engine.disabled=$('#new').disabled=busy;send.disabled=busy||(online&&demo);
 text.disabled=busy;for(const b of document.querySelectorAll('nav button,.presets button'))b.disabled=busy
}
function register(d,parent){
 downloads.push(d);if(panel.open)dashboard();if(d.url){const img=node('img',null,'preview');img.alt=d.name;img.src=d.url;parent.append(img)}
 parent.append(fileRow(d,false))
}
function discard(){
 generation++;for(const u of objectUrls)URL.revokeObjectURL(u);objectUrls.clear();pending=[];downloads=[];consent.checked=false
}
const utf8=new TextEncoder(),decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
function crc(bytes){
 let v=0xffffffff;
 for(const byte of bytes){v^=byte;for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)}
 return (v^0xffffffff)>>>0
}
function zipStore(items){
 const chunks=[],index=[];let offset=0,length=0;
 for(const [path,body] of Object.entries(items)){
  const name=utf8.encode(path),data=utf8.encode(body),c=crc(data);
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(12,33,true);h.setUint32(14,c,true);
  h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);
  chunks.push(h.buffer,name,data);
  const r=new DataView(new ArrayBuffer(46));r.setUint32(0,0x02014b50,true);r.setUint16(4,20,true);new Uint8Array(r.buffer).set(new Uint8Array(h.buffer,4),6);r.setUint32(42,offset,true);
  index.push(r.buffer,name);length+=46+name.length;offset+=30+name.length+data.length
 }
 const tail=new DataView(new ArrayBuffer(22));tail.setUint32(0,0x06054b50,true);tail.setUint16(8,index.length/2,true);tail.setUint16(10,index.length/2,true);tail.setUint32(12,length,true);tail.setUint32(16,offset,true);
 return new Blob([...chunks,...index,tail.buffer],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
function word(s){
 const escape=t=>t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const body=s.split('\n').map(line=>{
 const rtl=/[\u0600-\u06ff]/.test(line);
 return '<w:p><w:pPr>'+(rtl?'<w:bidi/>':'')+'</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:cs="Arial"/><w:sz w:val="24"/><w:szCs w:val="24"/>'+(rtl?'<w:rtl/>':'')+'</w:rPr><w:t xml:space="preserve">'+escape(line)+'</w:t></w:r></w:p>'
 }).join('');
 return zipStore({
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'</w:body></w:document>'
 })
}
// Read the main Word XML only. Ignore relationships, macros, media and remote content.
async function readWord(file){
 const buf=await file.arrayBuffer(),v=new DataView(buf),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=buf.byteLength-22;
 while(end>=Math.max(0,buf.byteLength-65557)&&u32(end)!==0x06054b50)end--;
 if(end<0||u32(end)!==0x06054b50||u16(end+10)>2048)throw Error();
 let i=u32(end+16);
 for(let k=0;k<u16(end+10);k++){
  if(u32(i)!==0x02014b50)throw Error();
  const path=decode(buf.slice(i+46,i+46+u16(i+28)));
  if(path==='word/document.xml'){
   const local=u32(i+42),size=u32(i+24),method=u16(i+10);
   if(u32(local)!==0x04034b50||(u16(i+8)&1)||size>2097152||![0,8].includes(method))throw Error();
   const start=local+30+u16(local+26)+u16(local+28);
   const data=file.slice(start,start+u32(i+20)),out=new Uint8Array(size);
   const stream=method?data.stream().pipeThrough(new DecompressionStream('deflate-raw')):data.stream();
   const reader=stream.getReader();let pos=0;
   for(;;){const {done,value}=await reader.read();if(done)break;if(pos+value.length>size){await reader.cancel();throw Error()}out.set(value,pos);pos+=value.length}
   if(pos!==size||crc(out)!==u32(i+16))throw Error();
   const xml=decode(out);if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(xml))throw Error();
   const doc=new DOMParser().parseFromString(xml,'application/xml');
   if(doc.querySelector('parsererror'))throw Error();
   return [...doc.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n').trim()
  }
  i+=46+u16(i+28)+u16(i+30)+u16(i+32)
 }
 throw Error()
}
function to64(file){return new Promise((resolve,reject)=>{
 const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file)
})}
const maxSize=5242880;
async function prepare(file){
 if(!file.size||file.size>maxSize)throw Error();
 const h=String.fromCharCode(...new Uint8Array(await file.slice(0,12).arrayBuffer()));
 let type=h.startsWith('%PDF-')?'application/pdf':h.startsWith('\xff\xd8\xff')?'image/jpeg':h.startsWith('\x89PNG\r\n\x1a\n')?'image/png':h.startsWith('RIFF')&&h.slice(8)==='WEBP'?'image/webp':'';
 const name=file.name.replace(/[\u202a-\u202e\u2066-\u2069]/g,'').slice(0,120);
 if(type){
  if(mode==='photo'&&!type.startsWith('image/'))throw Error();
  const blob=file.slice(0,file.size,type);
  if(type.startsWith('image/')){
   const bitmap=await createImageBitmap(blob);const pixels=bitmap.width*bitmap.height;bitmap.close();if(pixels>32000000)throw Error()
  }
  const suffix={'image/jpeg':'jpg','application/pdf':'pdf','image/png':'png','image/webp':'webp'}[type];
  const safeName=name.toLowerCase().endsWith('.'+suffix)?name:name+'.'+suffix;
  return {...asFile(blob,safeName),payload:{type,data:await to64(blob)}}
 }
 if(mode==='photo'||!/[.](txt|md|html?|css|js|ts|py|json|csv|xml|sql|docx)$/i.test(name))throw Error();
 const docx=/\.docx$/i.test(name);
 if(!docx&&file.size>65536)throw Error();
 const data=docx?await readWord(file):decode(await file.arrayBuffer());
 if(!data.trim()||data.includes('\0')||utf8.encode(data).length>65536)throw Error();
 return {...asFile(new Blob([data],{type:'text/plain'}),docx?name+'.txt':name),payload:{type:'text/plain',data}}
}
async function pick(list){
 if(!list.length||reading||active)return;
 const files=Array.from(list),added=[];reading=true;refreshFiles();
 alertBox.textContent=T('جارٍ تجهيز المرفقات…','Preparing files…');
 try{
  if(!online){
   if(files.length!==1||files[0].size>32000)throw Error();
   const data=decode(await files[0].arrayBuffer());
   if(data.includes('\0')||data.length+text.value.length+Number(!!text.value)>8000)throw Error();
   text.value+=(text.value?'\n':'')+data;count();alertBox.textContent=T('أُدرج النص للمراجعة.','Text imported.');return
  }
  if(files.length+pending.length>3||files.reduce((n,f)=>n+f.size,0)+pending.reduce((n,d)=>n+d.blob.size,0)>maxSize)throw RangeError();
  for(const f of files)added.push(await prepare(f));
  if([...pending,...added].reduce((n,d)=>n+d.blob.size,0)>maxSize)throw RangeError();
  pending.push(...added);alertBox.textContent=T('جاهز للمراجعة. لن يُرفع شيء حتى تضغط إرسال.','Review your files. Nothing uploads until you send.')
 }catch(e){
  for(const d of added)if(d.url){URL.revokeObjectURL(d.url);objectUrls.delete(d.url)}
  alertBox.textContent=!online?T('اختر ملف نص واحد حتى ٨٠٠٠ حرف.','Choose one text file up to 8,000 characters.'):e instanceof RangeError?T('الحد ٣ ملفات بإجمالي ٥ ميغابايت.','Up to 3 files and 5 MB total.'):T('راجع نوع الملف وسلامته. الحد للنص ٦٤ كيلوبايت، وWord للنص فقط.','Check file format and integrity. Text limit 64 KB. DOCX text only.')
 }finally{reading=false;refreshFiles()}
}
$('#loadText').onclick=()=>picker.click();
picker.onchange=()=>{const files=Array.from(picker.files);picker.value='';pick(files)};
text.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();pick(e.clipboardData.files)}};
const composer=$('form');
composer.ondragover=e=>{e.preventDefault();composer.classList.add('drag')};
composer.ondragleave=()=>composer.classList.remove('drag');
composer.ondrop=e=>{e.preventDefault();composer.classList.remove('drag');pick(e.dataTransfer.files)};
$('#saveText').onclick=()=>{
 const content=transcript.map(m=>(m.role==='user'?T('أنت','You'):m.ai?'Ask DevAhmad AI':T('محلي','Local'))+'\n'+m.value).join('\n\n')+(text.value?'\n\n'+text.value:'');
 if(!content.trim()){alertBox.textContent=T('ما في نص للتنزيل بعد.','Nothing to export yet.');return}
 const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'})),a=node('a');a.href=url;a.download='Ask-DevAhmad.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
};
text.oninput=count;
function render(){
 count();drawArchive();
 document.documentElement.lang=T('ar','en');document.documentElement.dir=T('rtl','ltr');
 $('h1').textContent=T('شو بدّك ننجز اليوم؟','What are we working on?');
 $('.intro p').textContent=online?T('أرفق صورة أو مستندًا، أو اطلب رسمًا وملفًا للتنزيل.','Attach an image or document, or request a diagram or file.'):T('حضّر برومبت أو رتّب نصك وحلّله على جهازك.','Prepare prompts, clean up text and count words locally.');
 $('#lang').textContent=T('EN','عربي');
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
 $('#notice span').textContent=T('عمري 18 عامًا أو أكثر وأستخدم الخدمة مهنيًا. أوافق على إرسال السؤال والمرفقات والسياق النصي الأخير إلى Google، وقد تُراجع البيانات لتحسين الخدمة المجانية. لن أشارك معلومات خاصة.','I am 18+ and using this professionally. I agree to send the prompt, attachments and recent text context to Google. Free-tier data may be reviewed to improve services. I will not share private information.');
 $('small').textContent=T('تبقى المحادثة مؤقتة ما لم تحفظ نسخة على جهازك. راجع النتائج قبل الاعتماد عليها.','Chats are temporary unless saved on this device. Check important results.');
 $('nav').replaceChildren();
 for(const k of online?['chat','diagram','file','code','write','summary','translate','prompt',...(photoEnabled?['photo']:[])]:['prompt','clean','count']){
  const b=btn(T(...modes[k]),()=>{mode=k;render();text.focus()});b.classList.toggle('active',k===mode);b.setAttribute('aria-pressed',String(k===mode));$('nav').append(b)
 }
 text.placeholder=mode==='diagram'?T('صف الرسم المطلوب، مثل دورة الماء…','Describe a diagram, e.g. the water cycle…'):mode==='file'?T('حدّد المحتوى والصيغة، مثل جدول CSV…','Describe the file and format, e.g. a CSV table…'):mode==='photo'?T('صف الصورة أو التعديل المطلوب…','Describe the image or edit…'):mode==='prompt'?T('ما المهمة التي تريد تحويلها إلى برومبت؟','What should your prompt accomplish?'):online?T('اكتب طلبك هنا…','Write a message…'):T('ألصق نصك هنا…','Paste your text here…');
 text.setAttribute('aria-label',text.placeholder);
 const samples=online?[['code','راجع هذا الكود','Review my code','راجع الكود التالي واشرح اقتراحاتك مع مثال.','Review this code and explain your suggestions.'],['write','اكتب رسالة عمل','Draft an email','اكتب رسالة مختصرة لمتابعة عرض مشروع.','Draft a short follow-up email about a proposal.'],['summary','لخّص نصًا','Summarize text','لخّص النقاط المهمة من النص التالي.','Summarize the key points below.']]:[['prompt','برومبت لموقع','Website prompt','بناء موقع شخصي سريع يدعم العربية والإنجليزية','Build a fast bilingual portfolio in Arabic and English'],['clean','رتّب الفقرات','Clean text','  أهلاً   بك   في DevAhmad  ','   Welcome   to   DevAhmad  '],['count','احسب الكلمات','Count words','هذه تجربة لتحليل النصوص العربية.','A short example to analyze.']];
 $('.presets').replaceChildren(...samples.map(([m,a,b,x,y])=>btn(T(a,b),()=>{mode=m;render();text.value=T(x,y);count();text.focus()})));
 $('.intro').hidden=!!box.children.length;mediaUI()
}
// Draw only a small set of SVG primitives on a detached image, never inject model markup.
async function drawPNG(source){
 if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source)||source.length>65000)throw Error();
 const raw=new DOMParser().parseFromString(source,'image/svg+xml'),root=raw.documentElement;
 if(root.localName!=='svg'||raw.querySelector('parsererror')||raw.querySelectorAll('*').length>600)throw Error();
 const ns='http://www.w3.org/2000/svg';
 const attrs=new Set('viewBox x y x1 y1 x2 y2 cx cy r rx ry d points transform fill fill-opacity stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin opacity font-weight font-size text-anchor dominant-baseline direction dx dy width height'.split(' '));
 function clean(elem,depth){
  if(depth>24||!['svg','g','path','rect','circle','ellipse','line','polygon','polyline','text','tspan'].includes(elem.localName))throw Error();
  const dest=document.createElementNS(ns,elem.localName);
  for(const a of elem.attributes)if(attrs.has(a.name)&&!/[\\:;#@]/.test(a.value.replace(/^#[0-9a-f]{3,8}$/i,''))&&!/url|var\s*\(|\/\*/i.test(a.value))dest.setAttribute(a.name,a.value);
  for(const c of elem.childNodes)if(c.nodeType===1){if(!['defs','metadata','title','desc','style'].includes(c.localName))dest.append(clean(c,depth+1))}else if(c.nodeType===3)dest.append(document.createTextNode(c.nodeValue));
  return dest
 }
 const svg=clean(root,0);
 if(!svg.hasAttribute('viewBox'))svg.setAttribute('viewBox','0 0 '+(parseFloat(svg.getAttribute('width'))||800)+' '+(parseFloat(svg.getAttribute('height'))||600));
 const [, ,w,h]=svg.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number);
 if(!(w>0&&h>0&&w/h>=.1&&w/h<=10))throw Error();
 const scale=1440/Math.max(w,h),canvas=node('canvas');canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 svg.setAttribute('width',canvas.width);svg.setAttribute('height',canvas.height);
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
 try{
  const img=new Image();img.src=url;await img.decode();const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);
  return await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error()),'image/png'))
 }finally{URL.revokeObjectURL(url)}
}
function formatted(n,s){
 for(const l of s.split('\n')){
  const heading=/^#{1,6}\s+/.test(l),line=node(heading?'h3':'div',null,'line');line.dir='auto';
  const body=l.replace(/^#{1,6}\s+/,'').replace(/^[-*]\s+/,'• ');
  for(const bit of body.split(/(\*\*[^*]+\*\*|\x60[^\x60]+\x60)/g)){
   if(/^\*\*.+\*\*$/.test(bit))line.append(node('strong',bit.slice(2,-2)));
   else if(/^\x60.+\x60$/.test(bit))line.append(node('code',bit.slice(1,-1)));
   else line.append(document.createTextNode(bit))
  }
  if(!body)line.append(node('br'));n.append(line)
 }
}
function display(role,value,ai=online,media=null){
 transcript.push({role,value,ai});
 const n=node('article',null,role);n.append(node('b',role==='user'?T('أنت','You'):ai?'Ask DevAhmad AI':T('أداة محلية','Local tool')));
 async function copy(s){try{await navigator.clipboard.writeText(s);alertBox.textContent=T('تم النسخ','Copied')}catch{prompt(T('انسخ النص','Copy'),s)}}
 const tools=node('div',null,'tools'),seq=transcript.length,epoch=generation;
 if(role==='user'){
  const line=node('div',value,'line');line.dir='auto';n.append(line);
  tools.append(btn(T('تعديل كسؤال جديد','Edit as new'),()=>{if(active||reading)return;text.value=value.slice(0,8000);count();text.focus()}))
 }else{
  const fence=String.fromCharCode(96).repeat(3);
  const segments=value.trim().startsWith('<svg')&&value.trim().endsWith('</svg>')?['','svg\n'+value]:value.split(fence);
  let number=0;
  segments.forEach((s,i)=>{
   if(i%2===0){if(s.trim())formatted(n,s.trim());return}
   const head=s.match(/^([^\n]*)\n/),lang=head?head[1].toLowerCase().trim().split(/\s+/)[0]:'',content=head?s.slice(head[0].length):s;
   if(!content.trim())return;
   const filename='Ask-'+seq+'-'+(++number),container=node('div'),actions=node('div',null,'tools');
   const pre=node('pre',content);container.append(pre,actions);n.append(container);
   actions.append(btn(T('نسخ الكود','Copy code'),()=>copy(content)));
   if(lang==='svg'||content.trim().startsWith('<svg')){
    drawPNG(content.trim()).then(blob=>{
     if(epoch!==generation)return;
     const more=node('details');more.append(node('summary',T('مصدر الرسم','Drawing source')),pre,actions);
     container.replaceChildren();register(asFile(blob,filename+'.png'),container);container.append(more)
    }).catch(()=>{container.append(node('div',T('تعذّر عرض الرسم. اطلب رسمًا مبسطًا.','Unable to draw. Request a simpler diagram.'),'hint'))});
    return
   }
   const ext=new Map(Object.entries({html:'html',css:'css',javascript:'js',js:'js',typescript:'ts',ts:'ts',python:'py',py:'py',json:'json',csv:'csv',markdown:'md',md:'md',sql:'sql',xml:'xml',java:'java',cpp:'cpp',c:'c',yaml:'yaml',txt:'txt'})).get(lang)||'txt';
   const blob=lang==='docx'?word(content):new Blob([content],{type:'text/plain;charset=utf-8'});
   register(asFile(blob,filename+'.'+(lang==='docx'?'docx':ext)),container)
  });
  if(media?.data&&['image/jpeg','image/png','image/webp'].includes(media.mimeType)){
   const buffer=Uint8Array.from(atob(media.data),x=>x.charCodeAt(0));
   register(asFile(new Blob([buffer],{type:media.mimeType}),'Ask-'+seq+'.'+media.mimeType.split('/')[1]),n)
  }
  const plain=segments.length===3&&!segments[0].trim()&&!segments[2].trim()?segments[1].replace(/^[^\n]*\n/,''):value.replace(/\*\*([^*]+)\*\*/g,'$1').replace(/^#{1,6}\s+/gm,'');
  if(plain.trim()){
   tools.append(btn('Word ↓',()=>saveBlob(word(plain),'Ask-'+seq+'.docx')),btn('TXT ↓',()=>saveBlob(new Blob([plain],{type:'text/plain;charset=utf-8'}),'Ask-'+seq+'.txt')),
    btn(T('طباعة / PDF','Print / PDF'),()=>{for(const x of box.children)x.classList.remove('printing');n.classList.add('printing');window.print()}))
  }
 }
 if(value)tools.prepend(btn(T('نسخ','Copy'),()=>copy(value)));
 n.append(tools);box.append(n);$('.intro').hidden=true;n.scrollIntoView({block:'nearest'})
}
function local(s){
 if(mode==='count')return T('الكلمات','Words')+' · '+(s.match(/\S+/g)||[]).length+'\n'+T('الحروف','Characters')+' · '+[...s].length+'\n'+T('الأسطر','Lines')+' · '+s.split('\n').length+'\n'+T('وقت القراءة التقريبي','Estimated reading time')+' · '+Math.max(1,Math.ceil(s.trim().split(/\s+/).length/200))+T(' دقيقة',' min');
 if(mode==='clean')return s.split('\n').map(x=>x.trim().replace(/[ \t]+/g,' ')).join('\n').replace(/\n{3,}/g,'\n\n');
 return T('المهمة المطلوبة\n','Task\n')+s+T('\n\nحدّد أولًا المدخلات الناقصة واسأل عن الضروري فقط. اذكر الافتراضات بإيجاز، ثم نفّذ المطلوب وقدّم مثالًا عمليًا وطريقة للتحقق من النتيجة. احترم القيود المذكورة ولا تفترض بيانات غير متاحة.','\n\nIdentify missing inputs and ask only essential questions. State assumptions briefly, complete the task and give a working example with a verification step. Respect the constraints and do not invent missing data.')
}
function reset(){if(active||reading)return;discard();box.replaceChildren();transcript=[];history=[];text.value='';alertBox.textContent='';render()}
$('#new').onclick=reset;$('#lang').onclick=()=>{en=!en;render()};
engine.onchange=()=>{if(pending.length){engine.value='gemini';alertBox.textContent=T('أزل المرفقات قبل تبديل المحرك.','Remove attachments before switching.');return}online=(demo||ready)&&engine.value==='gemini';alertBox.textContent='';mode=online?'chat':'prompt';history=[];consent.checked=false;render()};
$('#stop').onclick=()=>active?.abort();
text.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))$('form').requestSubmit()};
$('form').onsubmit=async e=>{
 e.preventDefault();if(active||reading)return;
 if(mode==='photo'&&!text.value.trim()){alertBox.textContent=T('اكتب وصف الصورة أو التعديل.','Describe the image or edit.');text.focus();return}
 if(mode==='photo'&&pending.some(d=>!d.url)){alertBox.textContent=T('أزل المستندات قبل توليد صورة.','Remove documents before generating an image.');return}
 const s=text.value.trim()||(pending.length?T('حلّل المرفقات واشرح محتواها.','Analyze and explain the attachments.'):'');
 if(!s){text.focus();return}
 if(online&&demo)return;
 if(online&&!consent.checked){alertBox.textContent=T('اقرأ شروط الإرسال وأكّد موافقتك أولًا.','Please review and accept the disclosure first.');consent.focus();return}
 if(mode==='photo'&&!confirm(T('سيستهلك هذا الطلب حصة مدفوعة من حساب الموقع. متابعة؟','This uses paid image quota from the site account. Continue?')))return;
 alertBox.textContent='';const selected=pending.slice();text.value='';count();
 if(!online){display('user',s);display('model',local(s));return}
 active=new AbortController();send.disabled=engine.disabled=$('#new').disabled=true;$('#stop').hidden=false;refreshFiles();
 const messages=[...history.slice(-8),{role:'user',text:s}];
 while(messages.length>1&&messages.reduce((n,m)=>n+m.text.length,0)>18000)messages.splice(0,2);
 alertBox.textContent=T('جارٍ إعداد الرد…','Working…');
 try{
  const r=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,mode,adultProfessional:true,files:selected.map(d=>d.payload)}),signal:active.signal});
  if(!r.ok)throw Error(String(r.status));const d=await r.json();if(!d.text&&!d.image)throw Error();
  display('user',s);
  for(const d of selected){delete d.payload;register(d,box.lastElementChild)}
  pending=[];
  history=[...messages,{role:'model',text:(d.text||'[image]').slice(0,8000)}];display('model',d.text||T('صورة مولّدة','Generated image'),true,d.image);
  alertBox.textContent=d.cut?T('بلغ الرد حد الطول. اطلب المتابعة.','Output limit reached. Ask to continue.'):''
 }catch(err){
  if(!text.value)text.value=s;
  alertBox.textContent=err.name==='AbortError'?T('أُوقف الطلب.','Stopped.'):err.message==='413'?T('حجم الطلب كبير، قلّل المرفقات.','Request too large. Reduce files.'):err.message==='400'?T('تحقق من صيغة المرفقات ثم أعد المحاولة.','Check your file formats and try again.'):err.message==='429'?T('بلغت حد الاستخدام. حاول لاحقًا.','Usage limit reached. Try later.'):T('تعذّر الحصول على رد. تحقق من الاتصال وإعداد الخدمة.','No reply. Check the connection and service configuration.')
 }finally{count();active=null;send.disabled=engine.disabled=$('#new').disabled=false;$('#stop').hidden=true;refreshFiles();dashboard()}
};
render();
if(/^https?:$/.test(location.protocol)&&!document.body.hasAttribute('data-demo'))fetch('/api/ask',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.reason==='region'){regionBlocked=true;render()}if(d.ready){ready=true;photoEnabled=d.photoEnabled===true;if(!box.children.length&&!text.value){online=true;mode='chat'}render()}}).catch(()=>{});
})();
