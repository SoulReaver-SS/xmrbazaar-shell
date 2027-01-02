"""Hiding someone everywhere or only in some places. Without an argument all of it, or only: places, reach, dialog, settings."""
import asyncio,json,sys,browser,site_copy
from site_copy import S
bad=[]
def t(n,got,want=True):
    ok=got==want; print(' ok ' if ok else 'FAIL',n,'' if ok else (got,want)); ok or bad.append(n)
async def main():
    b=browser.B(); await b.start(size=(412,860)); w=await b.worker(); await asyncio.sleep(1.2); S['account']={'items':[],'messages':False}
    async def get(): await asyncio.sleep(.7); return await w.js("chrome.storage.local.get(null)")
    async def seen(*names):
        for _ in range(16):
            a=[v for r,v,i in await ax()]
            if all(any(v.startswith(x) for v in a) for x in names): break
            await asyncio.sleep(.25)
        return a
    put=lambda v: w.js("Shell.save(%s)"%json.dumps(v))
    p=await b.tab('https://xmrbazaar.com/search/',2); await p.cmd('Page.bringToFront')
    async def ax(): return [(n['role']['value'],(n.get('name') or {}).get('value',''),n.get('backendDOMNodeId')) for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes'] if n.get('role') and not n.get('ignored')]
    async def press(name):
        for _ in range(16):
            if any(r=='button' and v.startswith(name) for r,v,i in await ax()): break
            await asyncio.sleep(.25)
        for r,v,i in await ax():
            if r=='button' and v.startswith(name):
                await p.cmd('DOM.scrollIntoViewIfNeeded',backendNodeId=i); c=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(.5); return True
        return False
    PLACES=['trollbox','forum','comments','listings','messages']; stored=lambda g:[sorted((g.get(k) or '').split()) for k in ['hidden']+[x+'_shown' for x in PLACES]]
    want=lambda part: len(sys.argv)<2 or part in sys.argv[1:]
    only=lambda name,*places: {'hidden':name if places else '',**{x+'_shown':'' if x in places or not places else name for x in PLACES}}
    NONE={k:None for k in ['hidden','followed']+[x+'_shown' for x in PLACES]}
    author=lambda sel: p.js("document.querySelector('%s a[href*=\"/user/\"]').pathname.split('/')[2]"%sel)
    count=lambda card,sel,name: "[...document.querySelectorAll('%s')].filter(e=>e.querySelector('%s a[href*=\"/user/%s/\" i]')&&getComputedStyle(e).display!=='none').length"%(card,sel,name)
    if want('places'):
        # what is stored by versions before there were places means the same as ever
        for name,old,places in (('everything',{'hidden':'Alice\nbob'},PLACES),('listings kept',{'hidden':'Alice\nbob','listings_shown':'ALICE'},[x for x in PLACES if x!='listings']),('an empty list',{'hidden':'alice','listings_shown':''},PLACES)):
            await put({**NONE,**old}); t('older list: '+name,await w.js("Shell.load().then(s=>s.placesHidden('alice'))"),places)
        t('and says so',await w.js("[Shell.hidingTail(%s),Shell.hidingTail(%s)]"%(json.dumps(PLACES),json.dumps([x for x in PLACES if x!='listings']))),['',', except their listings'])
        # each box hides its own place and no other
        for path,place,card,sel in (('search/','listings','.listings-product','.listings-product-user'),('forum/topic/29/','forum','.forum-post[id^=post_]','.forum-post-username'),('forum/discussion/','forum','.forum-topic','.forum-topic-publisher'),('listing/TEST/','comments','.comment','.comment-header'),('user/SoulReaver/','comments','.review','.review-header')):
            await put(NONE); await p.go('https://xmrbazaar.com/'+path,1.2); who=await author(sel); n=count(card,sel,who); there=await p.js(n)
            await put(only(who,place)); await asyncio.sleep(.35); gone=await p.js(n); await put(only(who.upper(),*[x for x in PLACES if x!=place])); await asyncio.sleep(.35); t('%s on %s'%(place,path),(there>0,gone,await p.js(n)==there),(True,0,True))
            await put({**NONE,'hidden':who}); await asyncio.sleep(.35); t('  and with everything',await p.js(n),0)
        await put(NONE); await p.go('https://xmrbazaar.com/',2); n=count('.trollbox-message','.trollbox-message-username','spammer'); chat="document.querySelector('.main').insertAdjacentHTML('beforeend','<button class=\"msg-convo\" title=\"View spammer\">x</button>')"; m="document.querySelector('.msg-convo').offsetHeight>0"
        await p.js("trollbox_action_init();trollbox_display_message({id:901,sender:'x',username:'spammer',content:'hello',date:1700000000});"+chat); there=await p.js(n)
        for place,want_ in (('trollbox',(0,True)),('messages',(1,False)),('forum',(1,True))): await put(only('spammer',place)); await asyncio.sleep(.35); t('only '+place+', seen on the homepage',(await p.js(n),await p.js(m)),want_)
        # nothing goes missing from an order, whoever it is with
        put_card="document.body.insertAdjacentHTML('beforeend','<div class=\"comment\" id=\"note\"><div class=\"comment-header\"><a href=\"/user/spammer/\">x</a></div>address</div>')"; note="getComputedStyle(document.querySelector('#note')).display!=='none'"
        await put({**NONE,'hidden':'spammer'}); await p.js(put_card); await asyncio.sleep(.35); t('a comment elsewhere is hidden',await p.js(note),False)
        await p.js("history.replaceState(0,'','/order/AbCd/')"); await put({**NONE,'hidden':'spammer\nalice'}); await asyncio.sleep(.35); t('not on an order',await p.js(note))
        t('the trollbox still is',await p.js(n),0)
        # following
        await put(only('x_1',*PLACES)); await w.js("Shell.setFollowed('x_1',true)"); t('following ends hiding everything',stored(await get()),[[]]*6)
        await put(only('x_1','trollbox','forum','listings')); await w.js("Shell.setFollowed('X_1',true)"); t('following brings back what they post',await w.js("Shell.load().then(s=>[s.placesHidden('x_1'),s.followed])"),[['trollbox'],['X_1']])
        await w.js("Shell.setHidden('x_1',['trollbox','messages'])"); t('and both can go together',await w.js("Shell.load().then(s=>[s.placesHidden('x_1'),s.followed])"),[['trollbox','messages'],['X_1']])
        await w.js("Shell.setHidden('x_1',['forum','listings'])"); t('hiding all they post ends following',await w.js("Shell.load().then(s=>[s.placesHidden('x_1'),s.followed])"),[['forum','listings'],[]])
    if want('reach'):
        # the names are nowhere in the page, and what the site's code can find are marks without a name
        READ="document.adoptedStyleSheets.flatMap(s=>[...s.cssRules].map(r=>r.cssText)).concat([...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText)}catch{return []}}),document.documentElement.outerHTML,JSON.stringify(localStorage),JSON.stringify(sessionStorage),Object.getOwnPropertyNames(window).filter(k=>/bazaar/i.test(k)).map(k=>String(window[k]))).join(' ').toLowerCase().includes('secretname')"
        MARKS="document.querySelectorAll('[data-bazaar-shell-off]').length"
        await put({**NONE,'hidden':'SecretName'}); await p.go('https://xmrbazaar.com/forum/topic/29/',1.2); t('a name you hide is nowhere on the page',(await p.js(READ),await p.js(MARKS)),(False,0))
        add=lambda n: "document.querySelector('.main').insertAdjacentHTML('beforeend','<div class=\"forum-post\" id=\"new\"><div class=\"forum-post-username\"><a href=\"/user/%s/\">x</a></div>text</div>')"%n; there="getComputedStyle(document.getElementById('new')).display!=='none'"
        await p.js("window.seen=[];(function f(){const e=document.getElementById('new');if(e)seen.push(getComputedStyle(e).display);requestAnimationFrame(f)})();"+add('secretname')); await asyncio.sleep(.3); t('someone who comes later is hidden, in every frame',await p.js("[...new Set(seen)].join()"),'none')
        await p.js("document.querySelector('#new a').setAttribute('href','/user/Else/')"); await asyncio.sleep(.1); t('and shows when it turns into someone else',await p.js(there)); await p.js("document.getElementById('new').remove()")
        await put(NONE); await asyncio.sleep(.35); t('nobody hidden, nothing marked',await p.js(MARKS),0)
    if want('dialog'):
        ALL=['Everything','Trollbox','Forum topics and posts','Comments and reviews','Their listings','Private messages']
        async def boxes(): return {v.split('Their chat')[0].strip():c for r,v,i,c in [(n['role']['value'],(n.get('name') or {}).get('value',''),0,next((q['value']['value'] for q in n.get('properties',[]) if q['name']=='checked'),None)) for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes'] if n.get('role') and not n.get('ignored')] if r=='checkbox' and v}
        async def tick(name):
            for r,v,i in await ax():
                if r=='checkbox' and v.startswith(name): await p.cmd('DOM.scrollIntoViewIfNeeded',backendNodeId=i); c=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2); await asyncio.sleep(.15); return
        await put(NONE); await p.go('https://xmrbazaar.com/user/SoulReaver/',1.4); t('Hide',await press('Hide')); await seen('Everything'); t('all ticked',await boxes(),dict.fromkeys(ALL,'true')); await p.shot('k1.png')
        await tick('Their listings'); t('one off, everything off',{k for k,v in (await boxes()).items() if v!='true'},{'Everything','Their listings'}); await tick('Everything'); t('everything ticks all',set((await boxes()).values()),{'true'}); await tick('Everything'); t('and clears all',set((await boxes()).values()),{'false'})
        await tick('Trollbox'); await p.shot('k2.png'); await p.key('Escape'); await asyncio.sleep(.2); t('Escape changes nothing',stored(await get()),[[]]*6)
        await press('Hide'); await seen('Everything'); await tick('Their listings'); last=[i for r,v,i in await ax() if r=='button' and v=='Hide'][-1]; c=(await p.cmd('DOM.getBoxModel',backendNodeId=last))['model']['content']; await p.click((c[0]+c[2])/2,(c[1]+c[5])/2)
        t('stored like before',stored(await get()),[['SoulReaver'],[],[],[],['SoulReaver'],[]]); a=' '.join(await seen("You're hiding SoulReaver")); t('bar says so',"You're hiding SoulReaver, except their listings" in a); await p.js('scrollTo(0,0)'); await p.shot('k3.png')
        t('Change',await press('Change')); await seen('Everything'); t('starts with what is hidden',{k for k,v in (await boxes()).items() if v!='true'},{'Everything','Their listings'}); await tick('Everything'); await tick('Everything'); await tick('Trollbox'); await press('Save'); t('only the trollbox',await w.js("Shell.load().then(s=>s.placesHidden('soulreaver'))"),['trollbox']); a=' '.join(await seen("You're hiding SoulReaver only")); t('bar follows',"You're hiding SoulReaver only here: the trollbox" in a)
        tid=await w.js("chrome.tabs.query({url:'https://xmrbazaar.com/user/SoulReaver/'}).then(t=>t[0].id)"); await w.js("chrome.tabs.sendMessage(%d,{person:'SoulReaver'})"%tid); a=await seen('Change what is hidden','Stop hiding'); t('menu for hidden',[any(v.startswith(x) for v in a) for x in ('Change what is hidden','Stop hiding')],[True,True]); await press('Stop hiding'); t('all gone',stored(await get()),[[]]*6)
    if want('settings'):
        ext=await w.js("chrome.runtime.getURL('settings.html')"); await put({**NONE,'hidden':'alice\nbob','listings_shown':'bob'}); q=await b.tab(ext+'#hidden',1.2); where="Object.fromEntries([...document.querySelectorAll('#main h2')].map(h=>[h.textContent,[...h.nextElementSibling.querySelectorAll('.name')].map(x=>x.textContent)]))"; t('grouped by what is hidden',await q.js(where),{'Everything · 1':['alice'],'Everything except their listings · 1':['bob']})
        await q.js("[...document.querySelectorAll('.name')].find(x=>x.textContent==='bob').click()"); await asyncio.sleep(.3); ticks="[...document.querySelectorAll('dialog input')].map(x=>x.checked)"; t('boxes',await q.js(ticks),[False,True,True,True,False,True]); await q.shot('k4.png')
        await q.js("document.querySelectorAll('dialog input')[0].click()"); t('all',await q.js(ticks),[True]*6); await q.js("document.querySelectorAll('dialog input')[0].click()"); t('nothing ticked, nothing to save',await q.js("document.querySelector('dialog .main').disabled")); await q.js("document.querySelectorAll('dialog input')[1].click()"); await q.js("document.querySelector('dialog .main').click()"); await asyncio.sleep(.5); t('changed',await q.js(where),{'Everything · 1':['alice'],'Only the trollbox · 1':['bob']})
        await q.js("(()=>{const i=document.querySelector('form.add input');i.value='@carol';i.form.requestSubmit()})()"); await asyncio.sleep(.3); t('someone new, all ticked',await q.js(ticks),[True]*6); await q.js("document.querySelector('dialog .main').click()"); await asyncio.sleep(.5); t('added',await q.js(where),{'Everything · 2':['alice','carol'],'Only the trollbox · 1':['bob']}); await q.shot('k5.png')
        await q.js("document.querySelector('.names .x').click()"); await asyncio.sleep(.5); g=await get(); t('show again',stored(g),[['bob','carol'],[],['bob'],['bob'],['bob'],['bob']])
        bk=await w.js("Shell.load().then(s=>JSON.stringify(Shell.backup(s)))"); t('backup and back',await w.js("(()=>{const r=Shell.readBackup(%s);return [r.hidden,r.trollbox_shown,r.messages_shown]})()"%json.dumps(bk)),[g['hidden'],'','bob'])
        t('a backup from before',await w.js("(()=>{const o=JSON.parse(%s);for(const k of Object.keys(o.settings))if(/_shown$/.test(k))delete o.settings[k];o.settings.listings_shown='bob';const r=Shell.readBackup(JSON.stringify(o));return [r.hidden,r.forum_shown,r.listings_shown]})()"%json.dumps(bk)),[g['hidden'],None,'bob'])
        t('a damaged one',await w.js("(()=>{const o=JSON.parse(%s);o.settings.forum_shown='a b<';try{Shell.readBackup(JSON.stringify(o));return 'took it'}catch(e){return 'refused'}})()"%json.dumps(bk)),'refused')
    print('errs',[e for e in b.errs if 'ServiceWorker' not in e][:4]); print(len(bad),'bad',bad); await b.stop()
browser.run(main)
