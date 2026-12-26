"""Local, repeatable browser suite. No deploys, messages, or production writes."""
import http.server,threading,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
widths=[320,375,390,430,768,1024,1440,1920]
folder=Path('captures');folder.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='site'))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
host='http://127.0.0.1:'+str(httpd.server_port)
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
 p=b.new_page(reduced_motion='reduce',service_workers='block')
 p.on('pageerror',lambda ex:errors.append(str(ex)))
 p.on('response',lambda res:errors.append((res.status,res.url)) if res.url.startswith(host) and res.status>=400 and '/api/' not in res.url else None)
 paths=['/','/en/','/projects/','/blog/','/projects/athkari/','/projects/logic-design/','/projects/smart-circuit/','/projects/zaka-plus/','/apps/ask-devahmad/','/projects/noor-quran/','/blog/programming-roadmap-2026/','/services/','/contact/','/about/','/resources/','/privacy/','/search/','/apps/noor-quran/','/apps/athkari/']
 paths+=['/tools/'+f.name+'/' for f in Path('site/tools').iterdir() if f.is_dir()]
 for w in widths:
  p.set_viewport_size({'width':w,'height':900})
  for path in paths:
   p.goto(host+path)
   if path.startswith('/tools/'):p.locator('#run').wait_for()
   p.evaluate('document.fonts.ready')
   if p.evaluate('document.documentElement.scrollWidth>innerWidth+1'):errors.append((w,path,'overflow'))
   if path=='/':p.screenshot(path=folder/f'home-{w}.png',full_page=True)
 p.goto(host+'/')
 p.keyboard.press('Control+k')
 p.locator('#panel input').fill('QR')
 p.locator('#panel .results a').first.click()
 p.locator('#output svg').wait_for()
 p.goto(host+'/tools/bases/')
 p.fill('#n','255');p.click('#run');assert 'FF' in p.inner_text('#output')
 p.goto(host+'/tools/play/');p.frame_locator('#preview').get_by_text('DevAhmad',exact=False).wait_for()
 p.goto(host+'/contact/');p.fill('[name=person]','Test');p.fill('[name=email]','test@example.com');p.fill('[name=brief]','Example');p.fill('[name=duration]','10 days');p.click('#request button')
 assert p.locator('#panel a').get_attribute('href').startswith('https://wa.me/')
 p.goto(host+'/blog/programming-roadmap-2026/');p.click('#save');assert p.get_attribute('#save','aria-pressed')=='true'
 p.goto(host+'/projects/');p.click('[data-filter=ai]');assert p.locator('.pr:visible').count()==1
 p.goto(host+'/apps/athkari/');p.click('[data-page=tasbih]');p.click('#tap')
 p.goto(host+'/apps/noor-quran/');p.evaluate("document.querySelector('#quranSearch').value='الكوثر';document.querySelector('#searchBtn').click()")
 p.wait_for_function("document.querySelector('#searchResults').textContent.includes('الآية')")
 q=b.new_page()
 q.goto(host+'/')
 q.evaluate('navigator.serviceWorker.ready')
 q.goto(host+'/blog/');q.context.set_offline(True);q.reload();assert q.locator('h1').count()==1
 b.close()
httpd.shutdown()
print('Failures:',errors)
assert not errors
