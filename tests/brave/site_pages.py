"""Public pages with made up people, built like the site's own, for the tests that otherwise want the ones pages.py fetches:

  PAGES=made_up python alerts.py

So they need nothing from the site, and run in every build. The class names and the order of the parts are the site's."""
import os
import made_up as M
SITE='https://xmrbazaar.com'
WHO='Ann Ben Cleo Dan Eve Finn Gina Hal Ivy Jon Kai Lea'.split()
STYLE='''<style>*{box-sizing:border-box}.listings-product,.header{box-sizing:content-box}body{max-width:1500px;margin:auto!important}.light-mode body{background:#fff;color:#222}.footer{height:80px}.header-logo-img{width:120px;height:28px}.header-nav{display:flex}.header-notifications{display:none;position:absolute;top:44px;right:0}.user-badge{vertical-align:middle}textarea.input{width:600px;height:120px;max-height:120px}input,textarea{font:16px sans-serif}
.home-banner img{height:80px}.homepage-subcategories-icons{height:60px}.listings-product-user a,.forum-post-username a{display:inline-block}.forum-post{min-height:120px;padding:8px}.comment,.review{padding:8px}</style>'''
# What the site's style.css and forum.css say about its buttons, and about the row with a section's name and New Topic, for our buttons beside them.
SITES='''<style>h2{font-size:24px}a.button,button.button{display:inline-block;border:1px solid #F25C05;background:#F25C05;text-decoration:none;width:auto;height:auto;padding:10px 24px;line-height:100%;margin-top:10px;margin-bottom:10px;border-radius:5px;color:#fff;font-weight:bold!important;font-size:15px;opacity:1;transition:.2s linear opacity;cursor:pointer}.button:hover{opacity:.8}
.main{padding:45px 12px 0}button,input,select,textarea{font-family:sans-serif}.align-right{text-align:right}.two-thirds{display:inline-block;width:calc(66% - 3px);vertical-align:top}.third{display:inline-block;width:calc(33% - 3px);vertical-align:top}.forum-category{padding:10px}.forum-category-title{margin-bottom:2px;font-size:16px}.forum-category-title a,.forum-topic-title a{font-weight:bold;text-decoration:none}.forum-topic{border-top:1px solid #aaa;padding:10px 0}
@media only screen and (max-width:799px){.forum-heading{margin:20px 0!important}.forum-heading h2{margin:0!important;margin-bottom:10px!important;line-height:125%!important}.forum-heading .two-thirds{display:inline-block!important;width:auto!important;vertical-align:middle!important;margin-top:0!important;margin-bottom:0!important;margin-right:10px!important}.forum-heading .third{display:inline-block!important;width:auto!important;vertical-align:middle!important;margin-top:0!important;margin-bottom:0!important}.forum-new-topic-button{padding:8px 16px!important}}</style>'''
def done(html,title,kind='current-other'): # a header as a guest sees it, a footer, and a title
    html=html.replace('<head>',f'<head><title>{title} - XmrBazaar</title>'+STYLE,1)
    return html.replace('</body>',f'<div class="footer"><a href="{SITE}/about/">About</a></div></body>')
LOGO=f'<a class="header-logo" href="{SITE}/"><img class="header-logo-img" src="/img/logo.svg" alt=""></a>'
def page(main,title,kind=''):
    html=M.page(main,kind,None,TROLL); i=html.index('<div class="header">'); j=html.index('<div class="main">')
    head=f'''<div class="header">{LOGO}<div class="header-nav"><ul class="header-nav-links"><li class="header-nav-link header-nav-link-signup"><a href="{SITE}/signup/">Signup</a></li><li class="header-nav-link header-nav-link-login"><a href="{SITE}/login/">Login</a></li></ul><div class="header-notifications"> </div></div></div>'''
    return done(html[:i]+head+html[j:],title)
def cards(n,at=0): return [M.card('L%03d'%(i+at),'Thing number %d'%(i+at),WHO[(i+at)%len(WHO)],*(('verified_seller',) if i%5==0 else ()),photo=i%2==0,kind=('Sell','Buy','Hire','Work','Rent','Auction','Business')[i%7]) for i in range(n)]
def home():
    boosted='<div class="homepage-listings-group homepage-listings-group-boosted"><h2 class="listings-gallery-title">Featured</h2><p class="listings-gallery-subtitle">Picked by their sellers</p>'+M.cards(*cards(4))+'</div>'
    new=f'<div class="homepage-listings-group homepage-listings-group-new"><h2 class="listings-gallery-title">What\'s new</h2><p class="listings-gallery-subtitle">Fresh from today</p>'+M.cards(*cards(24,4))+f'<div class="listings-gallery-view-all"><a class="button" href="{SITE}/search/new/">Browse all</a></div></div>'
    cats=f'''<div class="homepage-listings-group homepage-listings-group-cats"><h2 class="listings-gallery-title">Categories</h2><div class="homepage-subcategories-icons"><a href="{SITE}/search/?c=1">Food</a> <a href="{SITE}/search/?c=2">Tools</a></div>
<div class="listings-gallery-view-all"><a class="button" href="{SITE}/search/">All categories</a> <a class="listings-gallery-text-mini" href="{SITE}/new-listing/">Sell something of your own</a></div></div>'''
    banner=f'<div class="home-banner home-banner-desktop"><img src="/img/banner.jpg" alt=""><span class="home-banner-artist-name">by Ann</span></div>'
    return page('<div class="homepage-stats">12 users</div>'+banner+'<div class="search-page-searchbar home-search"></div><div class="homepage">'+boosted+cats+new+'</div>','Home','current-home')
# The names of the site's own functions, for tests that let a message come in.
TROLL=M.TROLL_REAL+'''<script>function trollbox_action_init(){document.querySelector('#trollbox').style.display='block'}
function trollbox_display_message(m){trollbox_action_init();tb.one(m)}</script>'''
def search(): return page('<div class="search-page-searchbar"></div>'+M.cards(*cards(48))+M.PAGES,'Search','current-search')
def comment(i,name,text): return f'<div class="comment" id="comment_{i}"><div class="comment-header"><span class="comment-username">{M.user(name)}</span> <span>Dec {i}</span></div><div class="comment-content">{text}</div></div>'
def listing():
    return page(SITES+f'''<div class="view-listing"><div class="view-listing-main"><h2 class="view-listing-title">Laptop, as is</h2><div class="view-listing-main-photo-container"><img src="/img/x.jpg" alt=""></div><div class="view-listing-description">A good laptop. Ask @Ben or write me.</div></div>
<div class="view-listing-sidebar"><div class="view-listing-publisher"><div class="view-listing-publisher-username">{M.user('Ann','verified_seller')}</div><div class="view-listing-publisher-date">Member since Jun 2024</div></div><div class="view-listing-price-xmr">0.5 XMR</div>
<div class="view-listing-report"><a href="{SITE}/report-listing/TEST/">Report listing</a></div></div><div class="comments">{comment(1,'Ben','Still there?')}{comment(2,'Ann','Yes, @Ben')}{comment(3,'Cleo','Nice one')}</div></div>''','Laptop, as is','current-listing')
def review(name,stars,text): return f'<div class="review"><div class="review-header"><div class="review-username"><a href="{SITE}/user/{name}/"> {name} </a></div><div class="review-stars"><span> {stars} </span></div><div class="review-date">Dec 3, 2026</div></div><div class="review-content">{text}</div></div>'
def user():
    return page(SITES+f'''<div class="view-profile"><div class="view-profile-sidebar"><div class="view-profile-username"><h2>SoulReaver</h2></div><p>Member since Jun 2022</p><p>Last online: today</p><div class="view-profile-actions"><a class="button" href="{SITE}/messenger/SoulReaver/">Message</a></div>
<div class="view-profile-bio">Sells books. Ask @Ann about me.</div></div>{M.cards(*cards(6))}<div class="reviews-container">{review('Ben',5,'Fast and friendly')}{review('Cleo',5,'Good')}{review('Dan',4,'All right')}</div></div>''','SoulReaver')
def vote(i): return f'''<form method="post" action="{SITE}/forum/topic/29/post/{i}/" class="forum-post-rating"><input type="hidden" name="action" value="upvote_forum_post"><input type="hidden" name="validation" value="code1"><button type="submit" class="forum-post-upvote-button">+</button><span class="forum-post-upvotes-num"> (0) </span></form>'''
def post(i,name,text): return f'<div class="forum-post" id="post_{i}"><div class="forum-post-user"><div class="forum-post-username">{M.user(name)}</div></div><div class="forum-post-message"><div class="forum-post-meta"><span class="forum-post-id">#{i}</span> <span>Dec 1, 10:00</span></div><div class="forum-post-message-content">{text}</div>{vote(i)}</div></div>'
def topic():
    posts=''.join(post(83+i,WHO[i%len(WHO)],f'Number {i} of the tips. Thanks <a href="{SITE}/user/{WHO[(i+1)%12]}/">@{WHO[(i+1)%12]}</a> and <a href="{SITE}/user/{WHO[(i+2)%12]}/">@{WHO[(i+2)%12]}</a>, pack it well.') for i in range(20))
    sub=f'<form method="post" action="{SITE}/forum/topic/29/" class="forum-topic-subscribe-form"><input type="hidden" name="action" value="subscribe_to_topic"><input type="hidden" name="validation" value="code1"><button type="submit">Subscribe</button></form>'
    reply=f'<form method="post" action="{SITE}/forum/topic/29/" class="forum-reply-form"><input type="hidden" name="action" value="new_forum_post"><input type="hidden" name="validation" value="code1"><button type="submit">Reply</button></form>'
    return page(f'<div class="forum-main"><div class="forum-heading"><h2>Shipping tips</h2></div>{sub}{posts}{reply}</div>','Shipping tips')
def row(id,title,who,posts=5): return f'''<div class="forum-topic"><div class="forum-topic-title"><a href="{SITE}/forum/topic/{id}/">{title}</a></div><div class="forum-topic-publisher">by {M.user(who)}</div><div class="forum-topic-stat"><span class="forum-topic-stat-label">Posts:</span> <a href="{SITE}/forum/topic/{id}/">{posts}</a></div>
<div class="forum-topic-stat"><span class="forum-topic-stat-label">Last:</span> <a href="{SITE}/forum/topic/{id}/">2h</a></div></div>'''
SECTIONS=[('announcements','Announcements',[(401,'The new map'),(390,'House rules')]),('discussion','Discussion',[(412,'Shipping tips'),(399,'Good coffee'),(300,'Old things')]),('help','Help',[(405,'How do I start')])]
def topics(all): return '<div class="forum-topics">'+''.join(row(i,t,WHO[n]) for n,(i,t) in enumerate(all))+'</div>'
def forum(): return page(SITES+'<div class="forum-main"><div class="forum-heading"><h2>Forum</h2></div>'+''.join(f'<div class="forum-category"><div class="forum-category-title"><a href="{SITE}/forum/{id}/">{name}</a></div><div class="forum-category-stat"><a href="{SITE}/forum/{id}/">{len(t)*9}</a></div><div class="forum-category-stat"><a href="{SITE}/forum/{id}/">2h</a></div></div>'+topics(t) for id,name,t in SECTIONS)+'</div>','Forum')
def section(): return page(SITES+f'<div class="forum-main"><div class="forum-heading"><h2 class="two-thirds">Discussion</h2><div class="third align-right"><a class="button forum-new-topic-button" href="{SITE}/forum/discussion/new-topic/">New Topic</a></div></div>'+topics(SECTIONS[1][2])+'</div>','Discussion')
def rss():
    item=lambda i: f'<item><title><![CDATA[Thing number {i}]]></title><link>{SITE}/listing/L{i:03}/</link><description><![CDATA[<b>Type:</b> Sell<br><b>Price:</b> $%d.00<br><b>Location:</b> Global<br><b>Publisher:</b> {WHO[i%12]} (100%%)<br><b>Description:</b> Number {i} of many]]></description></item>'%(i+1)
    return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>XmrBazaar</title>'+''.join(map(item,range(40)))+'</channel></rss>'
def write(folder):
    os.makedirs(folder,exist_ok=True)
    for name,text in (('home.html',home()),('search.html',search()),('listing.html',listing()),('user.html',user()),('topic.html',topic()),('forum.html',forum()),('section.html',section()),('rss.xml',rss())):
        new=os.path.join(folder,f'{name}.{os.getpid()}')
        with open(new,'w',encoding='utf8') as f: f.write(text)
        os.replace(new,os.path.join(folder,name)) # in one go, for tests that start at the same moment
