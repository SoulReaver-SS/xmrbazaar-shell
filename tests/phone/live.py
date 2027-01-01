"""The released app on the real site, without logging in. Parts: people, tabs, forum, snow, hide, change, pages, scenes, new, weather, dev, follow, picture, icons, added, chat, safe."""
from phone import *

if part('people'):
    @step('profile')
    def _():
        view('/user/SoulReaver/',16); shot('profile')
        say('channel seen by the page:',page('typeof window.bazaarShell'),texts('^Follow|^Hide|Nothing yet|private note'))
    @step('follow, hide, note')
    def _():
        tap('^Follow$',2); say(texts('^Follow')); tap('Nothing yet|Your private note',1); sh("input text 'Paid%slate'"); time.sleep(1); shot('note_edit'); say(texts())
        tap('Careful'); tap('^Save$',wait=2); shot('note_saved'); say(texts('Paid|Nothing'))
        say('note readable by the page:',page('document.documentElement.outerHTML.includes("Paid late")||JSON.stringify({...localStorage}).includes("Paid late")'))
        tap('^Hide$',wait=2); shot('hide_ask'); tap('^Hide$',wait=2); shot('hidden'); say(texts('hiding|Hidden|Show again')); tap('^Hidden, change$',wait=2); tap('^Stop hiding$',wait=2); say('after:',texts('hiding|^Hid'),pref('hidden'))
    @step('label an AI account')
    def _():
        tap('Paid late',1); time.sleep(1); tap('^Paid late$',1); sh('input keyevent KEYCODE_MOVE_END'); sh('input keyevent '+' '.join(['67']*12)); time.sleep(1); tap('^AI account$'); shot('note_ai'); say(texts('note|Good|Careful|Avoid|AI')); tap('^Save$',wait=2); shot('note_ai_saved'); say('label alone:',texts('AI account|Paid'))
    @step('names')
    def _():
        view('/forum/topic/29/',12); say('mention links:',page('[...document.querySelectorAll(".bazaar-shell-mention")].length'),'marks',page('document.querySelectorAll("[aria-label^=\'Your note on\']").length'))
        page('document.querySelector(".bazaar-shell-mention")?.scrollIntoView({block:"center"})'); time.sleep(1); shot('names')
    @step('hold a name')
    def _():
        p=at('[...document.querySelectorAll("a[href*=\'/user/\']")].find(a=>a.offsetHeight&&a.textContent.trim())'); sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(2); shot('held'); say(texts()); sh('input keyevent 4')
    @step('listing')
    def _():
        view('/search/',12); press('[...document.querySelectorAll(".listings-product-img a[href*=\'/listing/\'] img")].find(a=>a.offsetHeight>60)',9); say(page('location.pathname.slice(0,9)'))
        page('[...document.querySelectorAll("a[href*=\'/user/\']")].find(a=>a.offsetHeight&&a.closest(".main"))?.scrollIntoView({block:"center"})'); time.sleep(1); shot('listing'); say(texts('^Follow|^Hide|Your private'))
if part('tabs'):
    @step('home')
    def _(): view('/',16); shot('home'); say(sh('dumpsys meminfo app.bazaarshell | grep -E "TOTAL PSS"').strip())
    def trip(tag):
        view('/search/',12); page('window.__mark=1;scrollTo(0,900)'); time.sleep(1.5); y=page('scrollY')
        press('[...document.querySelectorAll(".listings-product a[href*=\'/listing/\']")].filter(a=>a.offsetHeight&&a.getBoundingClientRect().top>300)[0]',9)
        y=[page('location.pathname').split('/')[1],y,len(pages())]
        t=time.time(); sh('input keyevent 4'); ms=None
        while time.time()-t<15:
            try: r=page('[location.pathname,document.readyState,!!window.__mark,Math.round(scrollY),document.querySelectorAll(".listings-product").length]')
            except Exception as e: r=[repr(e)[:80]]
            if r[0]=='/search/' and r[1]=='complete' and r[4]: ms=round((time.time()-t)*1000); break
        say(tag,'went to',y,'back after ms',ms,r); shot('back_'+tag)
    @step('instant back')
    def _(): trip('kept'); trip('kept2')
    @step('deep trail')
    def _():
        for u in ('forum/','forum/topic/29/','user/SoulReaver/'):
            page(f"(()=>{{const a=document.createElement('a');a.href='/{u}';a.id='zz';a.textContent='go there';a.style.cssText='position:fixed;left:20px;top:200px;z-index:99999;background:#fff;padding:30px';document.body.append(a)}})()"); time.sleep(.7)
            press("document.getElementById('zz')",8); say(page('location.pathname'),'pages in memory',len(pages()))
        for _ in range(4): sh('input keyevent 4'); time.sleep(6); say('back to',page('location.pathname'),len(pages()))
        say(sh('dumpsys meminfo app.bazaarshell | grep -E "TOTAL PSS"').strip())
    @step('pull to refresh')
    def _():
        view('/',12); page('window.__mark=1'); sh('input swipe 540 700 540 1700 500'); time.sleep(.4); shot('pulling'); time.sleep(8); say('page is new:',page('!window.__mark'))
        page('window.__mark=1;scrollTo(0,1200)'); time.sleep(1); sh('input swipe 540 900 540 1300 400'); time.sleep(3); say('not from further down:',page('!!window.__mark'))
    @step('trollbox')
    def _():
        view('/',12); sh('input tap 1020 183'); time.sleep(2); say(texts()); tap('^Trollbox$',wait=5); shot('trollbox_full'); say(page('document.documentElement.className'))
        sh('input keyevent 4'); time.sleep(2); shot('trollbox_small'); say('still here:',page('location.pathname'),page('document.documentElement.className'))
    @step('instant back off')
    def _(): settings('browsing'); tap('^Instant back$',10); sh('input keyevent 4'); time.sleep(1); trip('loaded')
if part('forum'):
    works=lambda: re.findall(r'isForeground=\w+[^\n]*|SystemForegroundService',sh('dumpsys activity services app.bazaarshell'))[:3]
    @step('download')
    def _():
        view('/forum/',14); go('ForumSearchActivity'); time.sleep(2); calm(); tap('^Download$',wait=12); shot('running'); say(texts()); sh('input keyevent 4'); time.sleep(3); shot('left'); say('still running:',works())
        sh('cmd statusbar expand-notifications'); time.sleep(12); shot('shade'); say(texts('forum|topic|Stop|of ')); sh('cmd statusbar collapse')
    @step('search while it runs')
    def _():
        go('ForumSearchActivity'); time.sleep(3); p=find('Search the forum'); say(p); sh(f'input tap {p[0]} {p[1]}') if p else None; sh("input text 'monero'"); time.sleep(3); sh('input keyevent 111'); time.sleep(1); shot('results'); r=texts(); say(r[:12])
        t=[(t,b) for t,d,b,c in nodes() if t and b[1]>520][0]; sh(f'input tap 500 {t[1][1]+20}'); time.sleep(9); shot('opened'); say(page('location.pathname')); sh('input keyevent 4'); time.sleep(3); shot('results_again'); say('same results:',texts()[:4]==r[:4],texts()[:4])
    @step('go on after Android closed the app')
    def _():
        sh('input keyevent 3'); time.sleep(2); say(works()); sh('kill $(pidof app.bazaarshell)'); time.sleep(45); say('after a kill:',works()); go('ForumSearchActivity'); time.sleep(5); shot('after_kill'); say(texts()[:5]); time.sleep(100); shot('later'); say(texts()[:3])
if part('search'): # the forum search itself, and a copy of the forum from before it could rank
    DB='/data/data/app.bazaarshell/databases/forum.db'
    def ask(words,wait=2.5):
        p=find('Search the forum|EditText') or next(((b[0]+b[2])//2,(b[1]+b[3])//2) for t,d,b,c in nodes() if c.endswith('EditText'))
        sh(f'input tap {p[0]} {p[1]}'); time.sleep(.5); sh('input keyevent 123'); sh('input keyevent '+' '.join(['67']*40)); sh("input text '"+words.replace(' ','%s')+"'"); time.sleep(wait); sh('input keyevent 111'); time.sleep(.7)
        say(words,'->',[t for t in texts() if t!=words][:9])
    @step('get part of the forum')
    def _():
        put(S('theme','amber')); go('ForumSearchActivity'); time.sleep(2); calm(); tap('^Download$',wait=75); say(texts()[:4]); tap('of |reading|topics',0,1.5); tap('^Stop$',0,3); shot('stopped'); fresh()
        say(sh(f'ls -la {DB}*').split('\n')); say('tables',sh(f"sqlite3 {DB} 'PRAGMA user_version; SELECT name FROM sqlite_master; SELECT count(*) FROM posts;'").split())
    @step('make it a copy from an older version')
    def _():
        say(sh(f"sqlite3 {DB} 'DROP TABLE words; PRAGMA user_version=1; PRAGMA user_version;'")); go('ForumSearchActivity'); time.sleep(6); tap('of |reading|topics',0,1.5); tap('^Stop$',0,2); ask('monero'); shot('older'); fresh()
        say('after',sh(f"sqlite3 {DB} 'PRAGMA user_version; SELECT count(*) FROM words; SELECT count(*) FROM posts;'").split())
    @step('ask it things')
    def _():
        go('ForumSearchActivity'); time.sleep(4); tap('of |reading|topics',0,1.5); tap('^Stop$',0,2)
        for q in ('escrow','escorw','"xmr bazaar"','monero -escrow','by:SoulReaver','by:SoulReaver scam','trollbox spam'): ask(q); shot('ask_'+re.sub(r'\W','_',q))
        tap('^Newest$',0,2); say('newest first',texts()[:9]); shot('newest'); say(pref('forum_newest')); tap('^Best match$',0,2); say(pref('forum_newest'))
        t=next((b for t,d,b,c in nodes() if t and b[1]>620),None); sh(f'input tap 500 {t[1]+20}'); time.sleep(9); say('opened',page('location.pathname+location.hash')); sh('input keyevent 4'); time.sleep(3); say('back',texts()[:4]); sh('input keyevent 4'); time.sleep(2); say('and again',page('location.pathname+location.hash')); sh('input keyevent 4'); time.sleep(2); say('and out',texts()[:4])
if part('extras'):
    @step('themes on one page')
    def _():
        put(S('theme','amber')); view('/',9); settings('themes'); say(texts()[:14]); shot('schemes'); tap('^Scenes$',0,2); say(texts()[:14]); shot('scenes'); tap('^Christmas night$',6,3); say(pref('theme')); settings('themes'); say('opens on its half',texts()[:6]); tap('^Color schemes$',0,2); shot('back'); go('SettingsActivity'); time.sleep(2); say(texts()); shot('first')
    @step('show everyone again')
    def _():
        put(S('theme','amber')+S('hidden','Ann\nBen\nCarl')+S('listings_shown','Ben')); settings('hidden'); say(texts()); tap('^Show everyone again$',9,2); shot('sure'); say(texts()); tap('^Cancel$',0,1); say(pref('hidden')); tap('^Show everyone again$',9,2); tap('^Show everyone$',0,2); say(pref('hidden'),pref('listings_shown'),texts()); shot('empty')
    @step('the button on a hidden profile')
    def _():
        put(S('theme','amber')+S('hidden','SoulReaver')); view('/user/SoulReaver/',12); shot('profile'); say(texts('hiding|Hidden|Change|Show again')); tap('^Hidden',3,2); say(ticks()); shot('boxes'); sh('input keyevent 4'); time.sleep(1); say('still hidden',pref('hidden'))
    @step('post numbers')
    def _():
        put(S('theme','amber')); view('/forum/topic/29/',12); NUM="[...document.querySelectorAll('.forum-post .forum-post-id a, .forum-post-id a')][2]"
        say(page('(()=>{const a='+NUM+';return a?[a.textContent.trim(),a.getAttribute("href")]:document.querySelector(".forum-post-id")?.outerHTML.slice(0,300)})()')); p=at(NUM); shot('number')
        sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(1.5); shot('held'); say('still here',page('location.pathname+location.hash'),texts('copied|Copied'))
        sh(f'input tap {p[0]} {p[1]}'); time.sleep(9); say('tapped',page('location.pathname+location.hash'))
        go('ForumSearchActivity'); time.sleep(2); calm(); tap('^Not now$',0,1); f=next(((b[0]+b[2])//2,(b[1]+b[3])//2) for t,d,b,c in nodes() if c.endswith('EditText')); sh(f'input tap {f[0]} {f[1]}'); time.sleep(.6); sh('input keyevent 279'); time.sleep(1.5); say('pasted',texts('http|post')); shot('pasted')
    @step('silk road')
    def _():
        put(S('theme','silkroad')); view('/',12); shot('caravan'); say(page("(()=>{const l=[...document.querySelectorAll('.bz-leg')];return {legs:l.length,animated:l.filter(e=>getComputedStyle(e).animationName!=='none').length,running:document.getAnimations?document.getAnimations().length:-1}})()")); time.sleep(6); shot('caravan2')
FPS="new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<3000?requestAnimationFrame(f):r(Math.round(n/3))};requestAnimationFrame(f)})"
if part('snow'):
    scale(0)
    @step('five levels with the phone\'s animations off')
    def _():
        for l in ('light','normal','high','blizzard','tornado'):
            put(S('theme','christmas')+S('theme_changes','{"christmas":{"snow":"%s"}}'%l)); view('/user/SoulReaver/',18); falling(l); say(l,'frames a second',page(FPS)); shot(l); time.sleep(.7); shot(l+'_b')
            say('pile',pile())
    @step('pushing it with a finger')
    def _():
        put(S('theme','christmas')); view('/user/SoulReaver/',30); p=at("document.querySelector('.listings-product')"); r=page("(()=>{const b=document.querySelector('.listings-product').getBoundingClientRect();return [b.left,b.top,b.width,innerWidth]})()")
        k=1080/r[3]; y=int(web()[1]+r[1]*k-6); x0=int((r[0]+r[2]*.35)*k); x1=int((r[0]+r[2]*.95)*k); say('from',x0,'to',x1,'at',y); shot('before_push'); 
        q=subprocess.Popen(['adb','shell',f'input swipe {x0} {y} {x1} {y} 1200']); time.sleep(.9); shot('pushing'); q.wait(); time.sleep(.6); shot('pushed'); say('still on',page('location.pathname'))
    @step('refresh clears it')
    def _():
        seed(); say('full',pile()); sh('input swipe 540 700 540 1700 500'); time.sleep(9); say('after pulling down',pile()); shot('refreshed')
    @step('light')
    def _():
        put(S('theme','christmas-snow')); view('/user/SoulReaver/',25); shot('morning')
if part('hide'):
    say('uid',sh('id')[:20])
    HIDDEN=['hidden']+[p+'_shown' for p in ('trollbox','forum','comments','listings','messages')]
    def saved(): say('saved',{k:pref(k)[2] for k in HIDDEN})
    @step('pick where to hide someone')
    def _():
        put(S('theme','amber')); view('/user/SoulReaver/',12); tap('^Hide$',3,2); shot('ask'); say(texts(),ticks())
        tap('^Their listings$',0,.6); say('one off',ticks()); tap('^Everything$',0,.6); say('everything',ticks()); tap('^Everything$',0,.6); say('nothing',ticks()); tap('^Hide$',0,1); say('still asking',bool(ticks()))
        tap('^Everything$',0,.6); tap('^Their listings$',0,.6); shot('ask_listings'); tap('^Hide$',0,2); saved(); sh('input swipe 500 700 500 1800 200'); time.sleep(1.5); shot('bar'); say(texts('hiding|Change|Show again'))
        tap('^Change$',0,2); say('again',ticks(),texts('Save|Stop|Cancel')); tap('^Everything$',0,.6); tap('^Everything$',0,.6); tap('^Trollbox$',0,.6); shot('change'); tap('^Save$',0,2); saved(); say(texts('hiding'))
    @step('the list in the settings')
    def _():
        settings('hidden'); shot('list'); say(texts('.')); NAME=(pref('hidden')[2] or '').split('\n')[0]; tap('^'+NAME+'$',0,1.5); say(ticks()); tap('^Everything$',0,.6); tap('^Save$',0,1.5); saved(); say(texts())
        tap('^'+NAME+'$',0,1.5); tap('^Stop hiding$',0,1.5); saved(); hide_someone('Dave'); time.sleep(1); tap('^Hide$',0,2); say(texts('Dave'),ticks()); tap('^Private messages',0,.6); tap('^Hide$',0,2); saved(); shot('list_after'); say(texts('Dave|^Everything')); tap('^Show Dave again$|^✕$',0,1.5); saved()
    CARDS="(()=>{const by=n=>[...document.querySelectorAll('.listings-product')].filter(c=>c.querySelector('.listings-product-user a[href*=\"/user/'+n+'/\" i]')&&c.offsetHeight).length;const w=%s;return [w,by(w),document.querySelectorAll('.listings-product').length]})()"
    @step('cards on the search page')
    def _():
        put(S('theme','amber')); view('/search/',12); r=page(CARDS%"document.querySelector('.listings-product-user a[href*=\"/user/\"]').pathname.split('/')[2]"); say('visible',r[1:]); who=r[0]
        for keep in (False,True):
            put(S('theme','amber')+S('hidden',who)+(S('listings_shown',who) if keep else '')); view('/search/',12); say('hidden, listings kept' if keep else 'hidden',page(CARDS%json.dumps(who))[1:])
    @step('old listings on the live site')
    def _():
        OLD='/search/?action=search_listings\\&sort_by_form=new\\&per_page=50\\&page_num=10'
        HID="(()=>{const c=[...document.querySelectorAll('.listings-product')];return [c.filter(x=>!x.offsetHeight).length,c.length,Math.round(performance.now()),document.querySelectorAll('.bazaar-shell-stale').length,location.search.length]})()"
        for u in (OLD,'/'):
            put(S('theme','amber')+B('hide_old','true')); fresh(); go('MainActivity',f'-a android.intent.action.VIEW -d {SITE}{u}')
            for i in range(12):
                time.sleep(1.5)
                try: say(u,page(HID))
                except Exception as e: say(repr(e)[:80])
            shot('old_'+('search' if 'search' in u else 'home'))
        view(OLD,7); say('second visit',page(HID))

BG="getComputedStyle(document.documentElement).backgroundColor+' '+getComputedStyle(document.body).backgroundColor+' '+location.pathname"
if part('change'):
    scale(0)
    def pick(name,path,where):
        view(path,11); say(name,'before',page(BG)); go('SettingsActivity'); time.sleep(2); tap('^Themes$',3,1.5); tap('^'+where+'$',0,1.5)
        if where=='Color schemes': tap('^Dark',0,1)
        tap('^'+name+'$',14,1.2); sh('input keyevent 4'); time.sleep(.7); shot('first_'+name.split()[0]); sh('input keyevent 4'); shot('back0_'+name.split()[0]); time.sleep(.5); shot('back1_'+name.split()[0]); time.sleep(8); say(name,'after',page(BG)); shot('done_'+name.split()[0])
    @step('theme changes on several pages')
    def _():
        put(S('theme','amber')); pick('Nord','/','Color schemes'); pick('Anonymous','/forum/topic/29/','Scenes'); pick('Silk Road','/search/','Scenes'); pick('Matrix','/user/SoulReaver/','Scenes')
    @step('change on the hold screen')
    def _():
        view('/',11); say('before',page("getComputedStyle(document.body).backgroundColor+' bz '+document.querySelectorAll('.bz').length")); settings('themes')
        p=find('^Onion routing$'); say('held at',p); sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(2.5); shot('hold')
        tap('^Use',8,2); shot('used'); sh('input keyevent 4'); time.sleep(1); sh('input keyevent 4'); time.sleep(9); say('after',page("getComputedStyle(document.body).backgroundColor+' bz '+document.querySelectorAll('.bz').length")); shot('onion_on')
if part('pages'):
    @step('the first page')
    def _():
        put(S('theme','amber')+S('followed','Somebody\nSoulReaver')+S('searches','thinkpad')+B('watch_prices','true')+S('hidden','Somebody')); view('/',9); tap('^App settings$',0,2); shot('menu'); tap('App settings',0,2); shot('first'); say(texts('.'))
    @step('every page by tapping')
    def _():
        for t in ('Alerts','People','Listings','Trollbox','Forum','Chats and orders','Homepage and browsing','Themes','App icon','Backup','Dev','About'):
            go('SettingsActivity'); time.sleep(1.2); ok=tap('^'+t+'$',3,1.5); shot(t.split()[0]); say(t,ok,'title and back:',find('^'+t+'$'),find('^Back$'),texts('.')[:7])
            sh('input swipe 500 1900 500 400 400'); time.sleep(.8); shot(t.split()[0]+'_end'); tap('^Back$',0,1.2); say('  back on the first page:',bool(find('^People$')))
    @step('odd rows')
    def _():
        put(S('theme','amber')); settings('themes'); say('halloween',find('^Halloween$')); shot('themes_all'); fresh(); schemes()
        for t in ('Your own','Black','Light','Dark'):
            for _ in range(3):
                if find('^'+t+'(, selected)?$'): break
                sh('input swipe 900 330 200 330 300' if t=='Your own' else 'input swipe 200 330 900 330 300'); time.sleep(.6)
            tap('^'+t+'(, selected)?$',0,1); seen=[]
            for _ in range(4):
                seen+=[x for x in texts('.') if x not in seen]; sh('input swipe 500 1900 500 500 400'); time.sleep(.7)
            say(t,len(seen),seen[-6:]); shot('own_'+t.split()[0]); sh('input swipe 500 500 500 2300 200'); time.sleep(.5); sh('input swipe 500 500 500 2300 200'); time.sleep(.5)
    @step('tabs of the color schemes')
    def _():
        schemes()
        for t in ('Black','Light','Original site colors','Dark'):
            p=find('^'+t+'(, selected)?$')
            if not p: sh('input swipe 900 330 200 330 300'); time.sleep(.6)
            say(t,tap('^'+t+'(, selected)?$',0,1),texts('.')[:12]); shot('tab_'+t.split()[0])
    @step('big text')
    def _():
        sh('settings put system font_scale 1.5'); go('SettingsActivity'); time.sleep(3); shot('big_first'); schemes(); shot('big_schemes'); settings('people'); shot('big_watch'); sh('settings put system font_scale 1.0')
    @step('light and dark themes')
    def _():
        for t in ('silkroad','christmas','dracula'): put(S('theme',t)); go('SettingsActivity'); time.sleep(2); shot('look_'+t)
if part('scenes'):
    scale(0)
    for t in ('anonymous','robot','silkroad','onion','lich'):
        @step(t)
        def _():
            put(S('theme',t)); view('/',10); shot(t+'1'); say(page("[matchMedia('(prefers-reduced-motion: reduce)').matches,[...document.querySelectorAll('.bz')].map(e=>e.className).join(' | '),document.getAnimations().filter(a=>a.playState==='running').length]"))
            time.sleep(5); shot(t+'2'); view('/forum/topic/29/',11); shot(t+'3'); view('/login/',8); say('calm page',page("[...document.querySelectorAll('.bz')].map(e=>e.className).join(' | ')"))
            settings('theme-'+t); shot(t+'4'); sh('input swipe 500 1900 500 300 400'); time.sleep(1); sh('input swipe 500 1900 500 300 400'); time.sleep(1); shot(t+'5'); say(texts('.')[-14:])
def scene(name,path='/',wait=11):
    view(path,wait); shot(name); say(name,page("[document.documentElement.className.match(/(dark|light)-mode/)?.[0],document.querySelectorAll('.bz').length,document.querySelectorAll('canvas.bz').length]"),'frames a second',page(FPS))
if part('new'): # the themes that came last
    for t in ('manifesto','cypherpunk','sovereign','dandelion','bazaar','rings','localmonero','cryptonote','solarpunk','lunarpunk','citizenfour','cats','cats-day'):
        @step(t)
        def _(): put(S('theme',t)); scene(t+'1'); time.sleep(4); shot(t+'2'); settings('theme-'+t); shot(t+'3'); say(texts('.')[:16])
if part('weather'):
    @step('off at first, and the choices')
    def _(): put(S('theme','amber')); scene('plain'); settings('theme-amber'); shot('choices'); say(texts('Snow|Rain')); tap('^Rain$',8,2); shot('rain_choices'); say(texts()); sh('input keyevent 4')
    for t,c,v in (('amber','snow','normal'),('site-light','storm','normal'),('site-dark','storm','heavy'),('nord','storm','thunder'),('matrix','storm','normal'),('silkroad','snow','blizzard')):
        @step(t+' '+c+' '+v)
        def _(): put(S('theme',t)+S('theme_changes',json.dumps({t:{c:v}}))); scene(t+'_'+v,wait=16)
    @step('both at once, on a profile, and the wind of the phone does not matter')
    def _(): put(S('theme','amber')+S('theme_changes',json.dumps({'amber':{'snow':'high','storm':'heavy'}}))); scene('both','/user/SoulReaver/',16)
if part('dev'):
    CARDS="(()=>{const a=[...document.querySelectorAll('.listings-product-photo img')];return {gray:a.filter(i=>/default_thumb/.test(i.src)).length,mine:a.filter(i=>/__bazaar-shell/.test(i.src)).length,drawn:a.filter(i=>/__bazaar-shell/.test(i.src)&&i.complete&&i.naturalWidth>0).length,kinds:[...new Set(a.map(i=>(i.src.match(/photo\\/([a-z]+)_\\d_(\\w+)/)||[]).slice(1).join(' ')).filter(Boolean))]}})()"
    PARTS="['.homepage-listings-group-cats > .listings-gallery-view-all a.button','.homepage-listings-group-cats a.listings-gallery-text-mini'].map(q=>[...document.querySelectorAll(q)].filter(e=>e.getClientRects().length).length)"
    @step('listings without a photo')
    def _():
        put(S('theme','amber')); view('/',14); say('usual',page(CARDS)); page("document.querySelector('.listings-product-photo img[src*=__bazaar-shell]')?.scrollIntoView({block:'center'})"); time.sleep(1); shot('photos'); a=page("[...document.querySelectorAll('img[src*=__bazaar-shell]')].map(i=>i.src).join()"); view('/',12); say('others the next time',page("[...document.querySelectorAll('img[src*=__bazaar-shell]')].map(i=>i.src).join()")!=a)
        for v in ('light','cameras','cameras_dark','site'): put(S('theme','amber')+S('no_photo',v)); view('/',12); say(v,page(CARDS))
    @step('its setting')
    def _(): settings('listings'); tap('^Pictures for listings without a photo$',10,2); shot('photo_choices'); say(texts()); tap('^Our set, light$',0,3); say(pref('no_photo')); shot('photo_samples')
    @step('two more parts of the homepage')
    def _():
        put(S('theme','amber')); view('/',12); say('shown',page(PARTS)); settings('browsing'); tap('^Buy & Sell, Map and Forum buttons$',12,1); tap('^Ad line under the buttons$',3,1); shot('homepage'); say(texts('homepage|^Banner|^Shop with|^Buy|^Ad line|^Featured|^Lines')); view('/',12); say('hidden',page(PARTS)); shot('home')
    @step('the small texts')
    def _():
        put(S('theme','amber')); view('/',10); say('off at first',page("!!document.getElementById('bazaar-shell-tell')")); settings('dev'); tap('^Listings that got a drawing$',6,1); shot('dev'); say(texts()); go('MainActivity',f'-a android.intent.action.VIEW -d {SITE}/')
        for _ in range(30): # a line only stays for a few seconds
            try: x=page("document.getElementById('bazaar-shell-tell')?.textContent||''")
            except Exception: x=''
            if x: break
            time.sleep(.5)
        shot('says'); say('says',x)
    @step('the menu goes to the forum')
    def _(): view('/',10); sh('input tap 1020 183'); time.sleep(2); say(texts()); shot('menu'); tap('^Forum$',0,9); say(page('location.pathname'))
if part('follow'):
    UA={'User-Agent':'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'}
    def get(p): return urllib.request.urlopen(urllib.request.Request(SITE+p,headers=UA),timeout=20).read().decode('utf8','replace')
    def authors(p): return [(i,html.unescape(a).strip()) for i,a in re.findall(r'<div id="(post_\d+)" class="forum-post.*?forum-post-username.*?/user/([^/"]+)/',get(p),re.S)]
    def notes(): return sorted(set(re.findall(r'android\.(?:title|text)=String \(([^\n]*)\)',sh('dumpsys notification --noredact'))))
    def seen():
        m=re.search(r'<string name="forum_seen">(.*?)</string>',prefs(),re.S); return json.loads(html.unescape(m[1])) if m else None
    def look(): settings('alerts'); tap('^Check now$',8,18); say(texts('nothing new|logged out|new |reach')); say('  app alerts:',re.findall(r'NotificationRecord\([^)]*?pkg=app\.bazaarshell[^)]*?id=(-?\d+)',sh('dumpsys notification --noredact')))
    base=S('theme','amber')+I('check_every',60)
    @step('the first look only learns')
    def _():
        global old,new,who
        put(base+S('followed','Somebody')); look(); s=seen(); say('sections',s and s['sections']); say('topics',len(s['topics'])); say(notes())
        t=s['topics']; new=max(map(int,t)); old=12; pages=-(-t['12'][0]//20); last=authors(f'/forum/topic/12/page/{pages}/')[-1]; first=authors(f'/forum/topic/{new}/page/1/')[0]; who=(last,first); say(t['12'],last[0],'newest topic',new,first[0])
    @step('a new post and a new topic by people you follow')
    def _():
        s=seen(); s['sections']={k:'changed' for k in s['sections']}; s['topics']['12'][0]-=1; del s['topics'][str(new)]
        put(base+S('followed',who[0][1]+'\n'+who[1][1])+S('forum_seen',json.dumps(s))); sh('cmd notification cancel_all 2>/dev/null'); look(); say(notes()); shot('settings'); s=seen(); say('topic 12 now',s['topics']['12'],'new one',s['topics'].get(str(new)))
        sh('cmd statusbar expand-notifications'); time.sleep(2); shot('shade'); tap('^Expand$',0,1.5); shot('shade_open'); ok=tap('posted on the forum',0,14); say('opened',page("location.href+' post on screen: '+(()=>{const e=document.getElementById(location.hash.slice(1));if(!e)return e;const r=e.getBoundingClientRect();return [Math.round(r.top),innerHeight]})()")); shot('opened')
    @step('nothing twice')
    def _():
        p=prefs(); s=seen(); sh('cmd statusbar collapse'); put(base+S('followed',who[0][1])+S('forum_seen',json.dumps(s))); view('/login/',8); before=len(notes()); look(); say('alerts before',before,'after',len(notes()))
    @step('frequency and switch')
    def _():
        put(base+S('followed','Somebody')+S('searches','thinkpad')); settings('alerts'); shot('often'); say(texts()); tap('^New listings$',4,1.5); shot('choices'); say(texts('Every')); tap('^Every 12 hours$',0,1.5); say('saved',pref('listings_every')); say(texts('^Every'))
        settings('people'); tap('^Somebody$',4,1.5); shot('places'); say(ticks()); tap('^Forum posts$',0,.6); tap('^Save$',0,1.5); say('places',pref('follow_not_forum'),pref('follow_forum'))
        go('MainActivity',f'-a android.intent.action.VIEW -d {SITE}/user/SoulReaver/'); time.sleep(11); shot('profile')
if part('picture'):
    BACK="[...document.querySelectorAll('div.bz-back')].map(e=>[e.style.backgroundImage.slice(0,60),e.style.opacity,e.offsetWidth,e.offsetHeight].join(' '))"
    @step('choosing a background')
    def _():
        adb('push','docs/christmas.png','/sdcard/Download/background.png'); sh('am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/background.png')
        put(S('theme','lich')); view('/',14); shot('drawn'); say(page(BACK)); settings('theme-lich'); tap('^Choose a picture$',8,5); shot('picker'); say(texts())
        # Android's own window for photos has no names in it, so this taps the first one. Before that window there was a list of files.
        if find('only access the photos'): sh('input tap 177 1580'); time.sleep(5)
        else:
            if not find('background.png|^background$'): tap('Show roots',0,2); tap('^Downloads$',0,3); shot('downloads')
            tap('background.png|^background$',0,5)
        shot('chosen'); say(texts('picture')); say(sh('ls -la /data/data/app.bazaarshell/files/own'))
    @step('on the pages')
    def _():
        view('/',14); say(page(BACK)); shot('home'); say('loads',page("fetch(getComputedStyle(document.querySelector('div.bz-back')).backgroundImage.slice(5,-2)).then(r=>r.status+' '+r.headers.get('content-type'))"))
        view('/forum/topic/29/',12); say(page(BACK)); shot('topic'); view('/login/',8); say('calm page',page(BACK))
    @step('and gone again')
    def _():
        settings('theme-lich'); tap('^Remove$',8,3); shot('removed'); say(texts('picture'),repr(sh('ls /data/data/app.bazaarshell/files/own').strip())); view('/',12); say(page(BACK))
if part('icons'):
    def looks():
        for r in re.split(r'\n\s*NotificationRecord\(',sh('dumpsys notification --noredact'))[1:]:
            if 'pkg=app.bazaarshell' in r[:300]: say('  ',re.findall(r'id=(\d+)',r)[:1],re.findall(r'color=0x\w+',r)[:1],re.findall(r'icon=Icon\([^)]*\)',r)[:1],'picture:',re.findall(r'android.largeIcon=([^\n]{0,40})',r)[:1])
    @step('as it comes')
    def _():
        put(S('theme','amber')+I('check_every',5)); view('/',12); settings('alerts'); tap('^Send a test alert$',7,2); looks(); shade(); shot('first'); sh('cmd statusbar collapse')
    for k,name in enumerate(("Pirate parrot, Christmas","Like the website, with our hat, White","Like the website, with our hat, Neon","Pirate parrot, Black","Pirate logo, Black","Pirate logo, Orange")):
        @step(name)
        def _():
            sh('cmd uimode night '+('no' if k==2 else 'yes')); settings('icon'); tap('^'+name+'$',6,6); say('picked',texts('selected'),'the lasting one, before anything else happens:'); looks()
            settings('alerts'); tap('^Send a test alert$',7,2); looks(); shade(); shot('icon'); sh('cmd statusbar collapse')
if part('builtin'): # the icon Android has for the app, which newer phones put on alerts
    def state(): return re.findall(r'splits=\[[^\]]*\]',sh('dumpsys package app.bazaarshell'))[:1],'pid',sh('pidof app.bazaarshell').strip(),[t for t in texts('alerts|icon|update') ][:9]
    def test(): settings('alerts'); tap('^Send a test alert$',7,2)
    def empty(): # Android's own stack marker has no title, and there is one per stack at most
        rows=[r for r in re.split(r'\n\s*NotificationRecord\(',sh('dumpsys notification --noredact'))[1:] if 'pkg=app.bazaarshell' in r[:300]]
        return [(re.search(r' id=(-?\d+)',r) or [0,''])[1]+' '+(re.search(r' tag=(\S+)',r) or [0,''])[1] for r in rows if 'android.title=String' not in r]
    def look(name): shade(); say('  alerts',texts('Test alert|icon|Checking|Updated|open it'),'without a title:',empty()); shot(name); sh('cmd statusbar collapse')
    def pick(name,wait=1): settings('icon'); say('tapped',tap('^'+name+'$',6,wait))
    @step('at first')
    def _(): put(S('theme','amber')+I('check_every',5)); view('/',12); test(); look('first'); say(state())
    @step('Christmas, not allowed yet')
    def _():
        pick('Pirate parrot, Christmas',3); shot('ask'); say(texts('allow|alerts')[:4]); tap('^Go there$',0,4); shot('android'); say('switch',tap('^(Allow (from|app)|Always allow$)',0,3)); sh('input keyevent 4'); time.sleep(3); shot('changing'); say(state()); time.sleep(9); say(state()); look('christmas'); test(); look('christmas_test'); settings('icon'); shot('page')
    @step('Halloween, too soon after it')
    def _():
        pick('Pirate parrot, Halloween',4); shot('soon'); say(texts()[:8]); say(tap('^(update|install)$',0,12)); say(state()); look('halloween')
    @step('white, after a while')
    def _():
        time.sleep(33); pick("Like the website, with our hat, White",2); say(state()); time.sleep(10); say(state()); look('white'); shade(); say('opens',tap('Your icon is on',0,12)); shot('opened'); say(re.findall(r'topResumedActivity=.*',sh('dumpsys activity activities'))[:1])
    @step('switched off')
    def _(): time.sleep(20); settings('icon'); say(tap('^Use it on alerts too$',9,2)); say(tap('^Pirate parrot, Black$',0,4)); say(state()); tap('^Use it on alerts too$',9,0); shot('off')
    @step('switched on again')
    def _(): say(tap('^Use it on alerts too$',9,12)); say(state()); look('black')
    @step('the app opened again and again while it changes') # a start and a stop of the service at the same time once made Android crash the app
    def _():
        for name in ('Pirate parrot, Amber','Pirate logo, Orange','Pirate parrot, Green terminal'):
            time.sleep(32); pick(name,0)
            for _ in range(14): sh('am start -n app.bazaarshell/.MainActivity'); time.sleep(.5)
            time.sleep(6); say(state())
        look('storm')
    @step('the app installed again by hand')
    def _(): say(adb('install','-r','app-release.apk').strip()); say(state()); time.sleep(62); say(state()); look('by_hand')
if part('menus'): # every kind of window, in dark, light and black themes
    @step('the coin menu')
    def _():
        for t in ('site-dark','black','solarized-light','christmas'):
            put(S('theme',t)); view('/',14); tap('^App settings$',0,2); shot('menu_'+t); say(t,texts()); sh('input keyevent 4'); time.sleep(1)
        put(S('theme','black')+B('show_people','false')); view('/user/SoulReaver/',14); tap('^App settings$',0,2); shot('menu_person'); say(texts()); tap('^Themes$',0,3); shot('themes'); say(texts()[:6])
    @step('a name, a note, a warning')
    def _():
        put(S('theme','site-dark')); view('/forum/topic/29/',14); p=at("document.querySelector('.forum-post-username a')"); sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(2); shot('name'); say(texts())
        tap('^Private note$',0,2); shot('note'); say(texts()); sh('input keyevent 4'); time.sleep(1); sh('input keyevent 4')
    @step('questions in the settings')
    def _():
        for t in ('site-dark','solarized-light'):
            put(S('theme',t)+EVERY+S('hidden','Bob')+S('followed','Alice\nDave')+S('replies',json.dumps(['Yes, still available. Ships within 2 days.','Sorry, sold.']))); fresh(); settings('alerts'); tap('^How often to check$',0,2); shot('how_fast'); say(texts()); sh('input keyevent 4'); time.sleep(1); tap('^Different speeds by the hour$',0,2); shot('when'); sh('input keyevent 4'); time.sleep(1); shot('alerts')
            fresh(); settings('people'); shot('watch'); tap('^Alice$',0,2); shot('followed'); say(texts()); sh('input keyevent 4'); time.sleep(1); settings('words'); shot('words'); sh('input keyevent 4'); sh('input keyevent 4'); time.sleep(1)
            fresh(); settings('hidden'); tap('^Bob$',0,2); shot('hidden'); say(texts()); sh('input keyevent 4')
            fresh(); settings('messages'); shot('chats'); tap('^Edit saved replies$',0,2); shot('replies'); say(texts()); sh('input keyevent 4')
            if t=='site-dark': continue # the site's own colors can't be changed
            fresh(); settings('theme-'+t); tap('^Accent$',3,2); shot('color'); say(texts())
if part('troll'): # closing the trollbox with a finger, and hiding people in it. Names never get written down.
    BOX="document.querySelector('.trollbox')"
    LIVE="(()=>{const m={};document.querySelectorAll('.trollbox-message').forEach(e=>{const n=e.querySelector('.trollbox-message-username a').textContent;(m[n]=m[n]||[]).push(getComputedStyle(e).display!=='none')});return m})()"
    def box(): return page("(()=>{const b="+BOX+";return [b.classList.contains('trollbox-hide')?'closed':'open',document.documentElement.classList.contains('bazaar-shell-trollbox-full')?'full':'small']})()")
    def opened():
        for _ in range(3):
            if box()[0]=='open': return
            press("document.querySelector('.trollbox-header')",1.5)
    def finger(x,y,ms=0):
        w=web(); k=1080/page('innerWidth'); x,y=int(w[0]+x*k),int(w[1]+y*k); sh(f'input swipe {x} {y} {x} {y} {ms}' if ms else f'input tap {x} {y}')
    def row(): return page("""(()=>{const h=document.querySelector('.trollbox-header').getBoundingClientRect(),y=h.top+h.height/2,out=[];
        for(let x=Math.ceil(h.left);x<h.right;x++){const e=document.elementFromPoint(x,y),n=!e?'-':e.closest('#bazaar-shell-full')?'grow':e.closest('.trollbox-close')?'X':e.closest('.trollbox-header')?'bar':e.className||e.tagName;if(!out.length||out[out.length-1][0]!==n)out.push([n,x,x]);out[out.length-1][2]=x}
        const c=document.querySelector('.trollbox-close').getBoundingClientRect();return {row:out,x:[c.left,c.top,c.width,c.height].map(Math.round),wide:innerWidth}})()""")
    def hidden(name): v=page(LIVE).get(name); return 'gone' if v is None else f'{sum(v)} of {len(v)} still show'
    def rules(): return page("document.adoptedStyleSheets.flatMap(s=>[...s.cssRules]).filter(r=>/^\\.trollbox-message:has/.test(r.selectorText||'')).length"),'rules for',len([l for l in html.unescape(pref('hidden')[2] or '').split() if l]),'people'
    def pick(k): # someone with several messages who is not hidden yet
        m={n:v for n,v in page(LIVE).items() if all(v)}; return sorted(m,key=lambda n:-len(m[n]))[k]
    def link(name): page('window.__who='+json.dumps(name)); return "[...document.querySelectorAll('.trollbox-message-username a')].filter(a=>a.textContent===window.__who&&a.offsetParent).pop()"
    def hold(name):
        p=at(link(name)); time.sleep(.5); sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(1.5); return tap('^Hide$',0,1.5) and tap('^Hide$',0,1.2)
    @step('the X, by finger')
    def _():
        put(S('theme','amber')); view('/',16); opened(); say(box(),row())
        for full in (False,True):
            for dx in (0,-5,5,8):
                opened()
                if (box()[1]=='full')!=full: page("window.__bazaarShellTrollbox("+('true' if full else 'false')+")"); time.sleep(1.2)
                c=page("(()=>{const c=document.querySelector('.trollbox-close').getBoundingClientRect();return [c.left+c.width/2,c.top+c.height/2]})()")
                was=box(); finger(c[0]+dx,c[1]); time.sleep(1.3); say('  tap',dx,'beside the X:',was,'->',box())
        opened(); shot('header')
    @step('hold a name and hide')
    def _():
        for i in range(4):
            opened(); n=pick(1); say('hide',i,hold(n),'at once:',hidden(n),rules()); page('location.reload()'); time.sleep(13); opened(); time.sleep(1); say('   after a reload:',hidden(n),rules())
    @step('hide on the profile')
    def _():
        for i in range(3):
            view('/',15); opened(); n=pick(1); press(link(n),12); say('profile',page('location.pathname')=='/user/'+n+'/',"seen there:",hidden(n))
            if box()[0]=='open': press("document.querySelector('.trollbox-title')",1.5) # it would cover the buttons
            say(tap('^Hide$',3,2),tap('^Hide$',0,1.5)); say('   on the profile:',hidden(n),rules())
            page('location.reload()'); time.sleep(13); say('   there after a reload:',hidden(n),rules())
            sh('input keyevent 4'); time.sleep(3); say('   back:',page('location.pathname'),hidden(n),rules())
            page('location.reload()'); time.sleep(13); say('   after a reload:',hidden(n),rules())
if part('first'): # the look of a new install, and of an old one that never picked a theme
    LOOK="[document.documentElement.className,getComputedStyle(document.querySelector('.header')).backgroundColor,document.cookie.includes('dark_mode=dark')]"
    @step('new install')
    def _():
        sh('pm clear app.bazaarshell; pm grant app.bazaarshell android.permission.POST_NOTIFICATIONS; cmd uimode night no'); view('/',18); say(pref('theme')[2],page(LOOK)); shot('new')
        schemes(); shot('schemes'); fresh(); view('/',14); say('opened again:',pref('theme')[2],page(LOOK))
    @step('old install, nothing picked')
    def _():
        put(EVERY+S('hidden','Somebody')); view('/',16); say(pref('theme')[2],page(LOOK)); shot('old'); fresh(); view('/',14); say('opened again:',pref('theme')[2],page(LOOK))
if part('added'): # new after 0.1.98: the forum's icon, the trollbox elsewhere, fonts, your own files, and what stands there when a page doesn't load
    OWN='/data/data/app.bazaarshell/files'
    def give(name,data): open('f.bin','wb').write(data); adb('push','f.bin','/data/local/tmp/f.bin'); sh(f'mkdir -p {OWN}/own; cp /data/local/tmp/f.bin {OWN}/{name}; U=$(stat -c %u /data/data/app.bazaarshell); chown -R $U:$U {OWN}; restorecon -R {OWN}')
    @step('forum icon, follow buttons, trollbox on the left')
    def _():
        put(S('theme','matrix')+S('trollbox_place','left')+I('trollbox_clear',50)); view('/forum/',14); shot('forum'); say(page("({icon:!!document.querySelector('.bazaar-shell-forum-icon'),follow:document.querySelectorAll('.bazaar-shell-follow').length,wide:document.documentElement.scrollWidth-innerWidth,troll:document.querySelector('.trollbox')?.getBoundingClientRect().left})"))
        press("[...document.querySelectorAll('.bazaar-shell-follow')][1]",2); say('follows',pref('forum_sections')); shot('following')
    @step('pictures for listings without a photo, and a font')
    def _():
        put(S('theme','amber')+S('theme_changes',json.dumps({'amber':{'font':'courier'}}))); view('/',16); say(page("({font:getComputedStyle(document.body).fontFamily.slice(0,30),faces:[...document.fonts].filter(f=>/Bazaar/.test(f.family)).map(f=>f.status),gray:document.querySelectorAll('img[src*=default_thumb]').length,ours:[...document.images].filter(i=>/__bazaar-shell/.test(i.src)).map(i=>i.naturalWidth>0).join().slice(0,60)})")); page("([...document.images].find(i=>/__bazaar-shell/.test(i.src))||document.body).scrollIntoView({block:'center'})"); time.sleep(1.5); shot('drawings')
    @step('your own music, and the picture from an older version')
    def _():
        import math,struct; n=16000; wav=b'RIFF'+struct.pack('<I',36+n*2)+b'WAVEfmt '+struct.pack('<IHHIIHH',16,1,1,8000,16000,2,16)+b'data'+struct.pack('<I',n*2)+b''.join(struct.pack('<h',int(3000*math.sin(i/8))) for i in range(n))
        put(S('theme','lich')); sh(f'rm -rf {OWN}/own'); sh(f'mkdir -p {OWN}'); open('f.png','wb').write(adb('exec-out','screencap','-p',b=True)); adb('push','f.png','/data/local/tmp/f.png'); sh(f'cp /data/local/tmp/f.png {OWN}/picture.jpg; U=$(stat -c %u /data/data/app.bazaarshell); chown -R $U:$U {OWN}; restorecon -R {OWN}')
        view('/',14); say('files',sh(f'ls {OWN} {OWN}/own').split()); say('own picture',page("[...document.querySelectorAll('div.bz-back')].map(e=>e.style.backgroundImage.slice(0,60))")); shot('own_picture')
        sounding=lambda: 'state:started' in sh('dumpsys audio | grep -A40 "PlaybackActivityMonitor" | grep "u/pid" | grep -i mediaplayer | tail -1')
        fresh(); give('own/music_lich',wav); view('/',14); say('button',page("!!document.querySelector('#bazaar-shell-music')"),'sounds',sounding()); view('/forum/',9); say('next page',sounding()); press("document.querySelector('#bazaar-shell-music')",2); say('stopped',not sounding(),pref('music_off')); press("document.querySelector('#bazaar-shell-music')",2); say('again',sounding()); sh('input keyevent 3'); time.sleep(3); say('app in the background, quiet',not sounding()); shot('home')
    @step('no internet, and back')
    def _():
        put(S('theme','matrix')); sh('svc wifi disable; svc data disable; cmd connectivity airplane-mode enable'); time.sleep(6); go('MainActivity',f'-a android.intent.action.VIEW -d {SITE}/forum/'); time.sleep(12); shot('offline'); say(texts()); sh('cmd connectivity airplane-mode disable; svc wifi enable; svc data enable'); time.sleep(35); shot('online'); say('loaded by itself:',page('location.pathname'),page("document.querySelectorAll('.forum-topic').length"))
    @step('the settings in every look')
    def _():
        for look in ('text','pictures','office','setup','desktop','handheld'): put(S('theme','amber')+S('settings_look',look)+S('hidden','Ann\nBen')); settings(''); shot(look); say(look,texts()[:5]); tap('^Listings$',3); shot(look+'_listings'); sh('input keyevent 4'); time.sleep(1); say('  back leads to',inside('location.hash'))
if part('chat'): # the trollbox: words you watch for, the saved chat, repeats, and how fast it is with 100,000 messages. Names and texts never get written down.
    DB='/data/data/app.bazaarshell/databases'
    COMMON='\n'.join('the is to a and i you it for in of'.split()) # so that some message in the last few surely has one
    SAVED=S('theme','amber')+EVERY+B('keep_log','true')+B('chat_plain','true')+B('hide_repeats','true')+S('searches',COMMON)+S('words_not_listings',COMMON)+S('words_trollbox',COMMON)+I('chat_every',15)
    def logged(p): return [l[24:160] for l in sh('cat /data/data/app.bazaarshell/files/log.txt').splitlines() if re.search(p,l)]
    def told(): return [(a[1] is not None,a[3]) for a in alerts() if a[3]=='words' and a[0]]
    @step('a check reads the real trollbox, with its own connection')
    def _():
        put(SAVED); check(); say(logged('trollbox')); say('newest known',bool(pref('chat_newest')[1]),'alerts',len(told()))
        top=int(pref('chat_newest')[1]); flip('chat_newest',top-25); flip('last_chat',0); check(); say(logged('trollbox')); say('alerts for a common word, 5 at most:',len(told())); say(logged('.')[-12:]); settings('chat'); say('saved messages with that word',inside("JSON.parse(bazaarSettings.chat('search','the')).filter(m=>/\\bthe\\b/i.test(JSON.stringify(m))).length")); shade(); shot('alert'); sh('cmd statusbar collapse')
        settings('chat'); say('saved',inside("bazaarSettings.chat('count','')"))
    @step('a tap on an alert opens the box')
    def _():
        shade(); tap(' in the trollbox$|Words you watch for',0,10); say(page("[location.pathname,location.hash,document.querySelector('.trollbox')?.className]")); shot('from_alert')
    @step('on a page')
    def _():
        view('/',16); page("(()=>{const b=document.querySelector('.trollbox');if(b.classList.contains('trollbox-hide'))b.querySelector('.trollbox-header').click()})()"); time.sleep(15); say(page("({all:document.querySelectorAll('.trollbox-message').length,hidden:document.querySelectorAll('.bazaar-shell-said').length,line:document.querySelector('#bazaar-shell-said-line')?.textContent,waiting:document.querySelectorAll('.bazaar-shell-waits').length})")); shot('repeats'); say(logged('on a page')); settings('chat'); say('saved and fingerprints',inside("bazaarSettings.chat('count','')"))
    @step('with 100,000 messages')
    def _():
        import sqlite3,random; random.seed(7); now=int(time.time()); W='monero coffee radio laptop seeds honey Lisbon trade escrow wallet node coin market stamp letter paper'.split(); N=100000
        if os.path.exists('t.db'): os.remove('t.db')
        d=sqlite3.connect('t.db'); d.executescript("CREATE TABLE android_metadata(locale TEXT);INSERT INTO android_metadata VALUES('en_US');CREATE TABLE prints(print INTEGER PRIMARY KEY, id INTEGER NOT NULL, at INTEGER NOT NULL);CREATE INDEX prints_at ON prints(at);CREATE TABLE said(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL);CREATE INDEX said_at ON said(at);PRAGMA user_version=1;")
        d.executemany('INSERT INTO said VALUES(?,?,?,?)',((i,now-(N-i)*7,f'user{i%900}',' '.join(random.choice(W) for _ in range(6+i%12))+f' {i}') for i in range(N))); d.executemany('INSERT INTO prints VALUES(?,?,?)',((random.randrange(2**53),i,now-(N-i)*7) for i in range(N))); d.commit(); d.close()
        put(SAVED+L('last_sweep',int(time.time()*1000))); adb('push','t.db','/data/local/tmp/t.db'); sh(f'mkdir -p {DB}; rm -f {DB}/trollbox.db*; cp /data/local/tmp/t.db {DB}/trollbox.db; U=$(stat -c %u /data/data/app.bazaarshell); chown -R $U:$U {DB}; restorecon -R {DB}'); say('file',sh(f'ls -la {DB}'))
        settings('chat',4); TIME="((w,m)=>{const t=performance.now(),r=JSON.parse(bazaarSettings.chat(w,m));return [Math.round(performance.now()-t),r.length]})"; say('count',inside("bazaarSettings.chat('count','')"))
        for w in ('','coffee','user77 honey','zebra','k\u00f6ln'): say('  search',repr(w),'ms and hits',[inside(f"{TIME}('search',{json.dumps(w)})") for _ in range(3)])
        shot('search'); view('/',16); page("(()=>{const b=document.querySelector('.trollbox');if(b.classList.contains('trollbox-hide'))b.querySelector('.trollbox-header').click()})()"); time.sleep(3); view('/forum/',12); say(logged('on a page')[-4:])
        flip('last_sweep',1); flip('last_chat',0); check(60); say(logged('.')[-14:]); settings('chat'); say('left',inside("bazaarSettings.chat('count','')"))
if part('safe'): # new sellers, only Top Sellers, look-alike names, counting reviews, and the lines that show what the app does. Only how many, never who.
    TELLS=''.join(B('tell_'+k,'true') for k in ('looked','sellers','names','hidden','links','checks','photos','dots','parts')); SAID="document.getElementById('bazaar-shell-tell')?.textContent||''"
    def lines(seconds):
        got=[]; end=time.time()+seconds
        while time.time()<end:
            x=page(SAID)
            if x and x not in got: got.append(x)
            time.sleep(.8)
        return got
    CARDS="({cards:document.querySelectorAll('.listings-product').length,badges:document.querySelectorAll('.listings-product img[src*=\"badge_verified\"]').length,sprouts:document.querySelectorAll('.bazaar-shell-new').length,joined:[...new Set([...document.querySelectorAll('.bazaar-shell-new')].map(s=>s.title))],shown:[...document.querySelectorAll('.listings-product')].filter(c=>c.offsetHeight).length,line:document.getElementById('bazaar-shell-note')?.textContent})"
    KNOWN="(()=>{const s=JSON.parse(localStorage.getItem('__bazaarShellGone')||'{}'),n=JSON.parse(localStorage.getItem('__bazaarShellNames')||'{}');return {sellers:Object.keys(s).length,months:Object.values(s).filter(x=>x[2]>24000).length,learned:Object.keys(n.learned||{}).length,gone:Object.keys(n.gone||{}).length}})()"
    def logged(p): return [l[24:200] for l in sh('cat /data/data/app.bazaarshell/files/log.txt').splitlines() if re.search(p,l)]
    @step('new sellers')
    def _():
        put(S('theme','amber')+B('keep_log','true')+B('top_only','false')+TELLS); view('/search/?action=search_listings&sort_by_form=new',3); say(lines(14)); say(page(CARDS))
        for y in (1500,3500,6000,9000): page(f'scrollTo(0,{y})'); say(lines(5))
        say(page(CARDS)); say(page(KNOWN)); page("document.querySelector('.bazaar-shell-new')?.scrollIntoView({block:'center'})"); time.sleep(1); page("document.querySelector('.bazaar-shell-new')?.click()"); shot('sprout'); say(logged('page: |ERROR|missing'))
    @step('only Top Sellers')
    def _(): flip('top_only','true','boolean'); view('/',14); say(page(CARDS)); shot('top'); flip('top_only','false','boolean')
    @step('look-alike names')
    def _():
        for at in ('/forum/topic/12/','/forum/topic/29/','/forum/'): view(at,3); got=lines(14); say(at,'names',page("document.querySelectorAll('.forum-post-username,.forum-topic-publisher').length"),'marked',page("document.querySelectorAll('.bazaar-shell-alike').length"),page(KNOWN),got)
    @step('counting reviews')
    def _():
        view('/user/SoulReaver/',14); say(page("[document.querySelectorAll('.review').length,!!document.querySelector('#bazaar-shell-reviews button')]")); page("document.querySelector('#bazaar-shell-reviews button')?.click()"); time.sleep(12)
        say(page("[...document.querySelectorAll('#bazaar-shell-reviews p')].map(p=>p.textContent)")); page("document.querySelector('#bazaar-shell-reviews')?.scrollIntoView({block:'center'})"); time.sleep(1); shot('reviews'); say(logged('page: |ERROR|missing'))
done()
