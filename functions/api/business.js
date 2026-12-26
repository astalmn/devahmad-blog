import { onRequestGet as editorStatus } from './editor-status.js';
const apps=['logic-design','smart-circuit'];
const states=['new','review','working','ready','done','cancelled'];
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=status=>response({error:status},status);
const valid=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
export async function onRequest({request,env}){
 const db=env.COMMENTS_DB,url=new URL(request.url);
 if(!db)return fail(503);
 const rows=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
 try{
  if(request.method==='GET'){
   const view=url.searchParams.get('view');
   if(view==='stats'){
    const totals=await rows('SELECT event,asset,hits FROM da_metrics WHERE hits>=?',0);
    const top=await rows("SELECT design,count(*) AS count FROM da_orders WHERE design LIKE 'HS-%' AND state<>? GROUP BY design ORDER BY count DESC,design LIMIT 5",'cancelled');
    return response({totals,top});
   }
   if(view==='reviews'){
    const subject=url.searchParams.get('subject')||'';
    const reviews=await rows("SELECT subject,author,message,stars,created FROM da_reviews WHERE state='approved' AND (?='' OR subject=?) ORDER BY id DESC LIMIT 40",subject,subject);
    return response({reviews});
   }
   return fail(400);
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||!/^application\/json\b/i.test(request.headers.get('Content-Type')||''))return fail(403);
  if(+request.headers.get('Content-Length')>20000)return fail(413);
  const raw=await request.text();if(raw.length>10000)return fail(413);
  let d;try{d=JSON.parse(raw)}catch{return fail(400)}
  const act=d?.action,now=Date.now();
  if(['admin','update','moderate'].includes(act)){
   const check=await editorStatus({request,env});
   if(!check.ok||!(await check.json()).authenticated)return fail(403);
   if(act==='admin'){
    const offset=Number.isSafeInteger(d.offset)&&d.offset>=0?d.offset:0;
    const orders=await rows('SELECT * FROM da_orders ORDER BY id DESC LIMIT 31 OFFSET ?',offset);
    const reviews=await rows("SELECT * FROM da_reviews ORDER BY (state='pending') DESC,id DESC LIMIT 31 OFFSET ?",offset);
    return response({orders:orders.slice(0,30),reviews:reviews.slice(0,30),moreOrders:orders.length>30,moreReviews:reviews.length>30,more:orders.length>30||reviews.length>30});
   }
   const order=act==='update';
   if(!(order?states:['approved','rejected','pending']).includes(d.state)||!Number.isSafeInteger(d.id))return fail(400);
   const result=order?await db.prepare('UPDATE da_orders SET state=?,updated=? WHERE id=? AND state=?').bind(d.state,now,d.id,d.from||'').run():
     await db.prepare('UPDATE da_reviews SET state=? WHERE id=? AND state=?').bind(d.state,d.id,d.from||'').run();
   return result.meta.changes?response({ok:true}):fail(409);
  }
  const max={order:6,review:5,track:60,hit:240};
  if(typeof act!=='string'||!Object.hasOwn(max,act))return fail(400);
  if(!env.COMMENT_RATE_LIMIT_SECRET)return fail(503);
  const slot=Math.floor(now/600000)*600;
  const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([env.COMMENT_RATE_LIMIT_SECRET,act,slot,request.headers.get('CF-Connecting-IP')].join('|')));
  const digest=Array.from(new Uint8Array(key),x=>x.toString(16).padStart(2,'0')).join('');
  const limit=await db.prepare('INSERT INTO comment_rate_limits(client_key,window_start,count) VALUES (?,?,1) ON CONFLICT(client_key,window_start) DO UPDATE SET count=count+1 WHERE count<?').bind('biz-'+digest,slot,max[act]).run();
  if(!limit.meta.changes)return fail(429);
  if(Math.random()<.01)await db.prepare("DELETE FROM comment_rate_limits WHERE client_key LIKE 'biz-%' AND window_start<?").bind(slot-600).run();
  if(act==='track'){
   if(typeof d.code!=='string'||!/^DA-[A-F0-9]{32}$/.test(d.code))return fail(404);
   const item=await db.prepare('SELECT design,state,created,updated FROM da_orders WHERE code=?').bind(d.code).first();
   return item?response(item):fail(404);
  }
  if(act==='order'){
   if(!valid(d.design,16)||! /^(HS-0(0[1-9]|1[0-9]|20)|custom|project)$/.test(d.design)||!valid(d.customer,70)||!valid(d.contact,150)||!valid(d.details,4800))return fail(400);
   const code='DA-'+crypto.randomUUID().replaceAll('-','').toUpperCase();
   await db.prepare('INSERT INTO da_orders(code,design,customer,contact,details,created,updated) VALUES(?,?,?,?,?,?,?)').bind(code,d.design,d.customer.trim(),d.contact.trim(),d.details.trim(),now,now).run();
   return response({code},201);
  }
  if(act==='review'){
   if(d.consent!==true||![...apps,'hotspot','services'].includes(d.subject)||!valid(d.author,50)||!valid(d.message,650)||![1,2,3,4,5].includes(d.stars))return fail(400);
   await db.prepare('INSERT INTO da_reviews(subject,author,message,stars,created) VALUES(?,?,?,?,?)').bind(d.subject,d.author.trim(),d.message.trim(),d.stars,now).run();
   return response({ok:true},201);
  }
  if(!(d.event==='view'&&d.asset==='site')&&!(apps.includes(d.asset)&&['download','trial','open'].includes(d.event)))return fail(400);
  await db.prepare('INSERT INTO da_metrics(event,asset,hits) VALUES(?,?,1) ON CONFLICT(event,asset) DO UPDATE SET hits=hits+1').bind(d.event,d.asset).run();
  return response({ok:true});
 }catch{return fail(503)}
}
