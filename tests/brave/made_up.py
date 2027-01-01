"""Pages that look like the site's to the code here, with made up people and listings. For tests that need something on a page that
the fetched ones don't always have, and for when the site can't be reached. The class names are the site's, the styles only the few that matter."""
I='https://xmrbazaar.com/img/icons/'
CSS='''body{margin:0;font:16px/1.4 sans-serif}.dark-mode body{background:#111;color:#eee}.header{position:fixed;top:0;left:0;right:0;height:43px;border-bottom:1px solid #aaa;display:grid;grid-template-columns:1fr auto;background:#222;z-index:50}
.header-nav-links{display:flex;list-style:none;margin:0;padding:8px}.header-nav-link{margin-right:12px}.header-nav-link-img{width:22px;height:22px}.main{padding-top:45px}.search-page-searchbar{border-top:1px solid #ccc;height:60px}
.homepage-stats{height:20px;background:#f60}.home-banner{height:90px;background:#345}.listings-gallery-listings{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.listings-product{position:relative;width:240px;height:300px;border:1px solid #888;border-radius:8px;padding:8px;box-sizing:border-box}
.listings-product-photo img{width:200px;height:140px}.listing-badge{position:absolute;right:10px;top:10px;width:16px;height:16px;display:block}.trollbox{position:fixed;right:0;bottom:0;width:300px;height:340px;background:#333;border:1px solid #f60;z-index:100}
.trollbox-header{background:#f60;padding:6px;height:20px}.trollbox-messages{height:230px;overflow:auto;background:#222}.trollbox-send-content{background:#333}.current-search .pagination{position:fixed;width:100%;bottom:0;left:0;height:42px;background:#222;border-top:1px solid #aaa;box-sizing:border-box;padding:7px 10px 0 0}.current-search .trollbox{bottom:42px!important}
.pagination-per-page,.pagination-page-num,.pagination-next{display:inline-block;width:calc(33% - 5px)}.pagination-page-num{text-align:center}.pagination-next{text-align:right}.pagination label{margin:0 8px}.trollbox.trollbox-hide{width:200px;height:auto}.trollbox.trollbox-hide #trollbox,.trollbox.trollbox-hide>:not(.trollbox-header):not(#trollbox),.trollbox-close.trollbox-hide,.trollbox-open.trollbox-hide{display:none}
.forum-post-message-content{white-space:pre-wrap}img{display:inline-block}'''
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
# The box as the site builds it: the same parts, each message made by a script, in the order of its number, quotes and brackets changed,
# a line break as <br>, and a message that is there already is not added again. tb.add([{id,username,content,date,mine}]) stands in for
# its connection, tb.remove(id) for a deleted one.
TROLL_REAL='''<div class="trollbox trollbox-hide" id="trollbox" style="display:none"><div class="trollbox-header" onclick="tb.toggle();return false;">Trollbox (<span id="trollbox_num_online">3</span>)<span class="trollbox-open trollbox-show" style="float:right">^</span><span class="trollbox-close trollbox-hide" style="float:right">X</span></div>
<div class="trollbox-messages" id="trollbox_messages"><div id="trollbox_messages_top"></div><div id="trollbox_messages_bottom"></div></div><div id="trollbox_error"></div>
<div class="trollbox-send-content"><textarea id="trollbox_send_content"></textarea><button id="trollbox_send_submit">Send</button></div></div>
<script>var tb={
 clean:function(s){return String(s).replace(/'/g,'\u2019').replace(/"/g,'\u201c').replace(/</g,'\u29fc').replace(/>/g,'\u29fd')},
 day:function(t){var d=new Date(t*1000),z=function(n){return n<10?'0'+n:n};return 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getMonth()]+' '+d.getDate()+', '+z(d.getHours())+':'+z(d.getMinutes())},
 toggle:function(){var b=document.querySelector('.trollbox'),open=b.classList.contains('trollbox-hide');b.classList.toggle('trollbox-hide',!open);b.classList.toggle('trollbox-show',open);document.querySelector('.trollbox-close').classList.toggle('trollbox-hide',!open);document.querySelector('.trollbox-open').classList.toggle('trollbox-hide',open)},
 add:async function(all){document.querySelector('#trollbox').style.display='block';for(var m of all){tb.one(m);await 0}},
 one:function(m){if(document.getElementById('msg_'+m.id))return;var d=document.createElement('div'),u=document.createElement('div'),a=document.createElement('a'),c=document.createElement('div'),t=document.createElement('div');
  d.id='msg_'+m.id;d.className='trollbox-message trollbox-'+(m.mine?'mine':'partner');d.setAttribute('data-msg-id',m.id);u.className='trollbox-message-username text-username';a.innerText=tb.clean(m.username);a.href='https://xmrbazaar.com/user/'+m.username+'/';u.append(a);
  c.className='trollbox-message-content';c.innerText=tb.clean(m.content);d.append(u,c);if(m.mine){var x=document.createElement('button');x.className='trollbox-message-delete';x.innerHTML='X';d.append(x)}t.className='trollbox-message-date';t.innerText=tb.day(m.date);d.append(t);
  var list=[].slice.call(document.querySelectorAll('#trollbox_messages > .trollbox-message')),next=list.find(function(e){return +e.getAttribute('data-msg-id')>m.id});
  if(!list.length)document.querySelector('#trollbox_messages_top').after(d);else if(next)next.before(d);else list.pop().after(d);document.querySelector('#trollbox_messages_bottom').scrollIntoView({block:'nearest',inline:'nearest'})},
 remove:function(id){var e=document.getElementById('msg_'+id);if(e)e.remove()}};</script>'''
def said(id,name,text,mine=False,date='Jan 1, 12:00'): return f'<div class="trollbox-message trollbox-{"mine" if mine else "partner"}" id="msg_{id}" data-msg-id="{id}"><div class="trollbox-message-username text-username">{user(name)}</div><div class="trollbox-message-content">{text}</div><div class="trollbox-message-date">{date}</div></div>'
def page(main,body='',me='Me',troll='',light=False): return f'<!doctype html><html class="{"light" if light else "dark"}-mode"><head><style>{CSS}</style></head><body class="{body}">{header(me)}<div class="main">{main}</div>{troll}</body></html>'
def home(*all,stats=True,banner=True,**more):
    return page(('<div class="homepage-stats">12 users</div>' if stats else '')+('<div class="home-banner"></div>' if banner else '')+'<div class="search-page-searchbar"></div><div class="homepage"><div class="homepage-listings-group"><h2 class="listings-gallery-title">What\'s new</h2>'+cards(*all)+
      '<div class="listings-gallery-view-all"><a class="button" href="https://xmrbazaar.com/search/new/">Browse 9 listings</a></div></div></div>','current-home',**more)
PAGES='<div class="pagination"><div class="pagination-per-page"><label>Per page</label><select><option>50</option></select></div><div class="pagination-page-num"><label>Page</label><select><option>1</option></select><label>of 186</label><button>Go</button></div><div class="pagination-next"><button>Next</button></div></div>'
def search(*all,**more): return page('<div class="search-page-searchbar"></div>'+cards(*all)+PAGES,'current-search',**more)
def listing(title='Laptop',seller='Alice',text='Good laptop.',since='Jun 2026',*badges,**more): return page(f'<div class="view-listing-main"><div class="view-listing-title"><h2>{title}</h2></div><div class="view-listing-sidebar"><div class="view-listing-publisher-username">{user(seller,*badges)}</div><div class="view-listing-publisher-date">Member since {since}</div></div><div class="view-listing-description">{text}</div></div>','current-listing',**more)
def profile(name,*badges,since='Jun 2026',body='',**more): return page(f'<div class="view-profile"><div class="view-profile-username">{user(name,*badges)}</div><p>Member since {since}</p><div class="view-profile-actions"></div>{body}</div>',**more)
