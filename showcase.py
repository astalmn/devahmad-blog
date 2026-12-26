from pathlib import Path
import base64
s=Path('site')
doc="""<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"><title>معاينة شبكات الإنترنت | DevAhmad</title>
<style>
@font-face{font-family:Plex;src:url(FONT1)}
@font-face{font-family:Plex;src:url(FONT2);font-weight:bold}
STYLES
html,body{height:100%;margin:0;background:#e8ecf5;font:15px/1.55 Plex,Arial,sans-serif}
body{display:grid;grid-template-rows:auto minmax(0,1fr);height:100vh;height:100dvh}
nav{display:grid;grid-template-columns:auto 1.25fr 1fr auto;gap:6px;align-items:center;margin:0 auto;width:min(100%,510px);padding:7px;background:#131d35;box-sizing:border-box}
nav select,nav button{font:inherit;min-width:0;border:1px solid #445170;color:#fafaff;background:#263453;padding:5px 4px;border-radius:9px;min-height:37px}
nav button{width:34px;font:bold 18px Arial;cursor:pointer}nav select{font-size:13px}
main{min-height:0;width:min(100%,510px);margin:0 auto;box-shadow:0 15px 70px #15203a18}
main .orb{height:100%}nav small{grid-column:1/-1;text-align:center;font-size:11px;color:#d1ddff}
</style></head>
<body>
<nav><button id="prev" aria-label="التصميم السابق">→</button><select aria-label="الشبكة" id="network"></select>
<select aria-label="الشاشة" id="state"><option value="login">الدخول</option><option value="plans">الباقات</option><option value="help">الدعم</option><option value="shops">نقاط البيع</option><option value="pay">الشراء</option><option value="success">نجاح الدخول</option><option value="status">حالة الاتصال</option><option value="logout">الخروج</option><option value="error">خطأ</option></select>
<button id="next" aria-label="التصميم التالي">←</button><small>معاينة تفاعلية · بيانات تجريبية فقط · DevAhmad</small></nav><main></main>
<script>
SCRIPT
const themes=MODELS;
const networkEl=document.querySelector('#network'),stateEl=document.querySelector('#state'),mountEl=document.querySelector('main');
let dispose=()=>{},en=false;
themes.forEach((item,i)=>{const o=document.createElement('option');o.textContent=String(i+1).padStart(2,'0')+' · '+item.ar;o.value=String(i);networkEl.append(o)});
networkEl.value='0';
function display(action){
 dispose();const d=themes[+networkEl.value],panel=['plans','help','shops','pay'].includes(action)?action:null,page=panel?'login':action;
 stateEl.value=action;mountEl.innerHTML=d.views[page]||d.html;
 dispose=wirePortal(mountEl.querySelector('.orb'),{en,page,panel,go:display,stage:k=>stateEl.value=k,language:k=>{en=k;display(stateEl.value)},network:d.ar,latin:d.latin,primary:d.a,secondary:d.b})
}
function step(delta){networkEl.value=String((+networkEl.value+delta+themes.length)%themes.length);display(stateEl.value)}
document.querySelector('#next').onclick=()=>step(1);
document.querySelector('#prev').onclick=()=>step(-1);
networkEl.onchange=()=>display(stateEl.value);stateEl.onchange=()=>display(stateEl.value);display('login');
</script></body></html>"""
for key,font in [('FONT1','ar'),('FONT2','arb')]:
 doc=doc.replace(key,'data:font/woff2;base64,'+base64.b64encode((s/f'assets/fonts/{font}.woff2').read_bytes()).decode())
doc=doc.replace('STYLES',(s/'assets/css/portals.css').read_text()).replace('SCRIPT',(s/'assets/js/orbit.js').read_text()).replace('MODELS',(s/'data/hotspots.json').read_text().replace('<','\\u003c'))
Path('Hotspot-v6-Preview.html').write_text(doc)
