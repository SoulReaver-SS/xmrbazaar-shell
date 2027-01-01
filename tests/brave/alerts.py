"""What gets alerted, once, and when not: unread things, reminders, quiet hours, listings, prices and forum posts."""
import asyncio,json,browser,site_copy,os,re
S=site_copy.S; RSS=open(site_copy.W+'/rss.xml',encoding='utf8').read()
def rss(extra=''): i=RSS.index('<item>'); return (200,RSS[:i]+extra+RSS[i:],'application/xml')
def item(id,title,seller,price,text): return f'<item><title><![CDATA[{title}]]></title><link>https://xmrbazaar.com/listing/{id}/</link><description><![CDATA[<b>Type:</b> Sell<br><b>Price:</b> {price}<br><b>Location:</b> Global<br><b>Publisher:</b> {seller} (100%)<br><b>Description:</b> {text}]]></description></item>'
def forum(secs): return ''.join(f'<div class="forum-category"><div class="forum-category-title"><a href="https://xmrbazaar.com/forum/{n}/">{n}</a></div><div class="forum-category-stat"><a>{p}</a></div><div class="forum-category-stat"><a>{t}</a></div></div>' for n,p,t in secs)
def section(ts): return ''.join(f'<div class="forum-topic"><div class="forum-topic-title"><a href="https://xmrbazaar.com/forum/topic/{i}/">{t}</a></div><div class="forum-topic-stat"><span class="forum-topic-stat-label">Posts:</span><a>{n}</a></div></div>' for i,t,n in ts)
def posts(ps): return ''.join(f'<div class="forum-post" id="post_{i}"><div class="forum-post-username"><a href="/user/{a}/">{a}</a></div><div class="forum-post-message-content">{t}</div></div>' for i,a,t in ps)
def card(i,t,p): return f'<div class="listings-product"><div class="listings-product-title"><a href="https://xmrbazaar.com/listing/{i}/"><span class="listing-title-text">{t}</span></a></div><span class="listings-product-price-value"> {p} </span></div>'
ok=bad=0
def t(name,got,want):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',got,'\n   want',want)
async def main():
    b=browser.B(); await b.start(); w=await b.worker(); await asyncio.sleep(.8)
    await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message,a.silent,(a.buttons||[]).length]);return o(id,a)}};0')
    async def chk(): await w.js('shown.length=0'); line=await w.js('check()'); s=await w.js('shown'); return (line or '').split(': ',1)[-1],s
    put=lambda v: w.js('Shell.save(%s)'%json.dumps(v))
    # logged out. A fresh extension looks by itself once, and may have been quicker.
    if browser.FF: await asyncio.sleep(2.5); await w.js('shown.length=0;remember({told:null})')
    S['account']=None
    l,s=await chk(); t('logged out',(l,[x[0] for x in s]),('logged out',['login'])); l,s=await chk(); t('once',(l,s),('logged out',[]))
    # a lax login cookie reaches the background check
    p=await b.tab('https://xmrbazaar.com/login-now/',.6)
    S['account']={'items':[('Order 12 was funded','https://xmrbazaar.com/order/12/')],'messages':False}
    # A messenger without the recovery code, so alerts can only say that something is new. details.py has one with it.
    S['pages']['/messenger/']=site_copy.account('<html class="dark-mode"><body><div class="header"></div><div class="main"><div id="login" style="display:block"></div></div></body></html>',False)
    W="<html><body><h2>Me's wishlist</h2>%s</body></html>"; S['pages']['/wishlist/Me/']=W%''
    l,s=await chk(); t('first check only learns',(l,s),('nothing new',[])); t('cookie','session=yes' in S['log'][-1][1],True)
    S['account']['items']+= [('Bob replied to you in Topic','https://xmrbazaar.com/forum/topic/5/post/900/'),('Order 13 was shipped','https://xmrbazaar.com/order/13/')]
    l,s=await chk(); t('two new',(l,[x[:3] for x in s]),('2 new',[['https://xmrbazaar.com/forum/topic/5/post/900/|Bob replied to you in Topic','Forum','Bob replied to you in Topic'],['https://xmrbazaar.com/order/13/|Order 13 was shipped','Order update','Order 13 was shipped']]))
    l,s=await chk(); t('not again',(l,s),('nothing new',[]))
    await put({'hidden':'Mallory'}); S['account']['items'].append(('mallory mentioned you','https://xmrbazaar.com/forum/topic/6/post/901/'))
    l,s=await chk(); t('hidden person',s,[])
    S['account']['messages']=True; l,s=await chk(); t('message',(l,[x[1] for x in s]),('new message',['New message'])); l,s=await chk(); t('message once',s,[])
    S['account']['messages']=False; await chk(); S['account']['messages']=True; l,s=await chk(); t('message again',[x[1] for x in s],['New message'])
    await put({'remind_every':5}); l,s=await chk(); t('no reminder yet',s,[])
    await w.js('remember({alert:Date.now()-5*60000})'); l,s=await chk(); t('reminder',(l,[x[1] for x in s]),('reminded you of what is unread',['New message','Order update','Order update']))
    await w.js('remember({alert:Date.now()-5*60000})'); n=await w.js('new Date().getHours()*60+new Date().getMinutes()')
    await put({'quiet_from':n-n%60 if n%60 else n,'quiet_to':(n+90)%1440}); l,s=await chk(); t('no reminder in quiet hours',s,[])
    S['account']['items'].append(('Order 14 was opened','https://xmrbazaar.com/order/14/')); l,s=await chk()
    if not browser.FF: t('silent',[x[3] for x in s],[True])
    else: # there are no silent ones in Firefox, so it waits
        a=await w.js("chrome.alarms.getAll().then(a=>a.filter(x=>x.name.startsWith('later:')).map(x=>[x.name,(x.scheduledTime-Date.now())/60000]))"); t('waits',(s,[x[0] for x in a]),([],['later:https://xmrbazaar.com/order/14/|Order 14 was opened'])); t('until they are over',88.9<a[0][1]<=90,True)
        await put({'quiet_from':None}); await w.js('chrome.alarms.create(%s,{when:Date.now()+300})'%json.dumps(a[0][0])); await asyncio.sleep(1.5); t('then it comes',await w.js('shown.map(x=>x[1])'),['Order update'])
    await put({'quiet_from':None,'quiet_to':None,'remind_every':None}); S['account']={'items':[],'messages':False}; await chk()
    S['down']=True; l,s=await chk(); t('down',(l,s),('could not reach the site (HTTP 503)',[])); S['down']=False
    # listings
    real=await w.js('(async()=>{const s=await Shell.load(); return 1})()')
    S['pages']['/rss']=rss(); await put({'follow_forum':False,'followed':'KnownSeller','searches':'thinkpad -broken\ngold coin'})
    l,s=await chk(); t('listings learned',(l,s),('nothing new',[])); await w.js('remember({feed:0})')
    S['pages']['/rss']=rss(item('n1','ThinkPad X220','someone','$120.00','coreboot, clean')+item('n2','Old thinkpad','other','$5.00','broken screen')+item('n3','Cheese','knownseller','0.1 XMR','tasty')+item('n4','Gold bar and coin','mallory','$1','x')+item('n5','Socks','nobody','$2','warm'))
    l,s=await chk(); t('listings',(l,[x[1:3] for x in s]),('nothing new, 2 new listings you watch for',[['knownseller posted a listing','Cheese, 0.1 XMR'],['ThinkPad X220','$120.00, by someone']]))
    l,s=await chk(); t('listings rhythm',l,'nothing new'); 
    # prices
    await put({'watch_prices':True,'searches':None,'followed':None}); await w.js('remember({wishlist:0})')
    S['pages']['/wishlist/Me/']=W%(card('a','Laptop','$1,240.00')+card('b','Mug','€5.00')); l,s=await chk(); t('prices learned',s,[])
    await w.js('remember({wishlist:0})'); S['pages']['/wishlist/Me/']=W%(card('a','Laptop','$999.99')+card('b','Mug','€6.00')); l,s=await chk(); t('price drop',(l,[x[1:3] for x in s]),('nothing new, 1 cheaper on your wishlist',[['Cheaper: Laptop','Now $999.99, was $1,240.00.']]))
    await put({'watch_prices':None})
    # forum
    P=S['pages']; await put({'follow_forum':None,'followed':'Alice'}); P['/forum/']=forum([('talk',10,'1h'),('help',4,'2h')]); P['/forum/talk/']=section([(50,'Coffee',21),(40,'Old',3)]); P['/forum/help/']=section([(45,'Help me',4)])
    l,s=await chk(); t('forum learned',(l,s),('nothing new',[])); await w.js('remember({posts:0})')
    S['log'].clear(); l,s=await chk(); t('forum quiet: one page',[x[0] for x in S['log'] if 'forum' in x[0]],['/forum/']); await w.js('remember({posts:0})')
    t('forum read as a stranger',[x[1] for x in S['log'] if 'forum' in x[0]],[''])
    P['/forum/']=forum([('talk',14,'1m'),('help',4,'2h')]); P['/forum/talk/']=section([(60,'New topic',1),(50,'Coffee',23),(40,'Old',3)])
    P['/forum/topic/60/page/1/']=posts([(700,'alice','I started this')]); P['/forum/topic/50/page/2/']=posts([(690,'Alice','before'),(701,'Alice','second page'),(702,'Bob','hi')])
    S['log'].clear(); l,s=await chk(); t('forum posts',(l,[x[:3] for x in s]),('nothing new, 2 new forum posts you watch for',[['post:700','alice started a topic','New topic: I started this'],['post:701','Alice posted on the forum','Coffee: second page']]))
    t('forum pages opened',[x[0] for x in S['log'] if 'forum' in x[0]],['/forum/','/forum/talk/','/forum/topic/60/page/1/','/forum/topic/50/page/2/'])
    # real saved pages
    W2=site_copy.W+'/'; 
    if not browser.FF: await b.cmd('Target.createTarget',url='chrome-extension://%s/parser.html'%b.id); await asyncio.sleep(.5)
    async def rd(kind,f): return await w.js('(async()=>{const r=await tellReader({read:%s,source:%s});return r})()'%(json.dumps(kind),json.dumps(open(f,encoding='utf8').read())))
    r=await rd('listings',site_copy.W+'/rss.xml'); r=r['found']; print('real feed',len(r),r[0]['seller'],r[0]['price'],[sum(1 for x in r if x[k]) for k in ('title','seller','price','text')])
    r=(await rd('sections',W2+'forum.html'))['found']; print('real sections',r)
    r=(await rd('topics',W2+'section.html'))['found']; print('real topics',len(r),r[:2])
    r=(await rd('posts',W2+'topic.html'))['found']; print('real posts',len(r),[x['author'] for x in r][:4],r[0]['text'][:60])
    print('real wishlist on search page',(await rd('wishlist',W2+'search.html')))
    r=await rd('header',W2+'home.html'); print('real header',r)
    # planning
    await put({'check_every':0}); await asyncio.sleep(.3); t('off: no alarm',await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version"))'),[])
    await put({'check_every':5}); await asyncio.sleep(.3); a=await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version")).then(a=>(a[0].scheduledTime-Date.now())/60000)'); t('5 minutes',4<a<=5.05,True)
    await put({'by_schedule':True,'schedule':json.dumps([{'from':0,'to':0,'days':'EVERY','speed':0}])}); await asyncio.sleep(.3); t('always off by the hour',await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version"))'),[])
    d=await w.js('new Date().getHours()*60+new Date().getMinutes()'); f=(d+3)%1440
    await put({'schedule':json.dumps([{'from':f,'to':(f+60)%1440,'days':'EVERY','speed':5}])}); await asyncio.sleep(.3); a=await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version")).then(a=>(a[0].scheduledTime-Date.now())/60000)'); t('wakes when hours begin',2<a<3.1,True)
    await put({'by_schedule':False,'schedule':None,'check_every':5}); await w.js('remember({run:Date.now()-6*60000})'); S['log'].clear(); await w.js('plan()'); await asyncio.sleep(3); t('a late alarm checks',[x[0] for x in S['log']][:1],['/about/'])
    # clicking, reminding
    await w.js("remember({alerts:{x:{title:'T',message:'M',link:'https://xmrbazaar.com/forum/'}}})"); await w.js("visit('https://xmrbazaar.com/forum/')"); await asyncio.sleep(1)
    n1=[x['url'] for x in await b.targets() if x['type']=='page']; await w.js("visit('https://xmrbazaar.com/forum/')"); await asyncio.sleep(.6); n2=[x['url'] for x in await b.targets() if x['type']=='page']
    t('opens the page once',(n1.count('https://xmrbazaar.com/forum/'),len(n1)==len(n2)),(1,True))
    t('test alert',await w.js("(async()=>{shown.length=0; const s=await Shell.load(); await show(s,'test','Test alert','Alerts can reach you.','https://xmrbazaar.com/'); return shown[0].slice(0,4)})()"),['test','Test alert','Alerts can reach you.',None if browser.FF else False])
    # the log, which must not say who or what
    await put({'keep_log':True}); await w.js("check('you')"); x=await w.js('Shell.exportLog()'); t('the log says what happened',[k for k in ('check, asked for by you','page /about/ with your login: 200','check done after','own checks: ') if k not in x],[]); t('and nobody\'s name',[k for k in ('Bob','Alice','SoulReaver','tok') if k in x],[]); await put({'keep_log':None}); n=x.count('\n'); await w.js("check('you')"); t('off again',(await w.js('Shell.exportLog()')).count('\n'),n)
    t('offscreen closed',[x['url'] for x in await b.targets() if 'parser.html' in x['url'] and x['type']!='page' and x['type']!='tab'],[])
    print(ok,'ok',bad,'bad','errs',b.errs[:6],'logs',b.logs[:6]); await b.stop()
browser.run(main)
