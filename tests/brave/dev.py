"""The page Dev, and what came with it: the switch for your account, the small texts, drawings for listings without a photo,
two more parts of the homepage, and snow and rain on every theme. ONLY=account, page or themes runs one part."""
import asyncio,json,os,re,browser,site_copy
S=site_copy.S; ok=bad=0; ONLY=os.environ.get('ONLY','account page themes'); SITE='https://xmrbazaar.com/'
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:500],'\n   want',str(want)[:500],flush=True)
ACCOUNT=['reconnect','read_now','clear_button','quiet_votes','full_alerts','show_count','watch_prices','check_after']
async def main():
    b=browser.B(); await b.start(size=(1400,900)); w=await b.worker(); await asyncio.sleep(.8); put=lambda v: w.js('Shell.save(%s)'%json.dumps(v))
    await w.js('globalThis.shown=[];chrome.notifications.create=(id,a)=>{shown.push(a.title);return Promise.resolve(id)};0')
    page=await w.js("chrome.runtime.getURL('settings.html')")
    if 'account' in ONLY:
        S['pages']['/messenger/']=site_copy.account('<html class="dark-mode"><body><div class="header"></div><div class="main"></div></body></html>',False)
        S['account']={'items':[('Order 12 was funded','https://xmrbazaar.com/order/12/')],'messages':True}; p=await b.tab(SITE+'login-now/',.5); await put({'message_detail':0}); await w.js('check()'); t('number before',await w.js('chrome.action.getBadgeText({})'),'2')
        s=await b.tab(page+'#dev',1,size=(1000,1500)); await s.shot('dev.png'); names=await s.js("[...document.querySelectorAll('.row b')].filter(e=>/^t-/.test(e.id)).map(e=>e.textContent)"); print(names); t('the switch is near the top','Keep every feature that touches my account off' in names[:3])
        await s.js(browser.row('Keep every feature that touches my account off')+".querySelector('input').click()"); await asyncio.sleep(1); t('number gone',await w.js('chrome.action.getBadgeText({})'),''); await s.shot('dev_off.png')
        t('all of it is off',await w.js("Shell.load().then(s=>%s.filter(k=>s.on(k)))"%json.dumps(ACCOUNT)),[]); t('no scripts among the site\'s own',await w.js("chrome.scripting.getRegisteredContentScripts().then(a=>a.filter(x=>x.world==='MAIN'&&x.id!=='listen').map(x=>x.id))"),['map']) # the map is open to everyone
        S['account']['items'].append(('Order 13 was shipped','https://xmrbazaar.com/order/13/')); S['log'].clear(); await w.js('shown.length=0'); line=await w.js('check()'); await asyncio.sleep(.4); t('a check leaves the account alone',(line.split(': ',1)[-1],await w.js('shown'),[x for x in S['log'] if 'session=yes' in x[1]]),('nothing to look for',[],[]))
        await p.go(SITE,1); t('a page of the site brings no number',await w.js('chrome.action.getBadgeText({})'),''); t('hiding still works',await w.js("Shell.save({hidden:'Somebody'}).then(()=>Shell.load()).then(s=>s.hiddenIn('listings').length)"),1)
        for at in ('alerts','messages','listings'):
            await s.go('about:blank',.1); await s.go(page+'#'+at,.7); r=await s.js("(()=>{const d=[...document.querySelectorAll('.row')].filter(e=>e.querySelector('.why'));return [d.length,d.filter(e=>/Dev/.test(e.innerText)).length,d.filter(e=>e.querySelector('input:not(:disabled),select:not(:disabled)')).length]})()"); print(at,'dimmed, say why, can be changed',r); t(at+': dimmed',r[0]>0 and r[1]>0,True); await s.shot(f'dev_{at}.png')
        await put({'account_off':None,'hidden':None}); 
        for _ in range(40):
            if await w.js('chrome.action.getBadgeText({})'): break
            await asyncio.sleep(.3) # a messenger without the code takes its time
        t('back the way it was',(await w.js('chrome.action.getBadgeText({})'),sorted(await w.js("chrome.scripting.getRegisteredContentScripts().then(a=>a.filter(x=>x.world==='MAIN'&&x.id!=='listen').map(x=>x.id))"))),('3',['map','quiet','read','reconnect']))
        bk=await w.js("Shell.load().then(s=>JSON.stringify(Shell.backup(s)))"); t('backup keeps the new settings',await w.js("Shell.save({account_off:true,no_photo:'cameras',hide_ad:true,tell_photos:true}).then(()=>Shell.load()).then(s=>{const r=Shell.readBackup(JSON.stringify(Shell.backup(s)));return [r.account_off,r.no_photo,r.hide_ad,r.tell_photos]})"),[True,'cameras',True,True]); t('an older backup',await w.js("(()=>{const r=Shell.readBackup(%s);return [r.no_photo,r.account_off]})()"%json.dumps(bk)),[None,None])
    if 'page' in ONLY:
        S['account']=None; p=await b.tab('about:blank',.1); await p.cmd('Page.bringToFront'); GRAY="[...document.querySelectorAll('.listings-product-photo img')].filter(i=>/default_thumb/.test(i.src)).length"; MINE="[...document.querySelectorAll('.listings-product-photo img')].filter(i=>i.src.startsWith('data:'))"
        await put({'no_photo':'dark'}); await p.go(SITE,1.6); await p.js(f"{MINE}[0].scrollIntoView()"); await asyncio.sleep(1); got=await p.js(f"[{GRAY},{MINE}.length,{MINE}.filter(i=>i.getBoundingClientRect().top<innerHeight).every(i=>i.complete&&i.naturalWidth>0),new Set({MINE}.map(i=>i.src)).size]"); print('drawings',got); t('drawings instead of gray ones',(got[0],got[1]>=10,got[2],got[3]>4),(0,True,True,True)); a=await p.js(f"{MINE}.map(i=>i.src.length).join()"); await p.shot('photos.png'); await put({'no_photo':'dark'}); await p.go(SITE,1.6); a=await p.js(f"{MINE}.map(i=>i.src.length).join()"); await p.go(SITE,1.6); t('others the next time',await p.js(f"{MINE}.map(i=>i.src.length).join()")!=a)
        for wish,kind in (('light','svg'),('cameras','webp'),('cameras_dark','webp')): await put({'no_photo':wish}); await p.go(SITE,1.4); r=await p.js(f"[{MINE}.length,{MINE}.filter(i=>i.src.includes('image/{kind}')).length,{GRAY}]"); t(wish,(r[0]>=10,r[1]==r[0] or kind=='svg' and r[1]>2,r[2]),(True,True,0))
        await put({'no_photo':'site'}); await p.go(SITE,1.2); t('the site\'s own',await p.js(f"[{GRAY}>=10,{MINE}.length]"),[True,0]); await put({'no_photo':None})
        S['pages']['/listing/gray/']=open(site_copy.W+'/listing.html',encoding='utf8').read().replace('<div class="main">','<div class="main"><img id="own" src="/default_thumb.jpeg">',1); await p.go(SITE+'listing/gray/',1.2); t('an open offer stays as it is',await p.js("document.getElementById('own').src"),SITE+'default_thumb.jpeg')
        n=lambda q: p.js(f"[...document.querySelectorAll({json.dumps(q)})].filter(e=>e.getClientRects().length).length"); B='.homepage-listings-group-cats > .listings-gallery-view-all a.button'; A='.homepage-listings-group-cats a.listings-gallery-text-mini'
        await p.go(SITE,1); before=(await n(B),await n(A)); await put({'hide_buttons':True}); await p.go(SITE,1); one=(await n(B),await n(A)); await put({'hide_buttons':None,'hide_ad':True}); await p.go(SITE,1); two=(await n(B),await n(A)); print('buttons, ad',before,one,two); t('buttons and ad line',(before[0]>0 and before[1]>0,one,two),(True,(0,before[1]),(before[0],0))); await put({'hide_ad':None})
        TELL="document.getElementById('bazaar-shell-tell')?.textContent||''"; t('nothing is said at first',await p.js(TELL),''); who=await p.js("document.querySelector('.listings-product-user a[href*=\"/user/\"]').pathname.split('/')[2]"); await put({'hidden':who,'tell_hidden':True,'tell_photos':True}); await p.go(SITE,1.2); one=await p.js(TELL)
        for _ in range(45):
            two=await p.js(TELL)
            if two.startswith('Hidden'): break
            await asyncio.sleep(.2)
        print('said:',one,'|',two); t('says what it did',(bool(re.match(r'\d+ listings? without a photo got a picture',one)),bool(re.match(r'Hidden on this page: \d+ things? by people you hide',two)),who in one+two),(True,True,False)); await p.shot('tell.png')
    if 'themes' in ONLY:
        S['account']=None; p=await b.tab('about:blank',.1); await p.cmd('Page.bringToFront'); LOOK="({c:document.querySelectorAll('canvas.bz').length,n:document.querySelectorAll('.bz').length,mode:document.documentElement.className.match(/(dark|light)-mode/)?.[0]})"
        for name in ('manifesto','cypherpunk','sovereign','dandelion','bazaar','rings','localmonero','cryptonote','solarpunk','lunarpunk','citizenfour','cats','cats-day'):
            await put({'theme':name}); await p.go(SITE,.9); r=await p.js(LOOK); print(name,r); t(name,(r['n']>0,r['mode']),(True,'light-mode' if name in ('cryptonote','solarpunk','citizenfour','cats-day') else 'dark-mode'))
        for name in ('site-dark','site-light','amber','matrix'):
            r=[]
            for ch in ({},{'snow':'normal'},{'storm':'normal'}): await put({'theme':name,'theme_changes':json.dumps({name:ch})}); await p.go(SITE,.8); r.append((await p.js(LOOK))['c'])
            print(name,'canvases plain, snow, rain',r); t(name+': off at first, and both work',(r[1]>r[0],r[2]>r[0]),(True,True))
    print(ok,'ok',bad,'bad','errs',[e for e in b.errs if 'chrome-extension' in e][:3]); await b.stop()
browser.run(main)
