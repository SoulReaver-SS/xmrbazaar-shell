"""Looking for a new version, and restarting by itself once its files were replaced."""
import asyncio,json,os,re,browser,pretend
browser.srv=pretend; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:600],'\n   want',str(want)[:400])
FAKE='''globalThis.shown=[];globalThis.asked=0;globalThis.tag="TAG";{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message]);return o(id,a)};const f=fetch;globalThis.fetch=(u,o)=>String(u).includes("github")?(asked++,tag?Promise.resolve(new Response(JSON.stringify({tag_name:tag}))):Promise.reject(new Error("offline"))):f(u,o)};0'''
async def main():
    b=browser.B(); await b.start(size=(1000,1100)); d=await b.tab('chrome://extensions/',1,size=(1000,900)); await d.js('new Promise(r=>chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true},()=>r(1)))'); w=await b.worker(); await asyncio.sleep(.8); V=await w.js('chrome.runtime.getManifest().version')
    await w.js(FAKE.replace('TAG','v'+V+'-alpha')); await w.js("Shell.save({theme:'dracula',hidden:'Mallory'})")
    p=await b.tab(f'chrome-extension://{b.id}/settings.html#about',.9,size=(1000,1100)); B="[...document.querySelectorAll('button')].map(b=>b.textContent)"
    t('buttons without news',await p.js(B),['Check']); press=lambda n:p.js("[...document.querySelectorAll('button')].find(b=>b.textContent==='%s').click()"%n)
    await press('Check'); await asyncio.sleep(.7); t('newest',await p.js("document.querySelector('#toast').textContent"),'You have the newest version, '+V+'.')
    await w.js("Shell.save({new_version:false})"); await w.js('tag="v0.1.99-alpha";0'); n=await w.js('asked'); await press('Check'); await asyncio.sleep(.8)
    t('works with the daily check off',await w.js('asked'),n+1); t('no alert for a button',await w.js('shown.length'),0); t('steps',await p.js(B),['Check','See what is new','Download','Show me where','Restart']); await p.shot('up_steps.png')
    await w.js("Shell.save({new_version:true})"); await w.js("remember({version_told:null})"); await w.js('askForVersion()'); t('daily alert',await w.js('shown'),[['version','Version 0.1.99 is out','You have '+V+'. Click to update.']])
    t('alert opens',await w.js("state('alerts').then(a=>a.version.link)"),f'chrome-extension://{b.id}/settings.html#about')
    await w.js('globalThis.f0=fetch;globalThis.fetch=(u,o)=>String(u).includes("github")?Promise.resolve(new Response("",{status:403})):f0(u,o);0'); t('too many questions',await w.js('askForVersion(true)'),'GitHub gets too many questions from your internet address right now. Try again in an hour.'); t('keeps what it knew',await w.js("state('version')"),'0.1.99')
    await press('Show me where'); await asyncio.sleep(1); t('card shown',[x['url'] for x in await b.targets() if 'extensions' in x['url'] and x['type']=='page' and '?id=' in x['url']][:1],[f'chrome://extensions/?id={b.id}'])
    for f in ('manifest.json',): s=open(browser.EXT+'/'+f,encoding='utf8').read(); open(browser.EXT+'/'+f,'w',encoding='utf8').write(re.sub(r'"version": "[^"]+"','"version": "0.1.99"',s))
    got=None
    for _ in range(40):
        await asyncio.sleep(.5)
        ts=await b.targets()
        try:
            for x in ts:
                if x['type']=='service_worker' and 'background.js' in x['url'] and x['targetId']!=w.info['targetId']: got=x
        except Exception: pass
        if got: break
    t('restarted by itself',bool(got)); await asyncio.sleep(2.5)
    if got:
        w=await b.attach(got); t('new version runs',await w.js('chrome.runtime.getManifest().version'),'0.1.99'); t('settings stay',await w.js("Shell.load().then(s=>[s.theme.id,s.hidden])"),['dracula',['Mallory']]); t('nothing waits',await w.js("state('version')"),None)
        q=[x for x in await b.targets() if x['type']=='page' and x['url'].endswith('settings.html#about')]; t('page is back',len(q),1)
        if q: p=await b.attach(q[0]); t('says so',await p.js("document.querySelector('main').innerText.includes('Updated to version 0.1.99. Now reload')")); t('buttons after',await p.js(B),['Check']); await p.shot('up_done.png')
    print(ok,'ok',bad,'bad',b.errs[:3],b.logs[:3]); await b.stop()
browser.run(main)
