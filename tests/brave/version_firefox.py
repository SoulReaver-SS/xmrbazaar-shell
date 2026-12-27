"""Only Firefox: looking for a new version, which it then installs itself, and what happens when it keeps the extension off the site."""
import asyncio,json,browser,pretend
browser.srv=pretend; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:600],'\n   want',str(want)[:400])
async def main():
    b=browser.B(); await b.start(size=(1200,1100)); w=await b.worker(); await asyncio.sleep(1); V=await w.js('chrome.runtime.getManifest().version'); ID='xmrbazaar-shell@soulreaver-ss.github.io'
    await w.js('globalThis.shown=[];globalThis.asked=[];globalThis.list=[];{const o=chrome.notifications.create;chrome.notifications.create=(id,a)=>{shown.push([id,a.title]);return o(id,a)};const f=fetch;globalThis.fetch=(u,o)=>String(u).includes("github")?(asked.push([u,o.credentials,o.referrerPolicy]),list?Promise.resolve(new Response(JSON.stringify({addons:{"%s":{updates:list}}}))):Promise.reject(new Error("offline"))):f(u,o)};0'%ID)
    t('no clock of our own',await w.js("chrome.alarms.get('version').then(a=>!!a)"),False)
    p=await b.tab(b.base+'settings.html#about',1.2); B="[...document.querySelectorAll('main button')].map(b=>b.textContent)"; press=lambda n:p.js("[...document.querySelectorAll('button')].find(b=>b.textContent==='%s').click()"%n); toast="document.querySelector('#toast').textContent"
    t('one button',await p.js(B),['Check']); text=await p.js("document.querySelector('main').innerText"); t('for Firefox',('for Firefox, version '+V in text,'Brave' in text,'come by themselves' in text,'Tell me when' in text),(True,False,True,False)); await p.shot('v_about.png')
    await press('Check'); await asyncio.sleep(.7); t('nothing signed yet',await p.js(toast),f'You have the newest version, {V}.'); t('asked without anything about you',await w.js('asked'),[['https://raw.githubusercontent.com/SoulReaver-SS/xmrbazaar-shell/main/extension/firefox-updates.json','omit','no-referrer']])
    link='https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/download/v0.1.99-alpha/xmrbazaar-shell-firefox.xpi'
    await w.js('list=[{version:"0.1.98",update_link:"x"},{version:"0.1.99",update_link:"%s"}];0'%link); await press('Check'); await asyncio.sleep(.8); t('newer',await p.js(toast),f'Version 0.1.99 is out. You have {V}.'); t('buttons',await p.js(B),['Check','See what is new','Install']); t('what it installs',await w.js("state('version_link')"),link); t('no alert for a button',await w.js('shown'),[]); await p.shot('v_newer.png')
    await w.js('list=null;0'); t('offline',await w.js('askForVersion(true)'),'Could not ask GitHub (offline).')
    # the site taken away on the add-ons page
    print('taken away:',await p.js("chrome.permissions.remove({origins:['https://xmrbazaar.com/*']}).catch(e=>e.message)")); await asyncio.sleep(.6); t('says so',await p.js("document.querySelector('main').innerText.startsWith('Not allowed on xmrbazaar.com')")); t('button',(await p.js(B))[0],'Allow'); await p.shot('v_away.png')
    at=await p.js("(()=>{const r=[...document.querySelectorAll('button')].find(b=>b.textContent==='Allow').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); await p.click(*at); await asyncio.sleep(1); t('back',await p.js("document.querySelector('main').innerText.includes('Not allowed')"),False)
    await p.go(b.base+'settings.html#alerts',.8); await w.js("Shell.save({quiet_from:1380,quiet_to:480})"); await asyncio.sleep(.5); text=await p.js("document.querySelector('main').innerText"); t('words about alerts',("can't show an alert without a sound" in text,'allow them for Firefox' in text,text.count('Brave'),'Not possible in Firefox' in text and 'In Brave and Chrome they work.' in text),(True,True,1,True)); await p.shot('v_alerts.png')
    t('menu entry on links',await w.js("chrome.contextMenus.update('person',{title:'x'}).then(()=>1,()=>0)"),1)
    await w.js("openPage('forum.html')"); await asyncio.sleep(1); await w.js("openPage('forum.html')"); await asyncio.sleep(.6); t('pages open once',len([x for x in await b.targets() if 'forum.html' in x['url']]),1)
    print(ok,'ok',bad,'bad',b.errs[:3],b.logs[:3]); await b.stop()
browser.run(main)
