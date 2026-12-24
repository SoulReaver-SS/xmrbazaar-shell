"""Hidden chats, notes and saved replies in the messenger, and coming back after the connection dropped."""
import os
FIX=True
import asyncio,json,browser,site_copy
S=site_copy.S; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got ',str(got)[:300],'| want',str(want)[:200])
async def main():
    b=browser.B(); await b.start(size=(1400,900)); w=await b.worker(); await asyncio.sleep(.4)
    import time as _t
    async def put(v):
        got=await w.js('Shell.save(%s)'%json.dumps(v))
        if FIX:
            t0=_t.time()
            while 'EXC' in str(got) and _t.time()-t0<10: await asyncio.sleep(.2); got=await w.js('Shell.save(%s)'%json.dumps(v))
            if _t.time()-t0>.1: print('background was not awake yet, waited %.1fs'%(_t.time()-t0))
        elif 'EXC' in str(got): print('SAVING FAILED:',str(got)[:90])
        return got
    S['account']={'items':[],'messages':False}; S['pages']['/messenger/']=None
    page=open(os.path.join(site_copy.H,'messenger.html'),encoding='utf8').read(); S['pages']['/messenger/']=site_copy.account(page,False)
    await put({'notes':json.dumps({'alpha':{'name':'Alpha','text':'paid late once','kind':'careful','changed':1}}),'replies':json.dumps(['Yes, still available.\nShips within 2 days.','No'])})
    p=await b.tab('https://xmrbazaar.com/login-now/',.3); await p.cmd('Page.bringToFront'); await p.go('https://xmrbazaar.com/messenger/',2); await p.cmd('Accessibility.enable')
    async def ax(): return [((n.get('role') or {}).get('value'),(n.get('name') or {}).get('value',''),n.get('backendDOMNodeId')) for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes']]
    async def press(name):
        for r,v,i in await ax():
            if r=='button' and v.startswith(name):
                q=(await p.cmd('DOM.getBoxModel',backendNodeId=i)).get('model')
                if q: c=q['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(.4); return True
        return False
    t('connected',await p.js('window.ready')); t('chats',await p.js("[...document.querySelectorAll('#convos_container .msg-convo-username')].map(e=>e.textContent)"),['Beta','Alpha'])
    await put({'hidden':'Beta'}); t1=_t.time()
    while await p.js("[...document.querySelectorAll('#convos_container .msg-convo')].filter(e=>e.offsetHeight).length")!=1 and _t.time()-t1<10: await asyncio.sleep(.05)
    print('hidden after %.2fs'%(_t.time()-t1)); t('hidden chat gone',await p.js("[...document.querySelectorAll('#convos_container .msg-convo')].filter(e=>e.offsetHeight).map(e=>e.querySelector('.msg-convo-username').textContent)"),['Alpha'])
    r=await p.js("(()=>{const r=[...document.querySelectorAll('#convos_container .msg-convo')].find(e=>e.offsetHeight).getBoundingClientRect();return [r.x+30,r.y+r.height/2]})()"); await p.js("document.getElementById('messenger_main').classList.remove('msg-mobile-hide');action_switch_convo('alpha1','guid')"); await asyncio.sleep(1)
    import time as _t; t0=_t.time(); a=await ax()
    while not any('Your note on Alpha' in v for r,v,i in a) and _t.time()-t0<15: await asyncio.sleep(.25); a=await ax()
    print('note bar after %.1fs more'%(_t.time()-t0)); t('note bar',any('Your note on Alpha: paid late once' in v for r,v,i in a)); t('mention link in a chat',await p.js("document.querySelector('#messages_container a[href*=SoulReaver]')?.textContent"),'@SoulReaver')
    names=[v for r,v,i in a if r=='button']; print('buttons',names[:14])
    x=await p.js("(()=>{const b=[...document.querySelectorAll('button')].find(b=>/repl/i.test(b.textContent+b.title+(b.getAttribute('aria-label')||''))&&b.offsetHeight);if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); print('replies button',x)
    if x: await p.click(*x); await asyncio.sleep(.4); await p.shot('c2.png'); t('pick',await press('Yes, still')); t('filled in',await p.js("document.getElementById('message_content').value"),'Yes, still available.\nShips within 2 days.'); t('not sent',[c for c in S['ws'][-1]['got'] if c not in('fetch_convos_list',) and not c.startswith('fetch') and 'read' not in c and c!='ping'],[])
    # the site drops the connection
    n=len(S['ws']); S['ws'][-1]['drop'](); await asyncio.sleep(.6); await p.click(700,500); await asyncio.sleep(1.8); t('came back',(len(S['ws'])>n,S['ws'][-1]['open'],'fetch_convos_list' in S['ws'][-1]['got'] or any(c.startswith('fetch') for c in S['ws'][-1]['got'])),(True,True,True)); 
    print('typed text after',repr(await p.js("document.getElementById('message_content').value")))
    # off: like the website
    await p.js("document.getElementById('message_content').value=''"); await put({'reconnect':False}); await asyncio.sleep(1.6); t('script gone',await p.js('typeof __bazaarShellReconnect'),'undefined'); n=len(S['ws']); S['ws'][-1]['drop'](); await asyncio.sleep(.5); await p.click(700,500); await asyncio.sleep(1.5); t('stays off',len(S['ws']),n)
    print(ok,'ok',bad,'bad','errs',[e for e in b.errs if 'ServiceWorker' not in e][:5]); await b.stop()
browser.run(main)
