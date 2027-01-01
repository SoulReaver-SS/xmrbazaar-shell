"""Pages that look like the site's to the code here, with made up people and listings. For tests that need something on a page that
the fetched ones don't always have, and for when the site can't be reached. The class names are the site's, the styles only the few that matter."""
I='https://xmrbazaar.com/img/icons/'
CSS='''body{margin:0;font:16px/1.4 sans-serif}.dark-mode body{background:#111;color:#eee}.header{position:fixed;top:0;left:0;right:0;height:43px;border-bottom:1px solid #aaa;display:grid;grid-template-columns:1fr auto;background:#222;z-index:50}
.header-nav-links{display:flex;list-style:none;margin:0;padding:8px}.header-nav-link{margin-right:12px}.header-nav-link-img{width:22px;height:22px}.main{padding-top:45px}.search-page-searchbar{border-top:1px solid #ccc;height:60px}
.homepage-stats{height:20px;background:#f60}.home-banner{height:90px;background:#345}.listings-gallery-listings{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.listings-product{position:relative;width:240px;height:300px;border:1px solid #888;border-radius:8px;padding:8px;box-sizing:border-box}
.listings-product-photo img{width:200px;height:140px}.listing-badge{position:absolute;right:10px;top:10px;width:16px;height:16px;display:block}.trollbox{position:fixed;right:0;bottom:0;width:300px;height:340px;background:#333;border:1px solid #f60;z-index:100}
.trollbox-header{background:#f60;padding:6px;height:20px}.trollbox-messages{height:230px;overflow:auto;background:#222}.trollbox-send-content{background:#333}.forum-post-message-content{white-space:pre-wrap}img{display:inline-block}'''
def badge(kind): return f'<img class="user-badge" title="{kind}" alt="{kind}" width="14" height="14" src="{I}badge_{kind}.png">'
def user(name,*badges): return f'<a href="https://xmrbazaar.com/user/{name}/">{name}</a>'+''.join(map(badge,badges))
def header(me='Me',unread=0):
    if not me: return '<div class="header"><a class="header-logo"></a><ul class="header-nav-links"><li class="header-nav-link header-nav-link-signup"><a href="/signup/">Signup</a></li><li class="header-nav-link header-nav-link-login"><a href="/login/">Login</a></li></ul></div>'
    return f'''<div class="header"><a class="header-logo"></a><ul class="header-nav-links"><li class="header-nav-link header-nav-link-notifications"><label><img class="header-nav-link-img icon-read" src="{I}icon_notifications_read.png"></label></li>
<li class="header-nav-link header-nav-link-messages"><a href="https://xmrbazaar.com/messenger/"><img class="header-nav-link-img icon-read" src="{I}icon_message.png"></a></li></ul>
<div class="header-my-account" hidden><a href="https://xmrbazaar.com/user/{me}/">Profile</a></div><div class="header-notifications" hidden><p> {unread} unread notifications: </p><ul></ul></div></div>'''
def card(id,title,seller,*badges,photo=True,kind='Sell',more=''):
    return f'''<div class="listings-product {more}"><div class="listings-product-title"><a href="https://xmrbazaar.com/listing/{id}/">{title}</a></div><span class="listing-badge"></span><div class="listings-product-price">0.1 XMR</div>
<div class="listings-product-photo"><img src="/img/{'x.jpg' if photo else 'default_thumb.jpeg'}"><span class="listings-product-category">{kind}</span></div><div class="listings-product-user">{user(seller,*badges)}</div></div>'''
def cards(*all): return '<div class="listings-gallery-listings">'+''.join(all)+'</div>'
TROLL='''<div class="trollbox trollbox-show"><div class="trollbox-header">Trollbox <span class="trollbox-close" style="float:right">X</span></div><div id="trollbox"><div class="trollbox-messages-mod"></div><div class="trollbox-messages" id="trollbox_messages"></div>
<div class="trollbox-send-content"><textarea id="trollbox_content"></textarea></div></div></div>'''
def said(id,name,text,at=1700000000): return f'<div class="trollbox-message" id="trollbox_message_{id}"><span class="trollbox-message-date">12:00</span> <span class="trollbox-message-username">{user(name)}</span>: <span class="trollbox-message-content">{text}</span></div>'
def page(main,body='',me='Me',troll='',light=False): return f'<!doctype html><html class="{"light" if light else "dark"}-mode"><head><style>{CSS}</style></head><body class="{body}">{header(me)}<div class="main">{main}</div>{troll}</body></html>'
def home(*all,stats=True,banner=True,**more):
    return page(('<div class="homepage-stats">12 users</div>' if stats else '')+('<div class="home-banner"></div>' if banner else '')+'<div class="search-page-searchbar"></div><div class="homepage"><div class="homepage-listings-group"><h2 class="listings-gallery-title">What\'s new</h2>'+cards(*all)+
      '<div class="listings-gallery-view-all"><a class="button" href="https://xmrbazaar.com/search/new/">Browse 9 listings</a></div></div></div>','current-home',**more)
def search(*all,**more): return page('<div class="search-page-searchbar"></div>'+cards(*all),'current-search',**more)
def profile(name,*badges,since='Jun 2026',body='',**more): return page(f'<div class="view-profile"><div class="view-profile-username">{user(name,*badges)}</div><p>Member since {since}</p><div class="view-profile-actions"></div>{body}</div>',**more)
