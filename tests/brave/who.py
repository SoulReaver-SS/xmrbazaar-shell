"""The number on the icon and the red dot: hidden people's messages, groups, clearing the number, and a click on the icon. ONLY=people or number runs one half."""
import asyncio,json,os,browser,pretend
browser.srv=pretend; S=pretend.S; ok=bad=0; ONLY=os.environ.get('ONLY','people number')
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:500],'\n   want',str(want)[:500],flush=True)
DOT="(()=>{const i=document.querySelector('.header-nav-link-messages img');return i&&i.classList.contains('icon-unread')})()"
async def main():
    b=browser.B(); await b.start(size=(1200,800)); w=await b.worker(); await asyncio.sleep(.8)
    await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push(a.title);return o(id,a)}};0')
    async def chk(**k):
        await w.js('shown.length=0'); await w.js('remember({look:0})'); line=await w.js('check()'); return str(line).split(': ',1)[-1],await w.js('shown')
    put=lambda v: w.js('Shell.save(%s)'%json.dumps(v))
    async def badge(): await asyncio.sleep(.3); return (await w.js("chrome.action.getBadgeText({})"))
    p=await b.tab('https://xmrbazaar.com/login-now/',.4); await p.go('https://xmrbazaar.com/messenger/',1)
    for _ in range(60):
        if S['ready'] and await p.js('window.started===true'): break
        await asyncio.sleep(.25)
    async def page(want): # a page of the site, and whether its red dot ends up like that
        await p.go('https://xmrbazaar.com/about/',.8)
        for _ in range(30):
            if await p.js(DOT)==want: return want
            await asyncio.sleep(.2)
        return await p.js(DOT)
    await p.go('about:blank',.2); S['log'].clear(); await chk()
    if 'people' in ONLY:
        # only someone whose messages you hide
        await put({'hidden':'Alice'}); S['unread']={'aliceguid':2}; S['last']={'aliceguid':2000}
        l,s=await chk(); t('a hidden person writes',(l,s,await badge()),('nothing new',[],'')); t('no red dot on a page',await page(False),False); t('still no number',await badge(),'')
        t('nothing marked as read',(S['unread'],[x for x in S['log'] if 'mark_as_read' in x]),({'aliceguid':2},[]))
        await put({'message_detail':0}); t('also with short alerts',(await chk())[1],[]); await put({'message_detail':None})
        # someone else as well
        S['unread']['bobguid']=1; S['last']['bobguid']=2100; l,s=await chk(); t('someone else writes too',(l,s,await badge()),('new message',['Message from Bob'],'1')); t('red dot is back',await page(True),True)
        S['unread'].pop('bobguid'); await chk(); t('Bob is read, Alice is not',(await badge(),await page(False)),('',False))
        # a group has no name, so it always counts
        S['unread']['groupguid']=3; l,s=await chk(); t('a group',(s,await badge()),(['New message'],'3')); t('red dot for the group',await page(True),True); S['unread'].pop('groupguid'); await chk()
        # hidden everywhere but here
        await put({'messages_shown':'Alice'}); l,s=await chk(); t('hidden, but not in messages',(s,await badge()),([],'2')); S['unread']['aliceguid']=3; S['last']['aliceguid']=2400; l,s=await chk(); t('and then she writes again',(s,await badge()),(['3 messages from Alice'],'3')); t('red dot for her',await page(True),True); await put({'messages_shown':None})
        # while you are on a page already
        await chk(); t('quiet again',await page(False),False); S['unread']['carolguid']=1; S['last']['carolguid']=2300; await chk(); await asyncio.sleep(.6); t('an open page gets its dot',await p.js(DOT),True); S['unread'].pop('carolguid')
        # nobody can tell who wrote
        await put({'state_quiet':None,'state_chats':None,'state_unread':False}); S['key']=False; S['guid']='meguid2'; await chk(); t('without an answer the dot stays',await page(True),True); S['key']=True; S['guid']='meguid1'
    if 'number' in ONLY:
        # clearing the number
        await put({'hidden':None}); S['unread']={'aliceguid':2}; S['items']=['new']; await chk(); t('number',await badge(),'3')
        await w.js('clearNumber()'); t('cleared',await badge(),''); await chk(); t('stays cleared',await badge(),''); S['unread']['bobguid']=1; S['last']['bobguid']=2500; await chk(); t('counts what is new',await badge(),'1')
        S['unread']={}; S['items']=[]; await p.go('https://xmrbazaar.com/about/',1); t('read on a page',await badge(),''); S['unread']={'aliceguid':1}; S['last']['aliceguid']=2600; await chk(); t('what you cleared swallows nothing later',await badge(),'1')
        if not browser.FF: t('the menu of the icon',await w.js("new Promise(d=>chrome.contextMenus.update('clear',{},()=>d(!chrome.runtime.lastError)))"),True)
        # a click on the icon
        tabs=lambda: w.js("chrome.tabs.query({}).then(a=>a.map(x=>x.url).filter(u=>u?.startsWith('https://xmrbazaar.com')).length)")
        S['unread']={}; n=await tabs(); await w.js("chrome.tabs.query({url:'https://xmrbazaar.com/*'}).then(a=>openSite(a[0]))"); await asyncio.sleep(.7); t('on the site it opens the menu',(await tabs(),'App settings' in await p.js("document.documentElement.outerHTML+[...document.querySelectorAll('*')].map(e=>e.shadowRoot?.textContent||'').join()") or await p.js("!!document.querySelector('[id^=bazaar-shell]')")),(n,True)); t('and looks again',await badge(),'')
        await p.go('about:blank',.5); await w.js("openSite({url:'about:blank',windowId:-1})"); await asyncio.sleep(1.2); t('elsewhere it opens the site',await tabs(),1)
        await w.js("openSite({url:'about:blank',windowId:-1})"); await asyncio.sleep(1); t('the same tab next time',await tabs(),1)
    print(ok,'ok',bad,'bad'); print([e for e in b.errs if 'chrome-extension' in e][:3]); await b.stop()
browser.run(main)
