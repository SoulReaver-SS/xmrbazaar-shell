"""Native notifications against a pretend push server: signing up, what stops it, what an arriving notification leads to, the backup
check and what it counts, another account, and signing off. The browser signs up at its real push service, and only what the
site would send is made up, through the browser's own testing tools. Not for Firefox, which has no push for extensions."""
from push_server import *
async def main():
    ALLOWED['on']=os.environ.get('PUSH')!='off'
    b=browser.B(); await b.start(size=(1100,1500)); w=await b.worker(); await asyncio.sleep(1.5); await w.js("Shell.save({new_version:false})")
    await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([a.title,a.message]);return o(id,a)}};0')
    s=await b.tab(await w.js("chrome.runtime.getURL('settings.html')+'#alerts'"),1.2,size=(1100,1500))
    await w.js('Shell.push.settle=0;0')
    rows=lambda: s.js("[...document.querySelectorAll('.card')].find(c=>c.textContent.includes('Native notifications')).innerText")
    flip=lambda: s.js("[...document.querySelectorAll('label.row')].find(r=>r.textContent.includes('Native notifications')).querySelector('input').click()")
    press=lambda name: s.js("[...document.querySelectorAll('.card button')].find(x=>x.textContent==='%s').click()"%name)
    state=lambda k: w.js("state('%s')"%k)
    async def settle(n=40):
        for _ in range(n):
            await asyncio.sleep(.25)
            if not await s.js("[...document.querySelectorAll('.card button')].some(x=>x.disabled)||!!document.body.innerText.match(/Signing up/)"): break
        await w.js('(async()=>{while(Shell.push.signing)await Shell.push.signing})()') # the row already has its button back a moment earlier
        await asyncio.sleep(.6)
    async def deliver(data,origin=None):
        await s.cmd('ServiceWorker.deliverPushMessage',origin='chrome-extension://'+b.id,registrationId=[i for i,u in workers if b.id in u][-1],data=json.dumps(data) if data is not None else '')
    async def arrives(data,wait=2.5): await w.js('shown.length=0'); posts.clear(); n=len(S['log']); await deliver(data); await asyncio.sleep(wait); return await w.js('shown'),len(S['log'])-n
    note=lambda who='id1',text='You have a new notification': {'title':'XmrBazaar','body':text,'data':{'recipient':who,'link':'https://xmrbazaar.com/'+('notifications/' if text.startswith('You have') else 'news/')}}
    await s.cmd('ServiceWorker.enable'); await asyncio.sleep(.4)
    t('off at first',(await w.js('Shell.load().then(s=>s.native)'),'Backup' in await rows()),(False,False))
    await flip(); await settle(); x=await rows(); t('logged out','You are logged out' in x and 'normal checks go on' in x); t('nothing sent',posts,[])
    t('checks keep their speed',await w.js("Shell.load().then(s=>pace(s,Date.now()))"),15)
    me.update(user_guid='id1',session_name='name1',session_token='tok+/=1'); S['account']={'items':[],'messages':False}; await b.tab('https://xmrbazaar.com/login-now/',.6); await s.cmd('Page.bringToFront')
    await press('Try again'); await settle(); t('push off on the site','Push is off in your XmrBazaar account' in await rows()); t('still nothing sent',posts,[])
    me['push_enabled']='enabled'
    if not ALLOWED['on']:
        await press('Try again'); await settle(); x=await rows(); t('Brave says no','Use Google services for push messaging' in x); t('and nothing was sent',posts,[]); await s.shot('push_refused.png')
    else:
        await press('Try again'); await settle(60); x=await rows(); t('signed up','Signed up' in x and 'nothing arrived from XmrBazaar' in x); await s.shot('push_on.png')
        t('once',[p['action'] for p in posts],['register']); p=posts[0]; t('as yourself',[p['user_guid'],p['session_name'],p['session_token']],['id1','name1','tok+/=1'])
        q=plain(p['subscription']); t('a whole address',[q['endpoint'].split('/')[2],sorted(q['keys'])],['fcm.googleapis.com',['auth','p256dh']]); first=q['endpoint']
        posts.clear(); await w.js("state('push').then(p=>remember({push:{...p,asked:Date.now()-61000}}))"); await w.js('Shell.load().then(s=>Shell.push.renew(s))'); t('once more when the address is a minute old',[p['action'] for p in posts],['register']); posts.clear(); await w.js("state('push').then(p=>remember({push:{...p,asked:Date.now()-61000}}))"); await w.js('Shell.load().then(s=>Shell.push.renew(s))'); t('and not again',posts,[])
        t('the session is not kept',await w.js("chrome.storage.local.get().then(x=>/tok\\+|name1/.test(JSON.stringify(x)))"),False)
        t('the clock slows down',await w.js("Shell.load().then(s=>pace(s,Date.now()))"),60); t('but not for what you follow',await w.js("Shell.save({followed:'Bob'}).then(()=>Shell.load()).then(s=>pace(s,Date.now()))"),15); await w.js("Shell.save({followed:null})")
        # an order
        await w.js("check('you')"); S['account']['items']=[('Order 7 was funded','https://xmrbazaar.com/order/7/')]
        got,_=await arrives(note()); t('a push becomes the full alert',[g[0] for g in got],['Order update']); t('counted',(await state('pushes'))['pushed'],1)
        got,_=await arrives(note(),7); t('a second push about the same stays quiet',got,[])
        # a message, and another one while the first is unread
        S['pages']['/messenger/']=srv.account('<html class="dark-mode"><body><div class="header"></div><div class="main"><div id="login" style="display:block"></div></div></body></html>',False)
        S['account']['messages']=True; got,_=await arrives(note(),4); t('a message',[g[0] for g in got],['New message'])
        # someone else's, and nonsense
        n=len(S['log']); got,loads_=await arrives(note('id2')); t('for another account: a look, but nothing to see',(got,loads_>0),([],True)); t('and counted as arrived',(await state('pushes'))['came'],4)
        await w.js("remember({found:null})"); got,_=await arrives(note(text='Test notification'),7); t('the site\'s own words when a check finds nothing',got,[['XmrBazaar','Test notification']])
        await w.js("remember({found:{at:Date.now(),count:1,open:0}})"); got,_=await arrives(note(text='Right after an alert'),7); t('also right after an alert',got,[['XmrBazaar','Right after an alert']])
        await w.js("remember({found:{at:Date.now(),count:1,open:1}})"); got,_=await arrives(note(text='Told already'),7); t('quiet once for one that a check was quicker with',got,[]); got,_=await arrives(note(text='And one more'),7); t('but only once',got,[['XmrBazaar','And one more']])
        await w.js("remember({found:{at:Date.now(),count:1,open:1},push_test:Date.now()})"); got,_=await arrives(note(text='You have a test'),7); t('a test always shows',got,[['XmrBazaar','You have a test']]); await w.js('remember({push_test:null})')
        read=note(text='Bob wrote'); read['data']['link']='https://xmrbazaar.com/messenger/Bob/'; await w.js("remember({found:null})"); got,_=await arrives(read,7); t('a message you read already: nothing',got,[])
        S['down']=True; await w.js("remember({found:null})"); got,_=await arrives(note(text='Someone wrote'),7); t('also when the site is down',got,[['XmrBazaar','Someone wrote']]); S['down']=False
        # the backup check
        await w.js("remember({full:Date.now(),found:null,started:0})"); n=len(S['log']); l=await w.js("check('clock')"); t('between backups the account is left alone',('waiting for notifications' in l,len(S['log'])-n),(True,0))
        S['account']['items'].append(('Order 8 was funded','https://xmrbazaar.com/order/8/')); posts.clear(); a=await state('pushes'); await w.js("remember({full:Date.now()-3600000}).then(async()=>remember({push:{...await state('push'),asked:Date.now()-3600000}}))")
        await w.js('shown.length=0'); await w.js("check('clock')"); z=await state('pushes'); t('the backup finds it',[g[0] for g in await w.js('shown')],['Order update']); t('and counts it',(z['missed']-a['missed'],z['pushed']-a['pushed']),(1,0)); t('and renews',[p['action'] for p in posts],['ping'])
        got,_=await arrives(note(),7); z=await state('pushes'); t('late but not lost',(got,z['missed']-a['missed'],z['pushed']-a['pushed']),([],0,1)); await asyncio.sleep(.5); await s.shot('push_counts.png'); print('    ',(await rows()).split('\n')[2:5])
        posts.clear(); await press('Test'); await settle(); t('Test asks the site',[p['action'] for p in posts],['test'])
        # hours without alerts
        await w.js("Shell.save({by_schedule:true,schedule:'[]'})"); got,loads_=await arrives(note()); t('silent in hours without alerts',(got,loads_),([],0)); await w.js("Shell.save({by_schedule:null,schedule:null})")
        # another account
        me.update(user_guid='id2',session_token='tok2'); posts.clear(); await w.js('Shell.push.signUp()'); t('another account gets another address',([p['user_guid'] for p in posts],plain(posts[0]['subscription'])['endpoint']!=first),(['id2'],True))
        S['answer']=None; S['answer']=lambda path,sent: None if path=='/api/push' else 'ok'; mine=await w.js("self.registration.pushManager.getSubscription().then(x=>x.endpoint)"); await w.js('Shell.push.signUp()'); t('no answer keeps the address',(await w.js("self.registration.pushManager.getSubscription().then(x=>x.endpoint)")==mine,(await state('push'))['trouble']),(True,'site')); S['answer']=said; posts.clear(); await w.js('Shell.push.signUp()'); t('and goes on',([p['action'] for p in posts],(await state('push')).get('trouble')),(['register'],None))
        answer['code']=500; await w.js('Shell.push.signUp()'); await asyncio.sleep(.5); t('refused','error 500' in await rows()); t('normal speed again',await w.js("Shell.load().then(s=>pace(s,Date.now()))"),15); answer['code']=200; posts.clear(); await press('Try again'); await settle(60); t('and back',([p['action'] for p in posts],'Signed up' in await rows()),(['register'],True))
        posts.clear(); await flip(); await settle(); await asyncio.sleep(1); t('off signs off',[p['action'] for p in posts],['unsubscribe']); t('at both ends',await w.js("self.registration.pushManager.getSubscription().then(x=>x===null)")); t('nothing stays',[await state('push'),await state('pushes')],[None,None])
        # off again while it still signs up
        posts.clear(); await w.js('Shell.push.settle=2500;Shell.push.set(true);0'); await asyncio.sleep(1.6); busy=await w.js('!!Shell.push.signing'); await w.js('Shell.push.set(false)'); t('off while it signs up',(busy,[p['action'] for p in posts],await w.js("self.registration.pushManager.getSubscription().then(x=>x===null)"),await state('push')),(True,[],True,None))
    print('errors',[e for e in b.errs if 'service-worker.js' not in e][:3]); print(len(bad),'bad'); await b.stop()
browser.run(main)
