"""Every switch that changes a page: on, the page has it, off, the page is the site's again. On made up pages.

A new switch gets a line in ON_PAGES: its key, a page, and something in JavaScript that is true while it is on. tests/same.py
says when one is missing."""
import asyncio,json,os,time,browser,site_copy,made_up as M
S=site_copy.S; SITE='https://xmrbazaar.com'
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:500],flush=True)
has=lambda q: '!!document.querySelector(%s)'%json.dumps(q)
seen=lambda q: '[...document.querySelectorAll(%s)].some(e=>e.getClientRects().length>0)'%json.dumps(q)
gone=lambda q: '!'+seen(q)+'&&'+has(q) # still in the page, but not to be seen
CHAT=M.page('''<div id="messenger" class="msg-page"><div id="messenger_main"><div id="messages_container"><div class="msg-message"><div class="msg-message-content">Hello example.com</div></div></div>
<form id="send_message_form"><textarea id="message_content"></textarea><input type="submit" id="send_button" value=""></form></div></div>''')
NOTE=M.page('<div class="order-page-attribute"><pre class="pgp-message" id="note" style="user-select:all">Please ship to 12 Example Street</pre><pre id="code" style="user-select:all">84Abc</pre></div>')
WRITE=M.page('<form method="post" action="https://xmrbazaar.com/forum/topic/5/"><textarea class="input" id="content" name="content"></textarea><button type="submit">Reply</button></form>')
LISTING=M.page('<form method="post"><input type="text" name="title"><textarea name="description"></textarea><label for="photo">Photo</label><input type="file" id="photo" name="photo"><input type="submit" value="Publish"></form>')
ACCOUNT={'items':[('Someone wrote',SITE+'/forum/topic/29/')],'messages':False}
NOW=time.strftime('%b %Y'); TODAY=int(time.time()//86400)
AGES='localStorage.setItem("__bazaarShellAges",JSON.stringify({days:{OLDA:%d,OLDC:%d},old:{OLDB:1},next:9,last:%d,complete:Date.now(),fed:Date.now()}))'%(TODAY,TODAY,TODAY-40)
HEAD=M.home(M.card('AAAA','Laptop','Ann')).replace('<ul class="header-nav-links">','<ul class="header-nav-links"><li class="header-nav-link header-nav-link-new-listing-desktop"><a href="/new-listing/">New listing</a></li>').replace('<div class="search-page-searchbar">','<div class="search-page-searchbar"><div class="listings-search-sub"><div class="listings-search-sub-link"><a href="/search/">Browse</a></div></div>')
SAYS=lambda i,name,*badges: f'<div class="comment" id="comment_{i}"><div class="comment-header"><span class="comment-username">{M.user(name)}</span>'+''.join(map(M.badge,badges))+'</div><div class="comment-content">Hi</div></div>'
PAGES={'/listing/FLAG/':M.page(SAYS(1,'Ben')+SAYS(2,'Mallory','warning')),'/messenger/Bob/':CHAT,'/forum/topic/5/':WRITE,'/head/':HEAD,'/order/AbCd/':NOTE,'/new-listing/':LISTING,
  '/search/old/':M.search(M.card('OLDA','No photo','Ann',photo=False),M.card('OLDB','With one','Ben'),M.card('OLDC','By someone away','Cleo')),
  '/user/Ann/':M.profile('Ann',since=NOW),'/user/Ben/':M.profile('Ben'),'/user/Cleo/':M.profile('Cleo').replace('<div class="view-profile-actions">','<p>Last online: 3 months ago</p><div class="view-profile-actions">')}
shows=lambda id: "(()=>{const a=document.querySelector('.listings-product a[href*=\"/listing/%s/\"]');return !!a&&a.closest('.listings-product').getClientRects().length>0})()"%id
PRESS="(()=>{const e=document.querySelector('#note');e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return getComputedStyle(e).userSelect==='text'&&getComputedStyle(document.querySelector('#code')).userSelect==='all'})()"
ON_PAGES=[
  # what we add
  ('show_replies','/messenger/Bob/',has('#bazaar-shell-replies')),
  ('access','/messenger/Bob/',"!!document.querySelector('#message_content').getAttribute('aria-label')"),
  ('partial_copy','/order/AbCd/',PRESS),
  ('link_mentions','/listing/TEST/',has('a.bazaar-shell-mention')),
  ('link_addresses','/messenger/Bob/',has('a.bazaar-shell-web')),
  ('forum_search','/forum/',has('#bazaar-shell-forum')),
  ('forum_icon','/',has('.bazaar-shell-forum-icon')),
  ('forum_follow','/forum/',has('.bazaar-shell-follow')),
  ('forum_dots','/forum/',has('.bazaar-shell-dot,.bazaar-shell-news')),
  ('bb_buttons','/forum/topic/5/',has('.bazaar-shell-bb')),
  ('tall_box','/forum/topic/5/',"document.querySelector('textarea').getBoundingClientRect().height>150"),
  ('post_links','/forum/topic/29/',has('.forum-post-id a')),
  ('heading_links','/',has('a.bazaar-shell-heading')),
  ('show_people','/user/SoulReaver/',has('#bazaar-shell-person')),
  ('show_notes','/search/old/',has('.bazaar-shell-noted')),
  ('clear_button','/',has('#bazaar-shell-clear'),'account'),
  ('review_check','/user/SoulReaver/',has('#bazaar-shell-reviews')),
  ('report_page','/listing/TEST/',has('.bazaar-shell-report')),
  ('report_cards','/search/',has('.bazaar-shell-flag')),
  ('new_sellers','/search/old/',has('.listings-product .bazaar-shell-new')),
  ('forum_link','/head/',has('.listings-search-sub a[href$="/forum/"]')),
  # what we take away
  ('hide_no_photo','/search/old/','!'+shows('OLDA')+'&&'+shows('OLDB')),
  ('hide_gone','/search/old/','!'+shows('OLDC')+'&&'+shows('OLDB')),
  ('hide_old','/search/old/','!'+shows('OLDB')),
  ('top_only','/search/','[...document.querySelectorAll(".listings-product")].filter(e=>e.getClientRects().length).every(e=>e.querySelector("img[src*=badge_verified_seller]"))'),
  ('hide_flagged','/listing/FLAG/',gone('#comment_2')+'&&'+seen('#comment_1')),
  ('hide_new_listing','/head/',gone('.header-nav-link-new-listing-desktop')),
  ('hide_stats','/',gone('.homepage-stats')),
  ('hide_banner','/',gone('.home-banner')),
  ('hide_featured','/',gone('.homepage-listings-group-boosted')),
  ('hide_categories','/',gone('.homepage-subcategories-icons')),
  ('hide_buttons','/',gone('.homepage-listings-group-cats > .listings-gallery-view-all a.button')),
  ('hide_ad','/',gone('.listings-gallery-text-mini')),
  ('hide_subtitles','/',gone('.homepage .listings-gallery-subtitle')),
  ('hide_browse','/',gone('.homepage-listings-group-new > .listings-gallery-view-all')),
]
async def main():
    b=browser.B(); await b.start(size=(1300,900)); w=await b.worker(); await asyncio.sleep(.8) # the first start writes settings of its own
    async def save(o): await w.js("chrome.storage.local.%s"%('set(%s)'%json.dumps(o))); await asyncio.sleep(.25)
    S['pages'].update(PAGES); await save({'theme':'site-dark','check_every':0,'notes':json.dumps({'ann':{'name':'Ann','text':'Pays fast','kind':'good','changed':1}}),
        'state_forum_new':[{'topic':412,'title':'Shipping tips','section':'discussion','who':'Ann','page':1,'post':0,'thread':True}]})
    p=await b.tab(SITE+'/about/',1)
    for key,path,js,*more in ON_PAGES:
        S['account']=ACCOUNT if more else None; got=[]
        for on in (True,False,True):
            await save({key:on}); await p.js('localStorage.clear();'+(AGES if key=='hide_old' else '0')) if key in ('hide_old','hide_gone','new_sellers') else None; await p.go(SITE+path,.6); want=on
            for _ in range(25): # some of it needs a look at other pages first
                r=await p.js(js)
                if r is want: break
                await asyncio.sleep(.2)
            got.append(r)
        await save({key:None}); ok(f'{key}: there, gone, and there again',got==[True,False,True],got)
    # a listing you write: your draft, its photo, and a photo in a format the site refuses
    S['account']=ACCOUNT; FILL='''(async()=>{const t=document.querySelector('textarea');t.value='Half a listing';t.dispatchEvent(new Event('input',{bubbles:true}));
        const c=new OffscreenCanvas(300,200);c.getContext('2d').fillRect(0,0,300,200);const f=document.getElementById('photo'),d=new DataTransfer();d.items.add(new File([await c.convertToBlob({type:'image/webp'})],'a.webp',{type:'image/webp'}));
        f.files=d.files;f.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(y=>setTimeout(y,1500));return f.files[0].type})()'''
    for off,want in ((None,['image/jpeg','Half a listing',1]),('fit_photos',['image/webp','Half a listing',1]),('keep_drafts',['image/jpeg','',0]),('keep_photos',['image/jpeg','Half a listing',0])):
        if off: await save({off:False})
        await p.go(SITE+'/about/',.3); await p.js("localStorage.clear();sessionStorage.clear();0"); await p.go(SITE+'/new-listing/',.6); r=[await p.js(FILL)]; await p.go(SITE+'/new-listing/',1); r+=await p.js("[document.querySelector('textarea').value,document.getElementById('photo').files.length]")
        ok(f'{off} off: only that is missing' if off else 'a photo is made to fit, and it and the text are back when the page loads again',r==want,r)
        if off: await save({off:None})
    # the button that marks everything behind the bell as read, which only people press
    BELL=M.page('<div class="notifications-heading"><form method="post" action="https://xmrbazaar.com/notifications/"><input type="hidden" name="code" value="1"><input type="submit" value="Mark all as read"></form></div>').replace(' 0 unread',' 1 unread')
    S['pages']['/notifications/']=BELL; S['posts'].clear(); S['account']=ACCOUNT; await p.go(SITE+'/',.8); ok('nothing is marked as read by looking',S['posts']==[],S['posts'])
    await p.js("document.querySelector('#bazaar-shell-clear').click();0"); await asyncio.sleep(1); ok("the button sends the site's own form",S['posts']==[['/notifications/','code=1']],S['posts'])
    S['pages']['/notifications/']=BELL.replace('Mark all as read','Delete all'); S['posts'].clear(); await p.go(SITE+'/',.8); await p.js("document.querySelector('#bazaar-shell-clear').click();0"); await asyncio.sleep(1); ok('and never one that says something else',S['posts']==[],S['posts'])
    # your own music: a button on the page, from a file of yours
    q=await b.tab(await w.js("chrome.runtime.getURL('settings.html')"),1); MUSIC='#bazaar-shell-music'
    await p.go(SITE+'/',.6); ok('no button for music without a file',not await p.js(has(MUSIC)))
    await q.js("(()=>{const n=8000,b=new DataView(new ArrayBuffer(44+n));[...'RIFF'].forEach((c,i)=>b.setUint8(i,c.charCodeAt(0)));b.setUint32(4,36+n,true);[...'WAVEfmt '].forEach((c,i)=>b.setUint8(8+i,c.charCodeAt(0)));b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);[...'data'].forEach((c,i)=>b.setUint8(36+i,c.charCodeAt(0)));b.setUint32(40,n,true);return Shell.host.saveMusic('site-dark',new File([b.buffer],'My song.wav',{type:'audio/wav'})).then(()=>1)})()")
    await p.go(SITE+'/',.8); r=await p.js("document.querySelector('%s')?.getAttribute('aria-pressed')"%MUSIC); ok('with a file there is one, and it is on',r=='true',r)
    await p.js("document.querySelector('%s').click();0"%MUSIC); await asyncio.sleep(.4); await p.go(SITE+'/forum/',.8); r=await p.js("document.querySelector('%s')?.getAttribute('aria-pressed')"%MUSIC); ok('off stays off on the next page',r=='false',r)
    await q.js("Shell.host.removeMusic('site-dark').then(()=>1)"); await p.go(SITE+'/',.6); ok('gone with the file',not await p.js(has(MUSIC)))
    # the copy of the forum that brings itself up to date
    await w.js("remember({copy:{tried:Date.now()}})"); alarm=lambda: w.js("chrome.alarms.getAll().then(a=>a.some(x=>x.name===FORUM))"); got=[]
    for on in (True,False): await save({'forum_daily':on}); await asyncio.sleep(.5); got.append(await alarm())
    ok('forum_daily: there and gone',got==[True,False],got)
    await b.stop()
if __name__=='__main__': browser.run(main)
