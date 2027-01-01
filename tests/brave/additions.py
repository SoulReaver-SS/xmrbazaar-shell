"""What came with the release after 0.1.108, on made up pages (made_up.py). Nothing here reaches the real site.

  python additions.py small    Follow asks what to follow, the trollbox stays see-through, one line under the header, colors of the icons, the black flag
"""
import asyncio,sys,json,browser,site_copy,made_up as M
S=site_copy.S; SITE='https://xmrbazaar.com'
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:600],flush=True); ok.bad+=not good
ok.bad=0
async def main():
    what=sys.argv[1]; b=browser.B(); await b.start(size=(1300,900)); w=await b.worker(); await asyncio.sleep(.6)
    save=lambda o: w.js('Shell.save(%s)'%json.dumps(o)); load=lambda e: w.js('Shell.load().then(s=>%s)'%e)
    await save({'theme':'site-dark','check_every':0}); S['account']=None
    p=await b.tab('about:blank',.1); await p.cmd('Page.bringToFront')
    # What is in a closed part of the page can only be seen and pressed like this.
    async def tree(): return [(n['role']['value'],(n.get('name') or {}).get('value',''),n.get('backendDOMNodeId'),next((q['value'].get('value') for q in n.get('properties',[]) if q['name']=='checked'),None)) for n in (await p.cmd('Accessibility.getFullAXTree'))['nodes'] if n.get('role') and not n.get('ignored')]
    async def press(name,role='button'):
        for _ in range(12):
            for r,v,i,c in await tree():
                if r==role and v.startswith(name):
                    await p.cmd('DOM.scrollIntoViewIfNeeded',backendNodeId=i); q=(await p.cmd('DOM.getBoxModel',backendNodeId=i))['model']['content']; await p.click((q[0]+q[2])/2,(q[1]+q[5])/2); await asyncio.sleep(.4); return True
            await asyncio.sleep(.2)
        return False
    async def words(): return [v for r,v,i,c in await tree() if v]
    async def ticked(): return {v.split('When')[0].strip():c for r,v,i,c in await tree() if r=='checkbox'}
    css=lambda q,name,part='null': p.js(f"getComputedStyle(document.querySelector({json.dumps(q)}),{part})[{json.dumps(name)}]")
    CARDS=[M.card('AAAA','Laptop','Alice'),M.card('BBBB','Radio','Bob',photo=False),M.card('CCCC','Honey','Carol','verified_seller')]
    if what=='small':
        S['pages']['/user/Alice/']=M.profile('Alice'); await p.go(SITE+'/user/Alice/',1.2)
        ok('Follow on a profile asks',await press('Follow') and 'Follow Alice?' in await words(),await words()); r=await ticked(); ok('everything is ticked at first',len(r)==3 and set(r.values())=={'true'},r); await p.shot('add_follow.png')
        ok('nobody is followed before you say so',await load('s.followed')==[]); await press('Forum posts','checkbox'); await press('Follow'); await asyncio.sleep(.3)
        r=await load("[s.followed,s.followsFor('Alice')]"); ok('only what is ticked',r in ([['Alice'],['listings']],),r)
        ok('Following opens it again',await press('Following') and 'Following Alice' in await words(),await words()); r=await ticked(); ok('the way it is',r.get('New listings')=='true' and r.get('Forum posts')=='false',r)
        await press('Unfollow'); await asyncio.sleep(.3); ok('and Unfollow ends it',await load('s.followed')==[])
        # the trollbox, also while the mouse is on it and while you write in it
        S['pages']['/']=M.home(*CARDS,troll=M.TROLL); await save({'trollbox_clear':60}); await p.go(SITE,1.2); q=await p.js("(()=>{const r=document.querySelector('.trollbox-messages').getBoundingClientRect();return [r.left+50,r.top+50]})()")
        alpha=lambda s: css(s,'backgroundColor'); before=[await alpha('.trollbox'),await alpha('.trollbox-header')]; ok('see-through','0.4)' in before[0] and '0.4)' in before[1],before)
        await p.click(*q); await asyncio.sleep(.3); r=[await alpha('.trollbox'),await alpha('.trollbox-header')]; ok('while you press it',r==before,r); await p.js("document.querySelector('#trollbox_content').focus()"); await asyncio.sleep(.3); r=[await alpha('.trollbox'),await alpha('.trollbox-header')]; ok('while you write in it',r==before,r)
        await p.js('window.__x=1;document.querySelector("#bazaar-shell-full").click()'); await asyncio.sleep(.4); r=await alpha('.trollbox'); ok('solid over the whole screen','0.4)' not in r,r); await save({'trollbox_clear':None})
        # the same place on every page, closed and open. The site lifts it on lists of listings, for the bar at the bottom.
        S['pages'].update({'/search/':M.search(*CARDS,troll=M.TROLL),'/listing/AAAA/':M.listing(troll=M.TROLL)}); r={}
        for place in ('left','middle',None):
            await save({'trollbox_place':place})
            for path in ('/','/search/','/listing/AAAA/'):
                await p.go(SITE+path,1)
                for how in ('show','hide'):
                    await p.js("(()=>{const b=document.querySelector('.trollbox');b.className='trollbox trollbox-%s'})()"%how); await asyncio.sleep(.1)
                    r[(place or 'right',path,how)]=await p.js("(()=>{const b=document.querySelector('.trollbox').getBoundingClientRect();const hit=[...document.querySelectorAll('.pagination select,.pagination button,.pagination label')].filter(e=>{const q=e.getBoundingClientRect();return q.right>b.left&&q.left<b.right&&q.bottom>b.top&&q.top<b.bottom}).length;return [Math.round(b.left),Math.round(innerHeight-b.bottom),hit]})()")
                if path=='/search/' : await p.shot(f'add_place_{place}.png')
        ok('left and middle: the same place on every page',all(r[(w,path,how)][:2]==r[(w,'/',how)][:2] for w in ('left','middle') for path in ('/search/','/listing/AAAA/') for how in ('show','hide')),r)
        ok('closed, it covers nothing in the bar',all(r[(w,'/search/','hide')][2]==0 for w in ('left','middle','right')),r); ok("on the right the site's lift stays",r[('right','/search/','hide')][1]==42 and r[('right','/','hide')][1]==0,r)
        S['pages']['/']=M.home(*CARDS)
        # one line under the header
        line=lambda: css('.search-page-searchbar','borderTopColor'); none='rgba(0, 0, 0, 0)'
        r=[]
        for o in ({},{'hide_stats':True},{'hide_banner':True},{'hide_stats':True,'hide_banner':True}): await save({'hide_stats':None,'hide_banner':None,**o}); await p.go(SITE,.9); r.append(await line()==none)
        ok('homepage: only with the strip and the banner hidden',r==[False,False,False,True],r); await p.shot('add_line.png'); await save({'hide_stats':None,'hide_banner':None})
        S['pages']['/search/']=M.search(*CARDS); await p.go(SITE+'/search/',1); r=await line(); ok('search: always',r==none,r); r=await css('.header','borderBottomColor'); ok("the header's own line stays",r!=none,r)
        await p.go(SITE,1); r=await p.js("[document.querySelector('.listings-gallery-title a').href,getComputedStyle(document.querySelector('.listings-gallery-title a'),'::after').content]"); ok('headings open their list and have no arrow',r[0].endswith('/search/new/') and r[1]=='none',r)
        # the two icons in the header, and the flag
        seen=lambda: p.js("['.bazaar-shell-forum-icon svg','#bazaar-shell-button svg'].map(q=>getComputedStyle(document.querySelector(q)).color)"); r={}
        for theme in ('site-dark','christmas','matrix','amber','site-light'): await save({'theme':theme}); await p.go(SITE,1.2); r[theme]=await seen()
        ok("the icons have the colors of the site's",all(set(v)=={'rgb(4, 9, 26)' if k=='site-light' else 'rgb(251, 246, 229)'} for k,v in r.items()),r)
        await save({'theme':'amber','theme_changes':json.dumps({'amber':{'bar':'accent'}})}); await p.go(SITE,1.2); r=await seen(); ok('but not on a bar in the accent color',len(set(r))==1 and r[0]!='rgb(251, 246, 229)',r); await save({'theme_changes':None,'report_cards':True}); r={}
        flag=lambda: p.js("(()=>{const f=document.querySelector('.bazaar-shell-flag');return [getComputedStyle(f).color,getComputedStyle(f.firstChild).filter!=='none']})()")
        for theme in ('site-dark','amber','site-light'): await save({'theme':theme}); await p.go(SITE,1.2); r[theme]=await flag(); await p.shot(f'add_flag_{theme}.png',clip={'x':0,'y':200,'width':520,'height':330,'scale':2})
        ok('the flag is black in every theme, with an edge on dark cards',r=={'site-dark':['rgb(0, 0, 0)',True],'amber':['rgb(0, 0, 0)',True],'site-light':['rgb(0, 0, 0)',False]},r)
        await save({'theme':'amber','report_black':False}); await p.go(SITE,1.2); r=await flag(); ok('off: without the edge',not r[1],r)
    print(*b.errs,sep='\n'); ok('no errors',not b.errs); print('additions',what,'failed' if ok.bad else 'ok'); await b.stop()
browser.run(main)
