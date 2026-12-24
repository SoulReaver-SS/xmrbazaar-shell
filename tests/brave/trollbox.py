"""The buttons of the trollbox on a phone sized window, pressed with a finger, and hiding people in it."""
import asyncio,json,browser
from site_copy import S
bad=[]
def t(n,got,want=True):
    ok=got==want; print(' ok ' if ok else 'FAIL',n,'' if ok else (got,want)); ok or bad.append(n)
async def main():
    b=browser.B(); await b.start(size=(384,800)); w=await b.worker(); await asyncio.sleep(1.2)
    p=await b.tab('about:blank',.2); await p.cmd('Page.bringToFront')
    await p.cmd('Emulation.setDeviceMetricsOverride',width=384,height=800,deviceScaleFactor=2,mobile=True); await p.cmd('Emulation.setTouchEmulationEnabled',enabled=True)
    put=lambda v: w.js("Shell.save(%s)"%json.dumps(v))
    async def tap(x,y):
        await p.cmd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[{'x':x,'y':y,'radiusX':8,'radiusY':8}]); await p.cmd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[]); await asyncio.sleep(.35)
    box="[document.querySelector('.trollbox').classList.contains('trollbox-hide')?'closed':'open',document.documentElement.classList.contains('bazaar-shell-trollbox-full')?'full':'small']"
    middle=lambda q:p.js("(()=>{const r=document.querySelector('%s').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height,r.right]})()"%q)
    async def opened(full):
        if (await p.js(box))[0]!='open': c=await middle('.trollbox-header'); await tap(c[0]-20,c[1])
        if ((await p.js(box))[1]=='full')!=full: c=await middle('#bazaar-shell-full'); await tap(c[0],c[1])
        return await p.js(box)
    await p.go('https://xmrbazaar.com/',2.5); await p.js("trollbox_action_init()") # what the site does once its server has answered
    t('shows',await p.js("getComputedStyle(document.querySelector('.trollbox')).display"),'block')
    for full in (False,True):
        name='full' if full else 'small'; t('opens '+name,await opened(full),['open',name]); await p.shot('troll_%s.png'%name)
        x,g=await middle('.trollbox-close'),await middle('#bazaar-shell-full'); h=await middle('.trollbox-header')
        t('the X is in the corner, and the other left of it',(x[4]>g[4],h[4]-x[4]<4,x[2]>=44,x[0]-x[2]/2>=g[0]+g[2]/2-1),(True,)*4); print('    X',[round(v) for v in x],'other',[round(v) for v in g],'bar',[round(v) for v in h])
        for dx in (-18,-9,0,9,18): await opened(full); x=await middle('.trollbox-close'); await tap(x[0]+dx,x[1]); t('%s, %d beside the middle of the X'%(name,dx),await p.js(box),['closed','small'])
        for dx in (-15,0,15): await opened(full); g=await middle('#bazaar-shell-full'); await tap(g[0]+dx,g[1]); t('%s, %d beside the middle of the other'%(name,dx),await p.js(box),['open','small' if full else 'full'])
    # people, on any page and on their own profile
    say="for(const [i,n] of ['SoulReaver','alice','SoulReaver','bob'].entries())trollbox_display_message({id:900+i,sender:'x'+n,username:n,content:'hello',date:1700000000})"
    seen="Object.fromEntries(['SoulReaver','alice','bob'].map(n=>[n,[...document.querySelectorAll('.trollbox-message')].filter(e=>e.querySelector('a').textContent===n&&getComputedStyle(e).display!=='none').length]))"
    for at in ('/','/user/SoulReaver/'):
        await put({'hidden':None}); await p.go('https://xmrbazaar.com'+at,2.5); await p.js(say); t(at+' all there',await p.js(seen),{'SoulReaver':2,'alice':1,'bob':1})
        await put({'hidden':'soulreaver'}); await asyncio.sleep(.5); t('  hidden at once',await p.js(seen),{'SoulReaver':0,'alice':1,'bob':1})
        await put({'hidden':'soulreaver\nbob'}); await asyncio.sleep(.5); t('  two hidden',await p.js(seen),{'SoulReaver':0,'alice':1,'bob':0})
        await p.go('https://xmrbazaar.com'+at,2.5); await p.js(say); t('  after a reload',await p.js(seen),{'SoulReaver':0,'alice':1,'bob':0})
    t('their profile stays readable',await p.js("[...document.querySelectorAll('.listings-product')].filter(e=>e.offsetHeight).length>0"))
    print('errs',[e for e in b.errs if 'ServiceWorker' not in e][:4]); print(len(bad),'bad',bad); await b.stop()
browser.run(main)
