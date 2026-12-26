from html import escape
records="""النور|AL NOOR|أهلًا بك في|إنترنت فائق السرعة واتصال ثابت|High-speed internet and a steady connection
العمدة|AL OMDA|حيّاك الله في|تصفّح بثبات من الصبح للمسا|Stay connected from sunrise to sunset
W7W7|W7W7|نوّرت|سرعة للعب والبث ومشاركة اللحظات|Play, stream and share
الهدى|AL HUDA|أهلًا وسهلًا بك في|اتصال موثوق يجمع العائلة|A reliable link for the whole family
حمد|HAMAD|يا هلا فيك في|سرعة للدراسة والعمل من البيت|For study and work from home
devx|devx|مرحبًا بك في|من أول سطر كود لآخر اجتماع|From the first line of code to the final call
غزة تجوال|GAZA ROAM|أهلًا بأهل غزة في|خليك قريب وين ما كنت|Stay close wherever you go
الأفق|HORIZON|مساء الخير من|تابع ما تحب من غير تقطيع|Smooth streaming for your favorite shows
فلسطين|PALESTINE|يا مية أهلًا في|من الحارة للعالم، خيط بيوصلنا|A thread from our neighborhood to the world
الموج|MAWJ|مرحبًا بك على|موجة من السرعة لكل أجهزتك|A wave of speed for all your devices
المحطة|STATION|وصلت إلى|محطتك لاتصال سريع وسهل|Your stop for easy access
الواحة|WAHA|حللت أهلًا في|استراحة هادئة واتصال مستقر|A quiet break with a stable connection
بكسل|PIXEL|جاهز للعب مع|سرعة للعب الجماعي والبث المباشر|For multiplayer games and live streams
القمّة|QIMMA|أهلًا بك في|خطوة أقرب لأهدافك كل يوم|One step closer to your goals
نبض|NABD|سعداء بوجودك في|مكالمات أوضح وصوت أقرب|Clearer calls, closer voices
الياسمين|JASMINE|نوّرتنا في|اتصال يجمعك باللي بتحبهم|Connect with the people you love
البرق|BARQ|مرحبًا بك في|إنترنت سريع لإنجاز مهامك|Get your work done faster
الساحل|SAHEL|يا هلا في|تصفّح سلس من أول النهار|Smooth browsing from the start of the day
الودّ|WUDD|أهلًا بأحبابنا في|رسالة أو مكالمة تقرّب المسافات|A message or call brings you closer
الشمس|SHAMS|أشرقت بوجودك|طاقة ليومك وسرعة لأعمالك|Power your day and your work""".splitlines()
# Compact vector marks, drawn on a 64-unit grid.
glyphs=['',
'M9 51h46M14 49V25l9 6 9-18 9 18 9-6v24M26 49V38h12v11M32 13V6',
'M5 14l10 36 9-24 9 24 10-36M37 14h22L44 50',
'M32 4l8 17 18 3-13 14 4 18-17-9-17 9 4-18L6 24l18-3zM24 31l6 6 11-13',
'M6 46V18h10v11h13V18h9v28h-9V35H16v11zM45 18v28l12-14z',
'M19 17 5 32l14 15M45 17l14 15-14 15M38 10 26 54',
'M32 59Q10 36 12 24a20 20 0 1 1 40 0Q54 36 32 59M21 24q11-11 22 0M26 30q6-6 12 0M32 35v1',
'M7 42h50M12 49h40M15 36a17 17 0 0 1 34 0M32 7v5M7 20l5 3M57 20l-5 3',
'M32 4 43 15h7v7l10 10-10 10v7h-7L32 60 21 49h-7v-7L4 32l10-10v-7h7zM32 18l14 14-14 14-14-14z',
'M6 20Q19 9 32 20t26 0M6 32Q19 21 32 32t26 0M6 44Q19 33 32 44t26 0',
'M10 18h18l16 28h12M11 46h15l15-28h14M11 12v12M55 12v12M11 40v12M55 40v12',
'M31 55Q32 31 25 23M25 23Q14 12 7 30M25 23Q8 21 12 43M25 23Q19 5 37 9M25 23Q40 8 51 23M25 23Q46 20 46 38M9 55q22-9 46 0',
'M13 14h8v8h22v-8h8v8h-8v6h8v8h7v11h-7v-6H13v6H6V36h7v-8h8v-6h-8zM24 33v1M40 33v1',
'M5 49l20-35 12 20 9-14 14 29zM16 31l9 4 7-9',
'M5 34h13l8-21 10 38 8-17h14',
'M32 31C2 10 44-8 32 31 55-1 74 36 33 32 64 54 23 73 32 33 9 64-10 23 32 31M32 38v18',
'M37 4 10 37h20l-4 23 28-35H33z',
'M32 6Q13 28 13 39a19 19 0 1 0 38 0Q51 28 32 6M22 40q1 8 10 9',
'M7 14h50v36H7zM7 15l25 20 25-20M8 49l17-18M56 49 39 31',
'M32 18a14 14 0 1 1 0 28 14 14 0 1 1 0-28M32 4v6m0 44v6M4 32h6m44 0h6M12 12l5 5m30 30 5 5M12 52l5-5m30-30 5-5']
def brand(d):
 i=d['num']-1
 ar,latin,greet,phrase,english=records[i].split('|')
 d.update(ar='شبكة '+ar,latin=latin,greet=greet,slogan=phrase,tag=english)
 if i==0:d.update(a='#ed600e',b='#0b1e3c')
 if i==7:d.update(greet='نتشرّف بوجودك في')
 if i==12:d.update(greet='أهلًا باللاعبين في')
 return d
def symbol(i):
 return f'<svg class="o-mark" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="{glyphs[i-1]}"/></svg>'

