"""What came with the release after 0.1.106, on made up pages (made_up.py). Nothing here reaches the real site.

  python additions.py small    Follow asks what to follow, the trollbox stays see-through, one line under the header, colors of the icons, the black flag
  python additions.py trollbox repeats and words that don't show, the saved chat, its search and file, what happens over time
  python additions.py words    words you watch for in listings, on the forum and in the trollbox, and listings hidden by words
  python additions.py bell     one post gives one alert: the bell, a person, a word and a section on the same one
  python additions.py unplug   alerts off and on again, and what our push sign-up takes along when it goes
  python additions.py log      things broken on purpose, and whether the log says what went wrong, and nothing about you
  python additions.py sellers  the new seller mark, Top Sellers only, look-alike names, and counting reviews
  python additions.py deals    warnings in chats, the scam report, and photos that fit
  python additions.py tells    the short lines that show what the extension is doing
  python additions.py fonts    what each font does to a page, and the font each theme comes in
  python additions.py rest     smaller things: the look of the settings, the Zone, the forum as a file, settings of the last release, a question before fast checks
  python additions.py loading  which scripts a page really gets, with a theme changed while it is open. The rest of that is in ../loading.mjs
  python additions.py colors   JavaScript-free mode: the colors of a theme are the same as with our code, and no page shows in others first
  python additions.py jsfree   JavaScript-free mode: nothing of ours on a page, the way back to the settings, and alerts without a name
  python additions.py speed    the saved chat with 100,000 made up messages
"""
import asyncio,base64,os,sys,json,browser,site_copy,made_up as M
S=site_copy.S; SITE='https://xmrbazaar.com'
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:600],flush=True); ok.bad+=not good
ok.bad=0
async def main():
    what=sys.argv[1]; b=browser.B(); await b.start(size=(1300,900)); w=await b.worker(); await asyncio.sleep(.6)
    save=lambda o: w.js('Shell.save(%s)'%json.dumps(o)); load=lambda e: w.js('Shell.load().then(s=>%s)'%e)
    await save({'theme':'site-dark','check_every':0}); S['account']=None
    p=await b.tab('about:blank',.1); await p.cmd('Page.bringToFront')
    # What is in a closed part of the page can only be seen and pressed like this.
    async def tree(): return [(n['role']['value'],(n.get('name') or {}).get('value',''),n.get('backendDOMNodeId'),next((q['value'].get('value') for q in n.get('properties',[]) if q['name']=='checked'),None)) for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes'] if n.get('role') and not n.get('ignored')]
    async def press(name,role='button'):
        for _ in range(12):
            for r,v,i,c in await tree():
                if r==role and v.startswith(name):
                    await p.cmd('DOM.scrollIntoViewIfNeeded',backendNodeId=i); q=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; await p.click((q[0]+q[2])/2,(q[1]+q[5])/2); await asyncio.sleep(.4); return True
            await asyncio.sleep(.2)
        return False
    async def words(): return [v for r,v,i,c in await tree() if v]
    async def ticked(): return {v.split('When')[0].strip():c for r,v,i,c in await tree() if r=='checkbox'}
    css=lambda q,name,part='null': p.js(f"getComputedStyle(document.querySelector({json.dumps(q)}),{part})[{json.dumps(name)}]")
    CARDS=[M.card('AAAA','Laptop','Alice'),M.card('BBBB','Radio','Bob',photo=False),M.card('CCCC','Honey','Carol','verified_seller')]
    if what=='small':
        S['pages']['/user/Alice/']=M.profile('Alice'); await p.go(SITE+'/user/Alice/',1.2)
        ok('Follow on a profile asks',await press('Follow') and 'Follow Alice?' in await words(),await words()); r=await ticked(); ok('listings and forum posts are ticked at first, the trollbox is not',[r.get('New listings'),r.get('Forum posts'),[v for k,v in r.items() if k.startswith('Trollbox messages')]]==['true','true',['false']],r); await p.shot('add_follow.png')
        ok('nobody is followed before you say so',await load('s.followed')==[]); await press('Forum posts','checkbox'); await press('Follow'); await asyncio.sleep(.3)
        r=await load("[s.followed,s.followsFor('Alice')]"); ok('only what is ticked',r in ([['Alice'],['listings']],),r)
        ok('Following opens it again',await press('Following') and 'Following Alice' in await words(),await words()); r=await ticked(); ok('the way it is',r.get('New listings')=='true' and r.get('Forum posts')=='false',r)
        await press('Unfollow'); await asyncio.sleep(.3); ok('and Unfollow ends it',await load('s.followed')==[])
        # the trollbox, also while the mouse is on it and while you write in it
        S['pages']['/']=M.home(*CARDS,troll=M.TROLL); await save({'trollbox_clear':60}); await p.go(SITE,1.2); q=await p.js("(()=>{const r=document.querySelector('.trollbox-messages').getBoundingClientRect();return [r.left+50,r.top+50]})()")
        alpha=lambda s: css(s,'backgroundColor'); before=[await alpha('.trollbox'),await alpha('.trollbox-header')]; ok('see-through','0.4)' in before[0] and '0.4)' in before[1],before)
        await p.click(*q); await asyncio.sleep(.3); r=[await alpha('.trollbox'),await alpha('.trollbox-header')]; ok('while you press it',r==before,r); await p.js("document.querySelector('#trollbox_content').focus()"); await asyncio.sleep(.3); r=[await alpha('.trollbox'),await alpha('.trollbox-header')]; ok('while you write in it',r==before,r)
        await p.js('window.__x=1;document.querySelector("#bazaar-shell-full").click()'); await asyncio.sleep(.4); r=await alpha('.trollbox'); ok('solid over the whole screen','0.4)' not in r,r); await save({'trollbox_clear':None})
        # the same place on every page, closed and open. The site lifts it on lists of listings, for the bar at the bottom.
        S['pages'].update({'/search/':M.search(*CARDS,troll=M.TROLL),'/listing/AAAA/':M.listing(troll=M.TROLL)}); r={}
        for place in ('left','middle',None):
            await save({'trollbox_place':place})
            for path in ('/','/search/','/listing/AAAA/'):
                await p.go(SITE+path,1)
                for how in ('show','hide'):
                    await p.js("(()=>{const b=document.querySelector('.trollbox');b.className='trollbox trollbox-%s'})()"%how); await asyncio.sleep(.1)
                    r[(place or 'right',path,how)]=await p.js("(()=>{const b=document.querySelector('.trollbox').getBoundingClientRect();const hit=[...document.querySelectorAll('.pagination select,.pagination button,.pagination label')].filter(e=>{const q=e.getBoundingClientRect();return q.right>b.left&&q.left<b.right&&q.bottom>b.top&&q.top<b.bottom}).length;return [Math.round(b.left),Math.round(innerHeight-b.bottom),hit]})()")
                if path=='/search/' : await p.shot(f'add_place_{place}.png')
        ok('left and middle: the same place on every page',all(r[(w,path,how)][:2]==r[(w,'/',how)][:2] for w in ('left','middle') for path in ('/search/','/listing/AAAA/') for how in ('show','hide')),r)
        ok('closed, it covers nothing in the bar',all(r[(w,'/search/','hide')][2]==0 for w in ('left','middle','right')),r); ok("on the right the site's lift stays",r[('right','/search/','hide')][1]==42 and r[('right','/','hide')][1]==0,r)
        S['pages']['/']=M.home(*CARDS)
        # one line under the header
        line=lambda: css('.search-page-searchbar','borderTopColor'); none='rgba(0, 0, 0, 0)'
        r=[]
        for o in ({},{'hide_stats':True},{'hide_banner':True},{'hide_stats':True,'hide_banner':True}): await save({'hide_stats':None,'hide_banner':None,**o}); await p.go(SITE,.9); r.append(await line()==none)
        ok('homepage: only with the strip and the banner hidden',r==[False,False,False,True],r); await p.shot('add_line.png'); await save({'hide_stats':None,'hide_banner':None})
        S['pages']['/search/']=M.search(*CARDS); await p.go(SITE+'/search/',1); r=await line(); ok('search: always',r==none,r); r=await css('.header','borderBottomColor'); ok("the header's own line stays",r!=none,r)
        await p.go(SITE,1); r=await p.js("[document.querySelector('.listings-gallery-title a').href,getComputedStyle(document.querySelector('.listings-gallery-title a'),'::after').content]"); ok('headings open their list and have no arrow',r[0].endswith('/search/new/') and r[1]=='none',r)
        # the two icons in the header, and the flag
        seen=lambda: p.js("['.bazaar-shell-forum-icon svg','#bazaar-shell-button svg'].map(q=>getComputedStyle(document.querySelector(q)).color)"); r={}
        for theme in ('site-dark','christmas','matrix','amber','site-light'): await save({'theme':theme}); await p.go(SITE,1.2); r[theme]=await seen()
        ok("the icons have the colors of the site's",all(set(v)=={'rgb(4, 9, 26)' if k=='site-light' else 'rgb(251, 246, 229)'} for k,v in r.items()),r)
        await save({'theme':'amber','theme_changes':json.dumps({'amber':{'bar':'accent'}})}); await p.go(SITE,1.2); r=await seen(); ok('but not on a bar in the accent color',len(set(r))==1 and r[0]!='rgb(251, 246, 229)',r); await save({'theme_changes':None,'report_cards':True}); r={}
        flag=lambda: p.js("(()=>{const f=document.querySelector('.bazaar-shell-flag');return [getComputedStyle(f).color,getComputedStyle(f.firstChild).filter!=='none']})()")
        for theme in ('site-dark','amber','site-light'): await save({'theme':theme}); await p.go(SITE,1.2); r[theme]=await flag(); await p.shot(f'add_flag_{theme}.png',clip={'x':0,'y':200,'width':520,'height':330,'scale':2})
        ok('the flag is black in every theme, with an edge on dark cards',r=={'site-dark':['rgb(0, 0, 0)',True],'amber':['rgb(0, 0, 0)',True],'site-light':['rgb(0, 0, 0)',False]},r)
        await save({'theme':'amber','report_black':False}); await p.go(SITE,1.2); r=await flag(); ok('off: without the edge',not r[1],r)
    TIMED="globalThis.timed=async(work)=>{const t=performance.now();await work();return Math.round((performance.now()-t)*10)/10};0"
    if what=='trollbox':
        say=lambda *all: p.js("document.querySelector('#trollbox_messages').insertAdjacentHTML('beforeend',%s)"%json.dumps(''.join(M.said(*a) for a in all)))
        seen=lambda: p.js("[...document.querySelectorAll('.trollbox-message')].filter(e=>getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility==='visible').map(e=>+e.dataset.msgId)")
        line=lambda: p.js("document.querySelector('#bazaar-shell-said-line')?.textContent||''"); count=lambda: w.js('Shell.chat.count()')
        ADS=[(1,'Ann','Selling gift cards, 10% off! Write me'),(2,'Bob','gm'),(3,'Bob','Is anyone from Lisbon here?'),(4,'Ann','SELLING  gift cards 10% off, write me \U0001f525'),(5,'Cy','Selling gift cards, 10% off! Write me'),(6,'Bob','gm'),(7,'Ann','casino bonus for everyone'),(8,'Me','Selling gift cards, 10% off! Write me',True),(9,'Me','Selling gift cards, 10% off! Write me',True)]
        S['pages']['/']=M.home(*CARDS,troll=M.TROLL); await p.go(SITE,1); await say(*ADS); await asyncio.sleep(.5)
        ok('off at first: all show, nothing is saved',[await seen(),await line(),await count()]==[[1,2,3,4,5,6,7,8,9],'',[0,0]],[await seen(),await line(),await count()])
        await save({'hide_repeats':True}); await p.go(SITE,1); await say(*ADS[:5]); await asyncio.sleep(.5); r=await seen(); ok('a repeat with other capitals, spaces and emoji is hidden, someone else with the same text is not',r==[1,2,3,5],r)
        await say(*ADS[5:]); await asyncio.sleep(.5); r=await seen(); ok('short ones and your own stay',r==[1,2,3,5,6,7,8,9],r); r=await line(); ok('the line says so',r=='1 hidden. Show',r); await p.shot('add_repeats.png')
        await p.js("document.querySelector('#bazaar-shell-said-line').click()"); r=[len(await seen()),await line()]; ok('one press shows them',r==[9,'Hide 1 again'],r); await p.js("document.querySelector('#bazaar-shell-said-line').click()"); ok('and hides them again',len(await seen())==8)
        r=await count(); ok('only fingerprints are saved, no text',r[0]==0 and r[1]==4,r)
        await p.go(SITE,1); await say(*ADS); await asyncio.sleep(.5); r=await seen(); ok('after a reload the first copy still shows',r==[1,2,3,5,6,7,8,9],r)
        await p.go(SITE,1); await say(*ADS[3:]); await asyncio.sleep(.5); r=await seen(); ok('a later copy stays hidden when the first is gone from the box',4 not in r,r)
        await w.js("new Promise((d,f)=>{const r=indexedDB.open('trollbox',1);r.onsuccess=()=>{const t=r.result.transaction('prints','readwrite'),s=t.objectStore('prints');s.getAll().onsuccess=e=>e.target.result.forEach(o=>s.put({...o,at:o.at-6*86400}));t.oncomplete=()=>{r.result.close();d(1)}}})")
        await p.go(SITE,1); await say((20,)+ADS[0][1:]); await asyncio.sleep(.5); ok('after six days still a repeat',await seen()==[],await seen()); await save({'chat_keep':3}); await p.go(SITE,1); await say((20,)+ADS[0][1:]); await asyncio.sleep(.5); ok('with 3 days it counts as new',await seen()==[20],await seen())
        await save({'chat_keep':None}); await w.js('Shell.chat.sweep(3)'); r=await count(); ok('what is over goes once a day, the rest stays',r==[0,1],r)
        # closed, it asks for nothing
        await w.js("globalThis.asked=[];{const o=Shell.chat.repeats;Shell.chat.repeats=(...a)=>{asked.push(a[0].length);return o(...a)}};0"); await p.go(SITE,1); await p.js("document.querySelector('.trollbox').className='trollbox trollbox-hide'"); await say(*ADS); await asyncio.sleep(.4); r=await w.js('asked'); ok('closed: nothing is asked',r==[],r)
        await p.js("document.querySelector('.trollbox').className='trollbox trollbox-show'"); await asyncio.sleep(.5); r=await w.js('asked'); ok('opened: once for all of them',len(r)==1,r)
        # words, and people you hide
        await save({'trollbox_words':'casino\ngift cards -lisbon','hidden':'Cy'}); await p.go(SITE,1); await say(*ADS); await say((10,'Dee','Casinos are closed today, they say'),(11,'Dee','no gift cards from Lisbon please')); await asyncio.sleep(.5); r=await seen(); ok('by words, only whole ones, and a - keeps it',r==[2,3,6,8,9,10,11],r); r=await line(); ok('counted, without the one of someone you hide',r.startswith('3 '),r)
        # the messages themselves
        await save({'hide_repeats':None,'trollbox_words':None,'hidden':None,'chat_plain':True}); await p.go(SITE,1); await say(*ADS,(12,'Eve','Köln ruft an','', )); await asyncio.sleep(.6); r=await count(); ok('saved: every message once',r[0]==10,r); await p.go(SITE,1); await say(*ADS); await say((13,'Eve','one more')); await asyncio.sleep(.6); r=await count(); ok('only the new one is added',r[0]==11,r)
        r=await w.js("Shell.chat.search('gift ANN',[]).then(l=>l.map(m=>m.id))"); ok('search: text and name, the newest first',r==[4,1],r); r=await w.js("Promise.all([Shell.chat.search('KÖLN',[]),Shell.chat.search('gift',['ann','me']),Shell.chat.search('',[]),Shell.chat.search('gift -write',[])]).then(a=>a.map(l=>l.map(m=>m.id)))"); ok('other letters, hidden people, nothing typed, a -',r==[[12],[5],[13,12,9,8,7,6,5,4,3,2,1],[]],r)
        r=await w.js("Shell.chat.export()"); ok('as a file',len(r.splitlines())==11 and r.splitlines()[0].endswith(' 12:00 Ann: Selling gift cards, 10% off! Write me'),r[:200])
        t=await b.tab('chrome-extension://%s/settings.html#chat'%b.ext if hasattr(b,'ext') else await w.js("chrome.runtime.getURL('settings.html#chat')"),1); r=await t.js("document.querySelectorAll('.said .row').length"); ok('the search in the settings',r==11,r)
        await t.js("(()=>{const i=document.querySelector('.add input');i.value='lisbon';i.dispatchEvent(new Event('input'))})()"); await asyncio.sleep(.6); r=await t.js("[...document.querySelectorAll('.said .row b')].map(e=>e.textContent)"); ok('finds while you type',r==['Bob'],r); await t.shot('add_chat.png')
        await t.js("location.hash='trollbox'"); await asyncio.sleep(.4); await t.shot('add_trollbox_page.png',full=True) if 'full' in t.shot.__code__.co_varnames else await t.shot('add_trollbox_page.png')
        await w.js("Shell.chat.clear(true)"); r=await count(); ok('deleted',r==[0,0],r)
        # the link in an alert
        await p.js("document.querySelector('.trollbox').className='trollbox trollbox-hide';document.querySelector('.trollbox-header').onclick=()=>{document.querySelector('.trollbox').className='trollbox trollbox-show'};location.hash='trollbox'"); await asyncio.sleep(.5); r=await p.js("[document.querySelector('.trollbox').className,location.hash]"); ok('the link of an alert opens the box',r==['trollbox trollbox-show',''],r)
    if what=='words':
        now=1767268800; m=lambda i,n,t: {'id':i,'sender':n.lower(),'username':n,'content':t,'date':now+i}
        await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message]);return o(id,a)}};0')
        async def shown(): r=await w.js('shown'); await w.js('shown.length=0;0'); return r
        again=lambda: w.js("remember({chat:null,feed:null,posts:null}).then(()=>check())")
        S['account']={'items':[]}; await p.go(SITE+'/login-now/',.3)
        await w.js("(async()=>{await Shell.setWords('','thinkpad',['listings']);await Shell.setWords('','nick_me',['forum','trollbox']);await Shell.setWords('','@nick_me',['trollbox'])})()"); r=await load("s.searches.map(l=>[l,s.whereOf(l)])"); ok('a list with places',r==[['thinkpad',['listings']],['nick_me',['forum','trollbox']],['@nick_me',['trollbox']]],r)
        await save({'searches':'thinkpad\nnick_me','check_every':15}); S['trollbox']=[m(i,'Ann','hello %d nick_me'%i) for i in range(1,200)]; await again(); r=await shown(); ok('the first look only learns',[x for x in r if 'trollbox' in x[0]]==[],r); ok('as a guest',S['ws'][-1]['who'][:2]==['guest','guest'],S['ws'][-1]['who']); print('     sent along: ',S['ws'][-1]['who'][2:]); ok('with one question, and then it hangs up',S['ws'][-1]['got']==['fetch_messages 30 0'],S['ws'][-1]['got'])
        S['trollbox']+=[m(200,'Bob','ask @Nick_Me, or not'),m(201,'Bob','nick_mentions are other words'),m(202,'Me','I am nick_me'),m(203,'Zed','nick_me again')]; await save({'hidden':'Zed'}); await again(); r=await shown(); ok('a mention, with or without the @, only the whole word, not your own, not from people you hide',[x[:3] for x in r if 'trollbox' in x[0]]==[['trollbox:200','Bob in the trollbox','ask @Nick_Me, or not']],r)
        await again(); r=await shown(); ok('once',r==[],r)
        S['trollbox']+=[m(i,'Ann','chatter') for i in range(204,500)]+[m(500,'Bob','hey nick_me')]; S['trollbox'].insert(204,m(203.5,'x','x')) if False else None; await again(); r=await shown(); ok('after a long break it reads back until the last one it knows',[x[0] for x in r]==['trollbox:500'] and S['ws'][-1]['got'][1:]==['fetch_messages 90 30','fetch_messages 90 120','fetch_messages 90 210'],[r,S['ws'][-1]['got']])
        # while a page is open
        S['pages']['/']=M.home(*CARDS,troll=M.TROLL.replace('trollbox-show','trollbox-hide')); await p.go(SITE,1); say=lambda *a: p.js("document.querySelector('#trollbox_messages').insertAdjacentHTML('beforeend',%s)"%json.dumps(M.said(*a)))
        await say(500,'Bob','hey nick_me'); await say(501,'Bob','nick_me, still there?'); await asyncio.sleep(.5); r=await shown(); ok('a page with the box closed tells at once',[x[0] for x in r]==['trollbox:501'],r)
        await p.js("document.querySelector('.trollbox').className='trollbox trollbox-show'"); await say(502,'Bob','nick_me?'); await asyncio.sleep(.5); r=await shown(); ok('open in front of you: no alert',r==[],r)
        S['trollbox']+=[m(501,'Bob','nick_me, still there?'),m(502,'Bob','nick_me?')]; await again(); r=await shown(); ok('and the next check says nothing about either',r==[],r)
        await save({'hide_repeats':True}); S['trollbox']+=[m(503,'Ann','nick_me buy my cards now'),m(504,'Ann','NICK_ME buy my cards now!!')]; await again(); r=await shown(); ok('a repeat alerts once',[x[0] for x in r]==['trollbox:503'],r)
        S['trollbox']=S['trollbox'][:-1]+[m(505,'Ann','gift cards for nick_me')]; await save({'trollbox_words':'gift cards'}); await again(); r=await shown(); ok('words you hide never alert',r==[],r)
        await save({'chat_plain':True}); S['trollbox']+=[m(506,'Ann','quiet talk')]; await again(); r=await w.js("Shell.chat.search('quiet',[]).then(l=>l.map(x=>[x.id,x.at]))"); ok('checks save the chat too, if you want that',r==[[506,now+506]],r)
        # the forum
        F=lambda posts: ''.join(f'<div id="post_{i}" class="forum-post"><div class="forum-post-username"><a href="#">{n}</a></div><div class="forum-post-message-content">{t}</div></div>' for i,n,t in posts)
        posts=[(1,'Ann','first')]
        def forum():
            S['pages']['/forum/']=f'<div class="forum-category"><div class="forum-category-title"><a href="https://xmrbazaar.com/forum/help/">Help</a></div><div class="forum-category-stat"><a>{len(posts)}</a></div></div>'
            S['pages']['/forum/help/']=f'<div class="forum-topic"><div class="forum-topic-title"><a href="https://xmrbazaar.com/forum/topic/7/">A topic</a></div><div class="forum-topic-stat"><span class="forum-topic-stat-label">Posts:</span><a>{len(posts)}</a></div></div>'; S['pages']['/forum/topic/7/page/1/']=F(posts)
        forum(); await w.js('Shell.save({state_forum:null})'); await again(); await shown()
        posts+=[(2,'Bob','long '*120+'<span class="forum-mention">nick_me</span> look at this'),(3,'Me','nick_me is me'),(4,'Bob','nothing'),(5,'Ann','hi nick_me')]; forum(); S['account']={'items':[('Ann mentioned you in A topic',SITE+'/forum/topic/7/post/5/')]}; await again(); r=await shown()
        ok('the forum: whole words, the part around it, not your own',[x[0] for x in r if x[0].startswith('post:')]==['post:2'] and '@nick_me look' in next(x[2] for x in r if x[0]=='post:2'),r); ok('what the bell reports comes once',len([x for x in r if 'nn' in x[1]+x[2] and '5' in x[0]])==1,r)
        S['account']={'items':[('Ann mentioned you in A topic',SITE+'/forum/topic/7/post/5/'),('Bob mentioned you in A topic',SITE+'/forum/topic/7/post/2/')]}; await again(); r=await shown(); ok('and not again when the bell comes later',r==[],r)
        # hidden listings
        await save({'listing_words':'rad\nphone -case'}); S['pages']['/search/']=M.search(*CARDS,M.card('DDDD','Phone','Dan'),M.card('EEEE','Phone case','Dan'),M.card('FFFF','My radio','Me')); await p.go(SITE+'/search/',1); r=await p.js("[...document.querySelectorAll('.listings-product')].filter(e=>e.offsetHeight).map(e=>e.querySelector('.listings-product-title').textContent)"); ok('listings with words you hide, not your own',r==['Laptop','Honey','Phone case','My radio'],r); await p.shot('add_listing_words.png')
        t=await b.tab(await w.js("chrome.runtime.getURL('settings.html#words')"),1); await t.shot('add_words.png'); r=await t.js("[...document.querySelectorAll('.row .words')].map(e=>e.innerText.replace(/\\n/g,' | '))"); ok('the list in the settings',any('nick_me' in x and 'Forum, trollbox' in x for x in r),r)
    if what=='bell':
        await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message]);return o(id,a)}};0')
        async def shown(): r=await w.js('shown'); await w.js('shown.length=0;0'); return r
        full=lambda: w.js("remember({feed:null,posts:null}).then(()=>check())"); account=lambda: w.js("check()") # with and without the look at the forum
        LINK=SITE+'/forum/topic/%d/post/%d/'; bell=lambda *i: S.update(account={'items':list(i)}); T={7:[(1,'Ann','first')]}
        F=lambda posts: '<div class="main">'+''.join(f'<div id="post_{i}" class="forum-post"><div class="forum-post-username"><a href="https://xmrbazaar.com/user/{n}/">{n}</a></div><div class="forum-post-message-content">{t}</div></div>' for i,n,t in posts)+'</div>'
        def forum(**more):
            for k,v in more.items(): T.setdefault(int(k[1:]),[]).extend(v)
            n=sum(map(len,T.values())); S['pages']['/forum/']=f'<div class="forum-category"><div class="forum-category-title"><a href="https://xmrbazaar.com/forum/help/">Help</a></div><div class="forum-category-stat"><a>{n}</a></div></div>'
            S['pages']['/forum/help/']=''.join(f'<div class="forum-topic"><div class="forum-topic-title"><a href="https://xmrbazaar.com/forum/topic/{t}/">Topic {t}</a></div><div class="forum-topic-stat"><span class="forum-topic-stat-label">Posts:</span><a>{len(p)}</a></div></div>' for t,p in T.items())
            for t,p in T.items(): S['pages'][f'/forum/topic/{t}/page/1/']=F(p); S['pages'][f'/forum/topic/{t}/']=M.page(F(p))
        bell(); await p.go(SITE+'/login-now/',.3); forum(); await save({'followed':'Bob','searches':'nick_me','words_not_listings':'nick_me','words_forum':'nick_me','check_every':15}); await full(); await shown()
        forum(t7=[(2,'Bob','hi')]); bell(('Bob replied to your post in Topic 7',LINK%(7,2))); await account(); r=await shown(); ok('the bell alerts',len(r)==1,r); bell(); await account(); await full(); r=await shown(); ok('read behind the bell before we look at the forum: no second alert',r==[],r)
        forum(t7=[(3,'Bob','more')]); await p.go(SITE+'/forum/topic/7/',1); await full(); r=await shown(); ok('by someone you follow, but you read it on the site already: no alert',r==[],r)
        forum(t7=[(4,'Bob','and more')]); await full(); r=await shown(); ok('the next one alerts',[x[0] for x in r]==['post:4'],r); bell(('New post by Bob in subscribed topic Topic 7',LINK%(7,4))); await account(); r=await shown(); ok('we were first: the bell says nothing more about it',r==[],r)
        bell(); await account(); forum(t7=[(5,'Ann','@nick_me?')]); bell(('New post by Ann in subscribed topic Topic 7',LINK%(7,5)),('Ann mentioned you in Topic 7',LINK%(7,5))); await full(); r=await shown(); ok('the bell lists one post twice: one alert, the one that says more',len(r)==1 and 'mention' in (r[0][1]+r[0][2]),r)
        bell(); await save({'forum_sections':'*'}); forum(); await full(); await shown(); forum(t8=[(6,'Bob','nick_me, look')]); await full(); r=await shown(); ok('person, word and section on one post: one alert, with the person',len(r)==1 and r[0][1].startswith('Bob started a topic'),r)
        forum(t9=[(7,'Ann','nick_me, look')]); await full(); r=await shown(); ok('word and section: one alert, for the word',[x[1:] for x in r]==[['Ann in Topic 9','nick_me, look']],r)
        forum(t10=[(8,'Ann','hello')]); await full(); r=await shown(); ok('section alone',len(r)==1 and r[0][1].startswith('New in '),r); await full(); r=await shown(); ok('nothing comes twice',r==[],r)
        await save({'thread_alerts':False}); forum(t11=[(9,'Ann','hello again')]); await full(); r=await shown(); n=await w.js("state('forum_new',[]).then(l=>l.some(x=>x.topic===11))"); ok('alerts for new threads off: a red dot, no alert',r==[] and n is True,(r,n)); await save({'thread_alerts':None})
        ok('nothing behind the bell was marked as read',not any('/notifications/' in x[0] or '/post/' in x[0] and 'session' in x[1] for x in S['log']) and not S['posts'],[S['log'][-8:],S['posts']])
    if what=='unplug':
        await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message]);return o(id,a)}};0')
        async def shown(): r=await w.js('shown'); await w.js('shown.length=0;0'); return r
        async def look(): await w.js("remember({feed:null,posts:null,chat:null}).then(()=>check())"); return await shown()
        bell=lambda *i,messages=False: S.update(account={'items':[(f'Your listing {n} was approved',SITE+f'/listing/{n}/') for n in i],'messages':messages}); alarms=lambda: w.js("chrome.alarms.getAll().then(a=>a.map(x=>x.name).filter(n=>n==='check'||n.startsWith('later:')))")
        def feed(*ids): S['pages']['/rss']='<rss><channel>'+''.join(f'<item><title>Coffee {i}</title><link>https://xmrbazaar.com/listing/{i}/</link><description>Seller: Bob. Price: 10 USD</description></item>' for i in ids)+'</channel></rss>'
        bell('a1'); feed('aaaa'); await p.go(SITE+'/login-now/',.3); await save({'searches':'coffee','check_every':15}); r=await look(); ok('the first look only learns',r==[],r)
        bell('a1','a2'); feed('aaaa','bbbb'); r=await look(); ok('then news alerts',len(r)==2,r); await w.js("chrome.alarms.create('later:x',{delayInMinutes:60})")
        await save({'check_every':0}); await asyncio.sleep(.4); r=await alarms(); ok('off: no more checks, and nothing waits for later',r==[],r)
        bell('a1','a2','a3','a4','a5',messages=True); feed('aaaa','bbbb','cccc','dddd'); n=len(S['log']); await asyncio.sleep(1); ok('off: nothing is asked of the site',len(S['log'])==n,S['log'][n:]); ok('off: no alerts',await shown()==[])
        await save({'check_every':15}); await asyncio.sleep(.4); r=await look(); ok('on again: nothing from meanwhile',r==[],r); r=await alarms(); ok('on again: the clock runs',r==['check'],r)
        bell('a1','a2','a3','a4','a5','a6',messages=True); feed('aaaa','bbbb','cccc','dddd','eeee'); r=await look(); ok('on again: what is new from now on alerts',len(r)==2,r)
        bell('a1','a2','a3','a4','a5','a6','a7',messages=True); await save({'account_off':True}); await asyncio.sleep(.6); r=await look(); ok('account off: nothing about the account',r==[],r); await save({'account_off':None}); await asyncio.sleep(1.5); r=await shown()+await look(); ok('account on again: nothing from meanwhile',r==[],r)
        bell('a1','a2','a3','a4','a5','a6','a7'); await look(); bell('a1','a2','a3','a4','a5','a6','a7',messages=True); r=await look(); ok('a new message alerts again',[x[0] for x in r]==['messages'],r)
        # native notifications, with a stand-in for the browser's push service and the site's answers
        await w.js('''globalThis.did=[];{const P=Object.getPrototypeOf(self.registration.pushManager);let mine=null;P.getSubscription=async()=>mine;
            P.subscribe=async()=>(mine={endpoint:'https://push.test/ours',toJSON(){return {endpoint:this.endpoint}},unsubscribe:async()=>{did.push('left ours');mine=null;return true}});
            const real=askReader;askReader=async(m)=>{if(!m.push)return real(m);did.push((m.push.action||'look')+' '+(JSON.parse(m.push.subscription)?.endpoint||'-'));return {found:true,guest:false,enabled:true,who:'me',done:!!m.push.action,status:200}};Shell.push.settle=10};0''')
        await w.js('Shell.push.set(true)'); r=await w.js('did.splice(0)'); ok('native on: one address, ours',r==['look -','register https://push.test/ours'],r); await shown()
        await w.js('Shell.push.set(false)'); r=await w.js('did.splice(0)'); ok('native off: takes back that one address and no other',r==['unsubscribe https://push.test/ours','left ours'],r); r=await w.js("state('push')"); ok('and nothing is left here',r is None,r)
        ok('nothing was sent to the site but reading',not S['posts'] and all(x[0].split('?')[0] not in('/notifications/',) for x in S['log']),S['posts'])
    if what=='log':
        log=lambda: w.js("chrome.storage.local.get('state_log').then(x=>(x.state_log||[]).map(l=>l.slice(25)).join('\\n'))")
        async def has(name,*parts): l=await log(); ok(name,any(all(x in line for x in parts) for line in l.split('\n')),l[-1500:])
        S['account']={'items':[],'messages':False}; await save({'searches':'secretword','words_forum':'secretword','words_trollbox':'secretword','hidden':'HiddenBob','hide_repeats':True,'check_every':15}); await p.go(SITE+'/login-now/',.3)
        await w.js("check()"); ok('nothing is kept without a log',await log()=='',await log()); await save({'keep_log':True}); await asyncio.sleep(.3)
        again="remember({feed:null,posts:null,chat:null}).then(()=>check())"
        S['pages']['/rss']=(500,'broken'); await w.js(again); await has('a page that fails','ERROR','/rss/','500'); await has('and what it was for','ERROR','new listings')
        await w.js(again); await has('the same again only counts up','ERROR','new listings','(2 times, last ')
        S['pages']['/']=M.page('<p>nothing we know</p>'); await p.go(SITE+'/',4); await has("a part of the site's page that is gone",'ERROR on a page (/)','.listings-product')
        inpage=lambda code: w.js("chrome.tabs.query({url:'https://xmrbazaar.com/*'}).then(t=>chrome.scripting.executeScript({target:{tabId:t[0].id},func:()=>{setTimeout(()=>{%s},0)}})).then(()=>0)"%code)
        await p.js("document.dispatchEvent(new CustomEvent('bazaarshell-problem',{detail:'telling the site what you read|mark_it is not a function'}));0"); await asyncio.sleep(.4); await has('trouble that was caught among the site\'s own scripts','ERROR when telling the site what you read on a page')
        await inpage("Shell.page['photos.js'](null,null,null)"); await asyncio.sleep(.5); await has('an error in a page script','ERROR on a page of the site (/)','photos.js line')
        await w.js("setTimeout(()=>matches(null,'x'),0);0"); await asyncio.sleep(.4); await has('an error nobody caught in the background','ERROR in the background','background.js line')
        await p.js("setTimeout(()=>{throw new Error('the site\\'s own trouble')},0);0"); await asyncio.sleep(.5); l=await log(); ok("the site's own errors stay out","own trouble" not in l)
        await w.js("globalThis.RealSocket=WebSocket;globalThis.WebSocket=function(a){const s={close(){},send(){}};setTimeout(()=>s.onclose&&s.onclose(),30);return s};0"); await w.js(again); await has('the trollbox cut off','ERROR','trollbox','no connection')
        await w.js("Shell.problem('a test',(()=>{try{JSON.parse('secretword says hello')}catch(e){return e}})())"); await has("words out of someone's text are cut",'ERROR a test','SyntaxError','[...]')
        await w.js("Shell.problem('a test',(()=>{try{Shell.load=Shell.load;null.link}catch(e){return e}})())"); await has('but not the names in our own code','reading link')
        await save({'followed':'FollowedAnn','hide_gone':True}); await asyncio.sleep(.3); await has('a switch','setting: hide_gone true'); await has('a list','setting: followed changed')
        x=await w.js('Shell.exportLog()'); ok('counted on top','went wrong: ' in x and 'different things' in x,x[:400]); l=x.lower(); ok('nothing about you in it',not any(t in l for t in('secretword','hiddenbob','followedann','nick_me')),[k for k in l.split('\n') if 'secretword' in k or 'bob' in k or 'ann' in k][:5]); print(x[-2600:])
        b.errs.clear()
    if what=='sellers':
        from datetime import date; T=date.today(); last=date(T.year-(T.month==1),(T.month-2)%12+1,1).strftime('%B %Y'); this=T.strftime('%B %Y')
        V='verified_seller'; top=[('Zed','July 2024'),('Newbie',this),('Recent',last),('Older','March 2025'),('Hidden1','')]
        for n,since in top: S['pages'][f'/user/{n}/']=M.profile(n,since=since) if since else M.page('<p>no date</p>')
        looked=lambda: [x[0] for x in S['log'] if x[0].startswith('/user/')]; real=lambda n,*b: M.card('c'+n,'Thing '+n,n,*b)
        S['pages']['/']=M.home(real('Newbie'),real('Recent','online_today'),real('Older'),real('Hidden1'),real('TopOne',V),real('Me')); S['account']={'items':[],'messages':False}
        await p.go(SITE+'/',1.8); marks=lambda: p.js("[...document.querySelectorAll('.bazaar-shell-new')].map(s=>[s.closest('.listings-product').querySelector('a[href*=\"/user/\"]').textContent,s.title])")
        r=await marks(); ok('a sprout for this month and last',[x[0] for x in r]==['Newbie','Recent'] and r[1][1]=='Joined '+last[:3]+last[-5:],r); ok('looked up once each, without the Top Seller',sorted(looked())==['/user/Hidden1/','/user/Me/','/user/Newbie/','/user/Older/','/user/Recent/'],looked()); ok('as a guest',all('session' not in x[1] for x in S['log'] if x[0].startswith('/user/')))
        r=await p.js("(()=>{const s=document.querySelector('.bazaar-shell-new');s.click();const a=s.textContent,at=location.pathname;s.click();return [a,at,s.textContent]})()"); ok('a press says when, another puts it away',r[0].startswith('Joined ') and r[1]=='/' and r[2]=='',r); await p.shot('add_sellers.png')
        S['log'].clear(); await p.go(SITE+'/',1.2); ok('nobody is looked up again',looked()==[],looked()); ok('and the sprouts are there at once',len(await marks())==2)
        await save({'new_sellers':False}); await p.go(SITE+'/',.8); ok('off',await marks()==[])
        await save({'top_only':True}); await p.go(SITE+'/',.8); seen=lambda: p.js("[...document.querySelectorAll('.listings-product')].filter(c=>getComputedStyle(c).display!=='none').map(c=>c.querySelector('a[href*=\"/user/\"]').textContent)"); r=await seen(); ok('only Top Sellers, and your own',r==['TopOne','Me'],r); ok('the line brings them back',await p.js("document.getElementById('bazaar-shell-note').textContent")=='4 listings hidden. Show'); await save({'top_only':None,'new_sellers':None})
        # names
        like=lambda: p.js("[...document.querySelectorAll('.bazaar-shell-alike')].map(s=>s.parentElement.querySelector('a[href*=\"/user/\"]').textContent)")
        post=lambda i,n,*b: f'<div class="forum-post" id="post_{i}"><div class="forum-post-user"><div class="forum-post-username">{M.user(n,*b)}</div></div><div class="forum-post-message-content">hi</div></div>'
        await save({'followed':'BestFriend','notes':json.dumps({'PaidLateGuy':{'text':'x','kind':'careful'}})}); S['pages']['/forum/topic/9/']=M.page(post(1,'JAnon',V)+post(2,'JAn0n')+post(3,'cypherplnk')+post(4,'SomeoneElse')+post(5,'Me')+post(6,'BestFr1end')+post(7,'PaidLateGuys')+post(8,'BrandNewTop',V)+post(9,'BrandNevvTop')+post(10,'constructor'),troll=M.TROLL); await p.go(SITE+'/forum/topic/9/',1)
        r=await like(); ok('look-alikes are marked, real ones and strangers not',r==['JAn0n','cypherplnk','BestFr1end','PaidLateGuys','BrandNevvTop'],r); ok('the site cannot read who is on your lists',await p.js("document.querySelector('.bazaar-shell-alike').shadowRoot===null&&!document.body.innerHTML.includes('Not JAnon')"))
        await p.js("document.querySelector('.trollbox-messages').insertAdjacentHTML('beforeend',%s);0"%json.dumps(M.said(50,'SouIReaver','selling'))); await asyncio.sleep(.7); ok('in the trollbox too, as it comes in',(await like())[-1]=='SouIReaver'); await p.js("document.querySelector('.bazaar-shell-alike').click();0"); await asyncio.sleep(.2); ok('a press says why',await p.js("!!document.getElementById('bazaar-shell-alike-why')")); await p.shot('add_names.png')
        S['pages']['/forum/topic/9/']=M.page(post(1,'AnonCats')+post(2,'AnonCatz')+post(3,'AilliA')+post(4,'AiliA')); await p.go(SITE+'/forum/topic/9/',1); r=await like(); ok('someone without the badge drops off the list, an admin never',r==['AiliA'],r)
        S['pages']['/forum/topic/9/']=M.page(post(1,'AnonCats',V)+post(2,'AnonCatz')); await p.go(SITE+'/forum/topic/9/',1); r=await like(); ok('and comes back with it',r==['AnonCatz'],r)
        S['pages']['/my-sales/']=M.page('<div class="my-sales-publisher-username"> TradedWithMe </div>'); await p.go(SITE+'/my-sales/',.6); S['pages']['/user/TradedWithMe_/']=M.profile('TradedWithMe_'); await p.go(SITE+'/user/TradedWithMe_/',.8); ok('people you traded with, on a profile',await p.js("!!document.querySelector('.view-profile-username .bazaar-shell-alike')")); await save({'look_alikes':False}); await p.go(SITE+'/forum/topic/9/',.8); ok('off',await like()==[]); await save({'look_alikes':None})
        # reviews
        rev=lambda n,day,since,stars,flag=False: f'<div class="review"><div class="review-header"><div class="review-username">{M.user(n,*(["warning"] if flag else []))}</div><div class="review-date"> {day} <span class="review-registration">(Member since {since})</span></div><div class="review-stars"><span> {stars} </span></div></div><div class="review-content">ok</div><div class="review-reply"><div class="review-stars"><span>5</span></div></div></div>'
        turner=lambda now: '<form method="post" action="/user/Seller1/"><input type="hidden" name="validation" value="abc"><select name="reviews_page">'+''.join(f'<option value="{i}"{" selected" if i==now else ""}>{i}</option>' for i in (1,2))+'</select><button name="go" value="1">Go</button></form>'
        one=[rev('A','Nov 20, 2026','Nov 2026',5),rev('B','Nov 20, 2026','Oct 2026',5),rev('C','Nov 20, 2026','May 2025',5),rev('D','Nov 19, 2026','Jan 2026',4)]; two=[rev('E','Oct 2, 2026','Jan 2024',1,True),rev('F','Jan 3, 2026','Dec 2025',5)]
        body=lambda r,n: '<div class="view-profile-sidebar">4.17 (6 reviews)</div><div class="reviews-container">'+''.join(r)+turner(n)+'</div>'
        S['pages']['/user/Seller1/']=M.profile('Seller1',body=body(one,1)); S['answer']=lambda path,sent: (M.profile('Seller1',body=body(two if 'reviews_page=2' in sent else one,2)))
        await p.go(SITE+'/user/Seller1/',.8); S['log'].clear(); await p.js("document.querySelector('#bazaar-shell-reviews button').click();0"); await asyncio.sleep(1.2); r=await p.js("[...document.querySelectorAll('#bazaar-shell-reviews p')].map(x=>x.textContent)")
        ok('the numbers of both pages',r[:6]==['6 reviews','Most on one day: 3, on Nov 20, 2026','From accounts that had just joined, that month or the month before: 3','From accounts with a warning badge: 1','Average: 4.17','Average without those with a warning badge: 4.8'],r); await p.shot('add_reviews.png')
    if what=='deals':
        chat=lambda who,msgs,*badges: M.page('<div id="convos_container"></div><div id="messenger_main"><a id="messages_convo_profile_link" href="/user/'+who+'/"><h2 id="messages_convo_username">'+who+'</h2><span id="messages_convo_badges">'+''.join(map(M.badge,badges))+'</span></a><div id="messages_container">'+''.join(f'<div class="msg-message {"msg-mine" if mine else "msg-partner"}"><p class="msg-message-content">{t}</p></div>' for mine,t in msgs)+'</div></div>')
        for name,msgs,badges,want in (('nothing odd',[(0,'hi, is it still there? see https://xmrbazaar.com/listing/abcd/ and v1.2/3, e.g. 5/10'),(1,'look at https://else.com/x')],(),False),('a link away',[(0,'pay here: https://evil.example.com/login')],(),True),('without https',[(0,'write me on t.me/someone')],(),True),('one that only starts like the site',[(0,'https://xmrbazaar.com@evil.io/login')],(),True),('one that looks like the site',[(0,'https://xmrbazaar.com.login.top/')],(),True),
            ('money for a trip',[(0,'I can come tomorrow but you need to pay my bus ticket first')],(),True),('a trip without money',[(0,'the train was late, sorry')],(),False),('the warning badge',[(0,'hello')],('warning',),True)):
            S['pages']['/messenger/']=chat('Alice',msgs,*badges); await p.go(SITE+'/messenger/',.8); r=await p.js("!!document.getElementById('bazaar-shell-care')"); ok('chat: '+name,r==want,r)
        S['pages']['/messenger/']=chat('Alice',[(0,'https://xmrbazaar.com.login.top/ and please send money for my flight')],'warning'); await p.go(SITE+'/messenger/',.8); await p.shot('add_chat.png'); await p.js("document.getElementById('messages_container').insertAdjacentHTML('beforeend','<div class=\"msg-message msg-partner\"><p class=\"msg-message-content\">x</p></div>');0"); await asyncio.sleep(.4); ok('one bar, above the messages',await p.js("document.querySelectorAll('#bazaar-shell-care').length===1&&document.getElementById('messages_container').previousElementSibling.id==='bazaar-shell-care'"))
        await save({'chat_warnings':False}); await p.go(SITE+'/messenger/',.8); ok('off',not await p.js("!!document.getElementById('bazaar-shell-care')"))
        # the report
        S['pages']['/order/AbCd/']=M.page('<div class="order-page-header"><h2> Order #AbCd from Alice </h2></div><div class="order-page-attribute"><div class="order-page-attribute-name"> Order date </div><div class="order-page-attribute-value"> Sep 5, 2026 </div></div>'); S['pages']['/forum/topic/51/']=M.page('<div class="forum-post" id="post_1"></div><form method="post"><textarea id="content" name="content" class="input"></textarea></form>')
        await p.go(SITE+'/order/AbCd/',.6); S['log'].clear(); await p.js("document.getElementById('bazaar-shell-scam').click();0"); await asyncio.sleep(1.2); r=await p.js("[location.pathname,document.getElementById('content').value]"); ok('the form is started in the right topic',r==['/forum/topic/51/','Reported User: Alice\nOrder # and Date: #AbCd on 2026-09-05\nDetails: '],r); ok('nothing is posted',not S['posts'],S['posts']); await p.shot('add_scam.png')
        await p.go(SITE+'/forum/topic/51/',.6); ok('only once',await p.js("sessionStorage.getItem('__bazaarShellScam')===null&&!document.getElementById('bazaar-shell-scam-note')")); await save({'scam_report':False}); await p.go(SITE+'/order/AbCd/',.6); ok('off',not await p.js("!!document.getElementById('bazaar-shell-scam')"))
        # photos
        S['pages']['/new-listing/']=M.page('<form method="post"><label for="photo">Photo</label><input type="file" id="photo" name="photo"><label for="p1">More</label><input type="file" id="p1" name="additional_photo_1"><input type="submit" value="Publish"></form>'); await p.go(SITE+'/new-listing/',.8)
        pick='''(async(type,w,h,noise,field)=>{const c=new OffscreenCanvas(w,h),x=c.getContext('2d');if(noise){const d=x.createImageData(w,h);for(let i=0;i<d.data.length;i+=65536)crypto.getRandomValues(d.data.subarray(i,i+65536));for(let i=3;i<d.data.length;i+=4)d.data[i]=255;x.putImageData(d,0,0)}else{x.fillStyle='#f60';x.fillRect(0,0,w,h)}
            const b=await c.convertToBlob({type}),t=new DataTransfer(),f=document.getElementById(field);t.items.add(new File([b],'my photo.'+type.split('/')[1],{type}));f.files=t.files;f.dispatchEvent(new Event('change',{bubbles:true}));const from=Date.now();for(;;){await new Promise(r=>setTimeout(r,50));if(f.files[0]!==t.files[0]||Date.now()-from>6000)break;}const g=f.files[0],m=await createImageBitmap(g);return [b.size,g.name,g.type,g.size,m.width,m.height,Date.now()-from]})'''
        r=await p.js(pick+"('image/webp',800,600,0,'photo')"); ok('WEBP becomes a JPEG',r[1:3]==['my photo.jpg','image/jpeg'] and r[4:6]==[800,600],r); r=await p.js(pick+"('image/png',2200,1600,1,'p1')"); ok('a PNG over 2 MB becomes a JPEG under it',r[0]>2097152 and r[2]=='image/jpeg' and r[3]<=2097152,r); print('    a',round(r[0]/1048576,1),'MB photo of pure noise took',r[6],'ms,',r[4],'x',r[5]); ok('and says so',await p.js("document.querySelectorAll('.bazaar-shell-fitted').length")==2)
        r=await p.js(pick.replace('>6000','>700')+"('image/png',300,200,0,'photo')"); ok('one that fits stays as it is',r[1:3]==['my photo.png','image/png'],r); await p.shot('add_photos.png')
    if what=='tells':
        keys=await w.js('Shell.load().then(s=>Object.keys(s.tells))')
        LINE="document.getElementById('bazaar-shell-tell')?.textContent||''"
        async def lines(seconds):
            got=[]
            for _ in range(int(seconds*5)):
                x=await p.js(LINE)
                if x and x not in got: got.append(x)
                await asyncio.sleep(.2)
            return got
        post=lambda i,n,text,*b: f'<div class="forum-post" id="post_{i}"><div class="forum-post-user"><div class="forum-post-username">{M.user(n,*b)}</div></div><div class="forum-post-message-content">{text}</div></div>'
        for n in ('Alice','Bob','Carl'): S['pages'][f'/user/{n}/']=M.profile(n,since='July 2024')
        S['pages']['/']=M.home(M.card('a1','Thing one','Alice'),M.card('a2','Lamp','Bob')); S['pages']['/forum/topic/9/']=M.page(post(1,'JAn0n','hi @Alice and @Bob')+post(2,'Noted1','x')+'<div class="comment"><div class="comment-header">'+M.user('Bad','warning')+'</div>x</div><div class="comment"><div class="comment-header">'+M.user('Foe')+'</div>x</div>')
        settings={'notes':json.dumps({'noted1':{'name':'Noted1','text':'x','kind':'careful'}}),'hidden':'Foe','hide_flagged':True,'hide_ad':True,'hide_stats':True,'new_sellers':True}
        await save(settings); await p.go(SITE+'/',.5); ok('nothing is said at first',await lines(2)==[])
        await save({'tell_'+k:True for k in keys}); await p.js('localStorage.clear()'); await p.go(SITE+'/',.4); r=await lines(11); ok('on the homepage',set(r)>={'Left out 2 parts of this page.','Looked at 2 profiles of sellers, without your login.'},r)
        await p.go(SITE+'/forum/topic/9/',.4); r=await lines(21); ok('in a topic',set(r)>={'1 name looks almost like one you can trust.','Made 2 @names into links.','Put your note beside 1 name.','Hidden on this page: 1 thing by people you hide, 1 comment by flagged people.'},r)
        ok('never a name',not any(n in x for x in r for n in ('JAn','Foe','Bad','Noted1','Alice')))
        await w.js("held('behind the bell',{'there before':2}).then(()=>0)"); r=await lines(2); ok('from the background',r==['No alert behind the bell: 2 there before.'],r); await p.shot('add_tells.png')
        await save({'tell_held':False}); await asyncio.sleep(4); await w.js("held('behind the bell',{'there before':3}).then(()=>0)"); r=await lines(1.5); ok('each by itself',not any('bell' in x for x in r),r)
    if what=='fonts':
        here=os.path.dirname(os.path.abspath(__file__)); text=lambda f: open(os.path.join(here,'..',f),encoding='utf8').read(); ids=await w.js("Shell.FONTS?Shell.FONTS.filter(f=>f.group).map(f=>f.id):Shell.data.choices.find(c=>c.key==='font').options.map(o=>o[0]).slice(1)"); print('   ',len(ids),'fonts')
        long='The app reads the titles on the page and hides the cards. '*6; post=lambda i,n: f'<div class="forum-post" id="post_{i}"><div class="forum-post-user"><div class="forum-post-username">{M.user(n,"verified_seller")}</div></div><div class="forum-post-message-content">{long}</div></div>'
        S['pages']['/']=M.home(*[M.card(f'c{i}',t,n,'online_today') for i,(t,n) in enumerate((('ThinkPad X220, coreboot','Alice'),('Radio','Bob'),('Honey from the village, 500 g','Carl'),('Lamp','Dora')))]); S['pages']['/forum/topic/9/']=M.page(post(1,'JAn0n')+post(2,'Bob'),troll=M.TROLL); S['pages']['/user/Alice/']=M.profile('Alice')
        await save({'theme':'matrix','theme_changes':json.dumps({'matrix':{'font':'site'}})})
        for wide in (1300,390):
            await p.cmd('Emulation.setDeviceMetricsOverride',width=wide,height=900,deviceScaleFactor=1,mobile=False)
            for at in ('/','/forum/topic/9/','/user/Alice/'):
                await p.go(SITE+at,1); await p.js('window.fontjs=function(app,prefs){'+text('../app/src/main/assets/font.js')+'};0'); await p.js(text('layout.js')+';0')
                await p.js("window.files=%s;window.fakeapp={file:(n)=>Promise.resolve(files[n])};0"%json.dumps({f'fonts/{f}':'data:font/woff2;base64,'+base64.b64encode(open(os.path.join(here,'../../app/src/main/assets/fonts',f),'rb').read()).decode() for f in os.listdir(os.path.join(here,'../../app/src/main/assets/fonts')) if f.endswith('.woff2')}))
                bad={}
                for id in ids:
                    r=await p.js("(async()=>{await layout.font('site');const was=layout.look();const s=await layout.font(%r,fakeapp);const r=layout.compare(was,layout.look());r.state=s.join();return r})()"%id)
                    if 'loaded' not in r.pop('state') or abs(r.get('height',0))>4 or len(r)>1: bad[id]=r
                ok(f'{wide} {at}: nothing wraps, sticks out, is cut off or moves',not bad,json.dumps(bad)[:1500])
        await p.cmd('Emulation.clearDeviceMetricsOverride')
        named=await w.js("Shell.data.fonts"); base=await w.js("Shell.load().then(s=>Shell.data.themes.map(t=>[t.id,s.themeOf(t.id).font]))"); ok('only themes on the list come in a font of their own',{a:b for a,b in base if b!='site'}|{'matrix':'terminal'}==named,base)
        await save({'theme':'robot','theme_changes':None}); await p.go(SITE+'/',1); font=lambda: p.js("getComputedStyle(document.querySelector('h1,h2,h3,p')).fontFamily.split(',')[0]"); ok('Mr. Robot in Tech',await font()=='"Bazaar Tech"',await font())
        await save({'theme_changes':json.dumps({'robot':{'font':'site'}})}); await p.go(SITE+'/',.8); ok('the site\'s font can still be picked','Bazaar' not in await font(),await font()); await save({'theme_changes':json.dumps({'robot':{'font':'comic'}})}); await p.go(SITE+'/',.8); ok('and another one stays','Comic' in await font())
        s=await b.tab(await w.js("chrome.runtime.getURL('settings.html')")+'#theme-robot',1.2); await s.js("[...document.querySelectorAll('button')].find(b=>/^Font:/.test(b.getAttribute('aria-label')||'')).click();0"); await asyncio.sleep(1); r=await s.js("[[...document.querySelectorAll('.part-of')].map(h=>h.textContent),document.querySelectorAll('.option').length,[...document.querySelectorAll('.option span')].filter(x=>x.style.fontFamily).length]"); ok('the list has headings, and each name in its font, Helvetica too',r==[['Plain','Writing','Hacker','Pixels'],len(ids)+1,len(ids)+1],r)
        await s.js("document.querySelector('.options').style.maxHeight='none';document.querySelector('dialog').style.maxHeight='none';0"); await asyncio.sleep(.3); await s.cmd('Emulation.setDeviceMetricsOverride',width=700,height=1150,deviceScaleFactor=1,mobile=False); await asyncio.sleep(.4); await s.shot('add_font_list.png')
    if what=='rest': # what has no part of its own above
        q=await b.tab(await w.js("chrome.runtime.getURL('settings.html')"),1); page=(await q.js('location.href')).split('#')[0]
        look=lambda: q.js("document.documentElement.className.match(/look-(\\w+)/)?.[1]||document.body.className")
        r=await w.js('Shell.load().then(s=>s.look)'); ok('the settings come with pictures',r=='pictures',r); await save({'settings_look':'text'}); r=await w.js('Shell.load().then(s=>s.look)'); ok('who picked a look keeps it',r=='text',r); await save({'settings_look':None})
        await q.js("location.hash='alerts'"); await asyncio.sleep(.4); faint="+getComputedStyle(document.querySelector('.help')).opacity"
        r=await q.js(faint); ok('question marks are faint at first',abs(r-.3)<.01,r)
        for v,want in ((0,1),(100,0)): await save({'help_clear':v}); await asyncio.sleep(.4); r=await q.js(faint); ok(f'question marks with {v} %',abs(r-want)<.01,r)
        await save({'help_clear':None}); ok('no battery above how often to check',await q.js("!document.querySelector('.battery')"))
        await q.js("location.hash='dev'"); await asyncio.sleep(.4); r=await q.js("(()=>{const r=[...document.querySelectorAll('#main .row')].find(x=>/Transparency of the question marks/.test(x.textContent));return [r.querySelectorAll('input[type=range]').length,r.querySelectorAll('input[type=number]').length]})()"); ok('a slider for them, and a box to type the number',r==[1,1],r)
        # the Zone: one picture, whole, and All three, which is one of them at random on a wide screen and all below each other on an upright one
        await p.cmd('Page.bringToFront') if not browser.FF else None # behind another tab its clock runs slower
        behind="""(async()=>{for(let n=0;n<60;n++){const c=document.querySelector('.bz-back canvas'),e=[...document.querySelectorAll('.bz-back div')].map(x=>getComputedStyle(x).backgroundImage).filter(x=>/^url."data:image.avif/.test(x))[0];
          if(c){const g=c.getContext('2d'),at=(y)=>[...g.getImageData(c.width*.5,c.height*y,1,1).data];return ['all',c.width,c.height,document.querySelectorAll('.bz-back div').length,[.1,.5,.8].every(y=>at(y)[3]===255)]}
          if(e){const i=new Image();await new Promise(y=>{i.onload=i.onerror=y;i.src=e.slice(5,-2)});return [({'3840':e.length>1300000?'radar':'wheel','3200':'truck'})[i.naturalWidth]||'?',i.naturalWidth,i.naturalHeight]}
          await new Promise(y=>setTimeout(y,100))}return [null]})()"""
        S['pages']['/']=M.home(*CARDS); S['pages']['/search/']=M.search(*CARDS)
        for name in ('wheel','radar','truck'):
            await save({'theme':'zone','theme_changes':json.dumps({'zone':{'wallpaper':name}})}); await asyncio.sleep(.5); await p.go(SITE+'/',1); r=await p.js(behind); ok('the Zone shows its picture whole: '+name,r[0]==name and r[1]>=3200,r)
        await save({'theme_changes':None}); await asyncio.sleep(.5); await p.go(SITE+'/',1); seen=[(await p.js(behind))[0]]
        for _ in range(4): await p.js("location.reload();0"); await asyncio.sleep(1.5); seen.append((await p.js(behind))[0])
        ok('All three on a wide screen: another one each time the page loads again',all(x in ('wheel','truck','radar') for x in seen) and all(x!=y for x,y in zip(seen,seen[1:])),seen)
        await p.js("location.href='/search/';0"); await asyncio.sleep(1.5); r=await p.js(behind); ok('and the same one while you go from page to page',r[0]==seen[-1],(seen[-1],r))
        await p.cmd('Emulation.setDeviceMetricsOverride',width=412,height=915,deviceScaleFactor=2,mobile=False); await asyncio.sleep(1.5); r=await p.js(behind); ok('turned upright it shows all three, sharp, and nothing else stays behind them',r[0]=='all' and r[1]==824 and r[3]==0 and r[4],r)
        await p.cmd('Emulation.clearDeviceMetricsOverride')
        r=await w.js("Shell.load().then(s=>s.theme.slot)"); ok('a picture of your own from before stays where it was',isinstance(r,str) and r=='zone-truck',r)
        await save({'theme':'site-dark','theme_changes':None})
        # a copy of the forum as a file
        await q.js("globalThis.files=[];const o=URL.createObjectURL;URL.createObjectURL=(f)=>{f.text().then(t=>files.push(t));return o.call(URL,f)};0")
        await q.js("Shell.host.saveForum()"); await asyncio.sleep(.3); ok('no copy of the forum yet: no file',await q.js('files.length')==0)
        await q.js("""(async()=>{const d=await new Promise((y)=>{const r=indexedDB.open('forum',1);r.onsuccess=()=>y(r.result)}),names=[...d.objectStoreNames],t=d.transaction(names,'readwrite');
t.objectStore('topics').put({id:7,title:'Shipping tips',starter:'Ann',section:'help',posts:2});t.objectStore('pages').put({topic:7,number:1,posts:[{id:1,author:'Ann',text:'Pack it well'},{id:2,author:'Ben',text:'Thanks'}]});await new Promise((y)=>{t.oncomplete=y})})()""")
        await q.js("Shell.host.saveForum()"); await asyncio.sleep(.5); r=await q.js('files[0]'); ok('the forum as a file: topic, address, who and what',isinstance(r,str) and all(x in r for x in ('Shipping tips','https://xmrbazaar.com/forum/topic/7/','#1 Ann:\nPack it well','#2 Ben:\nThanks')),r)
        # settings of the last release, every one of them changed from how it came
        OLD=json.load(open('../settings_before.json',encoding='utf8')); await w.js("chrome.storage.local.clear()"); await w.js("chrome.storage.local.set(%s)"%json.dumps(OLD['stored'])); await asyncio.sleep(.8)
        r=await w.js("Shell.load().then(s=>{const o=%s;return [Object.entries(o.switches).filter(([k,v])=>s.picked(k)!==v).map(x=>x[0]),Object.entries(o.numbers).filter(([k,v])=>s.number(k)!==v).map(x=>x[0]),Object.entries(o.texts).filter(([k,v])=>s.raw[k]!==v).map(x=>x[0])]})"%json.dumps(OLD)); ok(f"{len(OLD['stored'])} settings from before all stay as they were",r==[[],[],[]],r)
        r=await w.js("Shell.load().then(s=>[s.look,s.theme.name,s.followed,s.hidden.length,s.noPhoto])"); ok('nobody you followed before gets followed in the trollbox',await w.js("Shell.load().then(s=>s.followedFor('trollbox').length)")==0); ok('and mean the same',r[0]=='office' and r[1] and r[2]==['Sam','Kim'] and r[3]==3 and r[4]=='cameras',r)
        r=await w.js("(()=>{try{const f=Shell.readBackup(%s);return Object.keys(f).length}catch(e){return e.message}})()"%json.dumps(json.dumps({'app':'xmrbazaar-shell','format':1,'settings':OLD['stored']}))); ok('a backup of that version loads',isinstance(r,int) and r>=len(OLD['stored']),r)
        await w.js("chrome.storage.local.clear()"); await save({'theme':'site-dark','check_every':0})
        # the site's own warning about someone is never covered or taken away by ours
        S['pages']['/search/']=M.search(M.card('WARN','Cheap XMR','JAn0n','warning'),M.card('TOPS','Cheese','harlequins','verified_seller','warning')); await save({'top_only':True,'hide_flagged':True}); await p.go(SITE+'/search/',1)
        r=await p.js("[...document.querySelectorAll('.listings-product')].map(c=>{const i=c.querySelector('img[src*=badge_warning]'),b=i.getBoundingClientRect(),a=c.querySelector('.bazaar-shell-alike')?.getBoundingClientRect();return [getComputedStyle(c).display!=='none',b.width,!!a,!!a&&!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)]})"); await save({'top_only':None,'hide_flagged':None}); await p.go(SITE+'/search/',1)
        r2=await p.js("[...document.querySelectorAll('.listings-product')].map(c=>{const i=c.querySelector('img[src*=badge_warning]'),b=i.getBoundingClientRect(),a=c.querySelector('.bazaar-shell-alike')?.getBoundingClientRect();return [b.width>10,getComputedStyle(i).opacity,!!a,!!a&&!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)]})"); ok("the site's warning badge stays beside our mark",r2==[[True,'1',True,False],[True,'1',False,False]],(r,r2))
        # the app asks before a permanent notification, once
        info={'instant':True,'serviceShown':True,'icon':'Big coin','logLines':0,'icons':[],'builtIn':{'on':False}}; await q.cmd('Page.addScriptToEvaluateOnNewDocument',source="globalThis.Shell={app:true}"); await save({'check_every':30,'state_info':info}); await q.go('about:blank',.1); await q.go(page+'#alerts',1)
        async def speed(text): # picks a speed, says whether it was asked about, and agrees
            await q.js("[...document.querySelectorAll('#main button,#main label,#main option')].find(x=>x.textContent.trim()===%s||x.getAttribute('aria-label')===%s)?.click();0"%(json.dumps(text),json.dumps(text))); await asyncio.sleep(.4)
            r=await q.js("document.querySelector('dialog[open]')?.innerText||''"); await q.js("[...document.querySelectorAll('dialog[open] button')].find(x=>x.textContent==='Turn on')?.click();0"); await asyncio.sleep(.5); return 'permanent notification' in r
        r=[await speed(x) for x in ('10','5','10','30','5')]; now=await w.js("Shell.load().then(s=>s.number('check_every'))"); ok('asked when it gets fast, not between 10 and 5, and again after a slow one',r==[True,False,False,False,True] and now==5,(r,now))
    if what in('loading','jsfree'):
        # what runs in our own world on the open page, asked through the background part, which works in both browsers
        mine=lambda: w.js("chrome.tabs.query({url:'https://xmrbazaar.com/*'}).then(t=>chrome.scripting.executeScript({target:{tabId:t[0].id},func:()=>globalThis.Shell&&Shell.page?Object.keys(Shell.page).sort().join():'nothing'})).then(r=>r[0].result)")
        there=lambda: w.js("chrome.scripting.getRegisteredContentScripts().then(all=>all.length)")
        S['pages']['/']=M.home(*CARDS,troll=M.TROLL); button="!!document.getElementById('bazaar-shell-button')"
    if what=='loading':
        needed=lambda path: w.js("Shell.load().then(s=>Shell.parts(Shell.made(s),'%s').sort().join())"%path)
        for o in ({},{'theme':'cats'},{'theme':'matrix','hide_repeats':True},{'theme':'site-dark','hide_repeats':None,'look_alikes':False,'keep_drafts':False}):
            await save(o); await asyncio.sleep(.5); await p.go(SITE+'/',1.2); a,b2=await mine(),await needed('/'); ok(f'exactly what it needs with {o}',a==b2,(a,b2))
        await save({'look_alikes':None,'keep_drafts':None})
        for path in ('/forum/','/messenger/'): S['pages'][path]=M.page('<p>x</p>'); await p.go(SITE+path,1); a,b2=await mine(),await needed(path); ok('and on '+path,a==b2 and ('write.js' in a)==(path=='/forum/') and ('access.js' in a)==(path=='/messenger/'),(a,b2))
        await p.go(SITE+'/',1.2); await p.cmd('Page.bringToFront') if not browser.FF else None; await save({'theme':'cats'})
        for _ in range(40): # a slow computer needs a moment for the first drawing
            await asyncio.sleep(.25)
            if await p.js("document.querySelectorAll('.bz').length")>0: break
        a=await mine(); ok('a theme picked while the page is open brings its drawings','art-cats.js' in a and await p.js("document.querySelectorAll('.bz').length")>0,a)
        # as if the page had been quicker than the registration
        await w.js("chrome.scripting.getRegisteredContentScripts({ids:['page']}).then(([x])=>chrome.scripting.updateContentScripts([{id:'page',js:x.js.filter(f=>!/art-|season|names/.test(f))}])).then(()=>1)"); await p.go(SITE+'/',1.8); a=await mine(); ok('what is missing comes late, and still works','art-cats.js' in a and 'names.js' in a and await p.js("document.querySelectorAll('.bz').length")>0,a)
        # and as if the browser had forgotten everything
        await asyncio.sleep(.6); await w.js("(async()=>{const before=registering;registering=new Promise(r=>globalThis.goOnNow=r);await before;await chrome.scripting.unregisterContentScripts();await chrome.storage.session.remove('begun');return 1})()"); await p.go(SITE+'/',.8); ok('without a registration a page is the site\'s own',not await p.js(button)); await w.js('goOnNow();begin().then(()=>1)'); await asyncio.sleep(1.5); ok('the background part brings the code back into it',await p.js(button)); await p.go(SITE+'/',1); ok('and into the next page',await p.js(button))
    if what=='jsfree':
        await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message]);return o(id,a)}};0')
        await save({'theme':'amber','hidden':'Bob','report_cards':True}); await asyncio.sleep(.4); await p.go(SITE+'/',1.2); bob="getComputedStyle([...document.querySelectorAll('.listings-product')].find(c=>/Bob/.test(c.textContent))).display"
        ok('before: the button is there and Bob is not',await p.js(button) and await p.js(bob)=='none')
        ours="[document.adoptedStyleSheets.length,document.querySelectorAll('[class*=bazaar-shell],[id*=bazaar-shell],.bz').length,Object.keys(window).filter(k=>/bazaarShell/.test(k)).length]"
        await p.cmd('Page.bringToFront') if not browser.FF else None; await save({'js_free':True}); await asyncio.sleep(2.5)
        r=await p.js(ours); ok('the open page loads again, with nothing of ours',r==[0,0,0],r); ok('not in our own world either',await mine()=='nothing',await mine()); ok('no script is registered',await w.js("chrome.scripting.getRegisteredContentScripts().then(all=>all.filter(s=>s.js?.length).length)")==0); ok('Bob shows again',await p.js(bob)!='none'); await p.shot('add_jsfree.png')
        for path in ('/search/','/forum/','/messenger/','/map/','/about/'): S['pages'].setdefault(path,M.page('<p>x</p>')); await p.go(SITE+path,.8); r=await p.js(ours); ok('nothing on '+path,r==[0,0,0],r)
        await p.cmd('Page.bringToFront') if not browser.FF else None; await p.go(SITE+'/',.8); await w.js("chrome.tabs.query({url:'https://xmrbazaar.com/*'}).then(t=>openSite(t[0])).then(()=>1)"); await asyncio.sleep(.5); r=await w.js("chrome.tabs.query({active:true}).then(t=>t.map(x=>x.url))"); ok('a click on the icon opens the settings',any('settings.html' in x for x in r),r); S['pages'].pop('/about/')
        # a message: that there is one, not from whom, and the messenger isn't asked
        await p.go(SITE+'/login-now/',.3); await save({'check_every':15,'message_detail':2}); S['account']={'items':[],'messages':False}; await w.js('check().then(()=>1)'); S['account']={'items':[],'messages':True}; n=len(S['log']); await w.js('check().then(()=>1)'); await asyncio.sleep(.5)
        r=await w.js('shown'); ok('a message gives an alert without a name',any(x[2]=='You have unread messages.' for x in r),r); ok('and the unseen messenger stays closed',not [x for x in S['log'][n:] if '/messenger' in x[0]],S['log'][n:])
        S['account']=None; await save({'js_free':None,'check_every':0}); await asyncio.sleep(.6); await p.go(SITE+'/',1.2); ok('off: everything is back',await p.js(button) and await p.js(bob)=='none' and await there()>3)
        q=await b.tab(await w.js("chrome.runtime.getURL('settings.html#dev')"),1); r=await q.js("document.getElementById('main').textContent"); ok('the settings say what stops',all(x in r for x in ('JavaScript-free mode','What stops','Nothing warns you anymore','What stays','The way back')),r[:300])
        HELD="(()=>{const r=[...document.querySelectorAll('.row')],d=r.filter(e=>e.matches('.held'));return [d.length>0,d.every(e=>/JavaScript-free mode/.test(e.querySelector('.why').textContent)&&!e.querySelector('input:not(:disabled),.side button:not(:disabled):not(.help)')),r.some(e=>!e.matches('.held'))]})()"
        await save({'js_free':True}); await asyncio.sleep(.5)
        for at in ('people','alerts','messages'): await q.go('about:blank',.1); await q.go(await w.js("chrome.runtime.getURL('settings.html#%s')"%at),.8); r=await q.js(HELD); ok(at+': what stops is dimmed and says why, the rest is not',r==[True,True,True],r)
        await save({'js_free':None}); await asyncio.sleep(1); r=await q.js("document.querySelectorAll('.held').length"); ok('nothing is dimmed once it is off',r==0,r)
    if what=='colors':
        # the same colors with our code on the page and, in JavaScript-free mode, from the browser alone
        S['pages']['/css/style.css']=(200,M.CSS+'.try{background:#fff url(/img/x.png);color:#333}.try.off{background-image:none}.try::before{content:"x";color:#f26822}','text/css')
        plain=lambda html: html.replace('<style>'+M.CSS+'</style>','<link rel="stylesheet" href="/css/style.css">').replace('<div class="main">','<div class="main"><p class="try">a</p><p class="try off">b</p>',1)
        for path,html in (('/',M.home(*CARDS)),('/forum/',M.page('<p>x</p>')),('/listing/AAAA/',M.listing())): S['pages'][path]=plain(html)
        LOOK="(()=>{const P=['color','backgroundColor','backgroundImage','borderBottomColor'];return JSON.stringify(['html','body','.header','.main','.try','.try.off','.listings-product','.view-listing-main'].flatMap(q=>{const e=document.querySelector(q);return e?['','::before'].map(x=>q+x+' '+P.map(k=>getComputedStyle(e,x||null)[k]).join(';')):[]}))})()"
        clean="[document.adoptedStyleSheets.length,document.querySelectorAll('[class*=bazaar-shell],[id*=bazaar-shell],.bz').length,Object.keys(window).filter(k=>/bazaarShell/.test(k)).length]"
        for theme in ('amber','snow','cats'): # the cards of the cats come from the scene, and that stays out
            want={}; await save({'theme':theme}); await asyncio.sleep(.6)
            for path in ('/','/forum/','/listing/AAAA/'): await p.go(SITE+path,1.2); want[path]=json.loads(await p.js(LOOK))
            await save({'js_free':True}); await asyncio.sleep(1.5)
            for path in want:
                await p.go(SITE+path,1.2); got=json.loads(await p.js(LOOK)); bare=lambda l: [x for x in l if theme!='cats' or not x.startswith('.listings-product')]; ok(f'{theme} on {path}: the same colors without our code',bare(got)==bare(want[path]),[x for x in zip(got,want[path]) if x[0]!=x[1]][:3]); r=await p.js(clean); ok('and nothing of ours on it',r==[0,0,0],r)
            await save({'js_free':None}); await asyncio.sleep(.6)
        # how soon they are there: the page is never seen in the site's own
        await save({'theme':'amber','js_free':True}); await asyncio.sleep(1.5); await p.go(SITE+'/',1); amber=json.loads(await p.js(LOOK)); S['pages']['/']=S['pages']['/'].replace('<body','<script>window.seen=[];(function f(){if(document.body){const s=getComputedStyle(document.body);seen.push([s.visibility,getComputedStyle(document.documentElement).backgroundColor])}if(performance.now()<900)requestAnimationFrame(f)})()</script><body',1)
        await p.cmd('Page.bringToFront') if not browser.FF else None; await p.go(SITE+'/',1.5); r=await p.js("(()=>{const last=seen.at(-1)[1];return [seen.length,seen.filter(([v,c])=>v=='visible'&&c!=last).length,seen.filter(([v])=>v=='hidden').length,seen.at(-1)[0]]})()"); print('     frames, in the wrong colors, empty, at the end:',r); ok('no frame in the site\'s own colors',r[0]>0 and r[1]==0 and r[3]=='visible',r)
        # another theme changes the open page, and the mode off takes them away
        await save({'theme':'snow'}); await asyncio.sleep(1.5); ok('another theme changes the open page',json.loads(await p.js(LOOK))!=amber); await save({'theme':'site-dark'}); await asyncio.sleep(1.5); r=json.loads(await p.js(LOOK)); ok('a theme without colors leaves the site\'s','rgb(17, 17, 17)' in r[2],r[2])
        ok('without the mode nothing is kept',await save({'js_free':None}) is not False and await w.js("new Promise(r=>setTimeout(r,800)).then(()=>chrome.storage.local.get(['state_colors','state_sheets'])).then(x=>!x.state_colors&&!x.state_sheets&&!chrome.tabs.onUpdated.hasListener(dress))"))
    if what=='speed':
        await w.js(TIMED); await w.js("""globalThis.fill=async(n)=>{const W='monero coffee radio laptop seeds honey Lisbon trade escrow wallet node coin market stamp letter paper'.split(' '),pick=()=>W[Math.floor(Math.random()*W.length)];
          const all=Array.from({length:n},(_,i)=>({id:i+1,at:Math.floor(Date.now()/1000)-(n-i)*7,name:'user'+(i%900),text:Array.from({length:6+i%12},pick).join(' ')+' '+i}));
          for(let i=0;i<n;i+=5000){await Shell.chat.save(all.slice(i,i+5000));await Shell.chat.repeats(all.slice(i,i+5000).map(m=>[m.id,rules.print(m.name,m.text)]),0)}globalThis.all=all;return Shell.chat.count()};0""")
        print('     saved and fingerprinted:',await w.js('fill(100000)')); r={}
        r['90 messages, all known (a page that loads)']=await w.js("timed(()=>Shell.chat.repeats(all.slice(-90).map(m=>[m.id,rules.print(m.name,m.text)]),7))")
        r['90 messages, all new']=await w.js("timed(()=>Shell.chat.repeats(all.slice(-90).map(m=>[m.id+1e6,rules.print(m.name,'new '+m.text)]),7))")
        r['1 new message']=await w.js("timed(()=>Shell.chat.repeats([[3e6,rules.print('someone','a text nobody wrote before')]],7))")
        r['90 fingerprints worked out']=await w.js("timed(()=>{all.slice(-90).forEach(m=>rules.print(m.name,m.text))})")
        r['save 90']=await w.js("timed(()=>Shell.chat.save(all.slice(-90).map(m=>({...m,id:m.id+5e6}))))"); r['search, a common word']=await w.js("timed(()=>Shell.chat.search('coffee',[]))"); r['search, a word nobody wrote']=await w.js("timed(()=>Shell.chat.search('zebra',[]))")
        r['daily cleanup, 14,000 too old']=await w.js("timed(()=>Shell.chat.sweep(7))"); left=await w.js('Shell.chat.count()'); r['as a file']=await w.js("timed(()=>Shell.chat.export())")
        print('     left after the cleanup:',left); [print(f'     {v:8} ms  {k}') for k,v in r.items()]; ok('a page never waits long',r['90 messages, all known (a page that loads)']<100 and r['1 new message']<100,r)
    print(*b.errs,sep='\n'); ok('no errors',not b.errs); print('additions',what,'failed' if ok.bad else 'ok'); await b.stop()
browser.run(main)
