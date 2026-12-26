"""Build Android project pages and isolated web trials from the supplied APK files."""
from pathlib import Path
from zipfile import ZipFile
from html import escape as esc
import json
TRIAL="""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<script>
const trialMemory=(()=>{const data=new Map();return {
 getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),
 removeItem:k=>data.delete(String(k)),clear:()=>data.clear(),key:i=>[...data.keys()][i]??null,get length(){return data.size}
}})();
document.addEventListener('click',e=>{if(e.target.closest?.('a[href^="https:"]'))e.preventDefault()},true);
const disableKeys=()=>document.querySelectorAll('input[type="password"],#s66key,#aiKey,#v615KeySlot input').forEach(el=>{
 if(!el.disabled){el.disabled=true;el.placeholder='غير متاح في المعاينة · Demo'}
});
new MutationObserver(disableKeys).observe(document.documentElement,{childList:true,subtree:true});
</script>"""
english={
 'logic-design':('<h2>From a truth table to a circuit</h2><p>Choose a two-input XOR gate. Switch A and B, then check which of the four input combinations produce a high output.</p><ul><li>Simplify Boolean expressions with Karnaugh maps.</li><li>Build circuits and follow signal changes over time.</li><li>Try practice questions and review solution steps.</li></ul>'),
 'smart-circuit':('<h2>Try a series circuit</h2><p>Connect a 2 Ω and a 4 Ω resistor in series across a 12 V source. The same 2 A flows through both. The voltage drops are 4 V and 8 V.</p><ul><li>Place resistors, sources, switches and meters.</li><li>Review node voltages, branch currents and power.</li><li>Follow the equations and plot a sweep.</li></ul>')
}
def prepare(d,out):
 key=d['id']
 apk=out/d['apk'].lstrip('/')
 d['size']=str(round(apk.stat().st_size/1024))+' KiB'
 d['icon']=f'/assets/icons/{key}.png'
 assert (out/d['icon'][1:]).exists()
 with ZipFile(apk) as z:
  body=z.read('assets/index.html').decode()
  if 'assets/mobile.css' in z.namelist():
   body=body.replace('<link rel="stylesheet" href="mobile.css">','<style>'+z.read('assets/mobile.css').decode()+'</style>')
  assert 'mobile.css' not in body
  body=body.replace('localStorage','trialMemory').replace('<head>','<head>'+TRIAL,1)
  assert TRIAL in body
  (out/'data'/f'{key}.json').write_text(json.dumps({'html':body},ensure_ascii=False).replace('<',r'\u003c'))
def download(d,T,icon,kind='link'):
 return f'<a class="{kind}" href="{d["apk"]}" download="{d["id"]}.apk">{icon("download")} {T("تنزيل APK","Download APK")}</a>'
def pattern():
 return '''<svg aria-hidden="true" class="traces" preserveAspectRatio="none" viewBox="0 0 450 220" fill="none" stroke="currentColor" stroke-width="1.6">
 <g id="pins"><path d="M-5 60H66L91 85H180M-5 110H120M103 133H180M-5 182H58L85 155H180M58 182H98L119 203H152"/>
 <circle cx="120" cy="110" r="4"/><circle cx="98" cy="133" r="4"/><circle cx="157" cy="203" r="4"/></g>
 <g transform="rotate(180 225 110)"><path d="M-5 60H66L91 85H180M-5 110H120M103 133H180M-5 182H58L85 155H180M58 182H98L119 203H152"/>
 <circle cx="120" cy="110" r="4"/><circle cx="98" cy="133" r="4"/><circle cx="157" cy="203" r="4"/></g></svg>'''.replace(' id="pins"','')
def card(d,link,T,I,tags):
 return f'''<article class="card pr android {d["id"]}" data-key="{d['id']}" data-group="apps android education">
 <a class="labart" href="{link}" aria-label="{d['title']}">{pattern()}<img loading="lazy" src="{d['icon']}" alt=""><span dir="ltr">Android · v{d['version']}</span></a>
 <div class="pad"><h3><a dir="ltr" href="{link}">{d["title"]}</a></h3><p>{d["brief"]}</p>{tags(d["stack"])}
 <div class="row"><a class="link" href="{link}">{T("اكتشف التطبيق","Explore app")}{I("arrow")}</a>{download(d,T,I)}</div></div></article>'''
def details(d,article,T,I,L):
 key=d['id']
 name=d['title']
 shots=[]
 for i,(code,ar,en) in enumerate(d['screens']):
  src=f'/assets/screens/{key}/{code}.webp'
  assert (Path('site')/src[1:]).is_file()
  caption=esc(T(ar,en))
  shots.append(f'<button class="shot" type="button" aria-label="{caption}"><img src="{src}" alt="{caption}" loading="lazy" width="691" height="1536"><span>{caption}</span></button>')
 gallery=''
 if shots:
  gallery=f'''<section class="album"><div class="row"><h2>{T("صور من التطبيق","App screenshots")}</h2><div class="slide-controls"><button class="icon" id="previousShot" aria-label="{T("السابق","Previous")}">{I("arrow")}</button><button class="icon" id="nextShot" aria-label="{T("التالي","Next")}">{I("arrow")}</button></div></div><div class="shots">{"".join(shots)}</div></section>'''
 return f'''<section class="labDetails {key}">
 <div class="labintro card pad"><button class="labIcon" data-zoom="{d["icon"]}" aria-label="{T("تكبير أيقونة التطبيق","View app icon")}"><img src="{d["icon"]}" alt="{name}"></button>
 <div class="labInfo"><b dir="ltr">Android · v{d["version"]} · {d["size"]}</b>
 <div class="actions">{download(d,T,I,'btn')}<button class="btn outline" data-trial="{key}">{I("play")}{T("جرّب بالمتصفح","Try in browser")}</button></div></div></div>
 <p class="trialNote">{T("التجربة مؤقتة وتعمل محليًا. تنتهي التعديلات عند إغلاقها، وقد تختلف بعض الميزات عن نسخة أندرويد.","The trial runs locally. Edits end when you close it. Some features differ from the Android version.")}{T(" تحليل الصور عبر الإنترنت غير متاح في التجربة."," Online image analysis is unavailable in the trial.") if key=='logic-design' else ''}</p>
 {gallery}<div class="prose">{english[key] if L else article}</div></section>'''

