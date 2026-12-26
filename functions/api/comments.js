import { onRequestGet as editorStatus } from './editor-status.js';
const MAX_NAME = 80, MAX_EMAIL = 160, MAX_TEXT = 2000;
const MAX_BODY_BYTES = 8192;
const WINDOW_SECONDS = 600;
const MAX_COMMENTS_PER_WINDOW = 5;

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
}
function clean(value, max) { return typeof value === 'string' ? value.trim().replace(/[<>]/g, '').slice(0, max) : ''; }
function validOrigin(request) { return request.headers.get('Origin') === new URL(request.url).origin; }
function normalizeForModeration(value) { return String(value || '').toLowerCase().normalize('NFKC').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ـ/g, '').replace(/[0]/g, 'o').replace(/[1!|]/g, 'i').replace(/[3]/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/[7]/g, 't').replace(/[^a-z\u0600-\u06ff]+/g, '').replace(/(.)\1{2,}/g, '$1$1'); }
const BAD = ['fuck','fuk','fck','fucker','fucking','shit','bitch','asshole','dick','pussy','cunt','motherfucker','كس','كسم','كسامك','كسامو','كسخت','شرموط','شرموطه','شراميط','قحبه','منيوك','منيوكه','طيز','زب','زبي','زبر','خول','عرص','نيك','انيك','لعين','يلعن','يلعنابوك','يلعنامك'];
function hasAbuse(value) { const normalized = normalizeForModeration(value); return BAD.some(word => normalized.includes(normalizeForModeration(word))); }
function looksSpam(value) { const links = (String(value).match(/(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|xyz|top|click|shop)\b)/gi) || []).length; return links > 1 || /(.{4,})\1{2,}/i.test(String(value)); }
function moderationStatus(name, content) { return hasAbuse(name) || hasAbuse(content) || looksSpam(content) ? 'rejected' : 'approved'; }

async function hashAddress(address, secret) {
  const bytes = new TextEncoder().encode(`${secret}:${address}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

// Atomic D1 upsert avoids read-then-write races. Migration must be applied before deployment.
async function takeRateLimitSlot(db, key, now) {
  const windowStart = Math.floor(now / WINDOW_SECONDS) * WINDOW_SECONDS;
  const result = await db.prepare(`INSERT INTO comment_rate_limits (client_key, window_start, count)
    VALUES (?, ?, 1)
    ON CONFLICT(client_key, window_start) DO UPDATE SET count = count + 1
    WHERE count < ?`).bind(key, windowStart, MAX_COMMENTS_PER_WINDOW).run();
  return { allowed: result.meta?.changes === 1, retryAfter: windowStart + WINDOW_SECONDS - now };
}

const pathOK=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,150}$/.test(s);
const visible=`WITH RECURSIVE visible(id,depth) AS (
 SELECT c.id,0 FROM comments c WHERE c.page_id=? AND c.status='approved'
 AND NOT EXISTS(SELECT 1 FROM comment_replies r WHERE r.comment_id=c.id)
 UNION ALL
 SELECT c.id,v.depth+1 FROM visible v JOIN comment_replies r ON r.parent_id=v.id
 JOIN comments c ON c.id=r.comment_id WHERE c.page_id=? AND c.status='approved' AND v.depth<12
)`;
const isOwner=async(request,env)=>{
 if(!request.headers.get('Cookie')?.includes('editor_session='))return false;
 const auth=await editorStatus({request,env});
 return auth.ok&&(await auth.json()).authenticated===true;
};
function tokenFor(request){
 const m=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-da_view=([a-f\d-]{36})(?:;|$)/i);
 return m?.[1]||null;
}
export async function onRequest({request,env}){
 const db=env.COMMENTS_DB,secret=env.COMMENT_RATE_LIMIT_SECRET;
 if(!db||!secret)return json({error:'unavailable'},503);
 try{
  const cookie=tokenFor(request);
  if(request.method==='GET'){
   const page=new URL(request.url).searchParams.get('page');
   if(!pathOK(page))return json({error:'page'},400);
   const visitor=cookie||crypto.randomUUID();
   const key=await hashAddress('viewer:'+visitor,secret);
   const {results}=await db.prepare(visible+`
    SELECT c.id,c.name,c.content,c.created_at,r.parent_id,
    (SELECT count(*) FROM comment_likes WHERE comment_id=c.id) AS likes,
    EXISTS(SELECT 1 FROM comment_likes WHERE comment_id=c.id AND visitor=?) AS liked,
    EXISTS(SELECT 1 FROM author_hearts WHERE comment_id=c.id) AS heart
    FROM visible v JOIN comments c ON c.id=v.id LEFT JOIN comment_replies r ON r.comment_id=c.id
    ORDER BY c.id ASC`).bind(page,page,key).all();
   const headers=cookie?{}:{'Set-Cookie':'__Host-da_view='+visitor+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000'};
   return json({comments:results,owner:await isOwner(request,env)},200,headers)
  }
  if(request.method!=='POST')return json({error:'method'},405);
  if(!validOrigin(request))return json({error:'origin'},403);
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({error:'format'},415);
  if(+request.headers.get('Content-Length')>MAX_BODY_BYTES)return json({error:'size'},413);
  const raw=await request.text();if(new TextEncoder().encode(raw).length>MAX_BODY_BYTES)return json({error:'size'},413);
  let b;try{b=JSON.parse(raw)}catch{return json({error:'input'},400)}
  const page=b?.page_id,action=b?.action??'comment';
  if(!pathOK(page)||!['comment','like','heart'].includes(action))return json({error:'input'},400);
  const react=action!=='comment',id=react?b.id:b.parent_id;
  if((react||id!=null)&&(!Number.isSafeInteger(id)||id<1))return json({error:'id'},400);
  if(react&&typeof b.active!=='boolean')return json({error:'value'},400);
  if(action==='heart'&&!await isOwner(request,env))return json({error:'owner'},403);
  if(action==='like'&&!cookie)return json({error:'cookie'},409);
  const ip=request.headers.get('CF-Connecting-IP');
  if(!ip)return json({error:'protection'},503);
  const now=Math.floor(Date.now()/1000);
  if(id!=null){
   const target=await db.prepare(visible+' SELECT depth FROM visible WHERE id=?').bind(page,page,id).first();
   if(!target)return json({error:'target'},404);
   if(!react&&target.depth>=12)return json({error:'depth'},422)
  }
  if(react){
   const key=await hashAddress('viewer:'+cookie,secret);
   if(action==='like'){
    const limitKey=await hashAddress('reaction:'+ip,secret);
    const limiter=await db.prepare('INSERT INTO comment_rate_limits(client_key,window_start,count) VALUES (?,?,1) ON CONFLICT(client_key,window_start) DO UPDATE SET count=count+1 WHERE count<90').bind(limitKey,Math.floor(now/600)*600).run();
    if(!limiter.meta.changes)return json({error:'limit'},429);
    const sql=b.active?'INSERT OR IGNORE INTO comment_likes(comment_id,visitor) VALUES (?,?)':'DELETE FROM comment_likes WHERE comment_id=? AND visitor=?';
    await db.prepare(sql).bind(id,key).run()
   }else{
    const sql=b.active?'INSERT OR IGNORE INTO author_hearts(comment_id) VALUES (?)':'DELETE FROM author_hearts WHERE comment_id=?';
    await db.prepare(sql).bind(id).run()
   }
   return json({success:true})
  }
  const name=clean(b.name,MAX_NAME),content=clean(b.content,MAX_TEXT),email=clean(b.email,MAX_EMAIL),title=clean(b.article_title,200);
  if(!name||!title||content.length<3||b.content.length>MAX_TEXT)return json({error:'input'},400);
  const slot=await takeRateLimitSlot(db,await hashAddress(ip,secret),now);
  if(!slot.allowed)return json({error:'limit'},429,{'Retry-After':String(slot.retryAfter)});
  const status=moderationStatus(name,content);
  const insert=db.prepare('INSERT INTO comments(page_id,article_title,name,email,content,status) VALUES(?,?,?,?,?,?)').bind(page,title,name,email,content,status);
  let receipt;
  if(id!=null){
   // Same D1 transaction. A missing parent rolls the entire insert back.
   [receipt]=await db.batch([insert,db.prepare('INSERT INTO comment_replies(comment_id,parent_id) VALUES(last_insert_rowid(),(SELECT id FROM comments WHERE id=? AND page_id=? AND status=\'approved\'))').bind(id,page)])
  }else receipt=await insert.run();
  return json({success:true,visible:status==='approved',commentId:receipt?.meta?.last_row_id})
 }catch{return json({error:'storage'},503)}
}
