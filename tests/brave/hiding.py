"""Hiding someone with and without their listings."""
import asyncio,json,browser,site_copy
from site_copy import S
bad=[]
def t(n,got,want=True):
    ok=got==want; print(' ok ' if ok else 'FAIL',n,'' if ok else (got,want)); ok or bad.append(n)
async def main():
    b=browser.B(); await b.start(size=(412,860)); w=await b.worker(); await asyncio.sleep(1.2); S['account']={'items':[],'messages':False}
    async def get(): await asyncio.sleep(.7); return await w.js("chrome.storage.local.get(null)")
    async def seen(*names):
        for _ in range(16):
            a=[v for r,v,i in await ax()]
            if all(any(v.startswith(x) for v in a) for x in names): break
            await asyncio.sleep(.25)
        return a
    put=lambda v: w.js("Shell.save(%s)"%json.dumps(v))
    p=await b.tab('https://xmrbazaar.com/search/',2); await p.cmd('Page.bringToFront')
    async def ax(): return [(n['role']['value'],(n.get('name') or {}).get('value',''),n.get('backendDOMNodeId')) for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes'] if n.get('role') and not n.get('ignored')]
    async def press(name):
        for _ in range(16):
            if any(r=='button' and v.startswith(name) for r,v,i in await ax()): break
            await asyncio.sleep(.25)
        for r,v,i in await ax():
            if r=='button' and v.startswith(name):
                await p.cmd('DOM.scrollIntoViewIfNeeded',backendNodeId=i); c=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(.5); return True
        return False
    who=await p.js("document.querySelector('.listings-product-user a[href*=\"/user/\"]').pathname.split('/')[2]"); n="[...document.querySelectorAll('.listings-product')].filter(e=>e.querySelector('.listings-product-user a[href*=\"/user/%s/\" i]')&&e.offsetHeight).length"%who
    all_=await p.js(n); t('their listings are there',all_>0)
    await put({'hidden':who}); await asyncio.sleep(.5); t('hidden with everything',await p.js(n),0)
    await put({'listings_shown':who.upper()}); await asyncio.sleep(.5); t('listings back, live, any case',await p.js(n),all_)
    await put({'hidden':None,'listings_shown':None}); await asyncio.sleep(.4); t('visible again',await p.js(n),all_)
    # buttons on the profile
    await p.go('https://xmrbazaar.com/user/SoulReaver/',1.6); t('Hide',await press('Hide')); a=await seen('Hide everything','Hide, but keep'); t('two ways',[any(v.startswith(x) for v in a) for x in ('Hide everything','Hide, but keep')],[True,True]); await p.shot('k1.png')
    t('keep',await press('Hide, but keep')); g=await get(); t('stored',(g.get('hidden'),g.get('listings_shown')),('SoulReaver','SoulReaver')); a=' '.join(await seen("You're hiding SoulReaver, except")); t('bar says so',"You're hiding SoulReaver, except their listings" in a); await p.js('scrollTo(0,0)'); await asyncio.sleep(.2); await p.shot('k2.png')
    t('hide listings too',await press('Hide listings too')); g=await get(); t('now everything',(g.get('hidden'),g.get('listings_shown')),('SoulReaver','')); t('show listings',await press('Show listings')); g=await get(); t('kept again',g.get('listings_shown'),'SoulReaver')
    await p.go('https://xmrbazaar.com/search/',1.6); mine=n.replace(who,'SoulReaver'); print('own cards on search',await p.js(mine))
    # posts still disappear
    await p.go('https://xmrbazaar.com/forum/topic/29/',1.6); f=await p.js("document.querySelector('.forum-post-username a').pathname.split('/')[2]"); c="[...document.querySelectorAll('.forum-post[id^=post_]')].filter(e=>e.offsetHeight).length"; n0=await p.js(c); await put({'hidden':f,'listings_shown':f}); await asyncio.sleep(.5); t('forum posts go',await p.js(c)<n0)
    # person menu, following
    tid=await w.js("chrome.tabs.query({url:'https://xmrbazaar.com/forum/topic/29/'}).then(t=>t[0].id)"); await w.js("chrome.tabs.sendMessage(%d,{person:%s})"%(tid,json.dumps(f))); await asyncio.sleep(.4); a=await seen('Hide their listings too','Stop hiding'); t('menu for hidden',[any(v.startswith(x) for v in a) for x in ('Hide their listings too','Stop hiding')],[True,True]); await press('Stop hiding'); g=await get(); t('all gone',(g.get('hidden'),g.get('listings_shown')),('',''))
    await put({'hidden':f,'listings_shown':f}); await w.js("Shell.setFollowed(%s,true)"%json.dumps(f)); g=await get(); t('following ends hiding',(g['followed'],g['hidden'],g['listings_shown']),(f,'','')); await put({'followed':None})
    # settings page
    ext=await w.js("chrome.runtime.getURL('settings.html')"); await put({'hidden':'alice\nbob','listings_shown':'bob'}); await asyncio.sleep(.5); q=await b.tab(ext+'#people',2); await q.shot('k3.png'); t('ticks',await q.js("[...document.querySelectorAll('.people input[type=checkbox]')].map(x=>x.checked)"),[False,True]); await q.js("document.querySelector('.people input[type=checkbox]').click()"); await asyncio.sleep(.4); g=await get(); t('ticked',(sorted(g['hidden'].split()),sorted(g['listings_shown'].split())),(['alice','bob'],['alice','bob']))
    bk=await w.js("Shell.load().then(s=>JSON.stringify(Shell.backup(s)))"); t('in the backup',json.loads(bk)['settings'].get('listings_shown') is not None); t('reads back',await w.js("(()=>{const r=Shell.readBackup(%s);return r.listings_shown===%s})()"%(json.dumps(bk),json.dumps(g['listings_shown'])))); t('older backup',await w.js("(()=>{const o=JSON.parse(%s);delete o.settings.listings_shown;return Shell.readBackup(JSON.stringify(o)).listings_shown})()"%json.dumps(bk)),None)
    print('errs',[e for e in b.errs if 'ServiceWorker' not in e][:4]); print(len(bad),'bad',bad); await b.stop()
browser.run(main)
