"""Choosing your own background for the Lich Witch theme, with a picture from the docs folder."""
import asyncio,os,browser,site_copy
FILE=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','docs','christmas.png'))
BACK="[...document.querySelectorAll('div.bz-back')].map(e=>[e.style.backgroundImage.slice(0,28),e.style.opacity,e.offsetWidth,e.offsetHeight].join(' '))"
def ok(what,good,seen=''): print('ok  ' if good else 'FAIL',what,seen)
async def main():
    b=browser.B(); await b.start(size=(1600,900)); w=await b.worker(); await asyncio.sleep(1); site_copy.S['account']={'items':[],'messages':False}
    await w.js("Shell.save({theme:'lich',settings_look:'text'})"); p=await b.tab('https://xmrbazaar.com/login-now/',.3); await p.cmd('Page.bringToFront'); await p.go('https://xmrbazaar.com/',3.5)
    seen=await p.js(BACK); ok('the drawn scene without a picture',any('svg' not in x and ' 0.8 ' in x for x in seen),seen); await p.shot('lich_drawn.png')
    e=await b.tab('chrome-extension://'+(await w.js('chrome.runtime.id'))+'/settings.html#theme-lich',1.5); await e.shot('lich_settings.png')
    await e.js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Choose a picture').click()") # a script may not open the browser's window for it, but the field is there
    n=await e.cmd('Runtime.evaluate',expression="document.querySelector('input[type=file][accept=\"image/*\"]')")
    await e.cmd('DOM.setFileInputFiles',files=[FILE],objectId=n['result']['objectId']); await asyncio.sleep(2)
    kept=await w.js("chrome.storage.local.get('picture_lich').then(r=>r.picture_lich&&[r.picture_lich.data.slice(0,23),r.picture_lich.data.length])"); ok('the picture is kept in this browser',bool(kept),kept)
    ok('the settings offer to change or remove it',await e.js("['Change','Remove'].every(t=>[...document.querySelectorAll('button')].some(b=>b.textContent===t))")); await e.shot('lich_settings_own.png')
    await p.cmd('Page.bringToFront'); await asyncio.sleep(3)
    seen=await p.js(BACK); ok('the open page shows it by itself',any('data:image/jpeg' in x for x in seen),seen); await p.shot('lich_own.png')
    home=float(next(x for x in seen if 'data:' in x).split(' ')[-3]); await p.go('https://xmrbazaar.com/forum/topic/29/',3); seen=await p.js(BACK); topic=float(next(x for x in seen if 'data:' in x).split(' ')[-3]); ok('darker where there is a lot to read',topic<home,(home,topic)); await p.shot('lich_topic.png')
    ok('not in a backup','picture' not in await w.js("Shell.load().then(s=>Object.keys(Shell.backup(s).settings).join())"))
    await w.js("Shell.save({theme:'amber'})"); await p.go('https://xmrbazaar.com/',2.5); seen=await p.js(BACK); ok('no picture in another theme',not seen,seen); await w.js("Shell.save({theme:'lich'})")
    await e.js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Remove').click()"); await asyncio.sleep(1); await p.go('https://xmrbazaar.com/',2.5); seen=await p.js(BACK); ok('removed again',seen and not any('data:' in x for x in seen),seen)
    print([x for x in b.errs if 'ServiceWorker' not in x][:3]); await b.stop()
browser.run(main)
