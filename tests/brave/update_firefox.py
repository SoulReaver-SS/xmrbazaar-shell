"""Only Firefox: python update_firefox.py OLD.xpi NEW. Installs a signed older file and lets Firefox look for updates, the way
it does once a day. It has to put version NEW in place by itself, from the list and the release on GitHub, and keep the settings."""
import asyncio,os,sys,firefox,pretend
firefox.srv=pretend; OLD=os.path.abspath(sys.argv[1]); NEW=sys.argv[2]; ID='xmrbazaar-shell@soulreaver-ss.github.io'; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1; print('ok  ',name)
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:500],'\n   want',str(want)[:300])
class Old(firefox.B):
    prefs={'extensions.update.enabled':True,'extensions.update.autoUpdateDefault':True}
    async def load(s,path):
        r=await s.bidi('webExtension.install',extensionData={'type':'archivePath','path':OLD},**{'moz:permanent':True})
        if 'error' in r: raise SystemExit(r['error'])
        s.addon=r['extension']
    async def lead(s,r,w):
        '''Only GitHub, and xmrbazaar.com on this machine.'''
        try:
            head=await r.readuntil(b'\r\n\r\n'); host=head.split()[1].decode().split(':')[0]
            if host=='xmrbazaar.com': to=('127.0.0.1',firefox.PORT)
            elif host=='github.com' or host.endswith('.githubusercontent.com'): to=(host,443)
            else: w.write(b'HTTP/1.1 502 Nowhere\r\nContent-Length: 0\r\n\r\n'); await w.drain(); w.close(); return
            r2,w2=await asyncio.open_connection(*to); w.write(b'HTTP/1.1 200 OK\r\n\r\n')
            async def pipe(a,b):
                try:
                    while d:=await a.read(65536): b.write(d); await b.drain()
                except Exception: pass
                finally: b.close()
            await asyncio.gather(pipe(r,w2),pipe(r2,w))
        except Exception: w.close()
async def main():
    b=Old(); v=await b.start(size=(1200,900)); w=await b.worker(); await w.js("chrome.notifications.create=async(id)=>id;0") # never a real alert on this computer
    before=await w.js('chrome.runtime.getManifest().version'); await w.js("Shell.save({theme:'dracula',hidden:'somebody'})"); print('Firefox',v,'has',before); t('older',before!=NEW)
    c=(await b.bidi('browsingContext.getTree',**{'moz:scope':'chrome'}))['contexts'][0]['context']
    async def inside(e):
        r=await b.bidi('script.evaluate',expression=e,target={'context':c},awaitPromise=True); return firefox.plain(r['result']) if r.get('type')=='success' else str(r)[:400]
    M="ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs')"
    await inside(M+".AddonManagerPrivate.backgroundUpdateCheck().then(()=>1)"); now=None
    for _ in range(40):
        now=await inside(M+".AddonManager.getAddonByID('%s').then(a=>a.version+(a.isActive&&a.signedState>0?' active and signed':' not active'))"%ID)
        if now.startswith(NEW): break
        await asyncio.sleep(.5)
    t('Firefox installed it by itself',now,NEW+' active and signed')
    p=await b.tab(b.base+'settings.html#about',1.5); t('settings kept',await p.js("chrome.storage.local.get(['theme','hidden']).then(s=>s.theme+' '+s.hidden)"),'dracula somebody'); t('the new one runs',('version '+NEW) in await p.js("document.querySelector('main').innerText"))
    print(ok,'ok',bad,'bad'); await b.stop()
firefox.run(main)
