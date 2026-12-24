"""What someone sees who has never picked a theme: the site's own look when new, the old default when they had the extension before."""
import asyncio,json,re,browser
bad=[]
def t(n,got,want=True):
    ok=got==want; print(' ok ' if ok else 'FAIL',n,'' if ok else (got,want)); ok or bad.append(n)
LOOK="[document.documentElement.className.match(/(dark|light)-mode/)[1],getComputedStyle(document.body).backgroundColor]"
async def main():
    b=browser.B(); await b.start(size=(412,860)); w=await b.worker(); await asyncio.sleep(1.5)
    theme=lambda: w.js("Shell.load().then(s=>[s.raw.theme,s.theme.name])")
    t('new: the default is written down',await theme(),['site-light','Site light'])
    p=await b.tab('https://xmrbazaar.com/',2.5); look=await p.js(LOOK); t('new: the site shows its light look',look[0],'light'); print('    ',look)
    t('new: nothing is recolored',await p.js("[...document.querySelectorAll('.header,.main,body')].map(e=>getComputedStyle(e).getPropertyValue('--bz-bg')).join('')"),'')
    await p.js("trollbox_action_init()"); await p.js("document.querySelector('.trollbox-header').click()"); await asyncio.sleep(.5); await p.shot('first_home.png')
    await p.go('https://xmrbazaar.com/user/SoulReaver/',2.5); await p.shot('first_profile.png')
    s=await b.tab(await w.js("chrome.runtime.getURL('settings.html')"),1.5,size=(1000,900)); await s.shot('first_settings.png')
    t('from scratch still starts from the old colors',await w.js("(()=>{const a=Shell.themes.find('custom',[],{}),e=Shell.themes.find('amber',[],{});return JSON.stringify(a.values())===JSON.stringify(e.values())})()"))
    old=json.dumps({'app':'xmrbazaar-shell','format':1,'settings':{'hidden':'alice'}})
    t('a backup without a theme',await w.js("Shell.readBackup(%s).theme"%json.dumps(old)),'amber'); t('a backup with one',await w.js("Shell.readBackup(%s).theme"%json.dumps(old.replace('"hidden"','"theme": "nord", "hidden"'))),'nord')
    async def update(version):
        f=browser.EXT+'/manifest.json'; m=open(f,encoding='utf8').read(); open(f,'w',encoding='utf8').write(re.sub(r'"version": "[^"]+"','"version": "%s"'%version,m))
        try: await w.js("setTimeout(()=>chrome.runtime.reload(),100)")
        except Exception: pass
        await asyncio.sleep(3); return await b.worker()
    w=await update('0.1.98'); t('updated: still the default',(await theme())[0],'site-light')
    await w.js("chrome.storage.local.remove('theme').then(()=>chrome.storage.local.set({hidden:'alice'}))"); w=await update('0.1.99'); await asyncio.sleep(1); t('updated from an older version, nothing picked',(await theme())[0],'amber')
    p=await b.tab('https://xmrbazaar.com/',2.5); look=await p.js(LOOK); t('which then shows',look[0],'dark'); print('    ',look)
    print('errs',[e for e in b.errs if 'ServiceWorker' not in e][:4]); print(len(bad),'bad',bad); await b.stop()
browser.run(main)
