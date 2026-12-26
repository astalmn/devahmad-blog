// The browser never receives a provider key. Use an AI Studio project without billing.
function answer(data,status=200){
 return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}
const modes={
 chat:'Help the user solve a professional or technical problem.',
 code:'Explain, write or debug code. Include concise examples in fenced code blocks.',
 write:'Improve the text while preserving its meaning. Do not invent facts.',
 summary:'Summarize the supplied material faithfully in short points.',
 translate:'Translate to the requested language. If unspecified translate Arabic into English and other languages into Arabic.',
 prompt:'Turn the brief into one clear prompt with objective, inputs, constraints and deliverable.'
}
export async function onRequest({request,env}){
 const ip=request.headers.get('CF-Connecting-IP');
 const country=request.cf?.country||'';
 // Free service regions. See https://ai.google.dev/gemini-api/docs/available-regions and /terms.
 const eligible='AD AE AG AI AL AM AO AQ AR AS AU AW AZ BA BB BD BF BH BI BJ BL BM BN BO BQ BR BS BT BW BZ CA CC CD CF CG CI CK CL CM CO CR CV CW CX DJ DM DO DZ EC EG EH ER ET FJ FK FM FO GA GD GE GG GH GI GL GM GN GQ GS GT GU GW GY HM HN HT ID IL IM IN IO IQ JE JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LC LK LR LS LY MA MC MD ME MG MH MK ML MN MP MR MS MU MV MW MX MY MZ NA NC NE NF NG NI NP NR NU NZ OM PA PE PG PH PK PM PN PR PS PW PY QA RS RW SA SB SC SD SG SH SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW'.split(' ').includes(country);
 const ready=!!(env.GEMINI_API_KEY&&env.COMMENTS_DB&&env.COMMENT_RATE_LIMIT_SECRET&&ip&&eligible);
 if(request.method==='GET')return answer({ready,reason:!eligible?'region':!ready?'config':''});
 if(request.method!=='POST')return answer({error:'method'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return answer({error:'origin'},403);
 if(!ready)return answer({error:eligible?'config':'region'},503);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return answer({error:'format'},415);
 if(Number(request.headers.get('content-length'))>60000)return answer({error:'size'},413);
 let b;try{const raw=await request.text();if(raw.length>42000)throw Error();b=JSON.parse(raw)}catch{return answer({error:'input'},400)}
 if(b?.adultProfessional!==true||!Object.hasOwn(modes,b.mode)||!Array.isArray(b.messages)||!b.messages.length||b.messages.length>9)return answer({error:'input'},400);
 const contents=[];
 let total=0;
 for(const m of b.messages){
  if(!m||typeof m.text!=='string'||!m.text.trim()||m.text.length>8000||m.role!==(contents.length%2?'model':'user'))return answer({error:'input'},400);
  total+=m.text.length;contents.push({role:m.role,parts:[{text:m.text}]})
 }
 if(total>18000||contents.at(-1).role!=='user')return answer({error:'size'},413);
 try{
  const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.COMMENT_RATE_LIMIT_SECRET+':ai:'+ip));
  const user='ai-'+Array.from(new Uint8Array(key)).join('-');
  const sec=Math.floor(Date.now()/1000);
  async function reserve(k,period,max){
   const r=await env.COMMENTS_DB.prepare('INSERT INTO comment_rate_limits(client_key,window_start,count) VALUES(?,?,1) ON CONFLICT(client_key,window_start) DO UPDATE SET count=count+1 WHERE count<?').bind(k,Math.floor(sec/period)*period,max).run();
   return r.meta.changes===1
  }
  if(!await reserve(user,60,5)||!await reserve('global-ai',86400,Math.min(500,Math.max(1,Number(env.AI_DAILY_LIMIT)||50))))return answer({error:'limit'},429);
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{
   method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
   body:JSON.stringify({systemInstruction:{parts:[{text:'You are Ask DevAhmad AI. Respond in the language of the latest request unless asked otherwise. You cannot browse or act on external accounts. '+modes[b.mode]}]},contents,generationConfig:{maxOutputTokens:1800}}),signal:AbortSignal.timeout(40000)
  });
  if(!response.ok)return answer({error:response.status===429?'limit':'provider'},response.status===429?429:502);
  const data=await response.json(),parts=data.candidates?.[0]?.content?.parts;
  const text=parts?.filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
  return text?answer({text,cut:data.candidates[0].finishReason==='MAX_TOKENS'}):answer({error:'empty'},422)
 }catch{return answer({error:'unavailable'},503)}
}
