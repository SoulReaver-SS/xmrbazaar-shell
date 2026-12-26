"""The red dot: a message that arrives in the open chat is reported as read, with the site's own messenger code, and the dot follows."""
import asyncio,json,os,re,browser,site_copy
S=site_copy.S; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got',str(got)[:300],'| want',str(want)[:300])
async def main():
    b=browser.B(); await b.start(size=(1300,900)); w=await b.worker(); await asyncio.sleep(.5)
    S['account']={'items':[],'messages':True}; page=open(os.path.join(site_copy.H,'messenger.html'),encoding='utf8').read(); S['pages']['/messenger/']=site_copy.account(page,False)
    here=lambda: [x for x in S['ws'] if x['open']][-1]
    told=lambda: [c for c in here()['got'] if c.startswith('mark_as_read')]
    say=lambda i,who='alpha1': here()['push']({'id':999999,'sender':who,'message':{'id':i,'sender':who,'recipient':'me1','content':'hello %d'%i,'date':i,'status':'unread'}})
    dot="[!!document.querySelector('.header-nav-link-messages .icon-unread'),document.querySelectorAll('.header-nav-link-messages .unread-badge').length]"
    async def chat(on):
        await w.js('Shell.save(%s)'%json.dumps({'read_now':on,'check_every':0})); await asyncio.sleep(.5)
        p=await b.tab('https://xmrbazaar.com/login-now/',.3); await p.cmd('Page.bringToFront'); await p.go('https://xmrbazaar.com/messenger/',2)
        await p.js("document.getElementById('messenger_main').classList.remove('msg-mobile-hide');action_switch_convo('alpha1','guid')"); await asyncio.sleep(1); return p
    # like the website: this is the bug
    p=await chat(False); say(101); await asyncio.sleep(1.2)
    t('site: the message is there',await p.js("document.querySelector('#messages_container').textContent.includes('hello 101')")); t('site: shown as read',await p.js("document.querySelectorAll('.msg-convo-unread').length"),0)
    t('site: never reported',told(),[]); t('site: dot stays',(await p.js(dot))[0])
    # with the setting on
    other=await b.tab('https://xmrbazaar.com/about/',1); t('another page has the dot',(await other.js(dot))[0]); await p.cmd('Page.bringToFront')
    await p.go('https://xmrbazaar.com/about/',.6); await w.js('Shell.save({read_now:true})'); await asyncio.sleep(.8); await other.go('https://xmrbazaar.com/about/',1); t('still there after loading again',(await other.js(dot))[0]); p=await chat(True); t('reported when opened',told(),['mark_as_read alpha1']); t('dot gone',(await p.js(dot))[0],False); await asyncio.sleep(.5); t('gone on the other page too',(await other.js(dot))[0],False)
    say(201); await asyncio.sleep(1.2); t('reported when it arrives',told(),['mark_as_read alpha1']*2); await asyncio.sleep(1); t('only once',len(told()),2)
    say(202); say(203); await asyncio.sleep(1.5); t('two at once',2<len(told())<=4); n=len(told())
    say(301,'beta1'); await asyncio.sleep(1.2); t('another chat is not reported',len(told()),n); t('dot is back',await p.js(dot),[True,1])
    await p.js("action_switch_convo('beta1','guid')"); await asyncio.sleep(1.4); t('opening it',told()[n:]and set(told()[n:]),{'mark_as_read beta1'}); t('dot gone again',await p.js(dot),[False,0]); n=len(told())
    # not while you can't see it
    await other.cmd('Page.bringToFront'); await asyncio.sleep(.6); say(401,'beta1'); await asyncio.sleep(1.2); hidden=await p.js('document.hidden')
    if hidden: t('not while the page is in the background',len(told()),n); await p.cmd('Page.bringToFront'); await asyncio.sleep(1.2)
    t('reported when you come back',len(told())>n); n=len(told())
    # on a phone the chat closes, and the site still takes it for open
    await p.js("(()=>{const m=document.getElementById('messenger_main');m.classList.remove('msg-mobile-show');m.classList.add('msg-mobile-hide')})()"); await asyncio.sleep(.6); say(501,'beta1'); await asyncio.sleep(1.4)
    t('chat closed: not reported',len(told()),n); t('chat closed: shown as unread',await p.js("[...document.querySelectorAll('.msg-convo-unread .msg-convo-username')].map(e=>e.textContent)"),['Beta']); t('chat closed: dot',(await p.js(dot))[0])
    print(ok,'ok',bad,'bad','errs',[e for e in b.errs if 'ServiceWorker' not in e][:5]); await b.stop()
browser.run(main)
