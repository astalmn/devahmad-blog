export async function init(id,title){
 const section=document.getElementById('comments'),T=(ar,en)=>document.documentElement.lang==='en'?en:ar;
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,click,cls)=>{const b=make('button',text,cls);b.type='button';b.onclick=click;return b};
 const local=document.body.hasAttribute('data-demo');
 const key='da:preview-thread:'+id;
 let items=[],owner=false,busy=false,replying=null;
 const heading=make('h2'),hint=make('p'),notice=make('p'),list=make('div',null,'threads'),form=make('form'),replyBox=make('div',null,'replying');
 notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
 const name=make('input'),content=make('textarea'),send=make('button',T('نشر التعليق','Post comment'),'btn');
 name.maxLength=80;name.required=true;name.autocomplete='name';content.required=true;content.minLength=3;content.maxLength=2000;
 const nameLabel=make('label',T('الاسم','Name')),textLabel=make('label',T('تعليقك','Comment'));
 nameLabel.append(name);textLabel.append(content);replyBox.hidden=true;
 form.append(replyBox,nameLabel,textLabel,send);
 const refresh=button(T('تحديث','Refresh'),()=>load(),'refresh-comments');
 const header=make('div',null,'row');header.append(heading,refresh);heading.textContent=T('التعليقات','Comments');
 section.replaceChildren(header,hint,form,notice,list);
 const time=new Intl.DateTimeFormat(T('ar-PS','en'),{dateStyle:'medium',timeStyle:'short'});
 if(local){
  hint.textContent=T('معاينة محلية فقط. جرّب التعليق والرد والإعجاب. لا تُرسل هذه البيانات للموقع.','Local preview only. Comments here are never sent to the website.');
  const mode=button(T('تجربة صلاحية الكاتب','Preview author role'),()=>{owner=!owner;mode.setAttribute('aria-pressed',String(owner));mode.textContent=owner?T('العودة لوضع الزائر','View as visitor'):T('تجربة صلاحية الكاتب','Preview author role');render()});
  hint.after(mode);
  try{items=JSON.parse(localStorage.getItem(key)||'[]')}catch{try{items=JSON.parse(parent.previewComments?.get(key)||'[]')}catch{}}
 }else hint.textContent=T('يظهر اسمك وتعليقك علنًا بعد الموافقة. الإعجاب مرة لكل متصفح.','Approved comments and names are public. One like per browser.');
 function locate(x){
  const target=document.getElementById('comment-'+x.id);
  if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'auto'})}
 }
 function quote(x,interactive){
  const box=interactive?button('',()=>locate(x),'reply-target'):make('div',null,'reply-target');
  const text=Array.from(x.content.trim().replace(/\s+/g,' '));
  const label=make('strong',T('↩ ردّ على تعليق ','↩ In reply to ')+x.name);
  const excerpt=make('span',text.slice(0,96).join('')+(text.length>96?'…':''));excerpt.dir='auto';
  box.append(label,excerpt);if(interactive)box.title=T('انتقل للتعليق الأصلي','Jump to original comment');
  return box
 }
 function reply(item){
  replying=item;replyBox.hidden=!item;
  if(item){replyBox.replaceChildren(quote(item,false),button(T('إلغاء','Cancel'),()=>reply(null)));
  send.textContent=T('نشر الرد','Post reply');content.focus();form.scrollIntoView({block:'center'})}
  else{replyBox.replaceChildren();send.textContent=T('نشر التعليق','Post comment')}
 }
 function render(){
  heading.textContent=T('التعليقات','Comments')+' ('+items.length+')';list.replaceChildren();
  const children=new Map();
  for(const x of items){const parent=x.parent_id??0;if(!children.has(parent))children.set(parent,[]);children.get(parent).push(x)}
  function entry(x,parent,depth){
   const node=make('article',null,'comment'),head=make('div',null,'byline'),avatar=make('span',Array.from(x.name)[0],'initial');
   avatar.setAttribute('aria-hidden','true');head.append(avatar,make('b',x.name));
   const date=new Date(/Z$|[+-]\d\d:\d\d$/.test(x.created_at)?x.created_at:x.created_at.replace(' ','T')+'Z');
   if(Number.isFinite(date.getTime()))head.append(make('time',time.format(date)));
   if(x.heart)head.append(make('span',T('♥ من صاحب المقال','♥ From the author'),'heartmark'));
   const body=make('p',x.content);body.dir='auto';
   node.id='comment-'+x.id;node.tabIndex=-1;node.append(head);if(parent)node.append(quote(parent,true));node.append(body);
   const actions=make('div',null,'reactions');
   const react=button(T('إعجاب','Like')+' · '+x.likes,()=>change({action:'like',id:x.id,active:!x.liked}));
   react.setAttribute('aria-pressed',String(!!x.liked));
   react.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M3 10h4v11H3zM7 11l4-5 1-4q4 0 2 7h6q2 0 1 4l-2 7H7z"/></svg>');
   actions.append(react);
   if(depth<12)actions.append(button(T('ردّ','Reply'),()=>reply(x),'reply-action'));
   if(owner){const heart=button(x.heart?T('إزالة القلب','Remove heart'):T('♡ ضع قلبًا','♡ Give heart'),()=>change({action:'heart',id:x.id,active:!x.heart}),'give-heart');heart.setAttribute('aria-pressed',String(!!x.heart));actions.append(heart)}
   node.append(actions);
   if(children.has(x.id)){const group=make('div',null,depth?'nested':'children');for(const child of children.get(x.id))group.append(entry(child,x,depth+1));node.append(group)}
   return node
  }
  for(const x of (children.get(0)||[]).slice().reverse())list.append(entry(x,null,0));
  if(!items.length)list.append(make('p',T('ما في تعليقات بعد. شارك أول رأي.','Be the first to comment.')))
 }
 async function load(){
  if(local){render();return true}
  refresh.disabled=true;
  try{
   const res=await fetch('/api/comments?page='+encodeURIComponent(id),{cache:'no-store'});if(!res.ok)throw Error();
   const d=await res.json();if(!Array.isArray(d.comments))throw Error();items=d.comments;owner=d.owner===true;
   render();form.hidden=false;notice.textContent='';return true
  }catch{form.hidden=true;list.replaceChildren();notice.textContent=T('التعليقات غير متاحة حاليًا. تحقق من الاتصال أو إعداد قاعدة البيانات.','Discussion unavailable. Check your connection or server configuration.');return false}
  finally{refresh.disabled=false}
 }
 async function change(data){
  if(busy)return;busy=true;send.disabled=true;notice.textContent='';
  try{
   let ok=true,visible=true,posted=null;
   if(local){
    if(data.action==='comment')items.push({...data,id:Math.max(Date.now(),(items.at(-1)?.id||0)+1),heart:false,likes:0,liked:false,created_at:new Date().toISOString()});
    if(data.action==='comment')posted=items.at(-1);
    else{const x=items.find(c=>c.id===data.id);if(data.action==='heart'&&owner)x.heart=data.active;if(data.action==='like'){x.liked=data.active;x.likes=+x.liked}}
    try{localStorage.setItem(key,JSON.stringify(items))}catch{try{parent.previewComments?.set(key,JSON.stringify(items))}catch{}}
    render()
   }else{
    const response=await fetch('/api/comments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,page_id:id,article_title:title})});
    if(!response.ok)throw Error(String(response.status));const result=await response.json();
    if(!result.success)throw Error();visible=result.visible;ok=await load();if(ok&&visible&&data.action==='comment')posted=items.find(x=>x.id===result.commentId)
   }
   if(data.action==='comment'){content.value='';reply(null);if(ok)notice.textContent=local?T('حُفظ في المعاينة.','Saved in preview.'):visible?T('تم النشر.','Posted.'):T('لم يظهر التعليق بعد التحقق من المحتوى.','The comment was not published after moderation.');if(posted&&data.parent_id)locate(posted)}
  }catch(err){notice.textContent=err.message==='429'?T('وصلت للحد المؤقت، جرّب لاحقًا.','Please try again later.'):T('تعذّر حفظ التفاعل. حدّث التعليقات وحاول مجددًا.','Unable to save. Refresh and try again.')}
  finally{busy=false;send.disabled=false}
 }
 form.onsubmit=ev=>{ev.preventDefault();const text=content.value.trim();if(!name.value.trim()||text.length<3){notice.textContent=T('أدخل الاسم وثلاثة أحرف على الأقل.','Enter a name and at least three characters.');return}
 return change({action:'comment',content:text,name:name.value.trim(),parent_id:replying?.id??null})};
 if(!local)form.hidden=true;
 await load()
}
