"""What 0.1.78 brought to the pages: homepage parts, the writing box, four digit post numbers, the hand, the big camel."""
import asyncio,json,os,re,browser,site_copy
S=site_copy.S; ok=bad=0; ONLY=os.environ.get('ONLY','home write camel') # one of them alone, so they can run at the same time
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got',str(got)[:300],'| want',str(want)[:300])
TOPIC='/forum/topic/29/'; SITE='https://xmrbazaar.com'
SEEN="(q)=>[...document.querySelectorAll(q)].filter(e=>e.getClientRects().length).length"
async def main():
    b=browser.B(); await b.start(size=(1400,900)); w=await b.worker(); await asyncio.sleep(.4); put=lambda v: w.js('Shell.save(%s)'%json.dumps(v))
    p=await b.tab(SITE+'/',1.2); await p.cmd('Page.bringToFront'); n=lambda q: p.js(f"({SEEN})({json.dumps(q)})")
    # homepage
    if 'home' in ONLY:
        G='.homepage-listings-group-cats'; parts=[G+' > .listings-gallery-title',G+' .homepage-subcategories-icons','.homepage .listings-gallery-subtitle',G+' a']
        before=[await n(q) for q in parts]; print('homepage, title icons subtitles links:',before); t('all there at first',all(before)); await p.shot('home_all.png')
        await put({'hide_categories':True}); await p.go(SITE+'/',1.2); after=[await n(q) for q in parts]; print('without categories:',after,await p.js(f"[...document.querySelectorAll('{G} a')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()).join(' | ')"))
        t('title and icons gone, buttons stay',(after[0],after[1],after[3]>0),(0,0,True)); await p.shot('home_cats.png')
        await put({'hide_categories':False,'hide_subtitles':True}); await p.go(SITE+'/',1.2); after=[await n(q) for q in parts]; t('only the lines gone',(after[0],after[1],after[2]),(before[0],before[1],0))
        await put({'hide_categories':True,'hide_banner':True,'hide_featured':True}); await p.go(SITE+'/',1.2); await p.shot('home_bare.png'); await put({'hide_categories':False,'hide_subtitles':False,'hide_banner':False,'hide_featured':False})
        # the forum button
        await p.go(SITE+'/forum/',1.2); t('hand over the search button',await p.js("[...document.querySelectorAll('button,a')].filter(e=>/Search the forum/.test(e.textContent)).map(e=>getComputedStyle(e).cursor)"),['pointer'])
    # four digits, and the box to write in
    if 'write' in ONLY:
        topic=open(os.path.join(site_copy.W,'topic.html'),encoding='utf8').read().replace('#83','#3083').replace('id="post_83"','id="post_3083"')
        form='<form class="forum-reply" method="post"><textarea class="input" name="message"></textarea><textarea class="input input-textarea-single" name="one"></textarea></form>'
        i=topic.index('class="footer'); i=topic.rindex('<',0,i); topic=topic.replace('<div class="main">','<div class="main">'+form,1); S['pages'][TOPIC]=topic
        await p.go(SITE+TOPIC,1.2); r=await p.js("(()=>{const a=document.querySelector('#post_3083 .forum-post-id a');return [a.textContent,a.getClientRects().length,Math.round(a.getBoundingClientRect().height)]})()"); print('number',r); t('one line',r[:2],['#3083',1])
        H="(n)=>Math.round(document.querySelector('textarea[name='+n+']').getBoundingClientRect().height)"; h=lambda x: p.js(f"({H})('{x}')")
        t('tall from the start',await h('message'),405); one=await h('one')
        await p.js("document.querySelector('textarea[name=message]').value='line\\n'.repeat(26);0"); a=await h('message'); await p.js("document.querySelector('textarea[name=message]').value='line\\n'.repeat(90);0"); c=await h('message'); print('grows',405,a,c,'single',one); t('grows, and stops at 80%',(a>405,c),(True,720))
        await p.js("document.querySelector('textarea[name=message]').style.height='500px';0"); t('dragging still counts',await h('message'),500)
        await p.js("scrollTo(0,0);0"); await p.shot('box.png'); await put({'tall_box':False}); await p.go(SITE+TOPIC,1.2); off=[await h('message'),await h('one')]; print('off',off); t('off: the site\'s own',off[0]<=125)
        await put({'tall_box':True}); t('the one line box stays the same',one,off[1])
    # the camel
    if 'camel' in ONLY:
        async def camel(): return await p.js("(()=>{const e=document.querySelector('.bz-figure');if(!e)return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [Math.round(r.width),Math.round(r.height),+s.opacity,Math.round(r.x+r.width/2)]})()")
        await put({'theme':'silkroad'})
        for size in ((1400,900),(1920,1000),(412,860)):
            await p.cmd('Emulation.setDeviceMetricsOverride',width=size[0],height=size[1],deviceScaleFactor=1,mobile=False)
            for u in ('/','/listing/TEST/'): await p.go(SITE+u,1.6); print(size,u,await camel()); await p.shot(f'camel_{size[0]}{"" if u=="/" else "_listing"}.png')
        t('there',bool(await camel()))
            # settings
        q=await b.tab('chrome-extension://jlcaonmfeldmfghpbllgocjafblhooai/settings.html#site',1); await q.cmd('Page.bringToFront'); await q.shot('set_site.png')
    print(ok,'ok,',bad,'bad'); await b.stop()
browser.run(main)
