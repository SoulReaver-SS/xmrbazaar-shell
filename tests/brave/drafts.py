"""Drafts of a listing, alarms that got lost, and a new version while a page is open."""
import asyncio,json,browser,site_copy
S=site_copy.S; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got ',str(got)[:300],'| want',str(want)[:200])
async def main():
    b=browser.B(); await b.start(size=(1400,900),args=('--enable-unsafe-extension-debugging',)); w=await b.worker(); await asyncio.sleep(.4); S['account']={'items':[],'messages':False}; print('id',b.id)
    p=await b.tab('https://xmrbazaar.com/login-now/',.3); await p.cmd('Page.bringToFront')
    form='<html class="dark-mode"><body><div class="header"><ul class="header-nav-links"></ul></div><div class="main"><form method="post" action="/new-listing/x/"><input type="hidden" name="csrf" value="secret"><input type="text" name="title"><textarea name="description" style="width:400px;height:120px"></textarea><input type="submit"></form></div></body></html>'
    S['pages']['/new-listing/x/']=form; await p.go('https://xmrbazaar.com/new-listing/x/',.8); await p.js("document.querySelector('textarea').focus()"); await p.type('Half a listing'); await asyncio.sleep(1.5); t('typed counts',await p.js('document.querySelector("textarea").value'),'Half a listing')
    await p.go('https://xmrbazaar.com/user/SoulReaver/',.8); await p.go('https://xmrbazaar.com/new-listing/x/',1); t('draft back',await p.js("document.querySelector('textarea').value"),'Half a listing'); await p.shot('d1.png'); t('no token kept',await p.js("Object.keys(localStorage).filter(k=>localStorage[k].includes('secret'))"),[])
    # alarms lost while the extension was off come back with the next page
    await w.js('chrome.alarms.clearAll()'); t('no alarm',await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version"))'),[]); await p.go('https://xmrbazaar.com/user/SoulReaver/',1); t('alarm back',len(await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version"))')),1)
    # an update while a page is open
    await b.cmd('Extensions.loadUnpacked',path=browser.EXT)
    await asyncio.sleep(1.5); btn=await p.js('(()=>{const r=document.getElementById("bazaar-shell-button").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()'); await p.click(*btn); await asyncio.sleep(.5); await p.cmd('Accessibility.enable')
    a=[(n.get('name') or {}).get('value','') for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes']]; t('old page says so',any('Reload this page to go on' in v for v in a))
    await p.go('https://xmrbazaar.com/user/SoulReaver/',1.5); t('one parrot after a reload',await p.js("document.querySelectorAll('#bazaar-shell-button').length"),1); w=await b.worker(); await asyncio.sleep(.3); t('alarm after the update',len(await w.js('chrome.alarms.getAll().then(a=>a.filter(x=>x.name!=="version"))')),1); t('settings opened once',len([x for x in await b.targets() if x['type']=='page' and 'settings.html' in x['url']])<=1)
    print(ok,'ok',bad,'bad','errs',[e for e in b.errs if 'ServiceWorker' not in e][:5]); await b.stop()
browser.run(main)
