"""The log, the look after a visit, native notifications without a backup check, and an open messenger. With the pretend push
server of push.py. Nothing that says who, what or how to log in may end up in the log. Not for Firefox."""
from push_server import *
async def main():
    b=browser.B(); await b.start(size=(1100,1700)); w=await b.worker(); await asyncio.sleep(1.5); await pretend(w); await w.js("Shell.save({settings_look:'text'})")
    await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([a.title,a.message]);return o(id,a)}};0')
    s=await b.tab(await w.js("chrome.runtime.getURL('settings.html')+'#alerts'"),1.2,size=(1100,1700))
    state=lambda k: w.js("state('%s')"%k); alarm=lambda k: w.js("chrome.alarms.get('%s').then(a=>a?Math.round((a.scheduledTime-Date.now())/6000)/10:null)"%k)
    log=lambda: w.js("chrome.storage.local.get('state_log').then(x=>(x.state_log||[]).map(l=>l.slice(25)).join('\\n'))")
    pace=lambda: w.js("Shell.load().then(s=>pace(s,Date.now()))"); card=lambda text: s.js("[...document.querySelectorAll('.card')].find(c=>c.textContent.includes(%s))?.innerText"%json.dumps(text))
    row=browser.row
    async def at(page): await s.js("location.hash='%s'"%page); await asyncio.sleep(.4)
    async def deliver(data): await s.cmd('ServiceWorker.deliverPushMessage',origin='chrome-extension://'+b.id,registrationId=[i for i,u in workers if b.id in u][-1],data=json.dumps(data))
    await s.cmd('ServiceWorker.enable'); await asyncio.sleep(.4)
    await w.js("check('you')"); t('no log unless you want one',await log(),''); t('labels',[(await card('Native notifications')).split('\n')[1][:13]],['Experimental.'])
    await at('dev'); await s.js(row('Keep a log')+".querySelector('input').click()"); await asyncio.sleep(.6); t('turned on','log turned on' in await log()); await at('alerts')
    me.update(user_guid='id1secret',session_name='name1',session_token='tok+/=1',push_enabled='enabled'); S['account']={'items':[],'messages':False}
    answer['words']='{"status":"registered","key":"abcdefghijklmnopqrstuvwxyz0123456789"}'
    p=await b.tab('https://xmrbazaar.com/login-now/',.8); await s.cmd('Page.bringToFront')
    await w.js('Shell.push.settle=200;0'); await w.js('Shell.push.set(true)'); await asyncio.sleep(1); l=await log(); print('    '+l.replace('\n','\n    ')[:1500])
    t('what the push server said','sent "register", the site\'s push server said 200: {"status":"registered","key":"[...]"}' in l); t('dimmed',await s.js(row('How often to check')+".classList.contains('faded')")); t('and says why','Replaced by native' in await card('How often to check'))
    t('hourly',await pace(),60); await w.js("state('push').then(p=>remember({push:{...p,asked:Date.now()-61000}})).then(()=>Shell.load()).then(s=>Shell.push.renew(s))"); t('sure of the address now',(await state('push'))['sure'])
    # what arrives
    S['account']['items']=[('Bob asks: Order 7 was funded','https://xmrbazaar.com/order/7/')]; await w.js('shown.length=0')
    await deliver({'title':'XmrBazaar','body':'Order 7 was funded by Bob','data':{'recipient':'id1secret','link':'https://xmrbazaar.com/order/7/'}}); await asyncio.sleep(3); l=await log()
    t('arrival in the log','push: arrived for this account, about /order/, 9 and 25 characters of text, fields: title body data data.recipient data.link' in l); t('what came of it','push: the check found 1 new' in l and 'alert (/order/)' in l and '1 about /order/' in l); t('another look later',(await alarm('after') or 0)>5.5)
    await deliver({'title':'XmrBazaar','body':'x','data':{'recipient':12345,'link':''}}); await asyncio.sleep(7); l=await log(); t('someone else\'s','ANOTHER account than the one signed up (5 characters, yours has 9)' in l and 'nothing new for you' in l)
    # after a visit
    await w.js("chrome.alarms.clear('after')"); await p.cmd('Page.navigate',url='https://xmrbazaar.com/about/'); await asyncio.sleep(1.2); t('a visit plans a look',(await alarm('after') or 0)>5.5); l=await log(); print('    ',[k for k in l.split('\n') if 'you ' in k]); t('and says so','you left a page of the site (/login-now/)' in l and 'you opened a page of the site' in l)
    await w.js("chrome.alarms.clear('after')"); await w.js('shown.length=0'); await w.js('lookAfter()'); t('nothing new: no more looks',(await w.js('shown'),await alarm('after')),([],None))
    S['account']['items'].append(('Order 8 was funded','https://xmrbazaar.com/order/8/')); a=await state('pushes'); await w.js('lookAfter()'); z=await state('pushes'); t('something new: alert and one more',([g[0] for g in await w.js('shown')],(await alarm('after') or 0)>5.5),(['Order update'],True)); t('not held against the site',z['missed']-a['missed'],0)
    await w.js("Shell.save({check_after:false}).then(()=>chrome.alarms.clear('after'))"); await p.cmd('Page.navigate',url='https://xmrbazaar.com/news/'); await asyncio.sleep(1); t('switched off',await alarm('after'),None); await w.js('Shell.save({check_after:null})')
    # an open messenger
    S['pages']['/messenger/']=srv.account('<html class="dark-mode"><body><div class="header"></div><div class="main"></div></body></html>',False); m=await b.tab('https://xmrbazaar.com/messenger/',1); await s.cmd('Page.bringToFront'); t('messenger open: your own speed',await pace(),15)
    await w.js('lookAfter()'); t('and no look','waits, the messenger is still open' in await log()); await m.cmd('Page.close'); await asyncio.sleep(1); t('closed: hourly again',await pace(),60); t('and a look later',(await alarm('after') or 0)>5.5)
    # no backup check
    await s.js(row('Backup check')+".querySelector('.pick').click()"); await asyncio.sleep(.2); await s.js("[...document.querySelectorAll('dialog label,dialog button')].find(x=>x.textContent.trim().startsWith('Off')).click()"); await asyncio.sleep(.4); t('asks first',await s.js("document.querySelector('dialog h2').textContent"),'Turn off the backup check?'); await s.shot('native_ask.png')
    await s.js("document.querySelector('dialog .main').click()"); await asyncio.sleep(.6); t('off',(await w.js("Shell.load().then(s=>s.number('backup_every'))"),'Off. If XmrBazaar sends nothing' in await card('Backup check')),(0,True)); t('only to renew',await pace(),180); t('alerts are still on',await w.js("Shell.load().then(s=>s.alertsOn)"))
    S['account']['items'].append(('Order 9 was funded','https://xmrbazaar.com/order/9/')); await w.js("shown.length=0;remember({full:0})"); posts.clear(); await w.js("check('clock')"); t('the clock leaves the account alone',(await w.js('shown'),posts),([],[]))
    await w.js("state('push').then(p=>remember({push:{...p,asked:Date.now()-176*60000}}))"); await w.js("check('clock')"); t('but renews',([x['action'] for x in posts],await w.js('shown')),(['ping'],[]))
    await w.js("Shell.save({check_every:0})"); t('all off but native: still on',(await w.js("Shell.load().then(s=>s.alertsOn)"),await pace()),(True,180)); await w.js("state('push').then(p=>remember({push:{...p,trouble:'site'}}))"); n=len(S['log']); await w.js("check('clock')"); await asyncio.sleep(.3); t('in trouble it tries again hourly',await pace() in (60,180)); await w.js("Shell.save({check_every:null,backup_every:null}).then(()=>state('push')).then(p=>remember({push:{...p,trouble:null}}))")
    # taking it out
    x=await s.js('Shell.exportLog()'); print('    '+x[:1700].replace('\n','\n    ')); t('the setup is on top','native notifications: signed up' in x and 'arrived from the site: 2' in x and x.startswith('XmrBazaar Shell++ '))
    t('nothing private in it',[k for k in ('Bob','id1secret','tok+','name1','SoulReaver','funded','abcdefghij','fcm/send','order/7') if k in x],[])
    f=await b.tab(await w.js("chrome.runtime.getURL('settings.html')+'#dev'"),1.2,size=(1100,2300)); await f.shot('native_log.png')
    await at('dev'); await s.js(row('Empty the log')+".querySelector('.side button:not(.help)').click()"); await asyncio.sleep(.3); await s.js("document.querySelector('dialog .main').click()"); await asyncio.sleep(.6); t('emptied',await log(),''); await s.js(row('Keep a log')+".querySelector('input').click()"); await asyncio.sleep(.5); await w.js("check('you')"); t('off again','check' in (await log()),False)
    print('errors',[e for e in b.errs if 'service-worker.js' not in e][:4]); print(len(bad),'bad'); await b.stop()
browser.run(main)
