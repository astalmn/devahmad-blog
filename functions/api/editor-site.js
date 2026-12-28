import {getSession} from './editor-status.js';

const HOST='https://devahmad-blog.pages.dev', REPO='https://api.github.com/repos/astalmn/devahmad-blog';
const CONFIG='src/site-manager.json';
const filePath=/^\/(?:uploads|attachments)\/[A-Za-z0-9_-]{1,126}\.(?:png|webp|jpg|jpeg|pdf|zip|docx|xlsx|pptx|txt|apk)$/i;
function fail(msg,code=400){throw Object.assign(new Error(msg),{code})}
function ok(body,status=200){return Response.json(body,{status,headers:{'Cache-Control':'no-store'}})}
function encode(bytes){
 let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(str)
}
function validate(c){
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const need=(test,msg='تحقق من الحقول المطلوبة')=>{if(!test)fail(msg)};
 const list=(a,n)=>{need(Array.isArray(a)&&a.length<=n&&a.every(obj),'عدد العناصر أو نوعها غير صحيح');return a};
 const str=(s,n=150,req=false)=>need(typeof s==='string'&&s.length<=n&&!s.includes('\0')&&(!req||s.trim()),'هناك نص ناقص أو أطول من المسموح');
 function link(s,img=false){
  str(s,1000,true);
  need(!/[\s\\<>"'\x00-\x1f]/.test(s)&&!s.includes('..')&&(/^\/(?!\/)/.test(s)||/^https:\/\/[^/]/i.test(s)),'اختر مسارًا محليًا أو رابط https صالحًا');
  try{new URL(s,HOST)}catch{fail('الرابط غير صالح')}
  if(img)need(/\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(s),'اختر صورة صالحة')
 }
 need(obj(c)&&obj(c.profile)&&obj(c.labels)&&c.version===1);
 const p=c.profile;
 for(const k of ['brand','email','github','whatsapp','intro','introEn','skills','hero','heroEn','logo','photo','accent','cv'])str(p[k],2000);
 need(/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(p.email)&&/^https:\/\/wa\.me\/\d{7,16}$/.test(p.whatsapp),'تحقق من البريد ورابط واتساب');
 need(/^https:\/\/github\.com\/[a-z0-9_-]+\/?$/i.test(p.github),'تحقق من رابط GitHub');
 need(!p.accent||/^#[0-9a-f]{6}$/i.test(p.accent),'اللون غير صالح');
 for(const k of ['photo','logo'])link(p[k],true);
 if(p.cv){link(p.cv);need(filePath.test(p.cv)&&p.cv.endsWith('.pdf'),'اختر ملف PDF للسيرة الذاتية')}
 for(const [k,v] of Object.entries(c.labels)){need(filePath.test(k));str(v,180)}

 const types={"create": ["a", "blockquote", "h2", "h3", "hr", "img", "p", "section"], "colors": ["background", "color", "border-color"], "sizes": {"font-size": [10, 96, "px"], "line-height": [1, 3, ""], "border-radius": [0, 160, "px"], "padding": [0, 120, "px"], "margin-top": [0, 180, "px"], "margin-bottom": [0, 180, "px"], "gap": [0, 100, "px"], "width": [2, 100, "%"], "photo-height": [24, 800, "px"], "max-width": [40, 2000, "px"], "border-width": [0, 12, "px"], "letter-spacing": [0, 10, "px"]}, "enums": {"border-style": "solid dashed dotted double", "photo-position": "left center right", "height": "auto", "aspect-ratio": "auto", "font-weight": "400 500 600 700 800 900", "text-align": "start center end justify left right", "object-fit": "cover contain", "align-items": "start center end stretch", "justify-content": "start center end space-between", "font-family": "Plex Inter Arial serif monospace", "box-shadow": "none soft deep", "display": "none block"}};
 const key=k=>/^(?:x)?[0-9a-f]{16}$/.test(k);
 const visual=c.visual??{};
 need(obj(visual));
 for(const [scope,map] of Object.entries(visual)){
  need(/^(ar|en)\/(?:@header|@footer|[a-z0-9_-]+(?:\/[a-z0-9_-]+)*)$/.test(scope)&&scope.length<=128&&obj(map));
  const assigned=new Set();
  for(const [id,v] of Object.entries(map)){
   need(key(id)&&obj(v)&&Object.keys(v).every(k=>['kind','text','src','alt','href','add','order','hide','style','mobile'].includes(k)));
   if(id.startsWith('x'))need(types.create.includes(v.kind)&&(!['img','a'].includes(v.kind)||(v.kind==='img'?v.src:v.href)),'أضف عنوانًا للصورة أو للزر');
   else need(!v.kind);
   if('text' in v){need(obj(v.text));for(const [i,t] of Object.entries(v.text)){need(/^\d{1,3}$/.test(i));str(t,16000)}}
   if('hide' in v)need(typeof v.hide==='boolean');
   if('alt' in v)str(v.alt,600);
   if('src' in v)link(v.src,true);
   if('href' in v)link(v.href);
   for(const f of ['order','add'])if(f in v){
    const a=v[f];need(Array.isArray(a)&&a.length<=400&&a.every(x=>typeof x==='string'&&key(x))&&new Set(a).size===a.length);
    if(f==='add')for(const k of a){
     need(k.startsWith('x')&&map[k]?.kind&&k!==id&&!assigned.has(k));assigned.add(k)
    }
   }
   for(const g of ['style','mobile'])if(g in v){
    need(obj(v[g]));
    for(const [k,val] of Object.entries(v[g])){
     str(val,35);
     if(types.colors.includes(k))need(/^#[a-f0-9]{6}$/i.test(val));
     else if(Object.hasOwn(types.sizes,k)){
      const [lo,hi]=types.sizes[k];need(/^\d{1,4}(?:\.\d{1,2})?$/.test(val)&&+val>=lo&&+val<=hi,'قيمة مقاس غير صالحة')
     }else need(Object.hasOwn(types.enums,k)&&types.enums[k].split(' ').includes(val),'خاصية غير مسموحة')
    }
   }
  }
 }
 const sections=new Set('hero hotspot shortcuts android featured about services tools blog news cta'.split(' '));
 for(const h of list(c.home,11))need(sections.delete(h.id)&&typeof h.visible==='boolean');
 need(!sections.size&&c.home.some(h=>h.visible),'أظهر قسمًا واحدًا على الأقل في الرئيسية');
 let pages=new Set;
 for(const x of list(c.pages,150)){
  str(x.id,110,true);
  need(/^(?:home|[a-z0-9_-]+(?:\/[a-z0-9_-]+)*)$/.test(x.id)&&!pages.has(x.id)&&!['manage','editor','api','404','__proto__','constructor'].includes(x.id),'مسار غير صالح أو مكرر');
  if(x.id.startsWith('p/'))need(/^p\/[a-z0-9][a-z0-9-]{0,59}$/.test(x.id),'اكتب رابط الصفحة بحروف إنجليزية صغيرة وأرقام وشرطات');
  need(['','web','android'].includes(x.listing||''));
  pages.add(x.id);
  for(const k of ['ar','en','desc','descEn','cover'])str(x[k],1000,k==='ar');
  if(x.cover)link(x.cover,true);
  need(['append','prepend','replace','hidden'].includes(x.mode)&&!(x.id==='home'&&x.mode==='hidden'));
  for(const b of list(x.blocks,80)){
   need(['heading','text','quote','link','image','file','line'].includes(b.type));
   str(b.ar,12000,!['image','line'].includes(b.type));str(b.en,12000);str(b.url,1000);
   if(['link','image','file'].includes(b.type))link(b.url,b.type==='image')
  }
  for(const t of list(x.edits,400)){str(t.key,32,true);str(t.text,5000)}
 }
 for(const g of list(c.menus,20)){
  str(g.ar,70,true);str(g.en,70);need(['header','footer','group'].includes(g.place));
  for(const i of list(g.items,50)){str(i.ar,80,true);str(i.en,80);link(i.url)}
 }
 for(const x of list(c.projects,60)){
  str(x.id,100,true);for(const k of ['ar','en','desc','descEn','cover'])str(x[k],1000,k==='ar');
  need(/^[a-z0-9_-]+$/.test(x.id));if(x.cover)link(x.cover,true)
 }
}
async function binary(file,path){
 if(!file||!file.size||file.size>8*1024*1024)fail('الحد الأقصى للملف 8 ميغابايت',413);
 const bytes=new Uint8Array(await file.arrayBuffer()),head=String.fromCharCode(...bytes.subarray(0,16));
 const ext=path.split('.').pop().toLowerCase();
 const magic={jpg:'\xff\xd8\xff',jpeg:'\xff\xd8\xff',webp:'RIFF',png:'\x89PNG\r\n\x1a\n',pdf:'%PDF-',txt:''};
 if(!head.startsWith(magic[ext]??'PK\x03\x04')||(ext==='webp'&&head.slice(8,12)!=='WEBP'))fail('صيغة الملف لا تطابق امتداده');
 return encode(bytes)
}
export async function onRequest({request,env}){
 try{
  const post=request.method==='POST';
  if(!post&&request.method!=='GET')fail('طلب غير مسموح',405);
  if(new URL(request.url).origin!==HOST||post&&(request.headers.get('Origin')!==HOST||request.headers.get('X-Editor')!=='site'||!/^multipart\/form-data\b/i.test(request.headers.get('Content-Type')||'')))fail('مصدر الطلب غير صالح',403);
  const s=await getSession(request,env.GITHUB_CLIENT_SECRET);
  if(!s)fail('سجّل دخولك مجددًا',401);
  async function gh(path,body,method='POST'){
   const res=await fetch(path==='/user'?'https://api.github.com/user':REPO+path,{headers:{Authorization:'Bearer '+s.token,'User-Agent':'DevAhmad-CMS',Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{method,body:JSON.stringify(body)}:{})});
   if([409,422].includes(res.status))fail('تغيّر المستودع أو تعذّر اعتماد التعديل. احفظ نسخة من المسودة ثم حدّث الصفحة.',409);
   if(!res.ok)fail('تعذّر الوصول إلى GitHub. تحقق من تسجيل الدخول وصلاحيات النشر.',502);
   return res.json()
  }
  if((await gh('/user')).login?.toLowerCase()!=='astalmn'||!(await gh('')).permissions?.push)fail('هذه الصفحة لصاحب الموقع فقط',403);
  const ref=await gh('/git/ref/heads/main'),rev=ref.object.sha;
  const commit=await gh('/git/commits/'+rev),tree=await gh('/git/trees/'+commit.tree.sha+'?recursive=1');
  if(tree.truncated)fail('تعذّر تحميل جميع الملفات',502);
  const docs=tree.tree.filter(x=>x.type==='blob'&&x.mode==='100644'),cfg=docs.find(x=>x.path===CONFIG);
  if(!cfg)fail('ملف إعدادات الموقع غير موجود',502);
  const files=docs.filter(x=>x.path.startsWith('public/')&&filePath.test(x.path.slice(6))).map(x=>({path:x.path.slice(6),size:x.size}));
  if(!post){
   const blob=await gh('/git/blobs/'+cfg.sha);
   const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(blob.content),ch=>ch.charCodeAt(0))));
   return ok({rev,files,data})
  }
  if(+request.headers.get('Content-Length')>13*1024*1024)fail('ارفع الملفات على دفعات أصغر',413);
  const form=await request.formData();
  if(form.get('rev')!==rev)fail('تغيّر الموقع منذ فتح اللوحة. انسخ مسودتك وحدّث الصفحة قبل النشر.',409);
  let config,ops;try{config=JSON.parse(form.get('data'));ops=JSON.parse(form.get('ops'))}catch{fail('تعذّر قراءة التغييرات')}
  validate(config);
  const text=JSON.stringify(config,null,2)+'\n';
  if(new TextEncoder().encode(text).length>800000||!Array.isArray(ops)||ops.length>15)fail('قسّم التغييرات إلى دفعات أصغر',413);
  const seen=new Set(),changes=[{path:CONFIG,mode:'100644',type:'blob',content:text}];
  let total=0;
  if(ops.some(op=>op.action==='delete')){
   const content=docs.filter(f=>/^src\/content\/.+\.md$/.test(f.path));
   if(content.length>32)fail('توقّف حذف الملف لتعذّر فحص جميع مراجع المحتوى.',409);
   for(let i=0;i<content.length;i+=4){
    const chunks=await Promise.all(content.slice(i,i+4).map(f=>gh('/git/blobs/'+f.sha)));
    for(const chunk of chunks)if(ops.some(op=>op.action==='delete'&&atob(chunk.content).includes(op.path)))fail('الملف مرتبط بمقال أو مشروع. احذف الرابط أولًا.')
   }
  }
  for(const [i,op] of ops.entries()){
   const {path,action}=op,exists=files.some(x=>x.path===path);
   if(typeof path!=='string'||!filePath.test(path)||seen.has(path)||!['add','delete','replace'].includes(action)||exists===(action==='add'))fail('عملية ملف غير مسموحة');
   seen.add(path);
   let sha=null;
   if(action==='delete'){
    if(text.includes(path))fail('الملف مستخدم في الإعدادات أو الصفحات. أزل ارتباطه أولًا.');
   }else{
    const file=form.get('file'+i);
    total+=file?.size||0;if(total>12*1024*1024)fail('حجم الدفعة يتجاوز 12 ميغابايت',413);
    sha=(await gh('/git/blobs',{encoding:'base64',content:await binary(file,path)})).sha
   }
   changes.push({path:'public'+path,mode:'100644',type:'blob',sha})
  }
  const available=new Set(files.map(f=>f.path));
  for(const op of ops)if(op.action==='delete')available.delete(op.path);else available.add(op.path);
  const visualLinks=Object.values(config.visual||{}).flatMap(nodes=>Object.values(nodes).flatMap(v=>[v.src,v.href])).filter(Boolean);
  for(const path of [...visualLinks,config.profile.cv,config.profile.photo,config.profile.logo,...config.projects.map(p=>p.cover),...config.pages.flatMap(p=>[p.cover,...p.blocks.map(b=>b.url)]),...config.menus.flatMap(m=>m.items.map(i=>i.url))]){
   if(/^\/(uploads|attachments)\//.test(path)&&!available.has(path))fail('الملف غير موجود في المكتبة. ارفعه أو عدّل الرابط.')
   if(/^\/p\//.test(path)&&!config.pages.some(p=>'/'+p.id+'/'===path))fail('أزل رابط الصفحة المحذوفة من المقاطع والقوائم أولًا.')
  }
  const next=await gh('/git/trees',{base_tree:commit.tree.sha,tree:changes});
  if(next.sha===commit.tree.sha)return ok({rev,unchanged:true});
  const result=await gh('/git/commits',{message:'Update site content from DevAhmad editor',tree:next.sha,parents:[rev]});
  await gh('/git/refs/heads/main',{sha:result.sha,force:false},'PATCH');
  return ok({rev:result.sha})
 }catch(e){return ok({error:Number.isInteger(e.code)?e.message:'تعذّر إكمال العملية. تحقّق من الاتصال ثم راجع آخر نسخة.'},Number.isInteger(e.code)&&e.code>=400&&e.code<600?e.code:500)}
}
