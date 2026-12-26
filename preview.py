"""Create a self-contained, navigable review copy for desktop and mobile."""
from pathlib import Path
import mimetypes, json,base64,re,sys
out=Path(sys.argv[1] if len(sys.argv)>1 else 'DevAhmad-Preview.html')
s=Path('site')
read=lambda f:(s/f).read_text()
def uri(f):
 return 'data:'+(mimetypes.guess_type(f.name)[0] or 'application/octet-stream')+';base64,'+base64.b64encode(f.read_bytes()).decode()
css=read('assets/css/main.css')
for f in (s/'assets/fonts').glob('*.woff2'):css=css.replace('../fonts/'+f.name,uri(f))
view={}
for f in s.rglob('index.html'):
 key='/'+str(f.relative_to(s))[:-10]
 if key.startswith('/editor'):continue
 src=f.read_text()
 if key.startswith('/apps/ask-devahmad/'):
  for dep in ['assets/icons/ask.svg','assets/fonts/ar.woff2','assets/fonts/arb.woff2']:
   src=src.replace('/'+dep,uri(s/dep))
  src=src.replace('<body>','<body data-demo>').replace('<a href="/projects/zaka-plus/">','<a onclick="parent.navigate(\'/projects/zaka-plus/\');return false" href="#">')
 if not key.startswith('/apps'):
  src=re.sub('<link [^>]*>|<script[^>]+src="[^"]+"></script>','',src)
  src=src.replace('<body data-tool','<body data-demo data-tool')
  src=src.replace('<iframe loading="lazy" class="phone"','<iframe loading="lazy" class="phone"').replace('src="/apps/','data-app="/apps/')
 view[key]=src
assets={'/'+str(f.relative_to(s)):uri(f) for f in (s/'assets').rglob('*') if f.suffix in {'.jpg','.png','.svg','.webp'} and f.name not in ['icon192.png','icon512.png','cover.png']}
for f in (s/'downloads').glob('*.apk'):
 assets['/downloads/'+f.name]='data:application/vnd.android.package-archive;base64,'+base64.b64encode(f.read_bytes()).decode()
info={'/'+str(f.relative_to(s)):json.loads(f.read_text()) for f in s.rglob('*.json')}
code=read('assets/js/app.js')
code=code.replace('const D=async path=>{const res=await fetch(path);if(!res.ok)throw Error(path);return res.json()};','const D=async path=>parent.dataFor(path);')
code=code.replace("if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('/service-worker.js').catch(()=>{});",'')
code=code.replace("import('./tools.js')","Promise.resolve({start})").replace("import('./comments.js')","Promise.resolve({init:initDiscussion})")
code=code.replace("export {};","").replace("location.search","parent.current().search").replace("location.hash","parent.current().hash").replace("location.href","parent.current().href")
code=code.replace("im.src=b.dataset.zoom","im.src=parent.assetFor(b.dataset.zoom)").replace("$('.lang').href+=","$('.lang').href=$('.lang').getAttribute('href')+")
tools=read('assets/js/tools.js').split('\n',1)[1].replace('export function','function').replace("await import('./qr.js')","{default:qrcode}")
code='(()=>{\n'+read('assets/js/comments.js').replace('export async function init(', 'async function initDiscussion(')+'\n'+read('assets/js/math.js').replace('export ','')+'\n'+read('assets/js/qr.js').replace('export default qrcode;','')+'\n'+tools+'\n'+code+'''\nfor(const download of document.querySelectorAll('a[download][href^="/downloads/"]'))download.href=parent.assetFor(download.getAttribute('href'));
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a');if(!a)return;const href=a.getAttribute('href');if(!href)return;
 if(href.startsWith('#')){ev.preventDefault();document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView();return}
 if(href.startsWith('/')){ev.preventDefault();parent.navigate(href)}
 else if(/^https?:/.test(href)){a.target='_blank';a.rel='noopener noreferrer'}
});for(const frame of document.querySelectorAll('[data-app]'))frame.srcdoc=parent.appFor(frame.dataset.app);
if(parent.current().hash)document.getElementById(parent.current().hash.slice(1))?.scrollIntoView()
})();'''
Path('preview-script.tmp.js').write_text(code)
data=json.dumps(dict(view=view,assets=assets,info=info,css=css,code=code,theme=read('assets/js/theme.js'),rss=uri(s/'rss.xml')),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
wrapper='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DevAhmad — معاينة تفاعلية</title>
<style>*{box-sizing:border-box}body{margin:0;background:#161827;color:#f0f1ff;font:14px system-ui}header{display:flex;align-items:center;justify-content:center;gap:10px;height:50px;padding:4px}button,select{background:#252944;color:inherit;border:1px solid #515675;border-radius:7px;padding:6px 9px;font:inherit;cursor:pointer}#stage{width:100%;height:calc(100vh - 50px);height:calc(100dvh - 50px);display:flex;justify-content:center;overflow:hidden}iframe{border:0;transform-origin:center top;flex-shrink:0}header small{color:#c1c8ee}@media(max-width:410px){header{gap:5px}header button,header select{padding:5px 3px}}@media(max-width:610px){header small{display:none}header{font-size:12px;gap:6px}}</style>
<header><button id="home">الرئيسية</button><button id="studioBtn">هوت سبوت</button><button id="back">رجوع</button><label>عرض <select id="width"><option value="0">تلقائي</option><option>320</option><option>375</option><option>390</option><option>430</option><option>768</option><option>1024</option><option>1440</option><option>1920</option></select></label><small id="status"></small></header>
<div id="stage"><iframe title="DevAhmad" id="site"></iframe></div><noscript>افتح الملف في متصفح يدعم JavaScript.</noscript>
<script>
const files=DATA;
var previewComments=new Map();var studioSession={};
const frame=document.querySelector('#site'),width=document.querySelector('#width'),stage=document.querySelector('#stage'),state=document.querySelector('#status'),stack=[];
const domain=files.info['/data/profile.json'].domain;
let route='/';
function assetFor(k){return files.assets[k]||k}
function appFor(k){return k==='/apps/ask-devahmad/'?files.view[k].replace('<footer>','<footer hidden>'):files.view[k]}
function dataFor(k){return files.info[k]}
function current(){return new URL(route,domain)}
function resize(){const w=+width.value||stage.clientWidth,ratio=Math.min(1,stage.clientWidth/w);frame.style.width=w+'px';frame.style.height=Math.floor(stage.clientHeight/ratio)+'px';frame.style.transform='scale('+ratio+')';state.textContent=w+' px · '+Math.round(100*ratio)+'%'}
function show(){
 let key=current().pathname;
 if(!files.view[key])key='/';
 let src=files.view[key];
 if(!key.startsWith('/apps/')){
  src=src.replace(/src="(\\/assets\\/[^"]+)"/g,(_,url)=>'src="'+assetFor(url)+'"');
  src=src.replace('</head>',()=>'<style>'+files.css+'</style><script>'+files.theme+'<\\/script></head>').replace('</body>',()=>'<script>'+files.code+'<\\/script></body>');
 }
 frame.srcdoc=src;document.querySelector('#back').disabled=!stack.length
}
function navigate(path){if(path==='/rss.xml'){const a=document.createElement('a');a.download='rss.xml';a.href=files.rss;a.click();return}if(!files.view[new URL(path,domain).pathname])return;stack.push(route);route=path;show()}
document.querySelector('#studioBtn').onclick=()=>navigate('/hotspot/');width.onchange=resize;addEventListener('resize',resize);document.querySelector('#home').onclick=()=>navigate('/');document.querySelector('#back').onclick=()=>{route=stack.pop()||'/';show()};resize();show();
</script></html>'''
out.write_text(wrapper.replace('DATA;',data+';'))
Path('wrapper.tmp.js').write_text(wrapper.split('<script>\n',1)[1].split('</script></html>')[0])
print(out,out.stat().st_size)
