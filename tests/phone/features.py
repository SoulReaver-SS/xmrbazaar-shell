"""What the release after 0.1.106 brought, in the app itself, on pages with made up people. It judges by itself. Parts: pages, wall, chat, looks, before."""
import sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','brave'))
import phone
from phone import *
import made_up as M
from datetime import date
T=date.today(); THIS=T.strftime('%B %Y'); V='verified_seller'; BASE=S('theme','site-dark')+B('keep_log','true')
post=lambda i,n,text,*b: f'<div class="forum-post" id="post_{i}"><div class="forum-post-user"><div class="forum-post-username">{M.user(n,*b)}</div></div><div class="forum-post-message-content">{text}</div></div>'
HOME=M.home(M.card('a1','Laptop','Newbie'),M.card('a2','Radio','JAn0n'),M.card('a3','Honey','TopOne',V),M.card('a4','Old lamp','Zed',photo=False),M.card('a5','Cheap XMR','Badguy','warning'),troll=M.TROLL_REAL)
PAGES={'/':HOME,'/forum/topic/9/':M.page(post(1,'JAnon','hi @Ann',V)+post(2,'JAn0n','hello')+'<div class="comment"><div class="comment-header">'+M.user('Bad','warning')+'</div>x</div>',troll=M.TROLL_REAL),
 '/search/':M.search(M.card('a1','Laptop','Newbie'),M.card('a3','Honey','TopOne',V),troll=M.TROLL_REAL),'/forum/topic/51/':M.page('<div class="forum-post" id="post_1"></div><form method="post"><textarea id="content" name="content" class="input"></textarea></form>'),
 '/order/AbCd/':M.page('<div class="order-page-header"><h2> Order #AbCd from Alice </h2></div><div class="order-page-attribute"><div class="order-page-attribute-name"> Order date </div><div class="order-page-attribute-value"> Sep 5, 2026 </div></div>'),
 '/messenger/':M.page('<div id="convos_container"></div><div id="messenger_main"><a id="messages_convo_profile_link" href="/user/Alice/"><h2 id="messages_convo_username">Alice</h2><span id="messages_convo_badges"></span></a><div id="messages_container"><div class="msg-message msg-partner"><p class="msg-message-content">pay here: https://evil.example.com/login</p></div></div></div>'),
 **{f'/user/{n}/':M.profile(n,since=s) for n,s in (('Newbie',THIS),('JAn0n','March 2025'),('Zed','July 2024'),('Badguy','July 2024'),('Alice','July 2024'))}}
shown=lambda q: page("[...document.querySelectorAll(%s)].filter(e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length).length"%json.dumps(q))
count=lambda q: page("document.querySelectorAll(%s).length"%json.dumps(q))
def site_at(path,prefs='',wait=7): put(BASE+prefs); view(path,wait)
def log(p=''): return [l[24:260] for l in sh('cat /data/data/app.bazaarshell/files/log.txt').splitlines() if re.search(p,l)]
def until(js,want=True,seconds=12): # a slow phone gets a moment
    for _ in range(seconds):
        r=page(js)
        if r==want: return r
        time.sleep(1)
    return r
def came(title,seconds=40):
    for _ in range(seconds//2):
        a=[x for x in alerts() if x[0] and re.search(title,x[0]+' '+str(x[1]))]
        if a: return a
        time.sleep(2)
    return []
if part('pages'):
    sh('cmd uimode night yes'); world(pages=PAGES)
    @step('names out of reach')
    def _():
        # The site's code shares the page with ours here. It gets to change functions ours might call, and then looks for the names.
        site_at('/',S('hidden','Newbie\nSecretName'),9); ok('someone you hide is gone',until("[...document.querySelectorAll('.listings-product')].filter(e=>/Newbie/.test(e.textContent)&&getComputedStyle(e).display!=='none').length",0)==0)
        # Behind the wall that function isn't even there.
        r=page("(()=>{const got=[];for(const [o,k] of [[Array.prototype,'forEach'],[Array.prototype,'indexOf'],[Set.prototype,'has'],[String.prototype,'toLowerCase'],[Element.prototype,'matches'],[Element.prototype,'querySelectorAll']]){const was=o[k];o[k]=function(...a){try{got.push(typeof this==='string'?this+'':Array.isArray(this)?JSON.stringify(this):'',a.map(String).join())}catch{}return Reflect.apply(was,this,a)}}const d=document.createElement('div');d.innerHTML='<div class=\"comment\"><div class=\"comment-header\"><a href=\"/user/Zed/\">x</a></div></div>';document.body.append(d);window.__got=got;if(!window.__bazaarShellHide)return true;let fixed=true;try{window.__bazaarShellHide=()=>{};fixed=!/=> *\\{\\}/.test(String(window.__bazaarShellHide))}catch{}return fixed})()"); ok('nobody can take the place of the function that gets the names',r is True,r); time.sleep(1)
        r=page("(window.__got.join(' ')+document.adoptedStyleSheets.flatMap(s=>[...s.cssRules].map(r=>r.cssText)).join(' ')+document.documentElement.outerHTML+JSON.stringify(localStorage)).toLowerCase().includes('secretname')"); ok('a name that is not on the page can\'t be read',r is False,r)
    @step('sellers')
    def _():
        site_at('/',wait=9); r=until("[...document.querySelectorAll('.bazaar-shell-new')].map(s=>s.closest('.listings-product').querySelector('a[href*=\"/user/\"]').textContent).join()",'Newbie'); ok('a sprout for who joined this month',r=='Newbie',r); ok('a look-alike of JAnon is marked',count('.bazaar-shell-alike')==1,count('.bazaar-shell-alike')); shot('sellers')
        ok('asked as a guest',not [l for l in asked() if l.startswith('GET /user/') and not l.endswith('guest')])
        site_at('/',B('new_sellers','false')+B('look_alikes','false')); ok('both can be switched off',count('.bazaar-shell-new')+count('.bazaar-shell-alike')==0)
        site_at('/',B('top_only','true')); ok('only Top Sellers',shown('.listings-product')==1,shown('.listings-product')); ok('and a line that brings them back','4 listings hidden' in (page("document.getElementById('bazaar-shell-note')?.textContent") or ''))
        site_at('/',S('listing_words','laptop\nhoney')); ok('listings with your words are gone',shown('.listings-product')==3,shown('.listings-product'))
    @step('links in the trollbox')
    def _():
        LINKS="[...document.querySelectorAll('.trollbox-message-content a')].map(a=>[a.textContent,a.href])"; WROTE="tb.add([{id:1,username:'Ann',content:'hi @Carol, see example.com/a',date:1}]);0"
        site_at('/'); page(WROTE); time.sleep(1.5); r=page(LINKS); ok('@names lead to the profile, web addresses nowhere at first',r==[['@Carol','https://xmrbazaar.com/user/Carol/']] or [x[0] for x in r]==['@Carol'],r)
        site_at('/',B('link_addresses','true')); page(WROTE); time.sleep(1.5); r=page(LINKS); ok('turned on, those too',[x[0] for x in r]==['@Carol','example.com/a'] and r[1][1]=='https://example.com/a',r); shot('links')
    @step('the trollbox')
    def _():
        SAY="tb.add([{id:1,username:'ann',content:'buy my coffee beans today',date:1700000000},{id:2,username:'ann',content:'Buy my coffee beans today!',date:1700000060},{id:3,username:'ben',content:'nice gambling site',date:1700000120},{id:4,username:'cleo',content:'hello all',date:1700000180}]);tb.toggle();0"
        site_at('/',B('hide_repeats','true')+S('trollbox_words','gambling')); page(SAY); r=until("[...document.querySelectorAll('.trollbox-message')].filter(e=>getComputedStyle(e).display!=='none').length",2); ok('a repeat and a word are hidden',r==2,r); r=page("document.querySelector('#bazaar-shell-said-line')?.textContent"); ok('the line counts them',str(r).startswith('2 hidden'),r); shot('box')
        site_at('/'); page(SAY); time.sleep(1.5); ok('off: everything shows',shown('.trollbox-message')==4,shown('.trollbox-message'))
        where="(()=>{const r=document.querySelector('.trollbox').getBoundingClientRect();return [Math.round(r.left),Math.round(document.documentElement.clientWidth-r.right)]})()"
        for place,i in (('left',0),('right',1)): site_at('/',S('trollbox_place',place)); page(SAY); time.sleep(1); r=page(where); ok('it sits on the '+place,r[i]<=3,r)
        site_at('/',I('trollbox_clear',60)); page(SAY); time.sleep(1); r=page("getComputedStyle(document.querySelector('.trollbox')).backgroundColor"); ok('see-through',re.search(r', ?0?\.4\)',str(r)),r)
        b=phone.at("document.querySelector('.trollbox-message')"); sh(f'input tap {b[0]} {b[1]}'); time.sleep(1); r=page("getComputedStyle(document.querySelector('.trollbox')).backgroundColor"); ok('also after you press it',re.search(r', ?0?\.4\)',str(r)),r)
    @step('chats and orders')
    def _():
        world(pages=PAGES); site_at('/messenger/'); ok('a link away brings the warning',until("!!document.getElementById('bazaar-shell-care')")); shot('care'); site_at('/messenger/',B('chat_warnings','false')); ok('off',not page("!!document.getElementById('bazaar-shell-care')"))
        site_at('/order/AbCd/'); page("document.getElementById('bazaar-shell-scam').click();0"); r=until("location.pathname+'|'+(document.getElementById('content')||{}).value",'/forum/topic/51/|Reported User: Alice\nOrder # and Date: #AbCd on 2026-09-05\nDetails: '); ok('the scam report is started and not posted','Reported User: Alice' in str(r),r)
        site_at('/order/AbCd/',B('scam_report','false')); ok('off',not page("!!document.getElementById('bazaar-shell-scam')"))
    @step('looks of the page')
    def _():
        site_at('/'); ok('no arrows behind headlines',page("[...document.querySelectorAll('.bazaar-shell-heading')].every(e=>getComputedStyle(e,'::after').content==='none')")); ok('our two buttons are in the header',page("!!document.getElementById('bazaar-shell-button')&&!!document.querySelector('.bazaar-shell-forum-icon')"),page("document.querySelector('.header').innerHTML.slice(0,300)"))
        site_at('/',B('report_cards','true')); ok('the flag on cards is black',page("getComputedStyle(document.querySelector('.bazaar-shell-flag')).color").replace(' ','') in ('rgb(0,0,0)','rgba(0,0,0,1)'),page("getComputedStyle(document.querySelector('.bazaar-shell-flag')).color"))
        site_at('/forum/topic/9/',''.join(B('tell_'+k,'true') for k in ('names','links','hidden'))+B('hide_flagged','true'),2); got=[] # the first line is only there for four seconds
        for _ in range(20):
            x=page("document.getElementById('bazaar-shell-tell')?.textContent||''")
            if x and x not in got: got.append(x)
            time.sleep(.7)
        ok('it says what it is doing, and never who',len(got)>=2 and not re.search('Ann|JAn|Bad',' '.join(got)),got)
    @step('the key backup becomes a file')
    def _(): # the messenger hands it to saveAs(), which does nothing in an app by itself
        site_at('/messenger/'); page("saveAs(new Blob(['made up keys']),'backup-test.txt');0"); time.sleep(5); shot('save'); tap('^Save$',0,4); f=sh("find /sdcard/ -name 'backup-test*' 2>/dev/null").split(); ok('Android asks where, and the file is whole',bool(f) and sh(f'cat {f[0]}').strip()=='made up keys',f); sh(f'rm -f {f[0]}') if f else None
    @step('JavaScript-free mode')
    def _():
        OURS="[document.adoptedStyleSheets.length,document.querySelectorAll('[class*=bazaar-shell],[id*=bazaar-shell],.bz').length,Object.keys(window).filter(k=>/bazaarShell/.test(k)).length]"; BAR='JavaScript-free mode is on'
        site_at('/',S('theme','amber')+B('js_free','true')+B('hide_repeats','true')); r=page(OURS); ok('nothing of ours is on the page, not even the line to the app',r==[0,0,0],r); shot('jsfree')
        ok('a line above the page says so',texts(BAR),texts()[:10]); tap(BAR); r=texts(); ok('it opens the menu',any('App settings' in t for t in r) and any('Reload page' in t for t in r),r); ok('without what needs our code',not any(re.search('Trollbox|Clear notifications',t) for t in r),r); sh('input keyevent 4')
        for p in ('/messenger/','/forum/topic/9/','/user/Zed/'): view(p); r=page(OURS); ok('nothing on '+p,r==[0,0,0],r)
        sh('input swipe 540 700 540 1700 300'); time.sleep(2); ok('pulling down does nothing',not log('ERROR'),log('ERROR')); site_at('/'); ok('off: the button is back, and the line is gone',page("!!document.getElementById('bazaar-shell-button')") and not texts(BAR))
    @step('only the files that are needed')
    def _(): # each file leaves a name of its own on the page in the app
        HAS="['Report','Repeats','Drafts','Names','Season','Tell','Write'].map(n=>window['__bazaarShell'+n]?1:0).join('')"
        site_at('/'); r=ours(HAS); ok('as it comes',r=='0011000',r); site_at('/',S('theme','cats')+B('report_cards','true')+B('hide_repeats','true')+B('keep_drafts','false')+B('look_alikes','false')+B('tell_names','true')); r=ours(HAS); ok('with other switches',r=='1100110',r); ok('and the cats are there',count('.bz')>0)
    @step('nothing went wrong on the pages')
    def _(): r=log('ERROR|missing'); ok('the log has no error',not r,r[:5])
if part('wall'): # our code apart from the site's, and a phone that can't do that
    sh('cmd uimode night yes'); world(pages={**PAGES,'/listing/a1/':M.listing()}); OUT="Object.getOwnPropertyNames(window).filter(k=>/bazaarShell/.test(k)).sort().join()"; AMONG='__bazaarShellAmong,__bazaarShellQuiet,__bazaarShellReconnect,__bazaarShellSave'; NAME='Wall between our code and the site'
    SECRETS=S('hidden','Newbie\nHiddenperson')+S('followed','Followedperson')+S('notes',json.dumps({'notedperson':{'name':'Notedperson','text':'secretnote','kind':'bad','changed':1}}))+S('listing_words','listingword')+S('trollbox_words','trollword')+B('hide_repeats','true')
    def box(): return page("[document.querySelector('.trollbox').classList.contains('trollbox-hide')?'closed':'open',document.documentElement.classList.contains('bazaar-shell-trollbox-full')?'full':'small'].join()")
    def menu(): press("document.getElementById('bazaar-shell-button')",2.5)
    say('web view',WEBVIEW.strip(),'with a wall' if WALLED else 'without one')
    @step('where our code runs')
    def _():
        site_at('/'); ok('it is there',until("!!document.getElementById('bazaar-shell-button')")); r=page(OUT)
        if WALLED: ok('behind the wall, and only four files are not',r==AMONG,r); ok('the log says so',not log('ERROR'),log('ERROR')[:3])
        else: ok('among the scripts of the site, although the wall is asked for','__bazaarShellWords' in r and 'Among' not in r,r)
        ok('the line to the app is out of reach',page('typeof window.bazaarShell')=='undefined'); ok('our code sees the page',ours("typeof __bazaarShell+document.querySelectorAll('.listings-product').length")=='boolean5')
        ok('the connections are watched',page('window.WebSocket.name')=='Tracked',page('window.WebSocket.name'))
    @step('what the site can read')
    def _():
        site_at('/',SECRETS,9); ok('someone you hide is gone',until("[...document.querySelectorAll('.listings-product')].filter(e=>/Newbie/.test(e.textContent)&&getComputedStyle(e).display!=='none').length",0)==0)
        # The site's code changes what ours might call, new things arrive, and then it looks everywhere it can.
        page('''(()=>{const got=window.__got=[];let busy=false;const show=(x)=>typeof x==='string'?x:x instanceof Set||Array.isArray(x)?[...x].join('|'):'';
for(const [o,ks] of [[Array.prototype,['forEach','map','filter','indexOf','includes','some','concat','join']],[Set.prototype,['has','add','forEach']],[Map.prototype,['get','has']],[String.prototype,['toLowerCase','indexOf','replace','split']],[RegExp.prototype,['test','exec']],[Object,['keys','assign']],[Element.prototype,['matches','closest','querySelectorAll','setAttribute']]])
for(const k of ks){const was=o[k];o[k]=function(...a){if(!busy&&got.length<20000){busy=true;try{got[got.length]=show(this)+' '+a.map(show).join(' ')}catch{}busy=false}return Reflect.apply(was,this,a)}}
for(const q of ['.listings-product','.trollbox-message']){const e=document.querySelector(q);if(e)e.after(e.cloneNode(true))}})();0''')
        page("tb.add([{id:1,username:'ann',content:'hello there',date:1700000000}]);0"); time.sleep(3)
        r=page('''(()=>{const s=(window.__got.join(' ')+document.adoptedStyleSheets.flatMap(s=>[...s.cssRules].map(r=>r.cssText)).join(' ')+document.documentElement.outerHTML+JSON.stringify(localStorage)+JSON.stringify(sessionStorage)).toLowerCase();return ['hiddenperson','followedperson','notedperson','secretnote','listingword','trollword'].filter(w=>s.includes(w)).join()})()''')
        if WALLED: ok('none of your names and words',r=='',r)
        else: say('  without a wall it gets at',r or 'nothing'); ok('but not at who you hide',r is not None and 'hiddenperson' not in r,r)
    @step('the app reaches the page')
    def _():
        site_at('/'); page("document.querySelector('.trollbox').style.display='block';0"); menu(); shot('menu'); tap('^Trollbox$',0,2.5); r=box(); ok('Trollbox in the menu opens it over the whole screen',r=='open,full',r)
        sh('input keyevent 4'); time.sleep(2); r=box(); ok('Back makes it small again',r.endswith('small'),r); ok('and stays on the page',page('location.pathname')=='/')
        press("document.querySelector('.listings-product-title a')",8); r=page('location.pathname'); ok('a listing opens',r.startswith('/listing/'),r); sh('input keyevent 4'); time.sleep(3)
        page("document.querySelector('.trollbox').style.display='block';0"); menu(); tap('^Trollbox$',0,2.5); r=box(); ok('the page behind it still listens',r=='open,full',r)
    @step('hiding someone on an open page')
    def _():
        site_at('/forum/topic/9/'); page('window.__stay=1'); p=phone.at("document.querySelector('#post_2 .forum-post-username a')"); time.sleep(.5); sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(1.5); shot('person'); tap('^Hide$',0,1.5); tap('^Hide$',0,2)
        r=until("getComputedStyle(document.getElementById('post_2')).display",'none'); ok('their post is gone at once',r=='none',(r,pref('hidden'))); ok('without loading the page again',page('window.__stay')==1); ok('the others stay',shown('.forum-post')==1,shown('.forum-post'))
    @step('holding the forum icon')
    def _():
        NEWS=[dict(topic=9001,title='Brand new',section='discussion',who='',page=1,post=0,thread=True,at=2),dict(topic=8,title='Old one',section='help',who='Sam',page=1,post=99,thread=False,at=1)]; ICON="document.querySelector('.bazaar-shell-forum-icon a')"; MENU="[...document.querySelectorAll('.bazaar-shell-menu>*')].map(e=>e.textContent)"
        site_at('/',S('forum_new',json.dumps(NEWS))); ok('the icon has its dot',until("!!document.querySelector('.bazaar-shell-forum-icon.bazaar-shell-new')")); p=phone.at(ICON); sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(1.5); shot('forum_menu')
        r=page(MENU); ok('a small menu, and the page stays',r==['2 things are new for you','Clear','Open forum'] and page('location.pathname')=='/',(r,page('location.pathname')))
        p=phone.at("document.querySelector('.bazaar-shell-menu button')"); sh(f'input tap {p[0]} {p[1]}'); time.sleep(2); r=[page(MENU),shown('.bazaar-shell-forum-icon.bazaar-shell-new'),pref('forum_new'),page('location.pathname')]; ok('Clear takes the dot away',r[0]==[] and r[1]==0 and 'Brand new' not in str(r[2]) and r[3]=='/',r)
        p=phone.at(ICON); sh(f'input tap {p[0]} {p[1]}'); r=until('location.pathname','/forum/'); ok('a tap opens the forum',r=='/forum/',r)
    @step('the switch')
    def _():
        site_at('/'); settings('dev'); r=inside("(()=>{const r=[...document.querySelectorAll('.row')].find(r=>r.querySelector('b')?.textContent.startsWith(%s)),i=r&&r.querySelector('input');return i&&[i.checked,i.disabled,r.textContent]})()"%json.dumps(NAME)); ok('it stands under Dev',bool(r),r); shot('dev')
        if not WALLED: ok('off, can\'t be pressed, and says why',bool(r) and r[0] is False and r[1] is True and 'too old' in r[2],r); return
        ok('on',bool(r) and r[0] is True and r[1] is False,r); tap('^'+NAME,2,2); go('MainActivity'); time.sleep(9); r=page(OUT); ok('off: the page loaded again, with our code among the scripts of the site','__bazaarShellWords' in r and 'Among' not in r,r); ok('  and it works',page("!!document.getElementById('bazaar-shell-button')"))
        menu(); ok('  the menu too',any('App settings' in t for t in texts())); sh('input keyevent 4'); settings('dev'); tap('^'+NAME,2,2); go('MainActivity'); time.sleep(9); r=page(OUT); ok('on again: behind the wall',r==AMONG,r); ok('  and it works',page("!!document.getElementById('bazaar-shell-button')"))
    @step('with JavaScript-free mode')
    def _(): site_at('/',B('js_free','true')); r=page(OUT); ok('nothing of ours is in either place',r=='' and ours('typeof __bazaarShell')=='undefined',r); site_at('/'); ok('and it all comes back',until("!!document.getElementById('bazaar-shell-button')"))
    @step('nothing went wrong')
    def _(): r=log('ERROR|missing'); ok('the log has no error',not r,r[:5])
    @step('a page that did not load')
    def _():
        site_at('/'); sh('input keyevent 3'); adb('reverse','--remove','tcp:8080'); go('MainActivity',f'-a android.intent.action.VIEW -d {SITE}/search/'); time.sleep(9); shot('offline'); r=texts('.'); ok('the app says so',bool(r),r[:8]); say(adb('reverse','tcp:8080','tcp:8080')); view('/',9); ok('and the next page has our code',until("!!document.getElementById('bazaar-shell-button')"))
if part('chat'):
    now=int(time.time()); said=lambda i,n,t: {'id':i,'username':n,'content':t,'date':now-1000+i}
    PAGES.update({p:M.page('') for p in ('/rss','/rss/','/wishlist/','/forum/')}) # what a check looks at too. Empty here
    def opened(): # the box is there as soon as the site is connected, and an alert opens it
        view_='[location.pathname,document.querySelector(".trollbox").classList.contains("trollbox-hide")?"closed":"open"]'; page("document.querySelector('#trollbox').style.display='block';0"); r=until(view_,['/','open']); return r==['/','open'],r
    WATCH=EVERY+S('searches','tractor')+S('words_not_listings','tractor')+S('words_trollbox','tractor')+I('chat_every',15)+S('hidden','Mallory')
    @step('words you watch for')
    def _():
        world(pages=PAGES,trollbox=[said(i,'ann',f'message {i}') for i in range(1,40)]); site_at('/',WATCH); flip('last_chat',0); check(); ok('the first look only learns',not [a for a in alerts() if a[3]=='words'],alerts())
        world(trollbox=[said(i,'ann',f'message {i}') for i in range(1,40)]+[said(40,'ben','who wants a TRACTOR?'),said(41,'mallory','my tractor is better'),said(42,'cleo','tractors are fun')]); flip('last_chat',0); check()
        a=came('tractor|TRACTOR'); ok('one alert, for the whole word, not from people you hide',len([x for x in alerts() if x[3]=='words' and x[2] and 'ractor' in x[2].lower()])==1 and 'who wants a TRACTOR?' in str(a),alerts())
        shade(); shot('word'); tap('wants a TRACTOR',0,3); ok('a tap opens the box',*opened()); flip('last_chat',0); n=len(alerts()); check(); ok('and it comes once',not [x for x in alerts() if x[3]=='words' and x[0] and 'ractor' in str(x[1]).lower()],alerts())
    @step('people you follow in the trollbox')
    def _():
        mine=S('followed','Ben\nCleo')+S('follow_trollbox','Ben')+I('chat_every',15); old=[said(i,'ann',f'message {i}') for i in range(1,40)]; ours=lambda: [x for x in alerts() if x[3]=='said' and x[2]]
        world(pages=PAGES,trollbox=old); site_at('/',EVERY+mine); flip('last_chat',0); check(); ok('the first look only learns',not ours(),alerts())
        world(trollbox=old+[said(40,'Ben','first line'),said(41,'Cleo','not ticked for me'),said(42,'Ben','second line')]); flip('last_chat',0); check(); a=came('second line'); ok('one alert for the person, with both messages',len(ours())==1 and 'first line' in str(a)+str(ours()),alerts())
        world(trollbox=old+[said(40,'Ben','first line'),said(42,'Ben','second line'),said(43,'Ben','third line')]); flip('last_chat',0); check(); came('third line'); ok('what comes next goes into the same alert',len(ours())==1,alerts()); shade(); shot('said'); tap('third line',0,3); ok('a tap opens the box',*opened())
    @step('the saved chat')
    def _():
        world(trollbox=[said(i,'ann','coffee' if i%2 else f'tea {i}') for i in range(1,31)]); site_at('/',WATCH+B('chat_plain','true')); flip('last_chat',0); check(); world(trollbox=[said(i,'ann','coffee' if i%2 else f'tea {i}') for i in range(1,51)]); flip('last_chat',0); check()
        settings('chat'); r=inside("JSON.parse(bazaarSettings.chat('count',''))"); ok('checks save what was said',isinstance(r,list) and r[0]>=20,r); r=inside("JSON.parse(bazaarSettings.chat('search','coffee')).length"); ok('and it can be searched',isinstance(r,int) and r>=5,r)
    @step('with 100,000 messages')
    def _():
        import sqlite3,random; random.seed(7); W='monero coffee radio laptop seeds honey Lisbon trade escrow wallet node coin market stamp letter paper'.split(); N=100000; DB='/data/data/app.bazaarshell/databases'
        if os.path.exists('t.db'): os.remove('t.db')
        d=sqlite3.connect('t.db'); d.executescript("CREATE TABLE android_metadata(locale TEXT);INSERT INTO android_metadata VALUES('en_US');CREATE TABLE prints(print INTEGER PRIMARY KEY, id INTEGER NOT NULL, at INTEGER NOT NULL);CREATE INDEX prints_at ON prints(at);CREATE TABLE said(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL);CREATE INDEX said_at ON said(at);PRAGMA user_version=1;")
        d.executemany('INSERT INTO said VALUES(?,?,?,?)',((i,now-(N-i)*12,f'user{i%900}',' '.join(random.choice(W) for _ in range(6+i%12))+f' {i}') for i in range(N))); d.executemany('INSERT INTO prints VALUES(?,?,?)',((random.randrange(2**53),i,now-(N-i)*12) for i in range(N))); d.commit(); d.close()
        put(BASE+WATCH+B('chat_plain','true')+I('chat_keep',7)+L('last_sweep',int(time.time()*1000))); adb('push','t.db','/data/local/tmp/t.db'); sh(f'mkdir -p {DB}; rm -f {DB}/trollbox.db*; cp /data/local/tmp/t.db {DB}/trollbox.db; U=$(stat -c %u /data/data/app.bazaarshell); chown -R $U:$U {DB}; restorecon -R {DB}')
        settings('chat',4); TIME="((w,m)=>{const t=performance.now(),r=JSON.parse(bazaarSettings.chat(w,m));return [Math.round(performance.now()-t),r.length]})"
        for w in ('','coffee','user77 honey','zebra'): r=min(inside(f"{TIME}('search',{json.dumps(w)})") for _ in range(3)); say('  search',repr(w),'ms and hits',r); ok(f'a search for "{w}" takes less than two seconds',r[0]<2000,r)
        flip('last_sweep',1); flip('last_chat',0); check(60); settings('chat'); r=inside("JSON.parse(bazaarSettings.chat('count',''))"); say('left',r); n=r[0]; ok('the daily cleanup leaves the last seven days',45000<n<55000,r); r=log('ERROR'); ok('no error in the log',not r,r[:4])
if part('looks'):
    SCENE="({n:document.querySelectorAll('.bz').length,mode:(document.documentElement.className.match(/(dark|light)-mode/)||[])[1],wide:document.documentElement.scrollWidth-innerWidth,font:getComputedStyle(document.querySelector('h2')||document.body).fontFamily.slice(0,24)})"
    world(pages=PAGES)
    @step('the new themes')
    def _():
        put(BASE)
        try: view('/',9); page('1')
        except Exception as e: say('once more after',repr(e)); time.sleep(25) # as in begin(): a new emulator updates itself and takes the app down
        for th,light in (('cryptonote',1),('solarpunk',1),('lunarpunk',0),('citizenfour',1),('cats',0),('cats-day',1),('zone',0)):
            put(S('theme',th)+B('keep_log','true')); view('/',10); r=page(SCENE); ok(th,isinstance(r,dict) and r['n']>0 and r['mode']==('light' if light else 'dark') and r['wide']<=0,r); shot(th); r=log('ERROR'); ok('  without an error',not r,r[:3]); ok('  and the app is still there',bool(sh('pidof app.bazaarshell').strip()))
    @step('a theme that changes by the hour')
    def _():
        hour=int(sh('date +%H')); put(S('theme','solarpunk')+S('theme_changes',json.dumps({'solarpunk':{'dusk':'on'}}))+B('keep_log','true')); view('/',10); r=page(SCENE); ok(f'at {hour} it is '+('light' if 7<=hour<19 else 'dark'),r['mode']==('light' if 7<=hour<19 else 'dark'),r); r=log('ERROR'); ok('no error',not r,r[:3])
    @step('app icons')
    def _():
        put(BASE); settings('icon'); r=texts('.'); ok('the picker shows the three groups',all(any(g in t for t in r) for g in ('Like the website','Pirate parrot','Pirate logo')),r[:30]); shot('icons'); r=sh('dumpsys package app.bazaarshell | grep -A3 enabledComponents'); say('  on now',r.strip()[:200])
if part('before'): # an update must not lose anything you set up
    import json as J
    OLD=J.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','settings_before.json'),encoding='utf8'))
    def xml(): return ''.join(B(k,str(v).lower()) if isinstance(v,bool) else I(k,v) if isinstance(v,int) else S(k,v) for k,v in OLD['stored'].items() if k not in ('instant','by_schedule'))
    @step('settings of the last release')
    def _():
        world(pages=PAGES); put(xml()); view('/',10); r=page("({left:Math.round(document.querySelector('.trollbox').getBoundingClientRect().left),mode:(document.documentElement.className.match(/(dark|light)-mode/)||[])[1]})"); shot('before'); now=prefs(); lost=[]
        for k,v in OLD['stored'].items():
            if k in ('instant','by_schedule'): continue
            x=pref(k); got=html.unescape(x[2]) if isinstance(v,str) and x[2] else x[1]
            if (got or '')!=(str(v).lower() if isinstance(v,bool) else str(v)): lost.append((k,v,got))
        ok(f"{len(OLD['stored'])-2} settings are still what they were",not lost,lost); ok('the theme is the one you had',r['mode']=='dark',r)
        settings('alerts'); r=inside('document.documentElement.className'); ok('the look of the settings too','look-office' in r,r)
    @step('someone who never changed a thing')
    def _(): put(''); view('/',9); ok('a look-alike of JAnon is marked without being asked',count('.bazaar-shell-alike')==1); settings('alerts'); r=inside("document.documentElement.className"); ok('the settings come with pictures','look-pictures' in r,r)
done()
