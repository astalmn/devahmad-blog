"""Public showroom views. The router package builder lives outside this project."""
from pathlib import Path
import json
from html import escape as E
raw="""Orbit|مدار|ff742d|193565|0|مسارات دائرية وشريط خدمات|Orbital paths and a shortcut strip|orange
Midnight|منتصف الليل|438dff|93d9ff|1|سماء ليلية ولوحة مضيئة|Starfield and glowing panel|blue
Emerald|زمرد|098461|c7ed92|0|أوراق متقابلة وقائمة هادئة|Botanical frame and quiet menu|green
Royal|ملكي|e2b95e|f9edc5|1|ختم ذهبي وإطار بزوايا مزخرفة|Gold seal and corner details|gold
Aurora|شفق|9660f8|45e8ed|1|تدرّج لوني وبطاقة زجاجية|Aurora gradient and glass card|purple
Minimal|بسيط|242d3f|6287e6|0|طباعة واضحة وفواصل دقيقة|Strong type and fine dividers|neutral
Cyber|نبض رقمي|8aff63|13ca98|1|شبكة رقمية وزوايا مقصوصة|Digital grid and cut corners|green
Sunset|غروب|dc452e|ffb726|0|شمس مخططة وبطاقة صاعدة|Striped sun and floating form|orange
Palestine|فلسطين|b12034|00664c|0|تطريز هندسي وزيتوني|Cross-stitch and olive accents|red
Ocean|المحيط|006dd5|0ecbb9|0|أمواج متداخلة وأزرار مستديرة|Layered waves and pill buttons|blue
Metro|محطّة|f4d241|1e2637|0|تذكرة عبور وخطوط محطّات|Transit ticket and station map|gold
Dune|كثبان|aa4e28|e9b974|0|رمال دافئة وقوس صحراوي|Desert arch and rolling dunes|orange
Pixel|بكسل|fe79bc|8a90ff|1|مربعات مضيئة ولوحة ألعاب|Retro pixel grid and game panel|pink
Atlas|أطلس|006153|8cdbbf|0|خطوط ارتفاع وشعار جانبي|Topographic lines and side logo|green
Pulse|موجة صوت|ff4563|fdb6aa|1|موجات متحرّكة بصريًا ومفاتيح عريضة|Waveform and broad keys|red
Iris|سوسن|7140c5|fac8ee|0|بتلات مرسومة ونوافذ ناعمة|Floral composition and soft panels|purple
Carbon|كربون|e1e4ea|91a0b6|1|خطوط مائلة ومفاتيح معدنية|Carbon weave and metallic keys|neutral
Lagoon|خليج|29ddd1|2c93ff|1|فقاعات بحرية وجزر عائمة|Marine bubbles and floating tiles|blue
Rose|ورد|b43168|fbc3d2|0|بريد وردي وختم دائري|Envelope folds and round stamp|pink
Solar|شمس|ffbe36|ff732e|1|أشعة شعاعية وقائمة رأسية|Radiating light and vertical menu|gold"""
themes=[]
for i,line in enumerate(raw.splitlines(),1):
 name,ar,a,b,d,desc,eng,color=line.split('|')
 themes.append(dict(name=name,ar=ar,a='#'+a,b='#'+b,d=int(d),desc=desc,eng=eng,color=color,slug=name.lower(),num=i,id='HS-%03d'%i))
def art(i):
 e=lambda x,y,r,more='':f'<circle cx="{x}" cy="{y}" r="{r}" {more}/>'
 path=lambda d:f'<path d="{d}"/>'
 if i==1:v=''.join(f'<ellipse cx="210" cy="96" rx="{x}" ry="{x*.32}" transform="rotate(-19 210 96)"/>' for x in [155,184,213])+e(54,100,6,'fill="currentColor"')+e(354,16,4)
 if i==2:v=''.join(e(j*73%420,j*j*27%189,1+j%3,'fill="currentColor"') for j in range(36))+'<path fill="currentColor" d="M90 20a37 37 0 1 0 31 58A40 40 0 0 1 90 20Z"/>'
 if i==3:v=''.join(f'<g transform="translate({x},190) scale({s} 1)">'+''.join(f'<path transform="rotate({k})" d="M0 0Q-33-55 0-140Q38-63 0 0L0-115" />' for k in [6,33,61,85])+'</g>' for x,s in [(0,1),(420,-1)])
 if i==4:v=''.join(f'<g transform="translate({x} {y}) scale({a} {b})">'+path('M12 92V12H106M21 68V22H80M7 30L30 7 53 30 30 53Z M30 20L40 30 30 40 20 30Z')+'</g>' for x,y,a,b in [(0,0,1,1),(420,0,-1,1),(0,190,1,-1),(420,190,-1,-1)])
 if i==5:v=''.join(path(f'M-10 {k*5}Q120 250 210 {100-k*2}T440 {k*8}') for k in range(15))
 if i==6:v=path('M24 167H396M24 159V175M396 159V175M23 26h50m-25-9v18M374 26h24')
 if i==7:v=''.join(path(f'M0 {40+j*20}H{40+j*10}l25 -25h38M420 {160-j*19}h-60l-22 -22h-24')+e(103+j*10,15+j*20,4) for j in range(5))
 if i==8:v=''.join(f'<path d="M{210-w} {y}h{2*w}" stroke-width="8"/>' for y,w in enumerate_widths())+path('M0 156H420M0 169H420M0 184H420')
 if i==9:v=''.join(f'<g transform="translate({x} {y})">'+path('M0-17 5-9 13-13 10-5 18 0 10 5 13 13 5 10 0 17-5 10-13 13-10 5-18 0-10-5-13-13-5-9Z M0-6 6 0 0 6-6 0Z')+'</g>' for x in range(10,450,40) for y in [22,171])
 if i==10:v=''.join(path(f'M-10 {y} q55 -45 110 0t110 0t110 0t110 0') for y in range(112,222,9))
 if i==11:v=path('M0 50H83L146 113H300L345 68H420 M0 78H76L137 139H316L358 97H420')+''.join(e(x,y,7,'fill="var(--paper)" stroke-width="4"') for x,y in [(34,50),(112,79),(285,113),(345,68),(61,78),(354,101)])
 if i==12:v=path('M0 132 Q85 40 246 137T445 127M0 173 Q90 192 250 95T430 102 M0 152 Q190 230 420 137')+e(76,45,23,'fill="currentColor"')
 if i==13:v=''.join(f'<rect x="{x}" y="{y}" width="12" height="12" fill="currentColor"/>' for x in range(2,420,16) for y in range(2,190,16) if (x*7+y*3)%17<4)
 if i==14:v=''.join(f'<ellipse cx="385" cy="70" rx="{20+k*9}" ry="{12+k*8}" transform="rotate(-40 385 70)"/>' for k in range(20))
 if i==15:v=''.join(f'<path stroke-width="5" stroke-linecap="round" d="M{x} {95-h}v{h*2}"/>' for x,h in [(j*11,5+(j*7%17)**1.48) for j in range(39)])
 if i==16:v=''.join(f'<ellipse cx="75" cy="88" rx="31" ry="76" transform="rotate({j*20} 75 88)"/>' for j in range(9))
 if i==17:v=''.join(f'<path stroke-width="9" d="M{x} 0l-95 190"/>' for x in range(0,550,25))
 if i==18:v=''.join(e(j*149%430, j*67%190,10+j*21%47) for j in range(12))
 if i==19:v=path('M-20 5L210 138 440 5 M0 192 155 108M420 192 265 108M0 25 210 150 420 25')+e(210,130,24,'fill="var(--paper)"')
 if i==20:v=''.join(f'<path d="M210 7V-125" transform="rotate({k} 210 95)" stroke-width="{2+k%3}"/>' for k in range(0,360,8))
 return '<svg aria-hidden="true" class="h-art" viewBox="0 0 420 190" preserveAspectRatio="xMidYMid slice" stroke="currentColor" stroke-width="2" fill="none">'+v+'</svg>'

from networks import brand
import orbit
for d in themes:brand(d)
def icon(k):return orbit.icon('globe' if k=='wifi' else k)
def showroom(out):
 rows=[]
 for d in themes:
  views={key:orbit.screen(key,d,art(d['num'])) for key in ('login','status','success','logout','error')}
  rows.append(dict(d,html=views.pop('login'),views=views))
 (out/'data/hotspots.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
def enumerate_widths():
 return [(y,round((100**2-(y-108)**2)**.5)) for y in range(12,156,12)]
