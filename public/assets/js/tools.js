import {base,subnet,rgb,codec,gates,units,convert,words} from './math.js';
export function start(k,T,copy){
 if(k==='qr')return qrStudio(document.querySelector('#work'),T,copy);
 if(k==='play')return studio(document.querySelector('#work'),T,copy);
 const box=document.querySelector('#work'),$=q=>box.querySelector(q),value=id=>$('#'+id).value;
 const options=items=>items.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('');
 const select=(id,label,items)=>'<label>'+label+'<select id="'+id+'">'+options(items)+'</select></label>';
 const input=(id,label,initial='',type='text')=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+initial+'" dir="ltr"></label>';
 const area=(id,label,initial='',dir='auto')=>'<label>'+label+'<textarea maxlength="100000" dir="'+dir+'" id="'+id+'" spellcheck="false">'+initial+'</textarea></label>';
 const txt=T('النص','Text'),op=T('العملية','Operation'),go=T('تشغيل','Run'),reset=T('إعادة ضبط','Reset'),cp=T('نسخ النتيجة','Copy result');
 let fields='',run,setup=()=>{},live=false,payload='',pending=false;
 if(k==='bases'){
  fields=select('base',T('نظام الإدخال','Input base'),['Decimal (10)','Binary (2)','Hex (16)'])+input('n',T('عدد صحيح','Integer'),'42');
  run=()=>list(['Binary','Decimal','Hex'],base(value('n'),[10,2,16][value('base')]));
 }else if(k==='subnet'){
  fields=input('addr','IPv4 / CIDR','192.168.1.10/24')+'<p>'+T('الشبكات ‎/31‎ تُعامل كوصلات نقطة لنقطة، و‎/32‎ عنوان واحد.','/31 is point-to-point and /32 is a single address.')+'</p>';
  run=()=>list(T(['الشبكة','القناع','البث','أول عنوان','آخر عنوان','عناوين قابلة للاستخدام'],['Network','Mask','Broadcast','First','Last','Usable']),subnet(value('addr')));
 }else if(k==='color'){
  fields=input('picker',T('اختر لونًا','Choose color'),'#6366f1','color')+input('hex','HEX','#6366f1');live=true;
  setup=()=>{$('#picker').oninput=()=>$('#hex').value=value('picker')};
  run=()=>{const vals=rgb(value('hex'));$('#picker').value=vals[0];return vals.join('\n')};
 }else if(k==='json'){
  fields=select('format',op,T(['تنسيق','ضغط'],['Format','Minify']))+area('json','JSON','{"name":"DevAhmad","tools":10}','ltr');
  run=()=>JSON.stringify(JSON.parse(value('json')),null,+value('format')?0:2);
 }else if(k==='base64'){
  fields=select('encode',op,T(['ترميز','فك الترميز'],['Encode','Decode']))+area('text',txt,'أهلاً بالعالم');
  run=()=>codec(value('text'),value('encode')==='0');
 }else if(k==='words'){
  fields=area('text',txt,T('مرحباً بكم في DevAhmad','Welcome to DevAhmad'));live=true;
  run=()=>list(T(['الكلمات','الأحرف','بدون مسافات','الأسطر'],['Words','Characters','Without spaces','Lines']),words(value('text')));
 }else if(k==='units'){
  fields=select('kind',T('الفئة','Category'),T(['الطول','الكتلة','الحرارة','البيانات'],['Length','Mass','Temperature','Data']))+input('number',T('القيمة','Value'),'1','number')+'<div class="cols">'+select('from',T('من','From'),[])+select('to',T('إلى','To'),[])+'</div>';live=true;
  setup=()=>{const change=()=>{const o=options(Object.keys(units[value('kind')]));$('#from').innerHTML=$('#to').innerHTML=o;$('#to').selectedIndex=1};change();$('#kind').oninput=change};
  run=()=>{let i=value('kind'),u=Object.keys(units[i]),b=u[value('to')];return convert(value('number'),i,u[value('from')],b)+' '+b};
 }else if(k==='logic'){
  fields=select('gate',T('البوابة','Gate'),Object.keys(gates))+'<div class="cols">'+select('a','A',[0,1])+select('b','B',[0,1])+'</div><div id="truth" dir="ltr"></div>';live=true;
  run=()=>{
   let id=Object.keys(gates)[value('gate')],fn=gates[id],unary=id==='NOT',a=+value('a'),b=+value('b');
   $('#b').parentElement.hidden=unary;
   const rows=unary?[[0,0],[1,0]]:[[0,0],[0,1],[1,0],[1,1]];
   $('#truth').innerHTML='<table><thead><tr><th>A</th>'+(unary?'':'<th>B</th>')+'<th>'+id+'</th></tr></thead><tbody>'+rows.map(([x,y])=>'<tr class="'+(a===x&&(unary||y===b)?'active':'')+'"><td>'+x+'</td>'+(unary?'':'<td>'+y+'</td>')+'<td>'+fn(x,y)+'</td></tr>').join('')+'</tbody></table>';
   return id+'('+a+(unary?'':', '+b)+') = '+fn(a,b);
  };
 }
 function list(keys,values){return keys.map((key,i)=>key+'\u2002'+values[i]).join('\n')}
 async function execute(){
  if(pending)return; pending=true;
  const out=$('#output');out.removeAttribute('data-error');out.textContent='';payload='';
  try{const answer=run();const v=answer instanceof Promise?await answer:answer;if(typeof v==='string')out.textContent=v;payload=typeof v==='string'?v:v.text}
  catch(err){out.setAttribute('data-error','');out.textContent=k==='json'?String(err.message):k==='qr'?T('أدخل نصًا حتى 2200 بايت.','Enter up to 2200 bytes.'):T('راجع القيمة ونوع الإدخال.','Check the value and input type.')}
  $('#copyResult').disabled=!payload;pending=false
 }
 function init(){
  box.innerHTML=fields+'<div class="actions"><button class="btn" id="run">'+go+'</button><button id="reset">'+reset+'</button><button id="copyResult">'+cp+'</button></div><div id="output" role="status" dir="auto" class="result" '+(k==='play'?'hidden':'')+'></div>';
  setup();$('#run').onclick=execute;$('#reset').onclick=()=>{if(!pending)init()};$('#copyResult').onclick=()=>copy(payload);
  box.oninput=live?execute:()=>{$('#copyResult').disabled=true;$('#output').replaceChildren();if(k==='play')$('#frame').replaceChildren()};execute()
 }
 init();
}

function studio(box,T,copy){
 const $=q=>box.querySelector(q);
 const labels=['HTML','CSS','JavaScript'],keys=['html','css','js'],defaults=['index.html','style.css','script.js'];
 let names=[...defaults],buffers=[T('<main dir="rtl">\n  <h1>أهلًا بك في DevAhmad</h1>\n  <button>جرّبني</button>\n</main>','<main>\n  <h1>Welcome to DevAhmad</h1>\n  <button>Try me</button>\n</main>'),'body { background:#101329; color:#fff; font:17px system-ui; text-align:center; padding:36px 10px }\nbutton { background:#a7f3df; color:#092623; padding:12px 24px; border:none; border-radius:16px }',T("document.querySelector('button').onclick = () => {\n  document.querySelector('h1').textContent = 'الكود شغّال ✓';\n};","document.querySelector('button').onclick = () => {\n document.querySelector('h1').textContent = 'It works ✓';\n};")],initial=[...buffers],active=0;
 box.classList.add('studio');
 box.innerHTML='<div class="actions"><button id="load">'+T('فتح ملفات','Open files')+'</button><input type="file" id="files" hidden multiple accept=".htm,.html,.css,.js,.txt"><button id="saveFile">'+T('تنزيل الملف','Download file')+'</button><button id="bundle">'+T('تنزيل المشروع HTML','Export HTML')+'</button></div><p>'+T('افتح ملف HTML وملف CSS وملف JS معًا أو كلًّا على حدة. يُفتح النص العادي في التبويب المحدد. التعديلات تُنزَّل كنسخة جديدة.','Open one HTML, CSS and JS file together or separately. Plain text opens in the active tab. Downloads are new copies.')+'</p><div class="actions" id="tabs" dir="ltr"></div><div id="filename" dir="ltr"></div><div class="editorarea" dir="ltr"><pre id="lines" aria-hidden="true"></pre><textarea id="source" autocomplete="off" autocapitalize="off" spellcheck="false" wrap="off" dir="ltr"></textarea></div><div class="row"><small id="stats"></small><div class="actions"><button id="run" class="btn">'+T('تشغيل ▶','Run ▶')+'</button><button id="copyResult">'+T('نسخ','Copy')+'</button><button id="reset">'+T('استعادة المثال','Reset example')+'</button></div></div><p role="status" id="editorInfo"></p><div class="row"><strong>'+T('المعاينة','Preview')+'</strong><button id="expand">'+T('توسيع','Expand')+'</button></div><div id="frame"></div><small>'+T('شغّل فقط ملفات تثق بها. المعاينة معزولة ولا تحمّل المكتبات من الإنترنت.','Only run trusted files. External libraries are blocked in this isolated preview.')+'</small>';
 const area=$('#source'),lines=$('#lines'),info=$('#editorInfo'),frame=$('#frame');
 function stats(){
  const n=area.value.split('\n').length;
  lines.textContent=Array.from({length:Math.min(n,20000)},(_,i)=>i+1).join('\n');
  $('#stats').textContent=n+T(' سطر',' lines')+' · '+area.value.length+T(' حرف',' characters');
  lines.scrollTop=area.scrollTop
 }
 function tab(i){
  active=i;area.value=buffers[i];area.setAttribute('aria-label',labels[i]);$('#filename').textContent=names[i];
  [...$('#tabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  stats()
 }
 labels.forEach((label,i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>tab(i);$('#tabs').append(b)});
 area.oninput=()=>{buffers[active]=area.value;stats();info.textContent=T('تم التعديل. شغّل لرؤية النتيجة.','Edited. Run to update the preview.')};
 area.onscroll=()=>lines.scrollTop=area.scrollTop;
 area.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}};
 $('#load').onclick=()=>$('#files').click();
 $('#files').onchange=async ev=>{
  const list=Array.from(ev.target.files);ev.target.value='';if(!list.length)return;
  const set=new Map();
  try{
   for(const f of list){
    const ext=f.name.split('.').pop().toLowerCase(),i=ext==='htm'?0:ext==='txt'?active:keys.indexOf(ext);
    if(i<0||f.size>1024*1024||set.has(i))throw Error();
    set.set(i,{name:f.name,text:await f.text()})
   }
   if([...set.keys()].some(i=>buffers[i]!==initial[i]&&buffers[i].trim())&&!confirm(T('استبدال محتوى التبويبات المطابقة؟','Replace the matching tabs?')))return;
   if(buffers.every((b,i)=>b===initial[i]))buffers=['','',''];
   for(const [i,file] of set){buffers[i]=file.text;names[i]=file.name}
   tab([...set.keys()][0]);frame.replaceChildren();info.textContent=T('تم الفتح دون تشغيل. راجع الكود أولاً.','Opened without running. Review the code first.')
  }catch{info.textContent=T('اختر ملفًا واحدًا من كل نوع حتى 1 ميغابايت.','Choose one file per type, up to 1 MB each.')}
 };
 function compose(isolated){
  const [html,css,js]=buffers;
  const policy=isolated?'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'; object-src \'none\'">':'';
  const styles='<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style>';
  const script='<script>'+js.replace(/<\/script/gi,'<\\/script')+'<\/script>';
  const match=(tag,i)=>{const path=tag.match(/(?:src|href)\s*=\s*["']([^"']+)["']/i)?.[1]||'';return path.split('/').pop().split('?')[0]===names[i]};
  let code=html.replace(/<link\b[^>]*>/gi,t=>css&&match(t,1)?'':t).replace(/<script\b[^>]*\bsrc=[^>]*>\s*<\/script>/gi,t=>js&&match(t,2)?'':t);
  code=code.replace(/^\s*<!doctype[^>]*>/i,'');
  code=/<\/head\s*>/i.test(code)?code.replace(/<\/head\s*>/i,()=>styles+'</head>'):styles+code;
  code=/<\/body\s*>/i.test(code)?code.replace(/<\/body\s*>/i,()=>script+'</body>'):code+script;
  return '<!doctype html><meta charset="utf-8">'+policy+code
 }
 function run(){
  const f=document.createElement('iframe');f.id='preview';f.title=T('المعاينة','Preview');f.setAttribute('sandbox','allow-scripts');f.referrerPolicy='no-referrer';f.srcdoc=compose(true);frame.replaceChildren(f);info.textContent=T('تم تحديث المعاينة.','Preview refreshed.')
 }
 $('#expand').onclick=()=>{const big=frame.classList.toggle('large');$('#expand').textContent=big?T('تصغير','Shrink'):T('توسيع','Expand')};
 $('#run').onclick=run;$('#copyResult').onclick=()=>copy(area.value);
 $('#saveFile').onclick=()=>saveBlob(new Blob([area.value],{type:'text/plain;charset=utf-8'}),names[active]);
 $('#bundle').onclick=()=>saveBlob(new Blob([compose(false)],{type:'text/html;charset=utf-8'}),'DevAhmad-project.html');
 $('#reset').onclick=()=>{if(confirm(T('استعادة المثال وتجاهل التعديلات؟','Restore the example and discard changes?'))){buffers=[...initial];names=[...defaults];tab(0);run()}};
 tab(0);run()
}
function saveBlob(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function qrStudio(box,T,copy){
 const $=q=>box.querySelector(q);
 box.innerHTML='<label>'+T('النص أو الرابط','Text or URL')+'<textarea id="qrText" dir="auto" maxlength="2200">https://devahmad-blog.pages.dev/</textarea></label><div class="cols"><label>'+T('صيغة الصورة','Image format')+'<select id="qrType"><option selected value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WebP</option><option value="svg">SVG</option></select></label><label>'+T('المقاس بالبكسل','Size in pixels')+'<select id="qrSize"><option selected value="1024">1024</option><option value="512">512</option><option value="2048">2048</option></select></label></div><div class="actions"><button class="btn" id="run">'+T('توليد الرمز','Generate QR')+'</button><button id="reset">'+T('مسح','Clear')+'</button></div><div class="result" id="output"></div><div class="actions"><button id="qrDownload" class="btn"></button><button id="copyResult">'+T('نسخ النص','Copy text')+'</button></div><p id="qrFeedback" role="status"></p>';
 let qr,version=0;const message=$('#qrFeedback'),dl=$('#qrDownload'),output=$('#output');
 const setLabel=()=>dl.textContent=T('تنزيل ','Download ')+$('#qrType').value.toUpperCase();
 function clear(){version++;qr=null;dl.disabled=true;message.textContent='';output.replaceChildren()}
 async function run(){
  clear();const value=$('#qrText').value,ticket=version;
  try{
   if(!value.trim()||new TextEncoder().encode(value).length>2200)throw Error();
   const {default:generator}=await import('./qr.js');if(ticket!==version)return;
   const obj=generator(0,'M');obj.addData(value);obj.make();qr=obj;
   output.innerHTML=qr.createSvgTag({cellSize:5,margin:20,scalable:true});
   dl.disabled=false
  }catch{message.textContent=T('أدخل نصًا بطول لا يتجاوز 2200 بايت.','Enter up to 2200 bytes.')}
 }
 $('#qrText').oninput=clear;$('#qrType').onchange=setLabel;$('#run').onclick=run;$('#reset').onclick=()=>{$('#qrText').value='';clear()};
 $('#copyResult').onclick=()=>copy($('#qrText').value);
 dl.onclick=()=>{
  if(!qr)return;
  const type=$('#qrType').value,size=Number($('#qrSize').value),name='DevAhmad-QR.'+type;
  if(type==='svg'){
   const svg=qr.createSvgTag({cellSize:5,margin:20,scalable:true}).replace('<svg ','<svg width="'+size+'" height="'+size+'" ');
   saveBlob(new Blob([svg],{type:'image/svg+xml'}),name);return
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),n=qr.getModuleCount(),step=Math.floor(size/(n+8)),offset=Math.floor((size-n*step)/2);
  c.fillStyle='#fff';c.fillRect(0,0,size,size);c.fillStyle='#000';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))c.fillRect(offset+x*step,offset+y*step,step,step);
  const mime=type==='jpg'?'image/jpeg':'image/'+type;
  canvas.toBlob(blob=>{if(blob?.type===mime)saveBlob(blob,name);else message.textContent=T('المتصفح لا يدعم الصيغة. اختر PNG.','Format unavailable. Try PNG.')},mime,1)
 };
 setLabel();run()
}
