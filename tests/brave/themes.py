"""Every theme on every kind of page, and every option of it, without an error and with the look it should have.

  python themes.py schemes 1/2   the color schemes, here the first half of them
  python themes.py scenes 1/2    the themes with a scene, on a PC and on a phone
  python themes.py options 1/3   each choice of each theme that only this theme has, and the ones they all have on five of them

What goes wrong on a page ends up in the extension's log, with its cause, so that is where this looks."""
import asyncio,json,re,sys,browser,site_copy,made_up as M
SITE='https://xmrbazaar.com'; S=site_copy.S; KINDS={'home':'/','search':'/search/','listing':'/listing/TEST/','profile':'/user/SoulReaver/','forum':'/forum/','section':'/forum/discussion/','topic':'/forum/topic/29/','messages':'/messenger/','order':'/order/AbCd/','settings of the site':'/settings/'}
ALL='amber site-dark site-light paper matrix'.split() # where the options that every theme has get tried
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:500],flush=True)
LOOK="""(()=>{const s=(e)=>e&&getComputedStyle(e),r=document.documentElement,m=document.querySelector('.main');
return {mode:(r.className.match(/(dark|light)-mode/)||[])[1],wide:r.scrollWidth-innerWidth,font:s(document.querySelector('h2,p,a')||document.body).fontFamily.split(',')[0].replace(/"/g,''),scene:document.querySelectorAll('.bz').length,bg:s(document.body).backgroundColor,ink:s(document.body).color,main:!!m&&m.getClientRects().length>0,button:!!document.getElementById('bazaar-shell-button')}})()"""
def rgb(c): return [int(c[i:i+2],16) for i in (1,3,5)] if c[0]=='#' else [float(x) for x in re.findall(r'[\d.]+',c)][:3]
def apart(a,b): # how well one color reads on the other, from 1 to 21. The rules for the web ask for 4.5
    l=sorted(sum(w*(v/12.92 if v<=.03928 else ((v+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),(x/255 for x in rgb(c)))) for c in (a,b)); return (l[1]+.05)/(l[0]+.05)
async def main():
    what=sys.argv[1]; n,of=map(int,(sys.argv[2] if len(sys.argv)>2 else '1/1').split('/')); b=browser.B(); await b.start(size=(1400,900)); w=await b.worker(); await asyncio.sleep(.6)
    save=lambda o: w.js('Shell.save(%s)'%json.dumps(o)); await save({'check_every':0,'keep_log':True,'theme':'amber'}); S['account']={'items':[],'messages':False}
    CHAT='<div id="messenger" class="msg-page"><div id="messenger_main"><div class="msg-box"><h2 class="msg-title-username text-username">Alice</h2><div class="msg-chatbox"><div id="messages_container"><div class="msg-message msg-partner"><div class="msg-message-body"><div class="msg-message-content">Hello</div></div></div></div></div><textarea class="msg-enter-message"></textarea></div></div></div>'
    S['pages'].update({'/messenger/':M.page(CHAT),'/order/AbCd/':M.page('<div class="order-page-header"><h2>Order #AbCd from Alice</h2></div><div class="order-page-info-mini">Laptop</div>'),'/settings/':M.page('<h2>Settings</h2><form method="post"><input type="text" name="a"><textarea class="input"></textarea><button>Save</button></form>')})
    q=await b.tab(await w.js("chrome.runtime.getURL('settings.html')"),1)
    T=await q.js("Shell.load().then(s=>Shell.data.themes.map(t=>{const x=s.themeOf(t.id);return {id:t.id,group:t.group,dark:x.dark,colors:x.values()&&[x.values().bg,x.values().surface],choices:x.choices.map(c=>[c.key,c.options?c.options.map(o=>o[0]):['on','off'],x.chosen(c)])}}))")
    p=await b.tab(SITE+'/login-now/',.4); await p.cmd('Page.bringToFront'); seen=[0]
    async def size(wide): await p.cmd('Emulation.setDeviceMetricsOverride',width=1400 if wide else 390,height=900 if wide else 820,deviceScaleFactor=1,mobile=False)
    async def wrong(): # new lines of the log that say something went wrong
        lines=(await w.js('Shell.exportLog()') or '').split('\n'); new=lines[seen[0]:]; seen[0]=len(lines)
        r=[re.sub(r'^\S+ \S+ +','',l) for l in new if re.search(r'\bERROR\b|went wrong: (?!nothing)',l)]; r+=[e[:200] for e in b.errs if 'chrome-extension://' in e and 'ServiceWorker' not in e]; b.errs.clear(); return r
    async def use(theme,changes=None): await p.go('about:blank',.02); await save({'theme':theme,'theme_changes':json.dumps({theme:changes}) if changes else None})
    async def at(path,wait=.3):
        await p.go(SITE+path,wait)
        for _ in range(20):
            r=await p.js(LOOK)
            if isinstance(r,dict) and r.get('button'): return r
            await asyncio.sleep(.1)
        return r
    if what in ('schemes','scenes'):
        some=[t for t in T if (t['group']=='SCENE')==(what=='scenes')]; ok('there are as many as ever',len(some)==(24 if what=='scenes' else 52),len(some))
        for t in some[n-1::of]:
            bad=[]; await use(t['id'])
            for wide in ((True,False) if what=='scenes' else (True,)):
                await size(wide)
                for kind,path in KINDS.items():
                    r=await at(path,.35 if what=='scenes' else .15)
                    if not isinstance(r,dict) or not r.get('button'): bad.append((kind,'did not get its button',r)); continue
                    if r['mode']!=('dark' if t['dark'] else 'light'): bad.append((kind,'mode',r['mode']))
                    if r['wide']>0 and wide: bad.append((kind,'wider than the window by',r['wide']))
                    if not r['main']: bad.append((kind,'nothing to see'))
                    if what=='schemes' and t['colors'] and rgb(r['bg']) not in [rgb(c) for c in t['colors']]: bad.append((kind,'not its colors',r['bg'],t['colors']))
                    if what=='schemes' and apart(r['bg'],r['ink'])<4.5: bad.append((kind,'hard to read',r['bg'],r['ink'],round(apart(r['bg'],r['ink']),1)))
                    if what=='scenes' and wide and kind=='home' and not r['scene']: bad.append((kind,'no scene'))
            bad+=await wrong(); ok(t['id']+', on each kind of page',not bad,bad)
    if what=='options':
        shared=[c[0] for c in next(t for t in T if t['id']=='amber')['choices']]+['cursor','hand']
        some=[(t,c) for t in T for c in t['choices'] if c[0] not in shared or t['id'] in ALL]; done=0
        for t,(key,values,usual) in some[n-1::of]:
            bad=[]
            for v in values:
                if v==usual: continue
                await use(t['id'],{key:v}); r=await at('/',.25); done+=1
                if not isinstance(r,dict) or not r['main']: bad.append((v,r))
                if key=='font' and isinstance(r,dict) and (v=='site')==r['font'].startswith('Bazaar'): bad.append((v,r['font']))
                x=await wrong()
                if x: bad.append((v,x[:2]))
            ok(f"{t['id']}: {key}",not bad,bad)
        print(done,'choices tried')
    await b.stop()
browser.run(main)
