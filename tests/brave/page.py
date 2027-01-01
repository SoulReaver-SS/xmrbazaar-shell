"""The coin menu, the buttons on profiles, notes, hiding, themes and the switches, on the site's own pages."""
import asyncio,json,os,browser,site_copy
S=site_copy.S; ok=bad=0
HALF=os.environ.get('HALF') # 1 or 2 runs only that half, so both can run at the same time on two ports
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got ',str(got)[:300],'| want',str(want)[:200])
async def main():
    b=browser.B(); await b.start(size=(1500,950)); w=await b.worker(); await asyncio.sleep(.5)
    put=lambda v: w.js('Shell.save(%s)'%json.dumps(v)); get=lambda: w.js('chrome.storage.local.get(null)')
    S['account']={'items':[('Order 12 was funded','https://xmrbazaar.com/order/12/')],'messages':True}
    p=await b.tab('https://xmrbazaar.com/login-now/',.4)
    # the coin menu: closed shadow roots can only be driven by mouse and seen in pictures, or through the accessibility tree
    async def ax():
        r=await p.cmd('Accessibility.getFullAXTree'); out=[]
        for n in r['nodes']:
            v=(n.get('name') or {}).get('value','')
            if n.get('role',{}).get('value') in('button','heading','dialog','status','link','StaticText','Iframe') and v: out.append((n['role']['value'],v,n.get('backendDOMNodeId')))
        return out
    async def press(name,role='button',last=False): # last: of several with that name, the one in an open question
        for _ in range(12):
            if any(r==role and v.startswith(name) for r,v,i in await ax()): break
            await asyncio.sleep(.25)
        a=await ax()
        for r,v,i in a[::-1] if last else a:
            if r==role and v.startswith(name):
                q=(await p.cmd('DOM.getBoxModel',backendNodeId=i)).get('model')
                if not q: continue
                c=q['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(.8); return True
        return False
    names=lambda a,role='button': [v for r,v,i in a if r==role]
    await p.cmd('Accessibility.enable'); await p.cmd('DOM.enable')
    await p.go('https://xmrbazaar.com/user/SoulReaver/',1.6); await p.shot('u1.png')
    btn=await p.js('(()=>{const r=document.getElementById("bazaar-shell-button").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()')
    async def person():
        await p.click(*btn); await asyncio.sleep(.4); await p.shot('u2.png'); a=names(await ax()); t('menu',[x for x in a if x.startswith(('Settings','Themes','Clear','Check','Trollbox'))].__len__()>=4); print('menu',[x[:40] for x in a if x.startswith(('Settings','Themes','Clear','Check','Trollbox','Follow'))])
        await p.key('Escape'); await asyncio.sleep(.2)
        row=[x for x in names(await ax()) if x in('Follow','Hide','Message') or 'note' in x.lower()]; print('profile buttons',row)
        t('follow press',await press('Follow')); await asyncio.sleep(.3); t('asks what to follow',await press('Follow',last=True)); await asyncio.sleep(.3); t('followed',(await get()).get('followed'),'SoulReaver'); a=await ax(); t('toast',any('Following SoulReaver' in v for r,v,i in a)); t('button says following',any(v.startswith('Following') for v in names(a)))
        t('hide press',await press('Hide')); a=await ax(); t('asks first',any(v.startswith('Hide SoulReaver?') for r,v,i in a)); await p.shot('u3.png'); t('not yet hidden',(await get()).get('hidden','') or '','')
        d=[(r,v,i) for r,v,i in a if r=='button' and v=='Hide']; i=d[-1][2]; c=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(1.2)
        g=await get(); t('hidden, no longer followed',(g.get('hidden'),g.get('followed')),('SoulReaver','')); await p.shot('u4.png'); a=await ax(); t('bar on top',any("You're hiding" in v or 'hiding' in v.lower() for r,v,i in a)); t('change',await press('Change')); await asyncio.sleep(.4); t('still hidden until you decide',(await get()).get('hidden'),'SoulReaver'); await press('Stop hiding'); await asyncio.sleep(.4); t('visible again',(await get()).get('hidden'),'')
        # note in its own frame
        t('note press',await press('Your private note') or await press('Nothing yet') or await press('Add')); await asyncio.sleep(.9); await p.shot('u5.png')
        fr=[x for x in await b.targets() if 'note.html' in x['url']]; print('note frame',[(x['type'],x['url'][-20:]) for x in fr])
        n=await b.attach(fr[0]) if fr and fr[0]['type']=='iframe' else None
        for _ in range(20):
            if not n or await n.js("document.activeElement?.id==='text'"): break
            await asyncio.sleep(.2)
        await p.type('Pays fast, <b>good</b> buyer'); await p.key('Tab','Tab')
        if n:
            await n.js("document.querySelector('input[value=good]').click();document.querySelector('.main').click()"); await asyncio.sleep(.7)
        g=await get(); note=json.loads(g.get('notes','{}')).get('soulreaver',{}); t('note saved',(note.get('text'),note.get('kind')),('Pays fast, <b>good</b> buyer','good')); await p.shot('u6.png')
        t('frame gone',[x['url'] for x in await b.targets() if 'note.html' in x['url']],[])
        t('site cannot see the note or the lists',await p.js('JSON.stringify([typeof chrome!=="undefined"&&chrome.storage?1:0,Object.keys(window).filter(k=>/Shell/.test(k)).sort(),typeof Shell])'),'[0,["__bazaarShellQuiet","__bazaarShellReconnect"],"undefined"]')
    async def rest():
        # a hidden person and links in the forum
        await p.go('https://xmrbazaar.com/forum/topic/29/',1.5); n0=await p.js("[...document.querySelectorAll('.forum-post[id^=post_]')].filter(e=>e.offsetHeight).length"); m=await p.js("document.querySelectorAll('.forum-post-message-content a[href*=\"/user/\"]').length"); print('posts',n0,'mention links',m); t('mentions',m>=30)
        who=await p.js("document.querySelector('.forum-post-username a').textContent.trim()"); await put({'hidden':who}); await asyncio.sleep(.6); n1=await p.js("[...document.querySelectorAll('.forum-post[id^=post_]')].filter(e=>e.offsetHeight).length"); t('hidden live, without reload',n1<n0); await put({'hidden':None}); await asyncio.sleep(.6); t('back live',await p.js("[...document.querySelectorAll('.forum-post[id^=post_]')].filter(e=>e.offsetHeight).length"),n0)
        # right click entry sends a message to the page
        tid=await w.js("chrome.tabs.query({url:'https://xmrbazaar.com/forum/topic/29/'}).then(t=>t[0].id)"); await w.js("chrome.tabs.sendMessage(%d,{person:'SoulReaver'})"%tid); await asyncio.sleep(.4); await p.shot('f1.png'); a=await ax(); t('person menu',[v.split(' ')[0] for v in names(a)][-3:],['Follow','Private','Hide']); print([v[:60] for v in names(a)][-3:]); await p.key('Escape')
        # theme change reloads, and switches the site's own stylesheet
        S['log'].clear(); await put({'theme':'snow'}) ; await asyncio.sleep(2); light=await p.js("[document.documentElement.className,getComputedStyle(document.documentElement).backgroundColor,document.cookie]"); print('light theme',light); await p.shot('f2.png'); t('light stylesheet',light[0].startswith('light-mode')); print('loads',[x[0] for x in S['log']])
        await put({'theme':None}); await asyncio.sleep(1.6); t('dark again',(await p.js("document.documentElement.className")).startswith('dark-mode'))
        # typed text is safe
        S['pages']['/write/']=open(site_copy.W+'/home.html',encoding='utf8').read().replace('<div class="main"','<div class="main"><textarea id="w" style="width:300px;height:80px"></textarea></div><div class="main"',1)
        await p.go('https://xmrbazaar.com/write/',1.2); await p.js("document.getElementById('w').focus()"); await p.type('half a thought'); S['log'].clear(); await put({'hide_banner':True}); await asyncio.sleep(.7); t('no reload while typing',[x[0] for x in S['log'] if x[0]=='/write/'],[]); a=await ax(); t('says so',any('Reload this page' in v for r,v,i in a))
        await p.go('https://xmrbazaar.com/',1.2); await put({'hide_featured':True}); await asyncio.sleep(1.2); await p.shot('h1.png'); print('banner',await p.js("[...document.querySelectorAll('[class*=banner]')].filter(e=>e.offsetHeight).length")); await put({'hide_banner':None,'hide_featured':None}); await asyncio.sleep(1)
        # clear all
        S['pages']['/notifications/']='<html><body><div class="main">none</div></body></html>'; await p.go('https://xmrbazaar.com/user/SoulReaver/',1); await p.click(*btn); await asyncio.sleep(.3); S['posts'].clear(); S['log'].clear(); await press('Clear notifications'); await asyncio.sleep(.8); print('button at',await p.js("(()=>{const r=document.getElementById('bazaar-shell-button').getBoundingClientRect();return [r.right,document.documentElement.clientWidth]})()"),'clear',S['posts'],[x[0] for x in S['log']]); a=await ax(); print([v for r,v,i in a if 'lear' in v][:5])
    if HALF!='2': await person()
    if HALF!='1': await rest()
    print(ok,'ok',bad,'bad','errs',b.errs[:6],'logs',b.logs[:6]); await b.stop()
browser.run(main)
