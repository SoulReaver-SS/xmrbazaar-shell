"""Every theme on every kind of page, and every option of it, without an error and with the look it should have.

  python themes.py schemes 1/2   the color schemes, here the first half of them
  python themes.py scenes 1/2    the themes with a scene, on a PC and on a phone
  python themes.py paper 1/6     the paper cat is in view and nothing is in front of it: each kind of page in six sizes, by night and by day
  python themes.py options 1/3   each choice of each theme that only this theme has, and the ones they all have on five of them

What goes wrong on a page ends up in the extension's log, with its cause, so that is where this looks."""
import asyncio,json,re,sys,browser,site_copy,made_up as M
SITE='https://xmrbazaar.com'; S=site_copy.S; KINDS={'home':'/','search':'/search/','listing':'/listing/TEST/','profile':'/user/SoulReaver/','forum':'/forum/','section':'/forum/discussion/','topic':'/forum/topic/29/','messages':'/messenger/','order':'/order/AbCd/','settings of the site':'/settings/'}
ALL='amber site-dark site-light paper matrix'.split() # where the options that every theme has get tried
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:500],flush=True)
LOOK="""(()=>{const s=(e)=>e&&getComputedStyle(e),r=document.documentElement,m=document.querySelector('.main');
return {mode:(r.className.match(/(dark|light)-mode/)||[])[1],wide:r.scrollWidth-innerWidth,font:s(document.querySelector('h2,p,a')||document.body).fontFamily.split(',')[0].replace(/"/g,''),scene:document.querySelectorAll('.bz').length,bg:s(document.body).backgroundColor,ink:s(document.body).color,main:!!m&&m.getClientRects().length>0,button:!!document.getElementById('bazaar-shell-button')}})()"""
# where the paper cat is, and what of the page or the other cats lies over it
PAPER="""(()=>{const own=document.querySelector('.bz-paper');if(!own)return {none:true};const b=own.getBoundingClientRect(),hit=[],bar=document.querySelector('.header'),top=bar&&getComputedStyle(bar).position==='fixed'?bar.getBoundingClientRect().bottom:0;
const over=(r,by=1)=>r.width>1&&r.height>1&&r.left<b.right-by&&r.right>b.left+by&&r.top<b.bottom-by&&r.bottom>b.top+by;
for(const e of document.querySelectorAll('body *')){const c=getComputedStyle(e),name=e.tagName+'.'+String(e.className).slice(0,30);if(e===own||e.matches('script,style,body,.main')||c.visibility==='hidden'||c.display==='none'||+c.opacity===0)continue;
if(e.matches('canvas.bz')){if(!e.matches('.bz-says')&&e.offsetWidth<innerWidth*.9&&over(e.getBoundingClientRect(),3)&&own.compareDocumentPosition(e)&4)hit.push('a canvas of ours');continue}
if(over(e.getBoundingClientRect())&&(e.matches('img,svg,video,input,textarea,button')||c.backgroundImage!=='none'||!/transparent|, 0\\)/.test(c.backgroundColor)))hit.push(name);
for(const t of e.childNodes)if(t.nodeType===3&&t.data.trim()){const g=document.createRange();g.selectNodeContents(t);if([...g.getClientRects()].some((r)=>over(r)))hit.push(name+': '+t.data.trim().slice(0,20))}}
return {at:[b.left,b.top,b.right,b.bottom].map(Math.round),seen:b.top>=top-1&&b.bottom<=innerHeight+1&&b.left>=-1&&b.right<=innerWidth+1,hit:hit.slice(0,4)}})()"""
# its speech bubble: whether something is drawn in it
SAYS="""(()=>{const c=document.querySelector('.bz-says');return !!c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>200)})()"""
OPEN="""(()=>{const t=document.createElement('div'),phone=innerWidth<800;t.className='trollbox trollbox-show';t.dataset.made=1;t.style.cssText='position:fixed;display:block;z-index:90;background:#222;color:#ccc;bottom:0;right:0;width:'+(phone?'100%':'330px')+';height:'+Math.min(440,innerHeight*.5)+'px';t.textContent='Is the honey back in stock?';document.body.append(t);window.dispatchEvent(new Event('resize'));return 0})()"""
MORE="""(()=>{const all=document.querySelectorAll('.listings-product,.forum-post,.forum-topic');for(const e of [...all].slice(0,12))e.parentNode.append(e.cloneNode(true));const late=document.createElement('div');late.style.cssText='padding:16px;background:#345;color:#fff';late.textContent='A notice that came late.';document.querySelector('.main').prepend(late);return 0})()"""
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
    if what=='paper':
        t=('cats','cats-day')[n%2]; done=0 # each part has one of the two and some of the pages. No theme draws anything on orders and the site's settings, see calm in season.js
        for path,kind in [(v,k) for k,v in KINDS.items() if k not in ('messages','order','settings of the site')][(n-1)//2::of//2]:
            bad=[]
            for w_,h_ in ((360,640),(411,860),(820,1180),(1280,720),(1920,1000),(2560,1300)):
                follows=w_>=800; await p.cmd('Emulation.setDeviceMetricsOverride',width=w_,height=h_,deviceScaleFactor=1,mobile=False)
                for roam in ('stays','follows'):
                    await use(t,{'roam':roam}); await at(path,.5); states=[('when it opens',None)]
                    if roam=='stays': states+=[('with the trollbox open',OPEN),('with the trollbox closed',"document.querySelector('[data-made]').remove()"),('after more came',MORE)]
                    elif follows: states+=[('scrolled',700),('at the end',99999)]
                    else: continue
                    if kind=='home' and w_==1280 and roam=='stays': # it says its line while the mouse is on the hole
                        r=None
                        for _ in range(12):
                            r=await p.js("(()=>{const b=document.querySelector('.bz-paper')?.getBoundingClientRect();return b&&[b.left+b.width*.23,b.top+b.height*.63]})()")
                            if isinstance(r,list):
                                await p.cmd('Input.dispatchMouseEvent',type='mouseMoved',x=r[0]+2*(_%2),y=r[1])
                                if await p.js(SAYS) is True: break
                            await asyncio.sleep(.25)
                        else: bad.append(('it says nothing',r))
                        await p.cmd('Input.dispatchMouseEvent',type='mouseMoved',x=5,y=h_-5)
                    for state,do in states:
                        if isinstance(do,str): await p.js(do)
                        elif do: await p.cmd('Input.dispatchMouseEvent',type='mouseWheel',x=w_//2,y=h_//2,deltaX=0,deltaY=do)
                        if do: await asyncio.sleep(1)
                        for _ in range(8): # a busy computer takes its time
                            r=await p.js(PAPER)
                            if isinstance(r,dict) and r.get('seen') and not r['hit']: break
                            await asyncio.sleep(.25)
                        else: bad.append((f'{w_}x{h_}',roam,state,r))
                        done+=1
            ok(f'{t}: the paper cat on {kind}',not bad,bad)
        bad=await wrong(); ok('no errors meanwhile',not bad,bad); print(done,'views looked at')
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
