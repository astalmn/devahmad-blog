export function base(text,radix){
 const s=text.trim(),prefix={2:'0b',10:'',16:'0x'}[radix],rx={2:/^[01]+$/,10:/^\d+$/,16:/^[\da-f]+$/i}[radix];
 const digits=s.replace(/^-/, '');
 if(!rx.test(digits)||digits.length>4096)throw Error();
 const n=BigInt(prefix+digits)*(s.startsWith('-')?-1n:1n);
 return [2,10,16].map(b=>n.toString(b).toUpperCase());
}
function ip(n){return [24,16,8,0].map(b=>(n>>>b)&255).join('.')}
export function subnet(s){
 const [raw,p,...rest]=s.trim().split('/'),o=raw.split('.');
 if(rest.length||!/^([0-9]|[12][0-9]|3[0-2])$/.test(p)||o.length!==4||!o.every(v=>/^(0|[1-9][0-9]{0,2})$/.test(v)&&+v<256))throw Error();
 const n=o.reduce((v,d)=>v*256+Number(d),0),count=2**(32-p),start=Math.floor(n/count)*count,end=start+count-1;
 return [ip(start),ip(2**32-count),p<31?ip(end):'—',ip(start+(p<31?1:0)),ip(end-(p<31?1:0)),p<31?count-2:count];
}
export function rgb(hex){
 if(!/^#[a-f\d]{6}$/i.test(hex))throw Error();
 const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16)),hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)/510;
 const h=d?((hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:0;
 return [hex.toUpperCase(),'rgb('+[r,g,b].join(', ')+')','hsl('+Math.round(h)%360+', '+Math.round(d?100*d/(255-Math.abs(hi+lo-255)):0)+'%, '+Math.round(l*100)+'%)'];
}
export function codec(s,encode){
 if(encode){
  let binary='';for(const b of new TextEncoder().encode(s))binary+=String.fromCharCode(b);
  return btoa(binary);
 }
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
}
export const gates={AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b,NOT:a=>1-a,NAND:(a,b)=>1-(a&b),NOR:(a,b)=>1-(a|b),XNOR:(a,b)=>1-(a^b)};
export const units=[{m:1,km:1000,cm:.01,mm:.001,ft:.3048,in:.0254,mi:1609.344},{kg:1,g:.001,mg:1e-6,lb:.45359237,t:1000},{'°C':1,'°F':1,K:1},{B:1,bit:.125,kB:1000,MB:1e6,GB:1e9,KiB:1024,MiB:1048576,GiB:1073741824}];
export function convert(v,i,a,b){
 if(!String(v).trim()||!Number.isFinite(+v))throw Error();
 let n=+v;
 if(+i===2){
  const c=a==='°F'?(n-32)*5/9:a==='K'?n-273.15:n;
  if(c< -273.15000001)throw Error();
  n=b==='°F'?c*9/5+32:b==='K'?c+273.15:c;
 }else n=n*units[i][a]/units[i][b];
 if(!Number.isFinite(n))throw Error();
 return Number(n.toPrecision(12));
}
export function words(s){
 const count=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('ar',{granularity:'word'}).segment(s)].filter(x=>x.isWordLike).length:(s.trim().match(/\S+/g)||[]).length;
 return [count,[...s].length,[...s.replace(/\s/g,'')].length,s?s.split(/\r?\n/).length:0]
}
