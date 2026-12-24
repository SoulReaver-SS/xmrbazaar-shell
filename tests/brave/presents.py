"""Opening the presents that fall in the Christmas themes. Example: presents.py 412x860 christmas land, or fall as the last word."""
import asyncio,sys,browser,site_copy,time
S,theme,name=sys.argv[1:4]; W,H=map(int,S.split('x'))
G="[...document.querySelectorAll('.bz')].filter(e=>e.querySelector('svg g[style*=fill-box]')).map(e=>{const r=e.getBoundingClientRect();const u=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {x:r.left+r.width/2,y:r.top+r.height/2,h:r.height,o:getComputedStyle(e).opacity,link:!!(u&&u.closest('a[href]')),ctl:!!(u&&u.closest('button,input,select,textarea,label,.header,.trollbox')),tag:u&&u.tagName}})[0]||null"
async def main():
    b=browser.B(); await b.start(size=(W,H)); w=await b.worker(); await asyncio.sleep(1); site_copy.S['account']={'items':[],'messages':False}
    p=await b.tab('https://xmrbazaar.com/login-now/',.3); await p.cmd('Page.bringToFront'); await w.js("Shell.save({theme:'%s'})"%theme)
    async def fresh():
        await p.go('https://xmrbazaar.com/',1.5); await p.js("window.__c=0;document.addEventListener('click',e=>{window.__c=[e.target.tagName,e.defaultPrevented];e.preventDefault()})")
    async def gift(ok,secs=17):
        t=time.time(); last=None
        while time.time()-t<secs:
            g=await p.js(G)
            if g and ok(g,last): return g
            last=g; await asyncio.sleep(.04)
    if name[0]=='l': # landed
        await fresh(); g=await gift(lambda g,l:l and abs(l['y']-g['y'])<.05 and g['y']>H*.4); print('landed',g)
        if g:
            await asyncio.sleep(.5); await p.shot(name+'_0.png'); await p.click(g['x'],g['y'])
            for i,d in enumerate((.08,.22,.3,.35)): await asyncio.sleep(d); await p.shot(f'{name}_{i+1}.png')
            await asyncio.sleep(.9); left=await p.js("document.querySelectorAll('.bz').length+' '+JSON.stringify("+G+")"); print('page got the tap:',await p.js('window.__c'),'| afterwards',left)
            await p.click(g['x'],g['y']); print('same spot once it is gone:',await p.js('window.__c'))
    else:
        await fresh(); g=await gift(lambda g,l:l and g['y']-l['y']>1 and g['link'] and not g['ctl'] and 60<g['y']<H-90)
        print('falling over a link',g)
        if g: await p.click(g['x'],min(H-5,g['y']+4)); print('page got the tap:',await p.js('window.__c'))
        await fresh(); g=await gift(lambda g,l:l and g['y']-l['y']>1 and not g['link'] and not g['ctl'] and g['y']>60)
        print('falling over nothing',g)
        if g: await p.click(g['x'],g['y']+8); await asyncio.sleep(.25); await p.shot(name+'_air.png'); print('page got the tap:',await p.js('window.__c'))
    print([e for e in b.errs if 'ServiceWorker' not in e][:3]); await b.stop()
browser.run(main)
