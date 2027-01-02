"""New parts of the pages: everything here runs against site_copy, never against the real site. A report above all must not go there.

  python everyday.py forum    the icon, red dots, the list of what is new, and following a section
  python everyday.py write    the buttons for BBCode, the preview and the hints
  python everyday.py report   the flag on a card and the button on a listing's page, with the site's form
  python everyday.py chat     a connection that died without a word, and the site's red lines about it
  python everyday.py follow   what you follow of someone
  python everyday.py look     fonts, page widths, pictures for listings without a photo, cursors, and theme codes
  python everyday.py map      the Monero Map with a backslash in someone's text
  python everyday.py old      settings and a backup from version 0.1.98
"""
import asyncio,sys,json,browser,site_copy
S=site_copy.S; SITE='https://xmrbazaar.com'
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:600],flush=True); ok.bad+=not good
ok.bad=0
FORM='''<html class="dark-mode"><body><div class="header"></div><div class="main"><form method="post" action="https://xmrbazaar.com/report-listing/%s/"><input type="hidden" name="action" value="report_listing"><input type="hidden" name="token" value="t1">
<select name="report_reason"><option value="">Pick</option><option value="remove_spam">Spam</option><option value="remove_inappropriate">Inappropriate</option></select><textarea name="report_text"></textarea><button>Send</button></form></div></body></html>'''
async def main():
    what=sys.argv[1]; b=browser.B(); await b.start(size=(1300,900)); w=await b.worker()
    save=lambda o: w.js('Shell.save(%s)'%json.dumps(o)); state=lambda k: w.js("chrome.storage.local.get('state_%s').then(r=>r['state_%s']??null)"%(k,k))
    await save({'theme':'site-dark','check_every':0})
    if what=='forum':
        S['account']={'items':[],'messages':False}
        p=await b.tab(SITE+'/login-now/',.6); await p.go(SITE+'/forum/',1.4)
        ids=await p.js("[...document.querySelectorAll('.forum-category + .forum-topics .forum-topic-title a')].map(a=>[Number(a.pathname.split('/')[3]),a.closest('.forum-topics').previousElementSibling.querySelector('a').pathname.split('/')[2]])"); top=max(i for i,_ in ids); high,section=max(ids)
        ok('forum icon in the header, right of the bell',await p.js("(()=>{const l=[...document.querySelectorAll('.header-nav-links>li')].map(x=>x.className);return l.findIndex(c=>/shell-forum/.test(c))-l.findIndex(c=>/notifications/.test(c))})()")==1)
        await p.js("[...document.querySelectorAll('.bazaar-shell-follow')].find(x=>x.parentElement.querySelector('a[href*=\"/%s/\"]')).click()"%section); await asyncio.sleep(.6)
        r=await w.js("Shell.load().then(s=>s.sections)"); ok('Follow keeps the section',r==[section],r); r=await state('forum_from'); ok('counts from now on',r==top,(r,top))
        # one of them gets newer than what was known, as if it had been started since
        await w.js("chrome.storage.local.set({state_forum_from:%d,state_forum_opened:[],state_forum_new:null})"%(high-1)); await p.go(SITE+'/forum/',1.4)
        r=await p.js("({red:!!document.querySelector('.bazaar-shell-new'),dots:document.querySelectorAll('.forum-topic .bazaar-shell-dot').length,box:document.querySelector('.bazaar-shell-news')?.innerText})"); ok('a new thread gets a dot and turns the icon red',r['red'] and r['dots']==1,r)
        r=await state('forum_new'); ok('and the extension remembers it',r and r[0]['topic']==high,r)
        await w.js("(async()=>{const n=(await chrome.storage.local.get('state_forum_new')).state_forum_new;n.push({topic:7,title:'Old topic, new post',section:'help',who:'Sam',page:2,post:99,thread:false,at:1});await chrome.storage.local.set({state_forum_new:n})})()"); await asyncio.sleep(.5)
        r=await p.js("document.querySelector('.bazaar-shell-news')?.innerText"); ok('what is not on this page stands in a list, without a reload',r and 'New post by Sam' in r,r); await p.shot('everyday_forum.png')
        S['pages']['/forum/topic/7/']=open(site_copy.W+'/topic.html',encoding='utf8').read(); await p.go(SITE+'/forum/topic/7/?p=2',1.2); r=await state('forum_new'); ok('opening it takes it off',all(n['topic']!=7 for n in r or []),r)
        await p.go(SITE+'/forum/',1.2); await p.js("[...document.querySelectorAll('.bazaar-shell-news button')].find(x=>x.textContent==='Clear').click()"); await asyncio.sleep(.5)
        r=[await state('forum_new'),await p.js("document.querySelectorAll('.bazaar-shell-dot').length+!!document.querySelector('.bazaar-shell-new')")]; ok('Clear takes all away',not r[0] and r[1]==0,r); await p.go(SITE+'/forum/',1.2); r=await p.js("document.querySelectorAll('.bazaar-shell-dot').length"); ok('and it stays that way',r==0,r)
        await p.go(SITE+'/forum/discussion/',1.2); r=await p.js("[document.querySelectorAll('.bazaar-shell-follow').length,document.querySelector('.bazaar-shell-follow')?.textContent]"); ok("a section's own page has the button too",r[0]==1,r)
        # Taking the dot away without a visit: a right click on the icon, from any page. A plain click still opens the forum.
        NEWS=[{'topic':9001,'title':'Brand new','section':'discussion','who':'','page':1,'post':0,'thread':True,'at':2},{'topic':8,'title':'Old one','section':'help','who':'Sam','page':1,'post':99,'thread':False,'at':1}]
        AT="(()=>{const r=document.querySelector('.bazaar-shell-forum-icon a').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"
        MENU="(()=>{const m=document.querySelector('.bazaar-shell-menu');if(!m)return null;const r=m.getBoundingClientRect();return {text:[...m.children].map(x=>x.textContent),on:document.activeElement.textContent,inside:r.left>=0&&r.right<=document.documentElement.clientWidth&&r.top>=0&&r.bottom<=innerHeight,top:!!document.elementFromPoint(r.left+20,r.bottom-12).closest('.bazaar-shell-menu')}})()"
        lit=lambda q: q.js("!!document.querySelector('.bazaar-shell-forum-icon.bazaar-shell-new')")
        news=lambda l: w.js('chrome.storage.local.set({state_forum_new:%s})'%json.dumps(l))
        for theme,size in (('site-dark',(1300,900)),('site-light',(360,700)),('matrix',(412,800))):
            await save({'theme':theme,'check_every':0}); await news(NEWS); q=await b.tab(SITE+'/',1.4,size=size); x,y=await q.js(AT); await q.click(x,y,'right'); await asyncio.sleep(.3); r=await q.js(MENU)
            ok(f'a right click on the icon opens a small menu: {theme}, {size[0]} wide',r==dict(text=['2 things are new for you','Clear','Open forum'],on='Clear',inside=True,top=True),r); await q.shot(f'everyday_menu_{theme}.png')
        await q.key('ArrowDown'); r=(await q.js(MENU) or {}).get('on'); ok('the arrow keys go through it',r=='Open forum',r); await q.key('Escape'); ok('Escape closes it, and the icon has the focus',await q.js("!document.querySelector('.bazaar-shell-menu')&&document.activeElement.matches('.bazaar-shell-forum-icon a')"))
        await q.click(x,y,'right'); await asyncio.sleep(.2); await q.click(30,500); await asyncio.sleep(.2); r=[await q.js(MENU),await lit(q)]; ok('a click elsewhere closes it and changes nothing',r==[None,True],r)
        await q.go(SITE+'/search/',1.3); x,y=await q.js(AT); await q.click(x,y,'right'); await asyncio.sleep(.3); await q.js("document.activeElement.click()"); await asyncio.sleep(.6)
        r=[await q.js(MENU),await lit(q),await state('forum_new'),await state('forum_from'),await q.js('location.pathname')]; ok('Clear takes the dot away, far from the forum',r==[None,False,None,9001,'/search/'],r)
        await q.js("window.__asked=null;document.querySelector('.bazaar-shell-forum-icon a').addEventListener('contextmenu',e=>{setTimeout(()=>window.__asked=e.defaultPrevented)});0"); await q.click(x,y,'right'); await asyncio.sleep(.3); r=[await q.js(MENU),await q.js('window.__asked')]; ok('with nothing new the browser keeps its own menu',r==[None,False],r)
        await q.key('Escape'); await news([dict(NEWS[1],post=100)]); await asyncio.sleep(.5); ok('the next new post lights it again',await lit(q)); await q.click(x,y); await asyncio.sleep(1.2); r=await q.js('location.pathname'); ok('a plain click opens the forum, also with the dot on',r=='/forum/',r)
        await news(NEWS); await q.go(SITE+'/forum/',1.3); x,y=await q.js(AT); await q.click(x,y,'right'); await asyncio.sleep(.3); await q.js("document.activeElement.click()"); await asyncio.sleep(.5); r=await q.js("document.querySelectorAll('.bazaar-shell-dot,.bazaar-shell-news').length"); ok('on the forum the dots at the threads go too',r==0 and not await lit(q),r)
        # It looks like the site's New Topic beside it, in every theme and size, and stays that size when it's pressed.
        LIKE='''(()=>{const a=document.querySelector('.bazaar-shell-follow'),b=document.querySelector('a.forum-new-topic-button'),x=a.getBoundingClientRect(),y=b.getBoundingClientRect(),f=getComputedStyle(a),g=getComputedStyle(b);
return {off:['height','borderRadius','fontSize','fontWeight','fontFamily','padding','lineHeight','borderWidth',...(a.ariaPressed==='true'?['backgroundColor','color','borderColor']:[])].filter(k=>f[k]!==g[k]),line:Math.abs(x.top-y.top),gap:y.left-x.right,wide:x.width,on:a.ariaPressed==='true',filled:f.backgroundColor!=='rgba(0, 0, 0, 0)',out:y.right-innerWidth}})()'''
        good=lambda r: not r['off'] and r['line']<1 and 6<=r['gap']<=14 and r['filled']==r['on'] and r['out']<=0
        for theme,size in (('site-dark',(412,800)),('site-light',(1200,800)),('matrix',(412,800)),('christmas',(360,700)),('cats-day',(1200,800)),('site-dark',(320,640))):
            await save({'theme':theme,'check_every':0}); q=await b.tab(SITE+'/forum/discussion/',1.2,size=size); one=await q.js(LIKE); await q.js("document.querySelector('.bazaar-shell-follow').click()"); await asyncio.sleep(.5); two=await q.js(LIKE)
            ok(f'Follow is a twin of New Topic: {theme}, {size[0]} wide',good(one) and good(two) and one['on']!=two['on'] and one['wide']==two['wide'],(one,two))
        # Our other buttons beside the site's. Follow and Hide are in a closed part of the page, which only the debugger can look into.
        BUTTONS="""function(){const g=(e)=>{const c=getComputedStyle(e);return [c.fontSize,c.fontWeight,c.borderRadius,c.borderWidth,c.lineHeight,c.paddingTop,e.offsetHeight]},x=document.createElement('a');x.className='button '+(this.id==='bazaar-shell-forum'?'forum-new-topic-button':'');x.textContent='New Topic';document.querySelector('.main').append(x);const site=g(x);x.remove();
const c=getComputedStyle(this),r=this.getBoundingClientRect();return {text:this.textContent,same:String(g(this))===String(site),ours:g(this),site,filled:c.backgroundColor!=='rgba(0, 0, 0, 0)',lines:Math.round((r.height-2-2*parseFloat(c.paddingTop))/parseFloat(c.fontSize)),out:r.right-document.documentElement.clientWidth,top:r.top,cut:this.scrollWidth>this.offsetWidth}}"""
        async def look(q,names):
            await q.cmd('DOM.enable'); root=(await q.cmd('DOM.getDocument',depth=-1,pierce=True))['root']; found=[]
            def walk(n):
                a=n.get('attributes') or []; a=dict(zip(a[::2],a[1::2])); k=(a.get('id','')+' '+a.get('class','')).split()
                if n['nodeName']=='BUTTON' and any(x in k for x in names): found.append(n['backendNodeId'])
                for c in (n.get('children') or [])+(n.get('shadowRoots') or []): walk(c)
            walk(root); out=[]
            for i in found: o=(await q.cmd('DOM.resolveNode',backendNodeId=i))['object']['objectId']; out.append((await q.cmd('Runtime.callFunctionOn',objectId=o,functionDeclaration=BUTTONS,returnByValue=True))['result']['value'])
            return out
        fine=lambda r,n: len(r)==n and all(x['same'] and x['lines']==1 and x['out']<=0 and not x['cut'] for x in r)
        for theme,size,more in (('site-dark',(412,800),{}),('site-light',(1200,800),{'hidden':'SoulReaver','followed':'Ann'}),('matrix',(320,640),{'hidden':'SoulReaver\nAnn'})):
            await save({'theme':theme,'check_every':0,'hidden':None,'followed':None}); await save(more)
            for path,names,n in (('/user/SoulReaver/',('follow','hide'),2),('/listing/TEST/',('follow','hide'),2),('/forum/',('bazaar-shell-forum',),1)):
                q=await b.tab(SITE+path,1.3,size=size); r=await look(q,names); ok(f"{' and '.join(x['text'] for x in r)}: like the site's buttons, {path} in {theme}, {size[0]} wide",fine(r,n),r)
                if 'hidden' in more and path.startswith('/user/'): ok('  and filled, since this one is hidden',[x['filled'] for x in r]==[False,True] and r[1]['text']=='Hidden, change',r)
            q=await b.tab(SITE+'/user/SoulReaver/',1.3,size=size); r=await q.js("(()=>{const x=document.querySelector('#bazaar-shell-reviews button');return [("+BUTTONS+").call(x)]})()"); ok(f'Count the reviews: like them too, in {theme}',fine(r,1) and not r[0]['filled'],r)
        await save({'hidden':None,'followed':None})
        S['pages']['/forum/long/']=open(site_copy.W+'/section.html',encoding='utf8').read().replace('>Discussion<','>Privacy, Security and Everything Else About Monero<')
        await q.go(SITE+'/forum/long/',1.2); r=await q.js(LIKE); ok('and a long name wraps above both',good(r),r)
        await q.go(SITE+'/forum/',1.2); r=await q.js("[...document.querySelectorAll('.forum-category-title')].map(t=>{const b=t.querySelector('.bazaar-shell-follow'),c=getComputedStyle(b),w=t.offsetHeight;b.style.display='none';const n=t.offsetHeight;b.style.display='';return [c.borderRadius,w-n]})"); ok('small ones have the same corners, and make no row much higher',all(x[0]=='5px' and x[1]<=8 for x in r),r)
    if what=='write':
        page=open(site_copy.W+'/topic.html',encoding='utf8').read(); S['pages']['/forum/topic/29/']=page.replace('<div class="main">','<div class="main"><form style="max-width:700px"><textarea id="content" name="content" maxlength="25000"></textarea></form>',1)
        p=await b.tab(SITE+'/forum/topic/29/',1.4); B="document.querySelector('#content')"; press=lambda t: p.js("[...document.querySelectorAll('.bazaar-shell-bb button')].find(x=>x.textContent==='%s').click()"%t)
        ok('buttons above the box',await p.js("[...document.querySelectorAll('.bazaar-shell-bb[role=toolbar] button')].map(x=>x.textContent).join()")=='B,U,Link,Picture,Preview,?')
        await p.js(f"{B}.scrollIntoView();{B}.focus()"); await p.type('Hello nice world'); await p.js(f"{B}.setSelectionRange(6,10)"); await press('B'); r=await p.js(B+'.value'); ok('bold',r=='Hello [b]nice[/b] world',r)
        await press('B'); r=await p.js(B+'.value'); ok('bold again takes it away',r=='Hello nice world',r)
        await p.js(f"{B}.setSelectionRange(11,16)"); await press('Link'); await p.type('getmonero.org'); await p.js("[...document.querySelectorAll('.bazaar-shell-ask button')][0].click()"); r=await p.js(B+'.value'); ok('link',r=='Hello nice [url=https://getmonero.org]world[/url]',r)
        await p.js(f"{B}.value='a [b]c <img src=x onerror=window.__bad=1> [url=javascript:alert(1)]x[/url] [url=https://a.org]ok[/url]';{B}.dispatchEvent(new Event('input',{{bubbles:true}}))"); await press('Preview'); await asyncio.sleep(.6)
        r=await p.js("(()=>{const v=document.querySelector('.bazaar-shell-preview');return {hint:document.querySelector('.bazaar-shell-hint').textContent,links:[...v.querySelectorAll('a')].map(a=>a.href),img:v.querySelectorAll('img').length,bad:window.__bad||0}})()"); ok('preview runs nothing, and an open tag is mentioned','[b]' in r['hint'] and r['links']==['https://a.org/'] and r['img']==0 and r['bad']==0,r); await p.shot('everyday_write.png')
        await p.js("document.querySelector('.bazaar-shell-bb .bz-q').click()"); ok('the question mark explains it',await p.js("!document.querySelector('.bazaar-shell-tip').hidden"))
    if what=='report':
        S['account']={'items':[],'messages':False}; await save({'report_cards':True,'report_page':True,'report_wait':3})
        p=await b.tab(SITE+'/login-now/',.6); await p.go(SITE+'/',1.6); ID="(document.querySelector('.listings-product a[href*=\"/listing/\"]').pathname.split('/')[2])"; one=await p.js(ID); S['pages'][f'/report-listing/{one}/']=FORM%one; S['posts'].clear()
        FLAG="document.querySelector('.listings-product .bazaar-shell-flag').click()"; many=await p.js("document.querySelectorAll('.listings-product').length")
        r=await p.js("(()=>{const f=document.querySelector('.bazaar-shell-flag'),c=f.parentElement,l=c.querySelector('.listing-badge');const a=f.querySelector('svg').getBoundingClientRect(),q=l&&l.getBoundingClientRect();return q?[a.top-q.bottom,(a.left+a.right-q.left-q.right)/2]:[1,0]})()"); ok('right under the lock',0<=r[0]<=8 and abs(r[1])<3,r)
        await p.js(FLAG); await asyncio.sleep(.5); await p.shot('everyday_report.png'); await p.js("[...document.querySelectorAll('.bazaar-shell-reporting button')][0].click()"); await asyncio.sleep(3.2); ok('Undo sends nothing',not S['posts'],S['posts'])
        await p.js(FLAG); await asyncio.sleep(3.6); r=S['posts']; ok('after the wait it goes out once, with the right reason',len(r)==1 and r[0][0]==f'/report-listing/{one}/' and 'report_reason=remove_inappropriate' in r[0][1] and 'token=t1' in r[0][1],r)
        await asyncio.sleep(1.4); r=await p.js("document.querySelectorAll('.listings-product').length"); ok('and the card goes away',r==many-1,(many,r))
        S['posts'].clear(); two=await p.js(ID); S['pages'][f'/report-listing/{two}/']=FORM%two; await p.js(FLAG); await asyncio.sleep(1); await p.go(SITE+'/search/',1); r=S['posts']; ok('leaving the page sends it now',len(r)==1 and two in r[0][0],r)
        S['posts'].clear(); S['pages']['/report-listing/TEST/']='<html><body><div class="main">Something else</div></body></html>'; await p.go(SITE+'/listing/TEST/',1.2); await p.js("document.querySelector('.bazaar-shell-report button').click()"); await asyncio.sleep(4); r=[S['posts'],await p.js('location.pathname')]; ok("a form that looks different: opens the site's page",not r[0] and r[1]=='/report-listing/TEST/',r)
    if what=='chat':
        p=await b.tab(SITE+'/about/',.6)
        S['pages']['/quiet/']="""<html class="dark-mode"><head><script>
        window.shown=[];function trollbox_show_error(t){shown.push('troll '+t)} async function show_error(h,i,t){shown.push(h+' '+t)}
</script></head><body><div class="header"></div><div class="main"></div><div class="trollbox"><div id="trollbox"><div id="trollbox_error"></div><div class="trollbox-messages"></div></div></div>
        <script>var trollbox_globals={user_guid:'guest',session_token:'x'};function trollbox_websocket_connect(){return new Promise(r=>{const s=trollbox_globals.socket=new WebSocket('https://xmrbazaar.com/ws/tb/');s.onopen=()=>r(true);s.onclose=()=>trollbox_show_error('No connection to WebSocket');s.onmessage=()=>{}})}
        function trollbox_action_fetch_messages(){} function trollbox_clear_errors(){} function trollbox_action_send_ping(){} function trollbox_inactivity_timer_update(){} trollbox_websocket_connect()</script></body></html>"""
        # A real connection to site_copy. The page tells the browser it is online again, which makes the extension ask.
        again="window.dispatchEvent(new Event('online'))"; await save({'quiet_socket':True}); await asyncio.sleep(.5); await p.go(SITE+'/quiet/',1.2); await p.cmd('Page.bringToFront'); many=lambda: len(S.get('ws',[]))
        ok('one connection',many()==1,many()); await p.js(again); await asyncio.sleep(1.6); r=S['ws'][0]['got']; ok('asks for a sign of life',r==['ping'],r)
        await asyncio.sleep(5); ok('a living connection stays',many()==1,many())
        S['silent']=True; await p.js(again); await asyncio.sleep(1.5); S['silent']=False; await asyncio.sleep(6); r=[many(),await p.js("shown")]; ok('a dead one gets replaced, without a red line',r==[2,[]],r)
        S['ws'][-1]['drop'](); await asyncio.sleep(.6); r=await p.js("shown"); ok('a closed one stays quiet',r==[],r); await p.js("trollbox_show_error('Please log in');show_error('show','x','Wrong code')"); r=await p.js('shown'); ok('other messages show at once',r==['troll Please log in','show Wrong code'],r)
        await save({'quiet_socket':False}); await asyncio.sleep(.4); await p.go(SITE+'/quiet/',1); S['ws'][-1]['drop'](); await asyncio.sleep(.6); r=await p.js('shown'); ok('with the switch off the line shows',r==['troll No connection to WebSocket'],r)
    if what=='follow':
        p=await b.tab(SITE+'/user/SoulReaver/',1.4)
        await save({'followed':'SoulReaver','follow_not_forum':'SoulReaver'}); await asyncio.sleep(.5); r=await w.js("Shell.load().then(s=>[s.followsFor('SoulReaver'),s.followedFor('listings'),s.followedFor('forum')])"); ok('one place only',r==[['listings'],['SoulReaver'],[]],r)
        await w.js("Shell.setFollows('SoulReaver',['forum'])"); r=await w.js("Shell.load().then(s=>s.followsFor('SoulReaver'))"); ok('the other one',r==['forum'],r)
        await w.js("Shell.setFollows('SoulReaver',[])"); r=await w.js("Shell.load().then(s=>s.followed)"); ok('nothing ticked stops it',r==[],r)
        await save({'follow_forum':False,'followed':'A\nB','follow_not_forum':None}); await w.js("Shell.setFollows('A',['listings','forum'])"); r=await w.js("Shell.load().then(s=>[s.followsFor('A'),s.followsFor('B')])"); ok('the old switch for everyone turns into one for each',r==[['listings','forum'],['listings']],r)
        # the question, on a profile and in the settings: what is ticked, what you read then, and what it means for people you follow already
        await save({'followed':None,'follow_not_listings':None,'check_every':15}); await p.go(SITE+'/user/SoulReaver/',1.2); await p.cmd('DOM.enable'); DIALOG="(()=>{const d=%s;return d&&[...d.querySelectorAll('label')].map(l=>[l.querySelector('input').checked,l.querySelector('span').firstChild.textContent])})()"
        OPEN="Shell.load().then(s=>s.followsFor('SoulReaver'))"; q=await b.tab(await w.js("chrome.runtime.getURL('settings.html#people')"),1); FIRST=[[False,'Everything'],[True,'New listings'],[True,'Forum posts'],[False,'Trollbox messages']]
        await q.js("(r=>[...r.querySelectorAll('button:not(.help)')].pop().click())(%s)"%browser.row('Follow someone')); await asyncio.sleep(.3); await q.js("(()=>{const i=document.querySelector('dialog[open] input');i.value='SoulReaver';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); await q.js("[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent==='Follow').click()"); await asyncio.sleep(.8); r=await q.js(DIALOG%"document.querySelector('dialog[open]')"); ok('settings: someone new starts without the trollbox',r==FIRST,r); await q.shot('everyday_follow_settings.png')
        await q.js("[...document.querySelectorAll('dialog[open] label')].pop().click()"); r=await q.js(DIALOG%"document.querySelector('dialog[open]')"); ok('settings: all three ticked is Everything',all(x[0] for x in r),r); await q.js("[...document.querySelectorAll('dialog[open] button')].pop().click()"); await asyncio.sleep(.6); r=[await w.js(OPEN),await q.js("document.body.textContent.includes('Listings, forum posts, trollbox messages')")]; ok('settings: and it says so at the name',r==[['listings','forum','trollbox'],True],r)
        r=await w.js("[Shell.followsDo(['listings']),Shell.followsDo(['listings','forum']),Shell.followsDo(['listings','forum','trollbox']),Shell.followsDo(['trollbox'])]"); ok('what it says happens now',r==['post a new listing','post a new listing or write on the forum','post a new listing, write on the forum or write in the trollbox','write in the trollbox'],r)
        await save({'followed':'SoulReaver','follow_trollbox':None}); r=await w.js(OPEN); ok('people from before the trollbox was there: not followed there',r==['listings','forum'],r); await save({'followed':None}); await q.cmd('Page.close')
    if what=='look':
        PNG="(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#f0f';x.fillRect(0,0,64,64);return new Promise(r=>c.toBlob(r))})()"
        q=await b.tab(await w.js("chrome.runtime.getURL('settings.html')"),1); await q.js(PNG+".then(f=>Shell.saveCursor('matrix',f))"); p=await b.tab('about:blank',.1); await p.cmd('Page.bringToFront')
        await p.cmd('Emulation.setDeviceMetricsOverride',width=2300,height=1000,deviceScaleFactor=1,mobile=False); W="Math.round(document.querySelector('.main').getBoundingClientRect().width)"
        async def width(path): await p.go(SITE+path,1); return await p.js(f"[{W},document.documentElement.scrollWidth-innerWidth]")
        plain=await width('/'); await save({'wide':'home'}); a,z=await width('/'),await width('/forum/'); ok('only the picked part goes wide',plain[0]<=1600 and a[0]>2200 and z[0]<=1600 and a[1]<=0,(plain,a,z)); await p.shot('everyday_wide.png')
        await save({'wide':None}); await p.cmd('Emulation.setDeviceMetricsOverride',width=1300,height=900,deviceScaleFactor=1,mobile=False)
        for theme,font in (('site-dark','literata'),('matrix','jetbrains')):
            await save({'theme':theme,'theme_changes':json.dumps({theme:{'font':font}})}); await p.go(SITE+'/forum/',1.6); r=await p.js("[getComputedStyle(document.querySelector('.forum-main')).fontFamily.split(',')[0],[...document.fonts].filter(f=>/^\"?Bazaar/.test(f.family)).map(f=>f.status).join()]"); ok(font+' on the page',r[0].strip('"').startswith('Bazaar') and r[1] and set(r[1].split(','))=={'loaded'},r)
        cur=lambda: p.js("getComputedStyle(document.body).cursor"); r=await cur(); ok("the theme's cursor",r.startswith('url(') and r.endswith('auto'),r[:90]); await save({'theme_changes':json.dumps({'matrix':{'cursor':'own'}})}); await p.go(SITE+'/forum/',1.2); mine=await cur(); ok('your own cursor',mine.startswith('url("data:image/png') or mine.startswith('url("blob:'),mine[:90])
        await save({'theme_changes':json.dumps({'matrix':{'cursor':'off'}})}); await p.go(SITE+'/forum/',1.2); r=await cur(); ok('none when switched off','url(' not in r,r[:90])
        over="(e=>{e.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));return getComputedStyle(e).cursor})"; r=await p.js(over+"(document.querySelector('.main a[href]'))"); ok('the hand over a link, also without the cursor',r.startswith('url("data:image/svg') and r.endswith('pointer'),r[-60:])
        await save({'theme_changes':json.dumps({'matrix':{'hand':'off'}})}); await p.go(SITE+'/forum/',1.2); r=[await cur(),await p.js(over+"(document.querySelector('.main a[href]'))")]; ok('the cursor without the hand',r[0].startswith('url(') and r[1]=='pointer',[x[:60] for x in r])
        await save({'theme':'site-dark','theme_changes':None})
        for kind in ('mini_dark','mini_light','black','static'): await save({'no_photo':kind}); await p.go(SITE+'/',1.4); r=await p.js("(()=>{const l=[...document.querySelectorAll('.listings-product-photo')].filter(x=>x.querySelector('img[src*=default_thumb]')),seen=l.filter(x=>!x.matches('.bazaar-shell-plain')||getComputedStyle(x.querySelector('img')).visibility!=='hidden'&&getComputedStyle(x.querySelector('img')).opacity!=='0');(document.querySelector('.bazaar-shell-plain')||document.querySelector('.listings-product-photo img[src^=data]')).scrollIntoView({block:'center'});return [l.length,seen.length]})()"); ok('no gray picture to see with '+kind,r[1]==0,r); await asyncio.sleep(.4); await p.shot(f'everyday_{kind}.png')
        await save({'theme':'matrix','theme_changes':json.dumps({'matrix':{'font':'jetbrains','cursor':'own','hand':'off','rain':'fast','picture':'normal'}})})
        r=await q.js("(async()=>{const s=await Shell.load(),code=Shell.shareTheme(s.theme),f=Shell.readTheme(code);await Shell.addTheme(f);const n=await Shell.load();return {code,f,now:n.theme.name,changes:n.theme.changes}})()"); ok('a theme goes through a code',r['f']['base']=='matrix' and r['changes'].get('font')=='jetbrains' and 'cursor' not in r['changes'] and r['changes'].get('hand')=='off' and 'picture' not in r['changes'],r)
        r=await q.js("['hello','xmrbazaar-theme:1:abcdefgh1',Shell.CODE+btoa(JSON.stringify({name:'<b>x',base:'matrix',changes:{font:'evil',accent:'url(x)'}})).replace(/=/g,'').replace(/\\+/g,'-').replace(/\\//g,'_')].map(c=>{try{const f=Shell.readTheme(c);return [Object.keys(f.changes).length,f.unknown]}catch(e){return e.message}})"); ok('a bad code does nothing',r==['This is not the code of a theme','This code is damaged, or part of it is missing',[0,True]],r)
    if what=='map':
        good=json.dumps([{'title':'A','bio':'plain'},{'title':'B','bio':'C:\\ new\nline'}]).replace("'",'\\u0027'); S['pages']['/map/']='<html><body><div class="header"></div><div class="main" id="map"></div><script>try{var items=JSON.parse(\''+good+'\');document.getElementById("map").textContent=items.length+" "+items[1].bio}catch(e){document.getElementById("map").textContent="broken"}</script></body></html>'
        p=await b.tab(SITE+'/about/',.6); await p.go(SITE+'/map/',.9); r=await p.js("document.getElementById('map').textContent"); ok('the map has its places',r.startswith('2 C:'),r); await save({'map_fix':False}); await asyncio.sleep(.4); await p.go(SITE+'/map/',.9); r=await p.js("document.getElementById('map').textContent"); ok('and is broken without the switch',r=='broken',r)
    if what=='old':
        OLD={'theme':'lich','theme_changes':json.dumps({'lich':{'picture':'normal','snow':'normal'},'amber':{'corners':'round'}}),'followed':'Alice\nBob','follow_forum':True,'hidden':'Zed\nYan','trollbox_shown':'Zed','searches':'thinkpad','no_photo':'dark','check_every':30,'listings_every':60,'forum_every':30,'notes':json.dumps({'sam':{'name':'Sam','text':'paid late','kind':'careful','changed':1}}),'replies':json.dumps(['Sold.']),'hide_banner':True,'picture':{'data':'data:image/jpeg;base64,AAAA','at':1}}
        await w.js("chrome.storage.local.set(%s)"%json.dumps(OLD)); await asyncio.sleep(.5)
        r=await w.js("Shell.load().then(s=>({theme:s.theme.name,corners:s.themeOf('amber').changes.corners,own:!!s.pictureOf(s.theme),follow:[s.followsFor('Alice'),s.followsFor('Bob')],hidden:[s.placesHidden('Yan').length,s.placesHidden('Zed').includes('trollbox')],photo:s.raw.no_photo,speed:[s.number('check_every'),s.number('listings_every'),s.number('forum_every')],note:s.notes.sam?.text,banner:s.on('hide_banner')}))")
        ok('everything is still there',r['theme']=='Lich Witch' and r['corners']=='round' and r['own'] and r['follow']==[['listings','forum']]*2 and r['hidden'][0]>=5 and not r['hidden'][1] and r['photo']=='dark' and r['speed']==[30,60,30] and r['note']=='paid late' and r['banner'],r)
        bk=json.dumps({'app':'xmrbazaar-shell','format':1,'settings':{k:v for k,v in OLD.items() if k!='picture'}}); r=await w.js("(()=>{try{return Object.keys(Shell.readBackup(%s)).length}catch(e){return e.message}})()"%json.dumps(bk)); ok('a backup of that time still loads',isinstance(r,int) and r>=10,r)
        q=await b.tab(await w.js("chrome.runtime.getURL('settings.html')")+'#follow',1); r=await q.js("document.querySelector('#main').innerText"); await q.js("location.hash='watch'"); await asyncio.sleep(.3); r+=await q.js("document.querySelector('#main').innerText"); ok('and the settings show it, under the old links too','Alice' in r and 'thinkpad' in r,r)
    bad=[e for e in b.errs if 'net::' not in e and 'ServiceWorker' not in e and 'status of 404' not in e and 'downloadable font' not in e]; ok('no errors',not bad,bad[:4]); print('everyday',what,'failed' if ok.bad else 'ok'); b.kill()
browser.run(main)
