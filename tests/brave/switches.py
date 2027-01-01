"""Every switch that changes a page: on, the page has it, off, the page is the site's again. On made up pages.

A new switch gets a line in ON_PAGES: its key, a page, and something in JavaScript that is true while it is on. tests/same.py
says when one is missing."""
import asyncio,json,re,browser,site_copy,made_up as M
S=site_copy.S; SITE='https://xmrbazaar.com'
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:500],flush=True)
has=lambda q: '!!document.querySelector(%s)'%json.dumps(q)
seen=lambda q: '[...document.querySelectorAll(%s)].some(e=>e.getClientRects().length>0)'%json.dumps(q)
gone=lambda q: '!'+seen(q)+'&&'+has(q) # still in the page, but not to be seen
CHAT=M.page('''<div id="messenger" class="msg-page"><div id="messenger_main"><div id="messages_container"><div class="msg-message"><div class="msg-message-content">Hello</div></div></div>
<form id="send_message_form"><textarea id="message_content"></textarea><input type="submit" id="send_button" value=""></form></div></div>''')
NOTE=M.page('<div class="order-page-attribute"><pre class="pgp-message" id="note" style="user-select:all">Please ship to 12 Example Street</pre><pre id="code" style="user-select:all">84Abc</pre></div>')
LISTING=M.page('<form class="new-listing-form" method="post" action="https://xmrbazaar.com/new-listing/"><input type="text" name="title"><textarea name="description"></textarea><input type="file" name="main_photo"><button type="submit">Publish</button></form>')
ACCOUNT={'items':[('Someone wrote',SITE+'/forum/topic/29/')],'messages':False}
PAGES={'/messenger/Bob/':CHAT,'/order/AbCd/':NOTE,'/new-listing/':LISTING,
  '/search/old/':M.search(M.card('OLDA','No photo','Ann',photo=False),M.card('OLDB','With one','Ben'),M.card('OLDC','By someone away','Cleo')),
  '/user/Ann/':M.profile('Ann'),'/user/Ben/':M.profile('Ben'),'/user/Cleo/':M.profile('Cleo').replace('<div class="view-profile-actions">','<p>Last online: 3 months ago</p><div class="view-profile-actions">')}
shows=lambda id: "(()=>{const a=document.querySelector('.listings-product a[href*=\"/listing/%s/\"]');return !!a&&a.closest('.listings-product').getClientRects().length>0})()"%id
PRESS="(()=>{const e=document.querySelector('#note');e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return getComputedStyle(e).userSelect==='text'&&getComputedStyle(document.querySelector('#code')).userSelect==='all'})()"
ON_PAGES=[
  # what we add
  ('show_replies','/messenger/Bob/',has('#bazaar-shell-replies')),
  ('access','/messenger/Bob/',"!!document.querySelector('#send_button').getAttribute('aria-label')"),
  ('partial_copy','/order/AbCd/',PRESS),
  ('link_mentions','/listing/TEST/',has('a.bazaar-shell-mention')),
  ('forum_search','/forum/',has('#bazaar-shell-forum')),
  ('forum_icon','/',has('.bazaar-shell-forum-icon')),
  ('forum_follow','/forum/',has('.bazaar-shell-follow')),
  ('forum_dots','/forum/',has('.bazaar-shell-dot,.bazaar-shell-news')),
  ('bb_buttons','/forum/topic/29/',has('.bazaar-shell-bb')),
  ('tall_box','/forum/topic/29/',"document.querySelector('textarea').getBoundingClientRect().height>150"),
  ('post_links','/forum/topic/29/',has('.forum-post-id a')),
  ('heading_links','/',has('a.bazaar-shell-heading')),
  ('show_people','/user/SoulReaver/',has('#bazaar-shell-person')),
  ('show_notes','/search/old/',has('.bazaar-shell-noted')),
  ('clear_button','/',has('#bazaar-shell-clear'),'account'),
  ('review_check','/user/SoulReaver/',has('#bazaar-shell-reviews')),
  ('report_page','/listing/TEST/',has('.bazaar-shell-report')),
  ('report_cards','/search/',has('.bazaar-shell-flag')),
  ('new_sellers','/search/old/',has('.bazaar-shell-new')),
  # what we take away
  ('forum_link','/',gone('.forum-link-of-the-site')),
  ('hide_no_photo','/search/old/','!'+shows('OLDA')+'&&'+shows('OLDB')),
  ('hide_gone','/search/old/','!'+shows('OLDC')+'&&'+shows('OLDB')),
  ('hide_old','/search/old/','!'+shows('OLDB')),
  ('top_only','/search/','[...document.querySelectorAll(".listings-product")].filter(e=>e.getClientRects().length).every(e=>e.querySelector("img[src*=badge_verified_seller]"))'),
  ('hide_new_listing','/',gone('.header-nav-link-new-listing-desktop')),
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
    b=browser.B(); await b.start(size=(1300,900)); w=await b.worker()
    async def save(o): await w.js("chrome.storage.local.%s"%('set(%s)'%json.dumps(o))); await asyncio.sleep(.25)
    S['pages'].update(PAGES); await save({'theme':'site-dark','check_every':0,'notes':{'ann':{'name':'Ann','text':'Pays fast','kind':'good','changed':1}}})
    p=await b.tab(SITE+'/about/',1)
    for key,path,js,*more in ON_PAGES:
        S['account']=ACCOUNT if more else None; got=[]
        for on in (True,False,True):
            await save({key:on}); await p.js('localStorage.clear()') if key in ('hide_old','hide_gone','new_sellers') else None; await p.go(SITE+path,.6); want=on
            for _ in range(25): # some of it needs a look at other pages first
                r=await p.js(js)
                if r is want: break
                await asyncio.sleep(.2)
            got.append(r)
        await save({key:None}); ok(f'{key}: there, gone, and there again',got==[True,False,True],got)
    await b.stop()
if __name__=='__main__': browser.run(main)
