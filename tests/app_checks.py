from playwright.sync_api import sync_playwright
from pathlib import Path
import io, wave, os
bio=io.BytesIO()
with wave.open(bio,'wb') as f:
 f.setnchannels(1);f.setsampwidth(2);f.setframerate(8000);f.writeframes(bytes(4000))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':360,'height':760},has_touch=True)
 p.set_default_timeout(3700)
 errors=[];media=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',str(e)[:130])))
 p.on('dialog',lambda d:d.accept())
 def audio(route):
  media.append(route.request.url);route.fulfill(body=bio.getvalue(),content_type='audio/wav')
 p.route('https://everyayah.com/**',audio)
 def load(f):p.goto(Path('site/apps/'+f.lower()+'/index.html').resolve().as_uri());p.evaluate("document.fonts.ready")
 def do(v):p.locator('[data-do="'+v+'"]:visible').first.click()
 def check():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.locator('body').inner_text()[:50]
 def size(w):p.set_viewport_size({'width':w,'height':800})
 def closed():p.locator('dialog').wait_for(state='hidden')
 load('Noor-Quran')
 p.evaluate("""()=>{for(const [k,v] of Object.entries({'last-read':{surah:2,ayah:255},'bookmarks':[{key:'1:2',surah:1,ayah:2,note:'تجربة'}],wird:{day:new Date().toDateString(),items:['1:1']},'wird-next':[1,2],settings:{theme:'dark',fontSize:28,lineHeight:2.15}}))localStorage.setItem('noor-'+k,JSON.stringify(v))}""")
 p.reload()
 assert p.evaluate("daily.size===1&&s===2&&a===255&&root.dataset.theme==='dark'&&all.length===6236")
 do('go:reader');check();assert p.locator('#v255.here').count()
 do('go:home');assert p.locator('#homeSurahs button').count()==6;do('resume');do('read:2');assert p.evaluate("daily.size===2")
 do('tafsir:2');assert len(p.inner_text('#inside'))>40;do('close')
 do('go:saved');assert 'تجربة' in p.inner_text('main')
 do('note:1:2');p.fill('#note','<test>');do('write:1:2');p.reload();do('go:saved');assert '<test>' in p.inner_text('main')
 do('open:1:2');do('quiet');do('select:3');do('quietRead:3');do('quiet')
 do('details:3');do('hide:3');p.locator('#v3').click();assert p.locator('.masked').count()==0
 do('go:search');p.fill('#quranSearch','الكوثر');do('find');assert 'الْكَوْثَر' in p.inner_text('#results') or 'كَوْثَر' in p.inner_text('#results')
 do('go:index');do('tab:juz');assert p.locator('#surahs button').count()==30;do('tab:page');assert p.locator('#surahs button').count()==604
 p.fill('#surahFilter','٦٠٤');p.click('#surahs button');assert p.evaluate("V(s,a).page===604")
 do('go:home');do('open:1:1');do('practice');p.fill('#from','1');p.fill('#to','2');do('train');do('reveal');assert p.is_visible('#answer');do('flashNext');assert not p.is_visible('#answer');do('flashNext')
 do('practice');p.fill('#from','1');p.fill('#to','2');p.select_option('#times','2');do('loop');p.wait_for_function("play===null")
 print('Stream sequence',media)
 assert [i[-10:] for i in media]==['001001.mp3','001002.mp3']*2
 do('audioSetup');p.select_option('#voicePick','local');p.set_input_files('#audioFiles',{'name':'001001.wav','mimeType':'audio/wav','buffer':bio.getvalue()});do('startAudio');p.wait_for_function("play===null");assert p.evaluate("files.size===1")
 print('reader, local audio and simulated remote, repetition, study, progress, search, legacy marks OK')
 for width in [320,390,1024]:
  size(width)
  for k in ['home','reader','saved','index','search']:
   do('go:'+k);check()
  do('settings');do('mode:warm');do('close')
 load('Athkari')
 p.evaluate("""()=>{for(const [k,v] of Object.entries({'fav':[1,7],progress:{[day()+':1']:47},'option-customTasbih':'عداد','tasbih':{'عداد':9},font:27,dark:true}))localStorage.setItem('athkari_'+k,JSON.stringify(v))}""")
 p.reload();assert p.evaluate("count(byID(1))===47&&count(byID(10))===0&&list.length===25&&pref.fontSize===27")
 do('theme');assert not p.evaluate("document.body.classList.contains('dark')");do('go:tasbih');do('add');assert p.inner_text('#tasbihCount')=='10';do('minus');do('customize');p.fill('#custom','اختبار');p.select_option('#target','مخصص');p.fill('#specific','2');do('saveTas');do('add');do('add');assert p.is_disabled('#tap')
 do('go:stats');assert p.locator('#week>div').count()==7;do('go:favorites');assert p.locator('#list article').count()==2
 do('one:1');do('tapOne');assert p.evaluate("count(byID(1))===48")
 do('undo');do('leave');do('go:home');do('plan');p.evaluate("document.querySelectorAll('.plan').forEach(x=>x.checked=x.value==='12')");do('applyPlan');do('continue');do('tapOne');do('following');p.reload();assert p.evaluate("done(byID(12))&&plan.length===1&&count(byID(1))===47")
 do('go:library');p.fill('#search','المسجد');assert p.locator('#list article').count()==2
 do('settings');do('remind')
 with p.expect_download() as dl:do('calendar')
 assert 'RRULE:FREQ=DAILY' in Path(dl.value.path()).read_text()
 for width in [320,390,1024]:
  size(width)
  for k in ['home','library','tasbih','favorites','stats']:
   do('go:'+k);check()
  do('go:home');do('cat:المساء');do('series');check();do('following');check();do('leave')
 assert not errors,errors
 print('athkari legacy, session, goals, download, 320/390/1024px OK')
 b.close()
