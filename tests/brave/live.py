"""Only Firefox: python live.py FILE PART. The signed file on the real xmrbazaar.com, as a guest. PART is look, people, old,
troll or forum. It opens a few pages like anyone would, and presses nothing that sends something. Alerts are kept off the screen."""
import asyncio,json,os,sys,firefox,pretend
firefox.srv=pretend; FILE=os.path.abspath(sys.argv[1]); PART=sys.argv[2]; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1; print('ok  ',name)
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:500],'\n   want',str(want)[:300])
class Live(firefox.B):
    async def load(s,path):
        r=await s.bidi('webExtension.install',extensionData={'type':'archivePath','path':FILE},**{'moz:permanent':True})
        if 'error' in r: raise SystemExit(r['error'])
        s.addon=r['extension']
    async def lead(s,r,w):
        try:
            host=(await r.readuntil(b'\r\n\r\n')).split()[1].decode().split(':')[0]
            if host not in ('xmrbazaar.com','www.xmrbazaar.com'): w.write(b'HTTP/1.1 502 Nowhere\r\nContent-Length: 0\r\n\r\n'); await w.drain(); w.close(); return
            r2,w2=await asyncio.open_connection(host,443); w.write(b'HTTP/1.1 200 OK\r\n\r\n')
            async def pipe(a,b):
                try:
                    while d:=await a.read(65536): b.write(d); await b.drain()
                except Exception: pass
                finally: b.close()
            await asyncio.gather(pipe(r,w2),pipe(r2,w))
        except Exception: w.close()
async def main():
    b=Live(); v=await b.start(size=(1300,950)); w=await b.worker(); await w.js("globalThis.shown=[];chrome.notifications.create=async(id,o)=>{shown.push([id,o.title,o.message]);return id};0")
    put=lambda v: w.js('Shell.save(%s)'%json.dumps(v)); print('Firefox',v,'version',await w.js('chrome.runtime.getManifest().version'),PART)
    async def until(p,e,want=True,n=40):
        for _ in range(n):
            g=await p.js(e)
            if g==want: break
            await asyncio.sleep(.25)
        return g
    if PART=='look':
        p=await b.tab('https://xmrbazaar.com/',4); t('real site',await p.js("document.querySelectorAll('.listings-product').length>5"))
        t('parrot in the header',await until(p,"(()=>{const r=document.getElementById('bazaar-shell-button')?.getBoundingClientRect();return !!r&&r.width>10&&r.top<200})()"))
        bg="getComputedStyle(document.documentElement).backgroundColor"; first=await p.js(bg); await put({'theme':'dracula'}); seen=[]
        for i in range(24): # the page loads again; what shows on the way?
            await asyncio.sleep(.25); g=await p.js("JSON.stringify([document.readyState,getComputedStyle(document.documentElement).backgroundColor,getComputedStyle(document.documentElement).opacity+getComputedStyle(document.documentElement).visibility,document.querySelector('.listings-product')?getComputedStyle(document.querySelector('.listings-product')).backgroundColor:'',document.querySelector('.header')?getComputedStyle(document.querySelector('.header')).backgroundColor:''])")
            if not seen or seen[-1][1]!=g: seen.append((round(i*.25+.25,2),g))
        print('   before:',first,*seen,sep='\n   '); t('Dracula',await p.js(bg),'rgb(40, 42, 54)'); await p.shot('live_dracula.png')
        await put({'theme':'christmas'}); await asyncio.sleep(6); await p.shot('live_christmas.png')
        t('banner there',await p.js("!!document.querySelector('[class*=banner]')")); await put({'theme':None,'hide_banner':True,'hide_featured':True}); await asyncio.sleep(5); await p.shot('live_hidden.png')
    if PART=='people':
        p=await b.tab('https://xmrbazaar.com/forum/topic/12/',4); posts="[...document.querySelectorAll('.forum-post')].filter(e=>e.offsetHeight).length"
        writers="new Set([...document.querySelectorAll('.forum-post')].map(e=>e.querySelector('a[href*=\"/user/\"]')?.pathname)).size"; t('several people wrote here',await p.js(writers)>1)
        n=await p.js(posts); who=await p.js("(()=>{const c={};for(const e of document.querySelectorAll('.forum-post')){const u=e.querySelector('a[href*=\"/user/\"]')?.pathname.split('/')[2];if(u)c[u]=(c[u]||0)+1}return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]})()"); await put({'hidden':who[0]}); await asyncio.sleep(1); m=await p.js(posts); t('hiding someone takes their posts away and nobody else\'s',m,n-who[1]); print('   posts',n,'->',m,'(they wrote',str(who[1])+')')
        await put({'hidden':None}); await asyncio.sleep(1); t('and back',await p.js(posts),n)
        await p.go('https://xmrbazaar.com/user/SoulReaver/',3); await w.js("Shell.save({followed:'SoulReaver'})"); await asyncio.sleep(1); await p.shot('live_profile.png')
    if PART=='old':
        p=await b.tab('https://xmrbazaar.com/search/?action=search_listings&sort_by_form=new&per_page=50&page_num=100',4); L="[...document.querySelectorAll('.listings-product')].filter(e=>e.offsetHeight).length"; n=await p.js(L); await put({'hide_gone':True}); await asyncio.sleep(9); m=await p.js(L); a=await p.js("document.querySelectorAll('.listings-product').length"); print('   listings shown',n,'->',m,'of',a,'loaded'); t('sellers gone for 30 days are hidden',a-m>0); await p.shot('live_old.png')
        line=await w.js('check()'); print('   a check as a guest says:',line); print('   alerts it would show:',await w.js('shown'))
    if PART=='troll':
        p=await b.tab('https://xmrbazaar.com/',5); box="document.querySelector('.trollbox').classList.contains('trollbox-hide')"; shown_="[...document.querySelectorAll('.trollbox-message')].filter(e=>getComputedStyle(e).display!=='none').length"
        if await p.js(box): await p.js("document.querySelector('.trollbox-header').click()")
        await asyncio.sleep(1.5); t('opens',await p.js(box),False); n=await p.js(shown_); who=await p.js("(()=>{const c={};for(const e of document.querySelectorAll('.trollbox-message')){const u=e.querySelector('.trollbox-message-username').textContent.trim();c[u]=(c[u]||0)+1}return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]})()")
        t('messages from several people',n>who[1]>0); await put({'hidden':who[0]}); await asyncio.sleep(.8); m=await p.js(shown_); print('   messages',n,'->',m,'(they wrote',str(who[1])+')'); t('only theirs are gone',m,n-who[1])
        await p.go('https://xmrbazaar.com/',5); t('still gone after a refresh',await p.js("[...document.querySelectorAll('.trollbox-message')].filter(e=>e.querySelector('.trollbox-message-username').textContent.trim()===%s&&getComputedStyle(e).display!=='none').length"%json.dumps(who[0])),0)
        await p.js("document.querySelector('#bazaar-shell-full')?.click()"); await asyncio.sleep(.6); t('fullscreen button',await p.js("document.documentElement.classList.contains('bazaar-shell-trollbox-full')"))
    if PART=='forum':
        p=await b.tab(b.base+'forum.html',2); print('  ',(await p.js("document.body.innerText"))[:300].replace('\n',' | '))
        await p.js("[...document.querySelectorAll('button')].find(b=>/download|load|start|get/i.test(b.textContent))?.click()"); await asyncio.sleep(20)
        print('  ',(await p.js("document.body.innerText"))[:300].replace('\n',' | ')); await p.js("(()=>{const i=document.querySelector('input');i.value='notifications';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); await asyncio.sleep(1.5); s=await p.js("document.body.innerText"); print('  ',s[:500].replace('\n',' | ')); await p.shot('live_forum.png')
    print(PART,ok,'ok',bad,'bad','errors in our code:',[e for e in b.errs if 'moz-extension' in e][:3]); await b.stop()
firefox.run(main)
