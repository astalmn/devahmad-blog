from pathlib import Path
from lxml import html,etree
from urllib.parse import urljoin,urlsplit,unquote
from collections import Counter
import re,json
s=Path('site');urls=[];bad=[]
def check(file,path):
 if path.startswith(('#','mailto:','data:','tel:')):return
 base='/'+file.relative_to(s).as_posix()
 u=urlsplit(urljoin('https://local.test'+base,path))
 if u.netloc!='local.test':return
 if u.path.startswith('/api/'):
  assert Path('functions'+u.path+'.js').is_file(),path
  return
 urls.append(path)
 p=s/unquote(u.path).lstrip('/')
 if p.is_dir():p=p/'index.html'
 if not p.exists():bad.append((str(file),path))
for file in s.rglob('*.html'):
 dom=html.fromstring(file.read_text(encoding='utf8'))
 if 'apps' not in file.parts and 'editor' not in file.parts:
  assert len(dom.xpath('//h1'))==1,file
  ids=Counter(dom.xpath('//@id'))
  assert max(ids.values(),default=0)<2,(file,ids)
  for node in dom.xpath('//script[@type="application/ld+json"]'):json.loads(node.text)
 for path in dom.xpath('//@href|//@src'):check(file,path)
for f in s.rglob('*.json'):json.loads(f.read_text())
for f in s.rglob('*.xml'):etree.parse(str(f))
for f in json.loads((s/'manifest.webmanifest').read_text())['icons']:check(s/'index.html',f['src'])
for u in re.findall("'(/[^']*)'",(s/'service-worker.js').read_text().split('self.addEventListener')[0]):check(s/'index.html',u)
for u in json.loads((s/'data/search.json').read_text()):check(s/'index.html',u['url'])
print('HTML',len(list(s.rglob('*.html'))),'local refs',len(urls),'errors',len(bad));print(bad[:7]);assert not bad
for f in Path('public').rglob('*'):
 if f.is_file() and 'ask-devahmad' not in f.parts and f.parts[1] in ['apps','attachments','uploads','downloads']:assert (s/f.relative_to('public')).read_bytes()==f.read_bytes()
print('Apps, uploads and attachments preserved.')
