"""Optional maintenance tool. Only the generated HTML/CSS/JS in site/ is served."""
from pathlib import Path
import labs,hotspot
from markdown_it import MarkdownIt
from html import escape as e, unescape
from pygments import highlight
from pygments.lexers import get_lexer_by_name
from pygments.formatters import HtmlFormatter
from email.utils import format_datetime
from datetime import datetime,timezone
import re,json,math,yaml,shutil,sys,hashlib
out=Path('site')
full='--demo' not in sys.argv
if out.exists():
 if out.is_symlink() or (any(out.iterdir()) and not ((out/'data/search.json').is_file() and (out/'assets/icons/logo.svg').is_file())): raise SystemExit('Use an empty site/ folder')
 shutil.rmtree(out)
shutil.copytree('public',out)
(out/'.generated').touch()
if not full: shutil.rmtree(out/'editor',ignore_errors=True)
else:
 editor=out/'editor/index.html'
 editor.write_text(editor.read_text().replace('<a href="/dashboard/">لوحة التحكم</a>','<a href="/blog/">المدونة</a>'))
 (out/'_redirects').write_text('/dashboard/ /editor/ 302\n')
def put(f,v):
 p=out/f;p.parent.mkdir(exist_ok=True,parents=True);p.write_text(v,encoding='utf8')
def js(d):return json.dumps(d,ensure_ascii=False,default=str,indent=2).replace('</','<\\/')
def read(f):return json.loads((out/f'data/{f}.json').read_text())
P=read('profile');domain=P['domain'].rstrip('/');tools=read('tools')
import site_manager as cm
import visual
pref=cm.prefs
P.update(email=pref['email'],github=pref['github'],whatsapp=pref['whatsapp'],cv=pref['cv'],intro=[pref['intro'],pref['introEn'] or pref['intro']],skills=[v.strip() for v in pref['skills'].split(',') if v.strip()])
put('data/profile.json',js(P))
def colorize(s,lang,_):
 try:return highlight(s,get_lexer_by_name(lang),HtmlFormatter(nowrap=True))
 except Exception:return e(s)
md=MarkdownIt('commonmark',{'html':True,'highlight':colorize}).enable(['table','strikethrough'])
def load(folder):
 for f in Path('src/content',folder).glob('*.md'):
  _,data,body=f.read_text().split('---',2)
  d=yaml.safe_load(data)
  if d.get('draft') or d.get('lang')!='ar':continue
  if folder=='projects':d.setdefault('stack',[])
  d.update(id=f.stem,url='/'+folder+'/'+f.stem+'/',minutes=max(1,math.ceil(len(body.split())/190)))
  yield d,md.render(body)
articles=sorted(load('blog'),key=lambda item:str(item[0]['date']),reverse=True)
order=['zaka-plus','athkari','noor-quran','logic-design','smart-circuit']
projects=sorted(load('projects'),key=lambda item:order.index(item[0]['id']) if item[0]['id'] in order else 99)
for d,_ in projects:
 if d.get('apk'):labs.prepare(d,out)
 d['demo']=d.get('demo','').removeprefix(domain)
 if d.get('repository')=='https://github.com/astalmn/zaka_plus':d['source_reference']=d.pop('repository')
if P.get('cv') and (not P['cv'].startswith('/') or not (out/P['cv'][1:]).is_file()):raise ValueError('Provide the local CV file first')
put('data/projects.json',js([d for d,_ in projects]));put('data/articles.json',js([d for d,_ in articles]))
hotspot.showroom(out)
with (out/'assets/js/app.js').open('a') as f: f.write('\n'+(out/'assets/js/orbit.js').read_text()+'\n'+(out/'assets/js/studio.js').read_text()+'\n'+(out/'assets/js/business.js').read_text())
with (out/'assets/css/main.css').open('a') as f:
 if re.fullmatch('#[0-9a-fA-F]{6}',pref['accent']):f.write(':root,:root[data-mode=light]{--acc:'+pref['accent']+'}')
 for css in ['portals','studio','guide','business']:f.write('\n'+(out/f'assets/css/{css}.css').read_text())
style_url='/assets/css/main-'+hashlib.sha256((out/'assets/css/main.css').read_bytes()).hexdigest()[:12]+'.css'
shutil.copyfile(out/'assets/css/main.css',out/style_url[1:])
icons={'arrow':'M20 12H4m7-7-7 7 7 7','up':'M12 20V4m-7 7 7-7 7 7','ext':'M5 19 19 5M6 5h13v13','search':'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0','theme':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 3v18A9 9 0 0 0 12 3','menu':'M3 6h18M3 12h18M3 18h18','term':'m4 5 7 7-7 7m9-1h7','close':'m6 6 12 12M6 18 18 6','mail':'M2 5h20v14H2zM2 5l10 8L22 5','star':'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6m-3-3h6','code':'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18','book':'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14','qr':'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zm12 0h2v2h4v4M15 20v1M21 14v1','binary':'M3 6h6v12H3zM14 9l3-3v12m-3 0h6','network':'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4m-7 4v-4h14v4','color':'M12 2Q4 11 4 14a8 8 0 0 0 16 0Q20 11 12 2ZM8 14q0 3 3 4','cpu':'M5 5h14v14H5zM9 9h6v6H9zm0-7v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3','swap':'M3 8h18l-5-5m5 13H3l5 5','grid':'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z','globe':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18M12 3q-8 9 0 18 8-9 0-18'}
icons['download']='M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
icons['play']='M6 4v16l13-8z'
icons['theme']='M20.9 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 10.9 11Z'
def I(k):return f'<svg class="ico {k}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="{icons[k]}"/></svg>'
pages={'':('الرئيسية','Home'),'projects':('المشاريع','Projects'),'hotspot':('هوت سبوت','Hotspot'),'about':('عنّي','About'),'services':('الخدمات','Services'),'tools':('الأدوات','Tools'),'blog':('المدونة','Blog'),'resources':('المصادر','Resources'),'contact':('تواصل معي','Contact'),'privacy':('الخصوصية','Privacy'),'search':('البحث','Search')}
pages.update({'track':('تتبّع طلبك','Track your order'),'stats':('إحصائيات الموقع','Site activity'),'reviews':('آراء العملاء والطلاب','Customer and student reviews'),'manage':('إدارة الطلبات والآراء','Orders and reviews')})
pages['p']=('صفحات','Pages')
routes=[];search=[]
def T(a,b):return (a,b)[L]
def name(k):return pages[k][L]
def url(k):return root+k+('/' if k else '')
def a(h,v,c=''):return f'<a class="{c}" href="{e(h)}">{v}</a>'
def btn(h,v,cls=''):return a(h,v,'btn '+cls)
def cmd(k,v,cls=''):return f'<button type="button" data-open="{k}" class="{cls}">{v}</button>'
def block(h,body,action=''):return f'<section class="block"><div class="row"><h2>{h}</h2>{action}</div>{body}</section>'
def grid(items,c=''):return f'<div class="grid {c}">'+''.join(items)+'</div>'
def tags(items):return '<div class="tags">'+''.join(f'<span dir="auto">{e(i)}</span>' for i in items)+'</div>'
def field(l,n,extra=''):return f'<label>{l}<input name="{n}" {extra}></label>'
def page(path,title,body,desc='',date=None,img='/assets/cover.png',tool='',head=True):
 title,desc,body,head,img,hidden=cm.adapt(path,title,desc,body,L,head,img)
 route=root+path+('/' if path else '');section=path.split('/')[0]
 canonical=domain+route;other=('/' if L else '/en/')+path+('/' if path else '')
 if path=='404':other=('/' if L else '/en/')+'404.html'
 file=route[1:]+'index.html' if path!='404' else ('en/' if L else '')+'404.html'
 if hidden:
  put(file,'<!doctype html><html lang="'+lang+'"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>DevAhmad</title><main dir="auto"><h1>'+T('هذه الصفحة غير متاحة','Page unavailable')+'</h1>'+a(root,name(''))+'</main></html>')
  return
 if path not in ('404','manage'):
  routes.append(canonical)
  search.append(dict(title=title,description=desc,url=route,lang=lang,group=name(section)))
 nav=cm.links(L,path)
 brand=a(root,'<img src="/assets/icons/logo.svg" width="38" height="34" alt=""><b dir="ltr">Dev<span>Ahmad</span></b>','brand')
 if pref['brand']!='DevAhmad' or pref['logo']!='/assets/icons/logo.svg':
  brand=a(root,f'<img src="{cm.safe(pref["logo"])}" width="38" height="34" alt=""><b>{e(pref["brand"])}</b>','brand')
 logo=brand
 navbtn=lambda k,v,act:f'<button type="button" class="icon" aria-label="{v}" title="{v}" {act}>{I(k)}</button>'
 top=f'''<a class="skip" href="#main">{T("انتقل للمحتوى","Skip to content")}</a>
 <header class="bar"><div class="wrap navbar">{logo}<nav id="nav">{nav}<div class="mobileExtras">{cmd('ask',I('star')+T('اسأل عن أحمد','About Ahmad'))}{a('/apps/ask-devahmad/','Ask DevAhmad AI')}</div></nav>
 <div class="utils">{navbtn('search',name('search')+' (Ctrl K)','data-open="find"')}{navbtn('theme',T('تغيير المظهر','Theme'),'id="theme"')}
 <a class="lang" href="{other}" hreflang="{T('en','ar')}">{T('EN','عربي')}</a>
 {btn(url('contact'),name('contact')+I('ext'),'contact')}{navbtn("menu",T("القائمة","Menu"),'id="menu" aria-controls="nav" aria-expanded="false"')}</div></div></header>'''
 footer=f"""<footer><div class="wrap row">{brand}<small dir="ltr">© 2026 {e(pref["brand"])}</small>{cm.links(L,path,True)}<div class="actions">{a(url('track'),name('track'))}{a(url('privacy'),name('privacy'))}{a(P['github'],'GitHub ↗')}<details class="extra"><summary>{T('روابط إضافية','More')}</summary><div>{a(url('hotspot/setup'),T('دليل تركيب الهوت سبوت','Hotspot installation guide'))}{a(url('reviews'),name('reviews'))}{a(url('stats'),name('stats'))}{a(url('resources'),T('مراجع التعلّم','Learning resources'))}{a('/rss.xml',T('متابعة المقالات عبر RSS','Follow via RSS'))}{cmd('ask',I('star')+T('أسئلة عن أحمد','About Ahmad'))}</div></details></div><button id="up" aria-label="{T('للأعلى','Back to top')}">{I('up')}</button></div></footer>"""
 desc=desc or P['intro'][L];data={'@context':'https://schema.org','@type':'Person','name':'Ahmad','alternateName':'DevAhmad','url':domain,'sameAs':[P['github']],'image':pref['photo'] if pref['photo'].startswith('https:') else domain+pref['photo']}
 if date:data={'@context':'https://schema.org','@type':'Article','headline':title,'datePublished':str(date),'description':desc,'image':domain+img,'author':data,'mainEntityOfPage':canonical}
 if head or (path=='' and not any(h['id']=='hero' and h['visible'] for h in cm.cfg['home'])):
  crumbs=a(root,name(''))+' / '+(a(url(section),name(section))+' / ' if section!=path and section!='p' else '')+e(title)
  body=f'<nav class="crumb">{crumbs}</nav><div class="intro"><h1>{e(title)}</h1><p>{e(desc)}</p></div>'+body
 html=f'''<!doctype html>
<html lang="{lang}" dir="{T("rtl","ltr")}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | {e(pref["brand"])}</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canonical}"><link rel="alternate" hreflang="ar" href="{domain}/{path+('/' if path else '')}"><link rel="alternate" hreflang="en" href="{domain}/en/{path+('/' if path else '')}">
<meta property="og:title" content="{e(title)}"><meta property="og:type" content="{'article' if date else 'website'}"><meta property="og:url" content="{canonical}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{e(img if img.startswith("https://") else domain+img)}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#080c17">
<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/assets/icons/logo.svg"><link rel="apple-touch-icon" href="/assets/icons/icon192.png">
<link rel="alternate" type="application/rss+xml" href="/rss.xml" title="DevAhmad">
<link rel="preload" as="font" href="/assets/fonts/{T('arb','inter')}.woff2" type="font/woff2" crossorigin>
<script src="/assets/js/theme.js"></script><link rel="stylesheet" href="{style_url}">
<script type="application/ld+json">{js(data)}</script><script type="module" src="/assets/js/app.js"></script>
</head><body data-tool="{tool}">{top}<main class="wrap" id="main">{body}</main>{footer}
<dialog aria-labelledby="dialogtitle" id="modal"><div class="row"><h2 id="dialogtitle"></h2>{navbtn('close',T("إغلاق","Close"),'id="close"')}</div><div id="panel"></div></dialog>
<div role="status" id="notice"></div></body></html>'''
 if full and path=='manage':
  target='/editor/?tab=orders'
  label=T('فتح إدارة الطلبات','Open order management')
  html=f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{label}</title>
<script>location.replace("{target}")</script><meta http-equiv="refresh" content="0;url={target}"></head>
<body><h1><a href="{target}">{label}</a></h1></body></html>'''
 elif path=='manage':html=html.replace('<head>','<head><meta name="robots" content="noindex">')
 if path=='404':html=re.sub(r'<link rel="(canonical|alternate)"[^>]*>','',html).replace('<head>','<head><meta name="robots" content="noindex">')
 html=visual.process(html,path,L,put,full)
 if full and path not in ('404','manage'):
  html=html.replace('<body data-tool=',f'<body data-owner-page="{e(path or "home")}" data-tool=',1).replace('</head>','<script defer src="/assets/js/owner82.js"></script></head>',1)
 put(file,html if full else html.replace('<body data-tool','<body data-demo data-tool'))
translations={
'developer-skills-ai-era':('Developer skills in the AI era','What matters after code generation, from testing to communication.'),
'github-public-repo-security':('A checklist for making a GitHub repository public','Review secrets, Git history, dependencies and permissions.'),
'from-tutorials-to-real-projects':('From tutorials to real projects','How to choose a small product and actually ship it.'),
'ai-coding-agents-2026':('AI coding agents in 2026','Where agents help and how to review their changes.'),
'programming-projects-portfolio':('Seven projects for a stronger portfolio','Project ideas that show how you solve problems.'),
'learn-programming-with-ai':('Learn programming with AI without relying on it','Use hints, review your reasoning and practice independently.'),
'frontend-backend-fullstack':('Frontend, backend or full stack?','Compare responsibilities and choose a learning path.'),
'typescript-number-one-github':('TypeScript leads on GitHub','What typed code means for developers in 2026.'),
'programming-roadmap-2026':('A programming roadmap for 2026','From fundamentals and Git to a working project.'),
'choose-programming-path-2026':('How to choose a programming path','A practical guide to exploring your options without losing focus.'),
'logic-design':('Logic Design Lab','Experiment with logic gates, build truth tables and simplify Boolean functions with Karnaugh maps.'),
'smart-circuit':('Smart Circuit Lab','Design a circuit, adjust the components and explore voltage, current and power step by step.'),
'zaka-plus':('Ask DevAhmad AI','A bilingual workspace for writing, translating and coding with Gemini, plus offline text tools.'),
'athkari':('Athkari','Daily remembrance, a digital counter and personal progress in one place.'),
'noor-quran':('Noor Quran','Read and search the Quran, save verses and adjust the reading experience.')}
categories=dict(zip('الذكاء الاصطناعي|مسارات البرمجة|تطوير مهني|تعلم البرمجة|الأمن البرمجي|مشاريع برمجية|تقنيات الويب'.split('|'),'AI|Careers|Professional growth|Learning|Security|Projects|Web'.split('|')))
for d,_ in projects:
 x=cm.cards.get(d['id'])
 if x:
  d.update(title=x['ar'],description=x['desc'])
  translations[d['id']]=(x['en'] or x['ar'],x['descEn'] or x['desc'])
put('data/projects.json',js([d for d,_ in projects]))
def title(d):return T(d['title'],translations.get(d['id'],(d['title'],''))[0])
def description(d):return T(d['description'],translations.get(d['id'],('',d['description']))[1])
def cat(d):return T(d['category'],categories.get(d['category'],d['category']))
mobile_apks={'noor-quran':'noor-quran','athkari':'athkari','zaka-plus':'ask-devahmad'}
def install_app(k,kind='link'):
 slug=mobile_apks.get(k)
 if not slug:return ''
 href='/downloads/'+slug+'.apk'
 if not (out/href[1:]).is_file():raise ValueError('Missing '+href)
 return f'<a class="{kind}" href="{href}" download="{slug}.apk">{I("download")} {T("تحميل APK","Download APK")}</a>'
def project_cover(key):
 if cm.cards.get(key,{}).get('cover'):return cm.cards[key]['cover']
 for name in (f'{key}-78.webp',f'{key}-v77.jpg',f'{key}.jpg'):
  if (out/'assets/projects'/name).is_file():return '/assets/projects/'+name
 return '/assets/cover.png'
def new_card(x):
 link=url(x['id']);label=e(cm.text(x,L));cover=cm.safe(x['cover'] or '/assets/cover.png')
 group='apps android' if x['listing']=='android' else 'apps web'
 desc=e((x['descEn'] if L else '') or x['desc'])
 extra=''.join(a(b['url'],e(cm.text(b,L)),'link') for b in x['blocks'] if b['type']=='file')
 return f'''<article class="card pr" data-group="{group}" data-key="{x['id'].split('/')[-1]}"><a href="{link}" class="appCover"><img loading="lazy" alt="{label}" src="{cover}" style="width:100%;height:auto;object-fit:contain"></a><div class="pad"><h3>{a(link,label)}</h3><p>{desc}</p><div class="row">{a(link,T('تفاصيل المشروع','Details'),'link')}{extra}</div></div></article>'''
def project(item):
 if cm.custom.get('projects/'+item[0]['id'],{}).get('mode')=='hidden':return '' 
 d=item[0];id=d['id'];demo=d['demo'];link=root+d['url'][1:]
 if d.get('apk'):return labs.card(dict(d,brief=description(d)),link,T,I,tags,project_cover(id))
 photo=project_cover(id)
 status=T('أدوات ومحادثة','Tools & chat') if id=='zaka-plus' else T('جاهز للتجربة','Live demo')
 group=('android ' if id in mobile_apks else '')+'web '+('ai' if id=='zaka-plus' else 'apps')+' '+('education' if d.get('education') else '')
 return f'''<article class="card pr" data-group="{group}" data-key="{id}"><a href="{link}" class="appCover" aria-label="{e(title(d))}"><img loading="lazy" src="{e(photo)}" style="display:block;width:100%;height:auto;object-fit:contain" width="1200" alt="{e(title(d))}"></a>
 <div class="pad"><div class="appName"><h3>{a(link,e(title(d).split(' — ')[0]))}</h3><small>{status}</small></div><p>{e(description(d))}</p>{tags(d['stack'][:3])}<div class="row">{a(link,T('تفاصيل المشروع','Details')+I('arrow'),'link')}{a(demo,T('جرّب الآن','Launch')+I('ext'),'link') if demo else ''}{install_app(id)}</div></div></article>'''
def blog(item):
 d=item[0]
 return f'''<article data-group="{e(cat(d))}" data-key="{d['id']}" data-tags="{e(' '.join(d.get('tags',[])))}" class="card pad post"><small>{e(cat(d))}</small><h3>{a(root+d['url'][1:],e(title(d)))}</h3><p>{e(description(d))}</p><div class="row"><time dir="ltr">{d["date"]}</time>{I('arrow')}</div></article>'''
def toolcard(t):
 k,ar,en,da,de,ic=t
 return a(url('tools/'+k),I(ic)+f'<h3>{T(ar,en)}</h3><p>{T(da,de)}</p>','card pad tool')
def filters(groups,save=False):
 return f'''<div class="filters"><input type="search" id="filter" aria-label="{name('search')}" placeholder="{T('ابحث بالاسم أو بالكلمة المفتاحية…','Filter by keyword…')}"><div class="actions"><button data-filter="" aria-pressed="true">{T('الكل','All')}</button>'''+''.join(f'<button data-filter="{e(k)}" aria-pressed="false">{e(v)}</button>' for k,v in groups)+(f'<button data-filter="saved" aria-pressed="false">{T("المفضلة","Saved")}</button>' if save else '')+f'</div></div><p hidden id="none">{T("لا توجد نتائج مطابقة.","No matches.")}</p>'
def more(k,v):return a(url(k),v+I('arrow'),'link')
def cv():return btn(P['cv'],T('تحميل السيرة الذاتية','Download CV'),'outline') if P.get('cv') else ''
for L,lang in enumerate(['ar','en']):
 root=['/','/en/'][L]
 services=[('code','تطوير المواقع','Web development','مواقع شخصية وصفحات تعريفية سريعة تراعي تجربة الهاتف.','Responsive portfolios and product pages.'),('grid','تصميم الواجهات','Interface design','واجهات مرتبة ومريحة تدعم العربية والإنجليزية.','Accessible layouts in Arabic and English.'),('globe','تطبيقات الويب','Web apps','تطبيقات تفاعلية تعمل مباشرة من المتصفح.','Interactive products for the browser.'),('star','دمج الذكاء الاصطناعي','AI integration','مساعدات للمحادثة والتلخيص والبحث داخل المنتجات.','Chat, summarization and search within your product.'),('term','الأدوات البرمجية','Developer tools','أدوات مخصصة لأتمتة المهام المتكررة.','Utilities for everyday repetitive tasks.'),('network','الأنظمة المخصصة','Custom systems','تنظيم البيانات وربط الواجهات بالخدمات الخلفية.','Data workflows and backend integration.')]
 def serv(s):return a(url('contact')+'?type='+str(services.index(s))+'#request',I(s[0])+f'<h3>{s[1+L]}</h3><p>{s[3+L]}</p>','card pad tool')
 intro=f'''<section class="hero"><div class="copy"><div class="hello"><img src="{cm.safe(pref['photo'])}" width="38" height="38" alt="">{T('مرحباً، أنا أحمد','Hi, I’m Ahmad')}<i></i><span dir="ltr">DevAhmad</span></div>
 <h1>{T('أبني تطبيقات ويب','I build web apps')}<br><em>{T('وأنظمة أذكى.','& smarter systems.')}</em></h1>
 <p>{T("مطوّر ويب ومهندس أنظمة ذكية. أحوّل الأفكار إلى تطبيقات تجمع بين بساطة الاستخدام وقوة الذكاء الاصطناعي.","Web developer and intelligent systems engineer. I turn ideas into simple, useful products with AI.")}</p>
 <div class="actions">{btn(url('projects'),T('استكشف مشاريعي','Explore my work')+I('arrow'))}{btn(url('contact'),I('mail')+name('contact'),'outline')}{cv()}</div></div>
 </section>'''
 hero=(pref['heroEn'] if L else '') or pref['hero']
 if hero:intro=re.sub('<h1>.*?</h1>',lambda _: '<h1>'+e(hero)+'</h1>',intro,count=1)
 about=f'''<div class="bio"><img loading="lazy" src="{cm.safe(pref['photo'])}" alt="{T('أحمد','Ahmad')}" width="170" height="170"><div><p>{e(P["intro"][L])}</p>{tags(P['skills'])}</div></div>'''
 updates=[('noor-quran','أضفت معاينة للقراءة والبحث داخل إطار هاتف.','Try reading and search inside a phone preview.'),('athkari','جرّب المسبحة وتابع تقدّمك اليومي من المتصفح.','Use the in-browser counter to track daily progress.'),('zaka-plus','جرّب أدوات النص المحلية وواجهة المحادثة الجديدة.','Try the new workspace and offline text tools.')]
 updateList=''.join(a(url('projects/'+k),f'<b>{T(dict(zip(order,["Ask DevAhmad AI","أذكاري","نور القرآن"]))[k],translations[k][0])}</b><span>{T(x,y)}</span>'+I('arrow'),'update') for k,x,y in updates if cm.custom.get('projects/'+k,{}).get('mode')!='hidden')
 cta=f'''<section class="cta row"><h2>{T('عندك فكرة مشروع؟','Have a project in mind?')}</h2>{btn(url('contact')+'#request',T('احكِ لي عنها','Tell me about it')+I('arrow'))}</section>'''
 parts={
  'hero':intro,
  'hotspot':f'<a class="hs-banner" href="{url("hotspot")}"><i>{hotspot.icon("wifi")}</i><div><small dir="ltr">Hotspot Studio</small><h2>{T("جرّب شعار شبكتك على 20 تصميمًا","See your logo on 20 Hotspot designs")}</h2></div><b>{T("استكشف الواجهات","View designs")} {I("arrow")}</b></a>',
  'shortcuts':'<div class="bizNav">'+''.join(a(url(k),name(k)+I('arrow')) for k in ('track','reviews','stats'))+'</div>',
  'android':block(T('تطبيقات أندرويد','Android apps'),grid(map(project,[v for v in projects if v[0].get('apk')]),'androidGrid')),
  'featured':block(T('مشاريعي المميزة','Featured projects'),grid(map(project,projects[:3])),more('projects',T('كل المشاريع','All projects'))),
  'about':block(name('about'),about,more('about',T('اعرف أكثر','Read more'))),
  'services':block(T('كيف أقدر أساعدك؟','How I can help'),grid(map(serv,services[:3])),more('services',T('كل الخدمات','All services'))),
  'tools':block(T('أدوات مجانية','Free tools'),grid(map(toolcard,tools[:3])),more('tools',T('كل الأدوات','All tools'))),
  'blog':block(T('أحدث المقالات','Latest articles'),grid(map(blog,articles[:3])),more('blog',T('كل المقالات','All articles'))),
  'news':block(T('آخر تحديثات المشاريع','Project updates'),updateList),
  'cta':cta,
 }
 page('',T('أحمد | تطوير الويب والذكاء الاصطناعي','Web development and AI'),''.join(re.sub(r'^([\s]*<[a-z]+)',lambda m:m[0]+' data-part="'+v['id']+'"',parts[v['id']]) for v in cm.cfg['home'] if v['visible']),head=False)
 page('projects',name('projects'),filters([('android',T('أندرويد','Android')),('web',T('الويب','Web')),('ai',T('ذكاء اصطناعي','AI')),('apps',T('أدوات وتطبيقات','Apps & tools'))]+([('education',T('تعليمية','Learning'))] if any(d.get('education') for d,_ in projects) else []))+grid([new_card(x) for x in cm.custom.values() if x.get('listing') in ('android','web') and x['mode']!='hidden']+list(map(project,projects))),T('استكشف تفاصيل كل تطبيق أو جرّبه من المتصفح.','Explore the work or try it in your browser.'))
 for d,body in projects:
  k=d['id'];og=project_cover(k)
  if d.get('apk'):
   page('projects/'+k,title(d),labs.details(d,body,T,I,L)+f'<section class="biz" data-lab="{k}"></section>',description(d),img=og)
   continue
  launch=btn(d['demo'],T('تشغيل المشروع','Launch app')+I('ext')) if d['demo'] else ''
  launch+=install_app(k,'btn outline')
  if d.get('repository'):launch+=btn(d['repository'],'GitHub','outline')
  appIcon='/assets/icons/ask.svg' if k=='zaka-plus' else f'/assets/icons/{k}.svg'
  if not (out/appIcon[1:]).is_file():appIcon='/assets/icons/logo.svg'
  gallery=f"""<button class="thumb" data-zoom="{appIcon}" aria-label="{T('تكبير أيقونة التطبيق','View app icon')}"><img src="{appIcon}" alt="{T('أيقونة التطبيق','App icon')}"></button><div><b>{e(title(d).split(' — ')[0])}</b><small>{T('معاينة تفاعلية للجوال','Interactive phone preview')}</small></div>"""
  frame=f'<iframe loading="lazy" class="phone" title="{e(title(d))}" src="{d["demo"]}"></iframe>' if d['demo'].startswith('/apps/') else ''
  info=T('أدوات ومحادثة','Tools & chat') if k=='zaka-plus' else T('جاهز للتجربة','Live demo')
  explanation={'athkari':'Keep daily adhkar, saved items and a tasbih counter together. Progress is stored on this device.','noor-quran':'Browse chapters, search the text and save verses. Adjust the type size and reading theme on this device.','zaka-plus':'Choose a local text tool or connect to Gemini for writing, coding and translation. Gemini requires server setup. You can save selected chats locally.'}
  detail=body if not L else '<p>'+explanation.get(k,e(description(d)))+'</p><details><summary>Original project notes in Arabic</summary><div dir="rtl" lang="ar">'+body+'</div></details>'
  page('projects/'+k,title(d),f'<div class="actions">{launch}<small>{info}</small></div>{tags(d["stack"])}<div class="detail"><div class="prose">{detail}</div><aside><div class="gallery">{gallery}</div>{frame}</aside></div>',description(d),img=og)
 groups=list(dict.fromkeys(cat(d) for d,_ in articles))
 page('blog',name('blog'),filters([(x,x) for x in groups],True)+grid(map(blog,articles)),T('تجارب ودروس عملية في تطوير الويب والذكاء الاصطناعي.','Programming notes with English summaries. The full articles are in Arabic.'))
 for idx,(d,content) in enumerate(articles):
  k=d['id'];toc=[]
  def anchors(m):
   text=unescape(re.sub('<[^>]+>','',m[2]))
   hashid=re.sub(r'[^\w\s-]','',text.lower()).replace(' ','-') or 'part'
   if hashid in toc:hashid+='-'+str(len(toc))
   toc.append(hashid)
   return f'<h{m[1]} id="{e(hashid)}">{m[2]}</h{m[1]}>'
  content=re.sub(r'<h([23])>(.*?)</h\1>',anchors,content)
  if d.get('cover'):content='<img alt="" src="'+e(d['cover'])+'">'+content
  for v in d.get('videos',[]):
   m=re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([a-zA-Z0-9_-]{11})',v['url'])
   if m:content+=f'<iframe class="video" loading="lazy" title="{e(v["title"])}" src="https://www.youtube-nocookie.com/embed/{m[1]}" allowfullscreen></iframe>'
  actions=[('save',T('حفظ','Save')),('share',T('مشاركة','Share')),('copy',T('نسخ الرابط','Copy URL')),('print',T('طباعة','Print')),('read',T('وضع القراءة','Focus mode')),('bigger','A+'),('smaller','A−')]
  buttons=''.join(f'<button id="{i}">{v}</button>' for i,v in actions)
  bar=f'<div class="progress"></div><div id="reader" data-id="{k}"><small>{cat(d)} · {d["date"]} · {d["minutes"]} {T("دقائق قراءة","min read · Arabic")}</small><div class="actions">{buttons}<a class="link" href="#comments">{T("التعليقات","Comments")}</a></div><details id="toc"><summary>{T("محتويات المقال","Contents")}</summary></details><article dir="rtl" lang="ar" class="prose">{content}</article></div>'
  bar+=f'<section id="comments" class="card pad"><h2>{T("التعليقات","Comments")}</h2><p>{T("جارٍ تحميل النقاش…","Loading discussion…")}</p></section>'
  others=[p for p in articles if p[0]!=d]
  others.sort(key=lambda it:(cat(it[0])==cat(d),len(set(it[0].get('tags',[]))&set(d.get('tags',[])))),reverse=True)
  adjacent=''.join(a(root+articles[j][0]['url'][1:],v,'link') for j,v in [(idx+1,T('المقال السابق','Previous')),(idx-1,T('المقال التالي','Next'))] if 0<=j<len(articles))
  page('blog/'+k,title(d),bar+f'<nav class="row">{adjacent}</nav>'+block(T('اقرأ أيضًا','Related articles'),grid(map(blog,others[:3]))),description(d),d['date'],d.get('cover') or '/assets/cover.png')
 page('about',T('مرحباً، أنا أحمد','Hello, I’m Ahmad'),about+f'<div class="actions">{btn(P["github"],"GitHub"+I("ext"))}{cv()}</div>'+block(T('مجالات أكتب عنها','Topics I write about'),'<div class="actions">'+''.join(btn(url('blog')+'?category='+x,x,'outline') for x in groups)+'</div>')+block(T('محطات من المدونة','Writing timeline'),''.join(a(root+d['url'][1:],f'<time>{d["date"]}</time><span>{e(title(d))}</span>'+I('arrow'),'update') for d,_ in articles))+cta,T('مطوّر ويب ومهندس أنظمة ذكية مهتم بهندسة الحاسوب والبرمجيات.','Web developer and intelligent systems engineer interested in software and computer engineering.'))
 page('services',name('services'),grid(map(serv,services))+cta,T('اختر الخدمة لتجهيز طلب يناسب مشروعك.','Choose a service to start a project brief.'))
 page('tools',T('أدوات المطوّرين','Developer tools'),grid(map(toolcard,tools)),T('أدوات مجانية تعمل محليًا في متصفّحك.','Free tools that run locally in your browser.'))
 for t in tools:
  page('tools/'+t[0],t[L+1],'<section class="card pad bench" id="work"></section>'+more('tools',T('العودة للأدوات','All tools')),t[L+3],tool=t[0])
 options=''.join(f'<option value="{j}">{s[L+1]}</option>' for j,s in enumerate(services))
 contact=grid([a('mailto:'+P['email'],I('mail')+e(P['email']),'pad card link'),a(P['whatsapp'],'WhatsApp'+I('ext'),'pad card link'),a(P['github'],'GitHub'+I('ext'),'pad card link')])
 form=f'''<form class="card pad bench" id="request"><p class="destination">{I("mail")} {T("للتواصل مباشرة عبر واتساب أحمد","Contact Ahmad on WhatsApp")} <bdi dir="ltr">+{P["whatsapp"].split("/")[-1]}</bdi>. {T("ستراجع المسودة هنا أولًا. لا تُرسل الرسالة حتى تضغط إرسال في واتساب.","Review the draft here, then press Send in WhatsApp.")}</p>
 {field(T("الاسم","Name"),"person",'required maxlength="70" autocomplete="name" ')}
 {field(T("البريد الإلكتروني","Email"),"email",'type="email" required maxlength="150" autocomplete="email"')}
 <label>{T("نوع المشروع","Project type")}<select name="type">{options}</select></label>
 <label>{T("وصف المشروع","Description")}<textarea required maxlength="650" name="brief"></textarea></label>
 {field(T("الميزانية (اختياري)","Budget (optional)"),"budget",'maxlength="45"')}{field(T("المدة المتوقعة","Timeline"),"duration",'required maxlength="45"')}
 <button class="btn">{T("مراجعة رسالة واتساب","Review WhatsApp draft")}</button>
 <p>{T("للتواصل عبر واتساب فقط، افتح الرابط. راجع النص ثم اضغط إرسال داخل واتساب.","For WhatsApp only, open the link. Review and send there.")}</p></form>'''
 page('contact',name('contact'),contact+block(T("اطلب مشروعًا","Project brief"),form),T("للتعاون أو الاستفسار، اختر وسيلة التواصل المناسبة.","Get in touch about a project or a question."))
 res=[('أكاديمية الزيرو' if not L else 'Elzero Web School','https://elzero.org/','مسارات ودروس وتحديات بالعربية مع أسامة محمد.','Structured Arabic lessons with Osama Mohamed.'),('الزيرو على يوتيوب' if not L else 'Elzero on YouTube','https://www.youtube.com/@ElzeroWebSchool','تابع شروحات HTML وCSS وJavaScript خطوة بخطوة.','Video tutorials covering HTML, CSS and JavaScript.'),('MDN Web Docs','https://developer.mozilla.org/','مرجع لعناصر HTML وخصائص CSS وواجهات JavaScript.','Web platform reference and examples.'),('GitHub Skills','https://skills.github.com/','تدرّب على إدارة المستودعات والفروع وطلبات الدمج.','Practice branching, commits and pull requests.'),('TypeScript','https://www.typescriptlang.org/docs/handbook/intro.html','دليل اللغة وأمثلة على الأنواع.','Language handbook and types.'),('web.dev','https://web.dev/learn/','تعلّم تحسين السرعة وإمكانية الوصول.','Performance and accessibility courses.'),('Astro','https://docs.astro.build/','توثيق بناء مواقع المحتوى.','Content sites.'),('OWASP','https://owasp.org/www-project-top-ten/','تعرّف إلى مخاطر تطبيقات الويب.','Web security resources.'),('Phaser','https://docs.phaser.io/','توثيق تطوير الألعاب للمتصفح.','Game development documentation.'),('GitHub Docs','https://docs.github.com/','مرجع إدارة المشاريع والإصدارات.','Project management and releases.')]
 page('resources',name('resources'),grid(a(h,I('ext')+f'<h3>{k}</h3><p>{T(x,y)}</p>','card pad tool') for k,h,x,y in res),T('ابدأ بمسار الزيرو، وطبّق الدروس في محرّر الويب، وارجع للتوثيق عند الحاجة.','Learn with Elzero, practice in the web editor and look up the documentation.'))
 policy=T('تعمل تجارب مختبرات أندرويد في إطار معزول وتُمسح بيانات التجربة عند إغلاقها. تُحفظ تفضيلات المظهر والمفضلة وبيانات التطبيقات والصفحات التي زرتها محليًا. يمكنك حذفها بمسح بيانات الموقع. البحث والمساعد يعملان داخل جهازك. يمكنك فتح مسوّدة الطلب في واتساب أو تسجيل الطلب في الموقع. قد تعالج الاستضافة سجلات تشغيلية، وتخضع الروابط الخارجية لسياسات أصحابها.','Android lab trials run in isolated frames. Closing a trial discards its data. Preferences, saved articles, app data and cached pages stay on your device. Clear site data to remove them. Search and the assistant run locally. Opening WhatsApp shares your draft with that service. Hosting logs and external links are subject to the respective providers’ policies.')
 policy+=T(' عند النشر يُحفظ اسمك ونص تعليقك وعلاقته بالتعليق الأصلي، ويظهران بعد الموافقة. نستخدم معرّف متصفح عشوائيًا للإعجابات ومعرّفًا مشتقًا من عنوان الشبكة للحدّ من تكرار الطلبات. في المعاينة تكون التفاعلات محلية. تحفظ النسخ المختارة من المحادثات على هذا الجهاز ويمكن حذفها من المحفوظات. محادثة Gemini منفصلة عن مساعد التعريف المحلي. عند اختيارها وتأكيد الموافقة نرسل رسالتك والمرفقات المختارة والسياق النصي الأخير إلى Google. يُستخرج نص مستندات Word على جهازك. لا تُحفظ المرفقات في أرشيف المحادثات، لكن الردود المحفوظة قد تتضمن معلومات من الملفات، وقد تُراجع البيانات لتحسين الخدمة المجانية. لا ترسل بيانات خاصة.','Comments and reply links are stored on the server. Approved names and comments appear publicly. Likes use a random cookie and requests are rate limited. Preview interactions remain local. Saved chat snapshots stay on this device until deleted. The Gemini chat sends the message, selected attachments and recent text context to Google after consent. Word text is extracted locally. Saved transcripts exclude attachments but replies can contain information from them. Free-tier data may be reviewed for service improvement. Avoid sensitive information.')
 policy+=T(' في استوديو الهوت سبوت تُعالج صورة شعارك داخل المتصفح فقط، وقد تبقى نسخة مصغرة حتى إغلاق التبويب أو اختيار المسح. فتح واتساب يشارك النص المختار، وترفق الشعار بنفسك.','Hotspot Studio processes your logo in the browser. A thumbnail may remain until you clear it or close the tab. Opening WhatsApp shares the draft text. Attach your logo manually.')
 policy+=T(' عند تسجيل طلب للتتبّع نحفظ بيانات التواصل والمواصفات في قاعدة الموقع. نعرض الاسم والتقييم ونص الرأي بعد موافقتك ومراجعتنا. نعدّ مشاهدات الصفحات ونقرات التطبيقات ونستخدم معرّفًا مؤقتًا مشتقًا من عنوان الاتصال للحد من الطلبات المتكررة. للتعديل أو الحذف تواصل مع أحمد.','We store contact and project details when you register an order. Reviews are published with your consent after moderation. We count page views and app clicks, and use a short-lived identifier derived from your IP for rate limiting. Contact Ahmad for changes or removal.')
 page('privacy',name('privacy'),a('https://www.cloudflare.com/privacypolicy/','Cloudflare ↗','link'),policy)
 page('search',name('search'),'<div class="finder"></div>',T('ابحث عن مقال أو مشروع أو أداة.','Find an article, project or tool.'))
 for section,description7 in {
  'track':T('أدخل الرمز الخاص اللي حصلت عليه وقت تسجيل الطلب.','Enter the private code you received when you registered your order.'),
  'manage':T('لصاحب الموقع عبر حساب GitHub المعتمد.','For the verified GitHub owner.'),
  'stats':T('مشاهدات الصفحات وطلبات التصاميم والتفاعل مع تطبيقات أندرويد.','Page views, design orders and Android app activity.'),
  'reviews':T('احكِ لنا عن تجربتك مع المشاريع أو واجهات الهوت سبوت.','Share your experience with the apps or Hotspot designs.')
 }.items():
  page(section,name(section),f'<section class="biz" data-service="{section}"></section>',description7)
 guideTitle=T('دليل تركيب الهوت سبوت على MikroTik','MikroTik HotSpot installation guide')
 guideDesc=T('خمس خطوات لتركيب واجهتك عبر WinBox، من حفظ نسخة احتياطية إلى اختبار تسجيل الدخول والخروج.','Install your portal with WinBox in five steps, from backup to testing sign-in and sign-out.')
 guideLabels=T(['النسخة الاحتياطية','تجهيز المجلد','تخصيص الواجهة','الرفع والتفعيل','الاختبار والرجوع'],['Back up','Prepare files','Customize','Upload and apply','Test and restore'])
 guideNav=''.join(f'<a href="#setup-{n}"><span>{n:02}</span>{e(label)}</a>' for n,label in enumerate(guideLabels,1))
 options=''.join(f'<option value="{d["slug"]}" data-folder="hs{d["num"]:03}" data-file="{d["id"]}-{d["name"]}.zip">{d["id"]} · {e(d["latin"] if L else d["ar"])}</option>' for d in hotspot.themes)
 guideText=Path(f'src/guides/{lang}.html').read_text()
 guideBody=f"""<div class="hg" id="hotspot-guide"><div class="hg-rail"><div class="hg-control">
 <label for="hg-theme">{T("اختر تصميمك لتحديث أسماء الملفات","Choose a design to update file names")}<select id="hg-theme">{options}</select></label>
 <nav aria-label="{T('خطوات التركيب','Installation steps')}">{guideNav}</nav>
 <button type="button" id="hg-print">{T('طباعة الدليل','Print guide')}</button>
 <a id="hg-back" href="{root}hotspot/orbit/">{T('معاينة التصميم','Preview design')} {I('arrow')}</a>
 </div></div><div class="hg-steps"><div class="hg-start"><b dir="ltr">MikroTik · WinBox</b><p>{T('تحتاج صلاحية إدارة الراوتر وخدمة HotSpot مفعّلة وملفات التصميم التي استلمتها بعد الشراء. الرسومات توضيحية وقد تختلف القوائم حسب إصدار الجهاز.','You’ll need router administrator access, an active HotSpot and the theme files delivered after purchase. The illustrations are examples. Your menus may vary.')}</p></div>
 {guideText}<div class="hg-end">{btn(url('hotspot'),T('استعرض الواجهات','Explore designs'))}{a(url('contact'),T('تواصل معي','Contact me'),'link')}</div></div></div>"""
 page('hotspot/setup',guideTitle,guideBody,guideDesc)
 for h in [None]+hotspot.themes:
  slug=h['slug'] if h else ''
  target='hotspot'+('/'+slug if slug else '')
  title5=(h['latin' if L else 'ar']+' · '+h['id']+' | ' if h else '')+'Hotspot Studio'
  intro5=T('جرّب شعار شبكتك على 20 واجهة مدفوعة. نستخرج الألوان على جهازك ونترك لك اختيار التعديلات.','Preview 20 paid Hotspot designs with your logo. Colors are extracted on your device and can be adjusted.')
  page(target,title5,f'<section id="studio" data-design="{slug}"><h1>{title5}</h1><p>{intro5}</p><a class="link" href="{url("hotspot/setup")}">{guideTitle}</a></section>',intro5 if not h else h['tag' if L else 'slogan'],head=False)
 for key,x in cm.custom.items():
  if key.startswith('p/'):page(key,cm.text(x,L),'')
 page('404','404',btn(root,name('')),T('ما لقينا الصفحة المطلوبة.','Page not found.'))
 for k,h,x,y in res:
  search.append(dict(lang=lang,title=k,group=name('resources'),url=h,description=T(x,y)))
 for d,body in articles+projects:
  for row in search:
   if row['url']==root+d['url'][1:]:
    row['keywords']=' '.join(d.get('tags',d.get('stack',[])))+' '+d.get('category','')+' '+d['title']+' '+translations.get(d['id'],('',''))[0]
if full:
 used=set()
 for f in Path('src/content').rglob('*.md'):
  used.update(re.findall(r'/(?:uploads|attachments)/[A-Za-z0-9_.-]+',f.read_text()))
 put('editor/catalog.json',js(dict(pages=list(cm.catalog.values()),used=sorted(used),articles=[dict(id=x["url"].strip("/"),ar=x["title"]) for x in search if x["url"].startswith("/blog/") and x["url"]!="/blog/"],css=style_url,sizes=visual.SIZES,enums=visual.ENUM,colors=visual.COLORS)))
put('data/search.json',js(search))
put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+e(x)+'</loc></url>' for x in routes+[domain+'/apps/ask-devahmad/',domain+'/apps/athkari/',domain+'/apps/noor-quran/'])+'</urlset>')
put('sitemap-index.xml',f'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>{domain}/sitemap.xml</loc></sitemap></sitemapindex>')
put('robots.txt',f'User-agent: *\nAllow: /\nDisallow: /editor/\nDisallow: /api/\nSitemap: {domain}/sitemap.xml\n')
items=''
for d,_ in articles:
 dt=datetime.fromisoformat(str(d['date'])).replace(tzinfo=timezone.utc)
 items+=f'<item><title>{e(d["title"])}</title><description>{e(d["description"])}</description><pubDate>{format_datetime(dt)}</pubDate><link>{domain+d["url"]}</link><guid>{domain+d["url"]}</guid></item>'
put('rss.xml',f'<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>DevAhmad</title><link>{domain}/</link><description>البرمجة والذكاء الاصطناعي</description>{items}</channel></rss>')
ai=out/'apps/ask-devahmad/index.html'
ai.write_text(ai.read_text().replace('/*APP*/',Path('ask.js').read_text()).replace('<body>','<body>' if full else '<body data-demo>'))
ai.write_text(ai.read_text().replace('<footer>', '<footer><a href="/downloads/ask-devahmad.apk" download="ask-devahmad.apk" aria-label="تحميل تطبيق أندرويد" style="padding:8px 12px;display:inline-block" dir="ltr">↓ APK</a> '))
if full and '--direct' in sys.argv:
 from worker import package
 package(out)
if (out/'service-worker.js').exists():
 h=hashlib.sha256()
 for f in sorted(out.rglob('*')):
  if f.is_file():h.update(f.read_bytes())
 put('service-worker.js',(out/'service-worker.js').read_text().replace('BUILD_ID',h.hexdigest()[:12]).replace('/assets/css/main.css',style_url).replace("'/assets/projects/athkari.jpg','/assets/projects/noor-quran.jpg'",','.join(repr('/assets/projects/'+k+'-78.webp') for k in order)))
(out/'.generated').unlink()
print(len(routes), 'pages, plus errors and apps')
