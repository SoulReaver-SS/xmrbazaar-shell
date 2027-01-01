import asyncio,json,browser,site_copy
S=site_copy.S
async def main():
    b=browser.B(); await b.start(size=(412,860)); w=await b.worker(); await asyncio.sleep(.5); await w.js("Shell.save({keep_log:true})")
    S['account']={'items':[],'messages':False}
    p=await b.tab('https://xmrbazaar.com/login-now/',.6); await w.js("Shell.save({hidden:'SoulReaver',listings_shown:'SoulReaver'})"); await p.go('https://xmrbazaar.com/user/SoulReaver/',1.4); await p.cmd('Page.bringToFront')
    ax=lambda: p.cmd('Accessibility.getFullAXTree')
    async def see(): print([( n['role']['value'],(n.get('name') or {}).get('value','')[:40],[q['value'].get('value') for q in n.get('properties',[]) if q['name']=='checked'],n.get('backendDOMNodeId')) for n in (await ax())['nodes'] if (n.get('role')or{}).get('value') in ('button','checkbox')])
    await see()
    for n in (await ax())['nodes']:
        if (n.get('name')or{}).get('value')=='Change' and n['role']['value']=='button':
            i=n['backendDOMNodeId']; await p.cmd('DOM.scrollIntoViewIfNeeded',backendNodeId=i); c=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; print(c); await p.shot('zz0.png'); await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(.8)
    await see(); await p.shot('zz.png'); print(b.errs,b.logs)
browser.run(main)
