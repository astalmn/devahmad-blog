"""Static visual editor. Only typed content and design controls are applied."""
import re,hashlib,json
from html import escape as esc, unescape
from html.parser import HTMLParser
from site_manager import cfg,safe

VOID=set('area base br col embed hr img input link meta param source track wbr'.split())
SKIP=set('script style svg textarea pre code iframe template option select noscript audio video'.split())
TAGS=set('header nav footer main section article aside div figure figcaption h1 h2 h3 h4 h5 h6 p img a span small label button details summary blockquote ul ol li b strong em time hr form address dt dd dl i'.split())
CREATE=set('h2 h3 p img a hr blockquote section'.split())
SIZES={'font-size':(10,96,'px'),'line-height':(1,3,''),'border-radius':(0,160,'px'),'padding':(0,120,'px'),'margin-top':(0,180,'px'),'margin-bottom':(0,180,'px'),'gap':(0,100,'px'),'width':(2,100,'%'),'photo-height':(24,800,'px'),'max-width':(40,2000,'px'),'border-width':(0,12,'px'),'letter-spacing':(0,10,'px')}
ENUM={'border-style':'solid dashed dotted double','photo-position':'left center right','height':'auto','aspect-ratio':'auto','font-weight':'400 500 600 700 800 900','text-align':'start center end justify left right','object-fit':'cover contain','align-items':'start center end stretch','justify-content':'start center end space-between','font-family':'Plex Inter Arial serif monospace','box-shadow':'none soft deep','display':'none block'}
COLORS=['background','color','border-color']
def css(style):
 out=''
 for k,v in style.items():
  v=str(v)
  if k in SIZES:
   lo,hi,unit=SIZES[k]
   if not re.fullmatch(r'\d{1,4}(?:\.\d{1,2})?',v) or not lo<=float(v)<=hi:continue
   v+=unit
  elif k in COLORS:
   if not re.fullmatch('#[0-9a-fA-F]{6}',v):continue
  elif v in ENUM.get(k,'').split():
   if k=='box-shadow':v={'none':'none','soft':'0 6px 22px #03091b21','deep':'0 16px 38px #03091b45'}[v]
  else:continue
  if k=='border-width' and not style.get('border-style'):out+='border-style:solid!important;'
  if k=='color':out+='-webkit-text-fill-color:currentColor!important;'
  if k=='photo-position':
   out+='display:block!important;margin-left:'+('0' if v=='left' else 'auto')+'!important;margin-right:'+('0' if v=='right' else 'auto')+'!important;'
   continue
  if k=='photo-height':k='height'
  elif k=='height' and 'photo-height' in style:continue
  out+=k+':'+v+'!important;'
 return out
def signature(s):return hashlib.sha256(s.encode()).hexdigest()[:16]
class Node:
 def __init__(self,tag,start='',id=''):
  self.tag=tag;self.start=start;self.id=id;self.end='';self.kids=[];self.count={}
class Tree(HTMLParser):
 def __init__(self,fragment):
  super().__init__()
  self.root=Node('root');self.stack=[self.root];self.last=0;self.src=fragment
  self.lineoffset=[0]+[m.end() for m in re.finditer('\n',fragment)]
  self.feed(fragment);self.close();self.raw(len(fragment))
 def raw(self,pos):
  if pos>self.last:self.stack[-1].kids.append(self.src[self.last:pos])
  self.last=pos
 def pos(self):
  row,col=self.getpos();return self.lineoffset[row-1]+col
 def handle_starttag(self,t,attrs):
  start=self.get_starttag_text()
  self.raw(self.pos());self.last+=len(start)
  parent=self.stack[-1];a=dict(attrs)
  sig=t+'|'+str(a.get('data-part') or a.get('id') or a.get('data-key') or a.get('class') or '')
  if t=='a' and parent.tag=='nav':sig+='|'+str(a.get('href'))
  n=parent.count.get(sig,0);parent.count[sig]=n+1
  key=signature(parent.id+'|'+sig+'|'+str(n))
  node=Node(t,start,key)
  parent.kids.append(node)
  if t not in VOID and not start.endswith('/>'):self.stack.append(node)
 def handle_startendtag(self,t,a):self.handle_starttag(t,a)
 def handle_endtag(self,t):
  pos=self.pos()
  for i in range(len(self.stack)-1,0,-1):
   if self.stack[i].tag==t:
    self.raw(pos);self.last=self.src.index('>',pos)+1
    self.stack[i].end=self.src[pos:self.last];del self.stack[i:];break
def attr(s,k,v):
 # Match full HTML attributes so text in another quoted value cannot become markup.
 pattern=r'''(\s+)([A-Za-z_:][\w.:\-]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?'''
 s=re.sub(pattern,lambda m:'' if m[2].lower()==k else m[0],s)
 return re.sub(r'(/?>)$',lambda m:' '+k+'="'+v+'"'+m[0],s)
def render(tree,scope,preview,rules,visited):
 settings={} if preview else cfg.get('visual',{}).get(scope,{})
 def rec(node,locked=False,depth=0):
  if depth>100:return ''
  t=node.tag;key=node.id
  locked=locked or t in SKIP
  allow=not locked and t in TAGS
  item=settings.get(key,{}) if allow else {}
  if item.get('hide'):rules.append('[data-v="'+key+'"]{display:none!important;}')
  start=node.start
  if t=='img':
   if item.get('src'):
    start=attr(start,'src',safe(item['src']))
    if 'srcset=' in start:start=attr(start,'srcset','')
   if 'alt' in item:start=attr(start,'alt',esc(item['alt']))
  if t=='a' and item.get('href'):start=attr(start,'href',safe(item['href']))
  if allow and (preview or item):
   start=attr(start,'data-v',key)
   for group in ['style','mobile']:
    v=css(item.get(group,{}))
    if v:
     rule='[data-v][data-v][data-v="'+key+'"]{'+v+'}'
     rules.append('@media(max-width: 700px){'+rule+'}' if group=='mobile' else rule)
  children=node.kids[:]
  if t in ['div','main','footer','header','aside','article','section','figure']:
   for id in item.get('add',[]):
    if id in visited or not re.fullmatch('x[a-f0-9]{16}',id):continue
    kind=settings.get(id,{}).get('kind')
    if kind not in CREATE:continue
    visited.add(id)
    extra={'img':' alt="" style="height:auto;max-width:100%"','a':' class="btn"','section':' class="block"'}.get(kind,'')
    new=Node(kind,'<'+kind+extra+'>',id)
    if kind not in VOID:new.end='</'+kind+'>'
    if kind in ['p','h2','h3','a','blockquote']:new.kids=['_']
    children.append(new)
  if item.get('order'):
   rank={key:i for i,key in enumerate(item['order'])}
   subset=iter(sorted([c for c in children if isinstance(c,Node) and c.id in rank],key=lambda c:rank[c.id]))
   children=[next(subset) if isinstance(c,Node) and c.id in rank else c for c in children]
  result=[start];i=0
  for c in children:
   if isinstance(c,Node):result.append(rec(c,locked,depth+1))
   else:
    if unescape(c).strip() and '<' not in c:
     s=item.get('text',{}).get(str(i));i+=1
     if s!=None:c=c[:len(c)-len(c.lstrip())]+esc(s)+c[len(c.rstrip()):]
    result.append(c)
  return ''.join(result)+node.end
 return rec(tree)
def process(html,path,L,put,full):
 if path in ('404','manage'):return html
 lang='en' if L else 'ar'
 name=lang+'/'+(path or 'home')
 a=html.index('<header class="bar">');b=html.index('<main class="wrap"',a);c=html.index('<footer>',b);d=html.index('</footer>',c)+9
 rules=[];preview=[];live=[]
 for scope,fragment in [(lang+'/@header',html[a:b]),(name,html[b:c]),(lang+'/@footer',html[c:d])]:
  tree=Tree(fragment).root
  if full:preview.append(render(tree,scope,True,[],set()))
  live.append(render(tree,scope,False,rules,set()) if cfg.get('visual',{}).get(scope) else fragment)
 if full:put('editor/views/'+name+'.json',json.dumps(''.join(preview),ensure_ascii=False))
 head=html[:a]
 if rules:head=head.replace('</head>','<style>'+''.join(rules)+'</style></head>')
 return head+''.join(live)+html[d:]
