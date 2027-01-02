"""Word of a new version."""
import asyncio,json,browser,pretend
browser.srv=pretend; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:500],'\n   want',str(want)[:400])
async def main():
    b=browser.B(); await b.start(size=(1200,1500)); w=await b.worker(); await asyncio.sleep(.8); V=await w.js('chrome.runtime.getManifest().version')
    await w.js('''globalThis.shown=[];globalThis.asked=[];globalThis.tag="v0.1.9999-alpha";{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message,(a.buttons||[]).length]);return o(id,a)};const f=fetch;globalThis.fetch=(u,o)=>String(u).includes("github")?(asked.push([u,o.credentials,o.referrerPolicy]),tag?Promise.resolve(new Response(JSON.stringify({tag_name:tag}))):Promise.reject(new Error("offline"))):f(u,o)};0''')
    t('on by default',await w.js("Shell.load().then(s=>s.on('new_version'))")); t('clock set',await w.js("chrome.alarms.get('version').then(a=>!!a)"))
    t('compare',await w.js("[isNewer('0.1.100','0.1.46'),isNewer('0.2','0.1.9999'),isNewer('0.1.46','0.1.46'),isNewer('0.1.9','0.1.46'),isNewer('0.1','0.1.46')]"),[True,True,False,False,False])
    t('newer',await w.js('askForVersion()'),'Version 0.1.9999 is out. You have '+V+'.'); t('alert',await w.js('shown'),[['version','Version 0.1.9999 is out','You have '+V+'. Click to update.',0]])
    t('asked without anything about you',await w.js('asked'),[['https://api.github.com/repos/SoulReaver-SS/xmrbazaar-shell/releases/latest','omit','no-referrer']])
    await w.js('askForVersion()'); t('told once',await w.js('shown.length'),1); t('link',await w.js("state('alerts').then(a=>a.version.link)"),f'chrome-extension://{b.id}/settings.html#about')
    await w.js("Shell.save({settings_look:'text'})"); p=await b.tab(f'chrome-extension://{b.id}/settings.html#about',.8,size=(1200,1000)); await p.shot('v_about.png'); t('button',await p.js(browser.BUTTONS),['See what is new','Check','Download','Show me where','Restart'])
    await p.go(f'chrome-extension://{b.id}/settings.html#alerts',.8); await p.shot('v_alerts.png')
    await w.js('tag="v0.0.1-alpha";0'); t('newest',await w.js('askForVersion()'),'You have the newest version, '+V+'.'); await w.js('tag="";0'); t('offline',await w.js('askForVersion()'),'Could not ask GitHub (offline).')
    n=await w.js('asked.length'); await w.js("Shell.save({new_version:false})"); await asyncio.sleep(.4); t('off: no clock',await w.js("chrome.alarms.get('version').then(a=>!!a)"),False); t('off: does not ask',(await w.js('askForVersion()'),await w.js('asked.length')),('',n))
    t('backup keeps the new settings',await w.js("Shell.load().then(s=>{const f=JSON.stringify(Shell.backup(s));const r=Shell.readBackup(f);return [r.new_version,r.message_detail]})"),[False,None])
    t('damaged backup refused',await w.js("(()=>{try{Shell.readBackup(JSON.stringify({app:'xmrbazaar-shell',format:1,settings:{message_detail:7}}));return 'taken'}catch(e){return e.message}})()"),'This file is damaged, so nothing was changed')
    print(ok,'ok',bad,'bad',b.errs[:3],b.logs[:3]); await b.stop()
browser.run(main)
