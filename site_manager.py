"""Structured site content, rendered at build time in both languages."""
import json,hashlib,re
from html import escape as esc,unescape
from html.parser import HTMLParser
from pathlib import Path
cfg=json.loads(Path('src/site-manager.json').read_text())
prefs=cfg['profile']
custom={p['id']:p for p in cfg['pages']}
cards={p['id']:p for p in cfg['projects']}
catalog={}
def text(x,L):
 return (x.get('en') if L else None) or x['ar']
def loc(v,L):
 return ('/en'+v if L and v.startswith('/') and not v.startswith(('/en/','/uploads/','/attachments/','/apps/','/assets/','/downloads/','/editor/')) and '.' not in v.split('?')[0] else v)
def safe(v):
 if re.match(r'^(?:/(?!/)|https://)',v) and not re.search(r'[\s\\<>"\x00-\x1f]',v):return esc(v)
 return '#'
def links(L,path,footer=False):
 out=[];loose=[]
 for m in cfg['menus']:
  if (m['place']=='footer')!=footer:continue
  items=[]
  for a in m['items']:
   u=a['url']
   if custom.get(u.strip('/') or 'home',{}).get('mode')=='hidden':continue
   attr=' aria-current="page"' if u.strip('/')==path else ''
   items.append(f'<a href="{safe(loc(u,L))}"{attr}>{esc(text(a,L))}</a>')
  if not items:continue
  if m['place']=='header':loose+=items
  else:out.append((esc(text(m,L)),items))
 if len(loose)+len(out)>8:
  n=max(2,6-len(out))
  out.insert(0,('More' if L else 'المزيد',loose[n:]));loose=loose[:n]
 return ''.join(loose)+''.join('<details class="cmMenu"><summary>'+title+'</summary><div>'+''.join(items)+'</div></details>' for title,items in out if items)
def blocks(items,L):
 out=[]
 for b in items:
  k=b['type'];v=esc(text(b,L));u=safe(loc(b['url'],L))
  if k=='image':out.append(f'<figure><img loading="lazy" src="{safe(b["url"])}" alt="{v}"><figcaption>{v}</figcaption></figure>')
  elif k in ('file','link'):
   dl=' download' if k=='file' else ''
   out.append(f'<a class="btn" href="{u}"{dl}>{v}</a>')
  elif k=='line':out.append('<hr>')
  else:
   tag={'heading':'h2','text':'p','quote':'blockquote'}[k]
   out.append(f'<{tag}>{v}</{tag}>')
 return '<div class="cmsBlocks prose">'+''.join(out)+'</div>' if out else ''
class Copy(HTMLParser):
 def __init__(self,source,L,edits,fields):
  super().__init__(convert_charrefs=False)
  self.ignore=0;self.source=source;self.lang=L;self.fields=fields;self.patch={t['key']:t['text'] for t in edits}
  self.positions=[0]+[m.end() for m in re.finditer('\n',source)]
  self.reps=[];self.occ={}
  self.feed(source);self.close()
  for i,j,s in reversed(self.reps):source=source[:i]+s+source[j:]
  self.result=source
 skip={'code','pre','script','svg','style','textarea','select','option','noscript','iframe','template'}
 def handle_starttag(self,t,a):
  if t in self.skip:self.ignore+=1
 def handle_endtag(self,t):
  if t in self.skip:self.ignore=max(0,self.ignore-1)
 def handle_data(self,s):
  v=s.strip()
  if self.ignore or len(v)>4900 or not re.search('[A-Za-zأ-ي]',v):return
  n=self.occ.get(v,0);self.occ[v]=n+1
  key=hashlib.sha256((str(self.lang)+'|'+str(n)+'|'+v).encode()).hexdigest()[:18]
  self.fields.append({'key':key,'text':v,'lang':self.lang})
  if key in self.patch:
   line,col=self.getpos();i=self.positions[line-1]+col+s.index(v)
   self.reps.append((i,i+len(v),esc(self.patch[key])))
def adapt(path,title,desc,body,L,head,img):
 key=path or 'home'
 if key in ('404','manage') or key.startswith('blog/'):return title,desc,body,head,img,False
 p=custom.get(key,{})
 if not key.startswith('p/'):
  base=catalog.setdefault(key,dict(id=key,ar='',en='',desc='',descEn='',fields=[]))
  base['en' if L else 'ar']=title
  base['descEn' if L else 'desc']=desc or ''
  body=Copy(body,L,p.get('edits',[]),base['fields']).result
 if not p:return title,desc,body,head,img,False
 title=text(p,L);desc=(p['descEn'] if L else '') or p['desc'];img=p['cover'] or img
 extra=blocks(p['blocks'],L)
 if p['mode']=='hidden':return title,desc,'',True,img,True
 if p['mode']=='replace':body=extra;head=True
 elif p['mode']=='prepend':body=extra+body
 else:body+=extra
 return title,desc,body,head,img,False
