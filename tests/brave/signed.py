"""Only Firefox: python signed.py FILE. Installs the file the way people do, for good. Firefox has to refuse it without
Mozilla's signature, and to still have it after a restart with one."""
import asyncio,os,shutil,sys,firefox,pretend
firefox.srv=pretend; FILE=os.path.abspath(sys.argv[1]); ID='xmrbazaar-shell@soulreaver-ss.github.io'; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:600],'\n   want',str(want)[:400])
class Refused(Exception): pass
class Signed(firefox.B):
    async def load(s,path):
        r=await s.bidi('webExtension.install',extensionData={'type':'archivePath','path':FILE},**{'moz:permanent':True})
        if 'error' in r: raise Refused(r['error'])
        s.addon=r['extension']
class Again(firefox.B):
    '''The same profile once more, with nothing installed by the test.'''
    async def load(s,path): s.addon=ID
MUTED="chrome.notifications.create=async(id)=>id;0" # never a real alert on this computer
async def main():
    b=Signed()
    try: v=await b.start(size=(1200,1100))
    except Refused as e: print('Firefox refused it:',e); return
    w=await b.worker(); await w.js(MUTED); version=await w.js('chrome.runtime.getManifest().version'); print('Firefox',v,'took version',version); t('id',b.addon,ID)
    a=next(x for x in (await b.rdp('root','listAddons'))['addons'] if x['id']==ID); t('for good',a.get('temporarilyInstalled'),False); t('no warnings',a.get('warnings') or [],[])
    p=await b.tab('https://xmrbazaar.com/',2); t('works on the site',await p.js("!!document.querySelector('[class*=bazaar-shell],[id*=bazaar-shell],bazaar-shell')||document.documentElement.outerHTML.includes('bazaarShell')||document.documentElement.outerHTML.includes('bz-')"))
    p=await b.tab(b.base+'settings.html#about',1.2); t('settings',('for Firefox, version '+version) in await p.js("document.querySelector('main').innerText")); await w.js("Shell.save({theme:'dracula'})"); await asyncio.sleep(.5)
    try: await asyncio.wait_for(b.bidi('browser.close'),5)
    except Exception: pass
    b.p.wait(12); b.timer.cancel(); b.srv.shutdown(); b.srv.server_close(); b.proxy.close()
    keep=shutil.rmtree; firefox.shutil.rmtree=lambda p,**k: None if 'profff' in str(p) else keep(p,**k); made=os.makedirs; firefox.os.makedirs=lambda p,**k: made(p,exist_ok=True)
    c=Again(); await c.start(size=(1200,1100)); firefox.shutil.rmtree,firefox.os.makedirs=keep,made; w=await c.worker(); await w.js(MUTED)
    t('still there after a restart',await w.js('chrome.runtime.getManifest().version'),version); t('settings kept',await w.js("Shell.load().then(s=>s.theme.id)"),'dracula')
    print(ok,'ok',bad,'bad'); await c.stop()
firefox.run(main)
