"""The public Orbit preview contains only sample labels and navigation."""
from html import escape
def t(a,b):
 return f'<span data-ar="{escape(a)}" data-en="{escape(b)}">{escape(a)}</span>'
paths={
'check':'M21 11a9 9 0 1 1-6-8M9 11l3 3 9-10',
'globe':'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M2 12h20M12 2q-9 10 0 20 9-10 0-20',
'bell':'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 3V2',
'bolt':'M14 2 3 14h8l-1 8 11-13h-8z',
'shield':'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
'head':'M3 14v-3a9 9 0 0 1 18 0v7q0 3-6 3M3 11h4v7H3zM21 11h-4v7h4',
'user':'M5 21v-2q0-5 7-5t7 5v2M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8',
'lock':'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
'eye':'M1 12Q12-4 23 12 12 28 1 12M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6',
'in':'M14 3h6v18h-6M2 12h13m-5-5 5 5-5 5',
'pay':'M3 6h18v13H3zM3 10h18M7 15h3M6 6l11-4 1 4',
'box':'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
'call':'M6 3H3q-1 17 17 18l1-5-5-3-3 2q-3-1-5-5l2-2-2-5z',
'watch':'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2',
'down':'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
'up':'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
'ip':'M3 3h18v7H3zM3 14h18v7H3zM7 6v1m0 10v1',
'mac':'M6 2h12v20H6zM11 18h2',
'out':'M10 3H4v18h6M9 12h13m-5-5 5 5-5 5',
'refresh':'M3 12a9 9 0 0 1 16-5l2 3m0-6v6h-6M21 12a9 9 0 0 1-16 5l-2-3m0 6v-6h6',
'x':'M6 6l12 12M6 18 18 6','arrow':'M3 12h18m-7-7 7 7-7 7',
'info':'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 7v5m0 4v1'}
def icon(k):
 return f'<svg class="oi" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true"><path d="{paths[k]}"/></svg>'
mark='''<svg class="o-mark" viewBox="0 0 124 104" aria-hidden="true"><g fill="none" stroke="var(--two)"><circle cx="61" cy="52" r="37" stroke-width="9"/><path d="M36 50Q61 24 86 50M46 60Q61 44 76 60" stroke-width="6" stroke-linecap="round"/></g><circle cx="61" cy="68" r="5.6" fill="var(--one)"/><g transform="rotate(-29 61 52)" fill="none"><path d="M22 37C-18 43-7 74 61 73S145 41 101 37" stroke="white" stroke-width="8"/><path d="M22 37C-18 43-7 74 61 73S145 41 101 37" stroke="var(--one)" stroke-width="5.5"/></g><circle cx="110" cy="17" r="5" fill="var(--two)"/></svg>'''
def btn(k,txt,ic,cl='o-primary'):
 return f'<button type="button" class="{cl}" data-hdo="{k}">{txt}{icon(ic)}</button>'
from networks import symbol
def screen(page,d,art,live=None):
 i=d["num"]
 login=page in ['login','flogin']
 transit=page in ['success','logout']
 public=live is None
 title={'success':('تم تسجيل الدخول بنجاح','Signed in'),'logout':('تم قطع الاتصال','Signed out'),'status':('حالة الاتصال','Connection status'),'error':('تعذّر تسجيل الدخول','Sign-in failed')}.get(page)
 alert='<span class="o-notice">'+t('أهلًا وسهلًا بكم  ·  '+d['slogan'],'Welcome  ·  '+d['tag'])+'</span>' if login else '<b data-oname>مدار</b> – '+t(*title)
 signal={'success':('جاري تحويلك إلى صفحة الحالة…','Opening your status…'),'logout':('جاري إعادتك لصفحة الدخول…','Returning to sign-in…'),'status':('متصل بالشبكة','Connected'),'error':('راجع بيانات البطاقة','Check your voucher')}.get(page,('بوابة تسجيل الدخول','Network sign-in'))
 bar='<div class="o-alert">'+icon('bell' if login else 'out' if page=='logout' else 'check' if transit else 'globe')+alert+'</div><div class="o-band"><span><i></i>'+t(*signal)+'</span><b dir="ltr">'+icon('globe')+'<span data-olat>ORBIT NETWORK</span></b></div>'
 brand='<div class="o-brand">'+bar+'''<div class="o-hero"><svg viewBox="0 0 370 148" preserveAspectRatio="none" aria-hidden="true" class="o-deco"><path fill="var(--one)" d="M0 45Q55 57 0 112M370 8Q338 33 370 61"/><path d="M-10 102Q83 93 110 0M309 28L339-6" stroke="var(--one)" fill="none"/><circle cx="309" cy="28" r="3.4" fill="var(--one)"/><path d="M386 46l-60 63" fill="none" stroke="#1a2440" stroke-width="39" stroke-linecap="round" opacity=".055"/><path d="M371 91l-36 41M18 0L0 17" stroke="#18213b" stroke-opacity=".2"/></svg><div class="o-identity"><div class="o-emblem">'''+mark+'</div><div class="o-word"><strong data-olat dir="ltr">ORBIT</strong><b data-h="name" data-oname>مدار</b><small>'+t('لخدمات الإنترنت والاتصالات','Internet & telecom')+'</small></div></div></div></div>'
 date='<div class="o-date"></div>'
 if i>1:
  brand=brand[:brand.index('<svg viewBox="0 0 370')]+art+brand[brand.index('<div class="o-identity"'):]

 main=''
 if login:
  benefits=''.join('<span>'+icon(k)+t(a,b)+'</span>' for k,a,b in [('bolt','سرعة فائقة','Fast access'),('shield','حماية الحساب','Protection'),('head','دعم متواصل','Support')])
  main='<div class="o-benefits">'+benefits+'</div><div class="o-hello">'+t(d['greet'],'Welcome to')+' <b data-oname>مدار</b></div>'+date
  if public:
   main+='<div class="o-form"><div class="o-field">'+icon('user')+t('أدخل رقم البطاقة','Enter card number')+'</div><div class="o-field" data-pass>'+icon('lock')+t('أدخل كلمة المرور','Enter password')+icon('eye')+'</div><div class="o-options"><button type="button" data-remember aria-pressed="false"><i></i>'+t('تذكر بياناتي','Remember me')+'</button><small>'+icon('shield')+t('معاينة تجريبية','Preview only')+'</small></div>'+btn('success',t('تسجيل الدخول بالشبكة','Sign in to network'),'in')+'</div>'
  else:main+=live['form']
  main+=btn('pay',t('شراء البطاقات عبر Jawwal Pay','Buy cards via Jawwal Pay'),'pay','o-green') if public else '<a hidden class="o-green" data-pay>'+t('شراء البطاقات عبر Jawwal Pay','Buy cards via Jawwal Pay')+icon('pay')+'</a>'
  main+='<div class="o-links">'
  for k,a,b,x,y,ic in [('plans','باقات الإنترنت','Data plans','الأسعار والسرعات','Prices & speeds','box'),('help','خدمة العملاء','Support','تواصل ودعم فني','Contact us','call')]:
   main+=f'<button type="button" data-hdo="{k}"><i>{icon(ic)}</i><span><b>{t(a,b)}</b><small>{t(x,y)}</small></span></button>'
  main+='</div>'
 elif page=='status':
  vals=['••• 231','7 h 46 m','14 m','28 MB','3 MB','192.0.2.8','02:00:00:00:00:01'] if public else live['stats']
  main+=date+'<div class="o-stats">'
  for n,(a,b,k) in enumerate([('المستخدم المتصل','Account','user'),('الوقت المتبقي','Time left','watch'),('مدة الاتصال','Duration','watch'),('التحميل','Download','down'),('الرفع','Upload','up'),('عنوان IP','IP address','ip'),('عنوان MAC','MAC address','mac')]):
   main+='<div><span>'+icon(k)+t(a,b)+'</span><bdi dir="ltr">'+vals[n]+'</bdi></div>'
  main+='</div><div class="o-tip o-dark"><i>'+icon('bolt')+'</i><div><b>'+t('نصيحة لتجربة أسرع','Speed tip')+'</b><small>'+t('جرّب شبكة 5GHz إذا كنت قريبًا من نقطة الوصول وكان جهازك يدعمها.','Try 5 GHz if supported and close to an access point.')+'</small></div></div>'
  main+=btn('logout',t('تسجيل الخروج من الشبكة','Sign out'),'out')+btn('login',t('تسجيل بكرت آخر','Switch card'),'refresh','o-secondary') if public else live['out']
 elif transit:
  ok=page=='success'
  temp=t('أهلًا بك في','Welcome to')+' <b data-oname>مدار</b>!' if ok else t('تم تسجيل خروجك بنجاح!','Signed out successfully!')
  copy=t('نتمنى لك تجربة تصفح ممتعة ومستقرة.','Enjoy your connection.') if ok else t('شكرًا لاستخدامك شبكتنا. نلقاك قريبًا.','Thank you for using our network.')
  main='<div class="o-transition"><strong>'+temp+'</strong><small>'+copy+'</small></div><div class="o-progress"><span>'+ (t('التحويل التلقائي لصفحة الحالة','Opening connection status') if ok else t('العودة التلقائية لصفحة الدخول','Returning to sign-in'))+'</span><b><span data-count>3</span> '+t('ث','s')+'</b><div><i></i></div></div>'
  label=t('اضغط هنا إذا لم يتم تحويلك تلقائيًا','Continue to status') if ok else t('العودة لتسجيل الدخول الآن','Return to sign-in')
  main+=btn('status' if ok else 'login',label,'arrow' if ok else 'in') if public else '<a class="o-primary" data-redirect href="'+live['target']+'">'+label+icon('arrow' if ok else 'in')+'</a>'
  main+='<div class="o-tip"><i>'+icon('bolt' if ok else 'mac')+'</i><div><b>'+(t('تلميح لتوفير الرصيد','Data saving tip') if ok else t('قبل المغادرة','Before you leave'))+'</b><small>'+(t('أوقف التحديثات التلقائية مؤقتًا عند استخدام باقة محدودة.','Pause automatic updates on limited plans.') if ok else t('احتفظ ببطاقتك إذا كان فيها رصيد متبقٍ.','Keep your voucher if it has a balance.'))+'</small></div></div>'
 else:
  main+='<div class="o-transition"><strong>'+t('تعذّر تسجيل الدخول','Sign-in failed')+'</strong><small>'+t('تحقّق من رقم البطاقة وكلمة المرور ثم حاول مجددًا.','Check your card and password and try again.')+'</small></div>'
  main+=btn('login',t('العودة للدخول','Back to sign-in'),'in') if public else live['retry']
 about='<div class="o-about"><div class="o-emblem">'+mark+'</div><span>'+t(d['slogan']+'، وفريق دعم يساعدك في اختيار الباقة المناسبة.',d['tag']+'. Ask our team to help you choose a plan.')+'</span></div>' if login else ''
 foot='<div class="o-foot">'+about+'<div class="o-frow"><span data-olat>ORBIT NETWORK</span><button type="button" data-hdo="shops">'+t('نقاط البيع','Outlets')+'</button><button type="button" data-hdo="help">'+t('خدمة العملاء','Support')+'</button><button type="button" data-lang>EN</button></div><div class="o-credit">تصميم وتطوير أحمد الأسطل | '+('DevAhmad' if public else '<a href="https://devahmad-blog.pages.dev/" rel="noreferrer">DevAhmad</a>')+'</div></div>'
 sheet='<div class="o-overlay" hidden><div role="dialog" aria-modal="true" class="o-sheet"><div class="o-knob"></div><div class="o-shead">'+icon('box')+icon('call')+icon('pay')+'<strong></strong><button type="button" aria-label="إغلاق / Close">'+icon('x')+'</button></div><div class="o-rows"></div></div></div>'
 html='<div class="pt orb o-'+page+'" style="--one:#e85b09;--two:#0c2040"><div class="o-scroll">'+brand+'<div class="o-main">'+main+'</div>'+foot+'</div>'+sheet+'</div>'


 skin='pt orb h'+str(i)+(' night' if d['d'] else '')
 html=html.replace('pt orb o-',skin+' o-').replace('#ed600e',d['a']).replace('#e85b09',d['a']).replace('#0c2040',d['b'])
 return html.replace(mark,mark if i==1 else symbol(i)).replace('مدار',d['ar']).replace('ORBIT NETWORK',d['latin']+' NET').replace('ORBIT',d['latin'])
