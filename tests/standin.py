"""A pretend XmrBazaar with made up people: python tests/standin.py

The messenger scripts and styles are the site's own, fetched from it once and kept in tests/cache. The server behind them,
the people, their messages and the orders are not real. Nothing here ever logs in or sends anything to the real site.
"""
import http.server,json,re,os,sys,hashlib,base64,struct,socket,threading,urllib.parse,urllib.request,time,random
PORT=int(os.environ.get('SPORT','8080')); SITE=f'http://localhost:{PORT}'; LIVE='https://xmrbazaar.com'
CACHE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cache'); os.makedirs(CACHE,exist_ok=True)
S={'guid':'meguid1','key':True,'unread':{},'items':[],'fetchmarks':False,'ordermarks':False,'ready':False,'secret':{},'log':[],'socks':[],'last':{}}
PEOPLE={'aliceguid':'Alice','bobguid':'Bob','carolguid':'Carol'}
# plain texts; the page encrypts them before anything else, so the server only ever has real PGP messages
TALK=[('aliceguid',1,'Old message you have read'),('me',2,'My answer'),('aliceguid',3,'Hi, is the laptop still available?'),('aliceguid',4,'I can pay today.\nDo you ship to Canada?'),
      ('bobguid',5,'Tracking is ABC123, thanks!'),('carolguid',6,'Second person here <b>&amp;</b> "quotes"'),('aliceguid',7,'Live message number one'),('aliceguid',8,'Live message number two')]
ITEMS={'new':('New order #AbCd for Gift card -> Monero swap','/order/AbCd/'),'paid':('Alice marked your order #EfGh for Laptop, as is as Payment confirmed','/order/EfGh/'),
       'review':('Bob reviewed order #IjKl for Gift card -> Monero swap','/order/IjKl/'),'forum':('New post by Carol in subscribed topic Monero challenges','/forum/topic/347/post/2832/'),
       'reply':('Alice replied to your post in topic Shipping tips','/forum/topic/29/post/84/')}
def kept(p): # a file of the site, from the cache, or fetched from it this one time
    f=os.path.join(CACHE,hashlib.md5(p.encode()).hexdigest())
    if not os.path.exists(f) or not os.path.getsize(f):
        b=urllib.request.urlopen(urllib.request.Request(LIVE+p,headers={'User-Agent':'Mozilla/5.0'}),timeout=25).read()
        if not b or b.lstrip()[:1]==b'<': raise OSError(p+' came back as something else than a script or style')
        open(f,'wb').write(b)
    return open(f,'rb').read()
def header():
    u=any(S['unread'].values()); it=[ITEMS[k] for k in S['items']]
    return f'''<div class="header"><ul><li class="header-nav-link header-nav-link-notifications"><label><img class="icon-{'unread' if it else 'read'}"></label></li>
<li class="header-nav-link header-nav-link-messages"><a href="{SITE}/messenger/"><img class="icon-{'unread' if u else 'read'}"></a></li><li><a href="{SITE}/user/Kevin/">Profile</a></li></ul>
<div class="header-notifications"><p>{len(it)} unread notifications:</p><ul>{''.join(f'<li><a href="{SITE}{l}">{t}</a></li>' for t,l in it)}</ul></div></div>'''
def order(id):
    note='Please ship to 12 Example Street,\nTestville. Ring twice.' if id=='AbCd' else '-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----'
    a=lambda n,v:f'<div class="order-page-attribute-name"> {n} </div><div class="order-page-attribute-value">{v}</div>'
    return f'''<div class="order-page-header"><h2 class="no-padding"> Order #{id} from Alice </h2></div><div class="order-page-info-mini"><div class="order-page-category"> Buy XMR </div>
<div class="order-page-mini-title"> Gift card -&gt; Monero swap </div><div class="order-page-price"> $50.00 </div><div class="order-page-price-xmr"> (0.14 XMR) </div></div>
<div class="order-page-attribute">{a('Location',' United States ')}{a('Order note',f'<pre class="pgp-message">{note}</pre>')}</div><div class="order-page-attribute">{a('Payment',' Cash App ')}{a('XMR amount (includes fee)',' 0.1412 XMR ')}{a('Monero address','8'*95)}{a('TXID','')}</div>
<div class="view-order-status"><div class="view-order-status-tag"> Paid </div><div class="view-order-status-desc"> Waiting for you to accept the order </div></div>'''
def sales():
    return '<table>'+''.join(f'''<tr class="my-sales-tr"><td class="my-sales-td-guid"> #{i} </td><td class="my-sales-td-status"><div class="my-sales-status-tag"> Paid </div><div class="my-sales-status-description"> Waiting for you to accept the order </div></td>
<td class="my-sales-td-product"><div class="my-sales-product-title"> Gift card -&gt; Monero swap </div></td><td class="my-sales-td-price"><div class="my-sales-price"> $50.00 </div></td><td class="my-sales-td-publisher"><div class="my-sales-publisher-username"> Alice </div></td><td><a href="{SITE}/order/{i}/">View</a></td></tr>''' for i in ('AbCd','EfGh'))+'</table>'
REVIEWS='''<div class="reviews-container"><div class="review"><div class="review-header"><div class="review-username"><div><a href="/user/Bob/"> Bob </a></div><div class="review-stats"> 5 (5) </div></div><div class="review-stars"><img><span> 5 </span></div></div>
<div class="review-content"> Fast and friendly, thank you! </div><div class="review-reply"><div class="review-content"> cheers </div></div></div></div>'''
def post(id): return f'<div class="forum-post" id="post_{id}"><div class="forum-post-username"><a>Carol</a></div><div class="forum-post-message-content">I <b>finished</b> the third challenge today, who else did?</div></div>'
LIBS='lib/ed25519-keygen lib/scure-base lib/noble-ciphers lib/noble-curves lib/noble-hashes lib/openpgp.min messenger/actions messenger/api messenger/chatbox messenger/dom-utils messenger/pgp-utils messenger/formatting messenger/indexed-db messenger/websocket'.split()
def messenger():
    return header()+'''<div id="login" class="msg-page" style="display:none">login</div><div id="register" class="msg-page" style="display:none"></div><div id="switch_login" class="msg-page" style="display:none"></div><div id="switch_register" class="msg-page" style="display:none"></div>
<div id="messenger" class="msg-page" style="display:none"><div id="messenger_sidebar"><div id="convos_none"></div><div id="convos_container"></div></div><div id="messenger_main"><div class="msg-chatbox"><div id="messages_container"></div></div></div></div><div id="backup_menu"></div>
<button id="convo_template" class="msg-convo" style="display:none"><img class="msg-convo-avatar"><span class="msg-convo-username"></span><span class="msg-convo-date"></span><span class="msg-convo-badges"></span></button>
<script>var messenger_globals={user_guid:"'''+S['guid']+'''",username:'Kevin',avatar:'x',badges:'[]'},message_store={};</script>'''+''.join(f'<script src="/js/{l}.js"></script>' for l in LIBS)+'''<script>
window.addEventListener('load',async()=>{ await m_indexed_db_connect(); const st=await (await fetch('/__state')).json(), guid=messenger_globals.user_guid;
 if(st.key){ let mine=await m_indexed_db_query('select','pgp_info',guid);
  if(!mine){ const k=await generate_pgp_key('me'); mine={guid,my_public_key:k.public_key,my_private_key:k.private_key,my_passphrase:k.passphrase}; await m_indexed_db_query('insert','pgp_info',mine) }
  if(!st.ready){ const pub=await pgp_prepare_public_key(mine.my_public_key), prv=await pgp_prepare_private_key(mine.my_private_key,mine.my_passphrase), keys={}, out=[];
   for(const g of Object.keys(st.people)){ const k=await generate_pgp_key(g); keys[g]={text:k.public_key,pub:await pgp_prepare_public_key(k.public_key),prv:await pgp_prepare_private_key(k.private_key,k.passphrase)} }
   for(const [who,id,text] of st.talk){ const other=who==='me'?'aliceguid':who; out.push([who,id,await pgp_encrypt_message(text,[pub,keys[other].pub],who==='me'?prv:keys[who].prv)]) }
   await fetch('/__messages',{method:'POST',body:JSON.stringify({keys:Object.fromEntries(Object.entries(keys).map(([g,k])=>[g,k.text])),out})}) } }
 await websocket_connect(); await action_init(); window.started=true; })</script>'''
def push(o): # through Google, as the site does. A subscription in o goes before the one that signed up last.
    import webpush
    to=o.get('to') or S.get('push')
    if not to: return 'nobody signed up'
    r=webpush.send(to,{'title':o.get('title','XmrBazaar'),'body':o['body'],'data':{'link':o.get('link',SITE+'/'),'recipient':o.get('recipient',S['guid'])}},os.environ['PUSH_KEY'],o.get('urgency','normal'))
    S['log'].append(f'sent a push, Google said {r}')
    if str(r)[:3] in ('404','410') and to==S.get('push'): S['push']=None; S['log'].append('sign-up thrown away')
    return r
def pwa(cookie):
    on='session=yes' in (cookie or '')
    return f'''<script>var pwa_globals = {{ user_guid: '{S['guid'] if on else 'guest'}', session_name: '{'name1' if on else ''}', session_token: '{'token1' if on else ''}', push_enabled: '{S.get('allowed','enabled') if on else 'disabled'}' }}</script>'''
def convos():
    return [{'partner':g,'username':PEOPLE[g],'avatar':'x','public_key':S['secret']['keys'][g],'last_updated':S['last'].get(g,1000),'unread':S['unread'].get(g,0),'badges':'[]'} for g in PEOPLE]+(
        [{'partner':'groupguid','username':'','avatar':'x','public_key':S['secret']['keys']['bobguid'],'last_updated':3000,'unread':S['unread']['groupguid'],'badges':'[]'}] if S['unread'].get('groupguid') else []) # a group has no name of its own
def messages(g):
    top=S.get('upto',6); r=[]
    for who,id,c in S['secret']['out']:
        if id>top or (g!=who and not (who=='me' and g=='aliceguid')): continue
        r.append({'id':id,'sender':S['guid'] if who=='me' else who,'recipient':g if who=='me' else S['guid'],'content':c,'date':1000+id})
    return r[::-1][:10]
CHAT="""<div id="messenger" class="msg-page"><div id="messenger_main" class="three-quarters msg-mobile-show"><div class="msg-box"><div class="msg-details"><h2 class="msg-title-username text-username">Alice</h2></div>
<div class="msg-messenger-container"><div class="msg-chatbox"><div id="messages_container">"""+"".join(f'<div class="msg-message msg-{who}"><div class="msg-message-body"><div class="msg-message-content">{text}</div><div class="msg-message-meta">Dec 23, 10:0{i%10}</div></div></div>' for i,(who,text) in enumerate([("partner","Hi, is the laptop still available?"),("mine","Yes, ships tomorrow"),("partner","Great, do you ship to Canada?"),("mine","Sure, tracked and insured")]*5))+"""</div></div>
<form class="msg-send-message" onsubmit="return false"><textarea class="msg-enter-message" placeholder="Type a message"></textarea></form></div></div></div></div>"""
LIST='<div id="messenger" class="msg-page"><div id="messenger_sidebar" class="quarter msg-mobile-show"><div class="msg-search-username"><input class="msg-search-username-input" placeholder="Username"></div><div class="convos-container">'+''.join(f'<button class="msg-convo {"msg-convo-unread" if i==1 else ""}" style="display:block"><span class="msg-convo-user-info"><span class="msg-convo-username">{n}</span><span class="msg-convo-date">Dec 23</span></span></button>' for i,n in enumerate(['Alice','Bob','Carol','Dave','Erin','Frank','Grace','Heidi']))+'</div></div></div>'
def looks(order,names=False,mode='dark'): # the site has a light and a dark version, and the app asks for the one that fits the theme
    b=urllib.request.urlopen(urllib.request.Request(LIVE+'/about/',headers={'User-Agent':'Mozilla/5.0','Cookie':'dark_mode='+mode}),timeout=25).read().decode()
    i=b.index('class="main"'); i=b.index('>',i)+1; j=b.index('class="footer',i) if 'class="footer' in b[i:] else b.index('</body>',i); j=b.rindex('<',0,j)
    return (b[:i]+f'<link rel="stylesheet" href="{LIVE}/css/messenger.css">'+(LIST if names else CHAT)+'</div>'+b[j:]).replace(LIVE+'/css/',SITE+'/css/')
class R(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,*a): pass
    def send(self,code,body,kind='text/html; charset=utf-8'):
        b=body.encode() if isinstance(body,str) else body
        self.send_response(code); self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(b))); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        b=self.rfile.read(int(self.headers.get('Content-Length',0))).decode()
        if self.path=='/__messages': S['secret']=json.loads(b); S['ready']=True; return self.send(200,'ok')
        if self.path=='/__set': S.update(json.loads(b)); return self.send(200,'ok')
        if self.path=='/__push':
            who,id,c=[x for x in S['secret']['out'] if x[1]==int(b)][0]; S['unread'][who]=S['unread'].get(who,0)+1; S['last'][who]=int(time.time()); S['upto']=max(S.get('upto',6),id); n=0
            for p in list(S['socks']):
                try: p({'id':999999,'sender':who,'message':{'id':id,'sender':who,'recipient':S['guid'],'content':c,'date':int(time.time()),'status':'unread'}}); n+=1
                except Exception: S['socks'].remove(p)
            return self.send(200,str(n))
        if self.path=='/__hangup':
            for p in list(S['socks']): S['socks'].remove(p); p.hangup()
            return self.send(200,'ok')
        if self.path.startswith('/update-messenger'): return self.send(200,'{"status":"success","message":"ok"}','application/json')
        if self.path=='/api/push': return self.signs_up(dict(urllib.parse.parse_qsl(b)))
        if self.path=='/__webpush': return self.send(200,str(push(json.loads(b))))
        self.send(200,'ok')
    def signs_up(self,form):
        S['log'].append('push '+form['action']+('' if form['user_guid']==S['guid'] and form['session_token']=='token1' else ' WRONG ACCOUNT'))
        if S.get('pushcode'): return self.send(S['pushcode'],'no')
        if form['action']=='unsubscribe': S['push']=None
        else: S['push']=json.loads(form['subscription'])
        self.send(200,'ok')
        if form['action']=='register': push({'body':'You will now receive push notifications.'})
        if form['action']=='test': push({'body':'This is a test notification.'})
    # The messenger's socket, as far as the tests need it.
    def ws(self):
        a=base64.b64encode(hashlib.sha1((self.headers['Sec-WebSocket-Key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
        self.wfile.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+a+'\r\n\r\n').encode()); self.wfile.flush()
        def push(o):
            b=json.dumps(o).encode(); self.wfile.write(bytes([129])+(bytes([len(b)]) if len(b)<126 else bytes([126])+struct.pack('>H',len(b)) if len(b)<65536 else bytes([127])+struct.pack('>Q',len(b)))+b); self.wfile.flush()
        def hangup():
            try: self.connection.shutdown(socket.SHUT_RDWR)
            except OSError: pass
        push.hangup=hangup; S['socks'].append(push); S['log'].append('ws open')
        try:
            while True:
                h=self.rfile.read(2)
                if len(h)<2 or h[0]&15==8: break
                n=h[1]&127
                if n==126: n=struct.unpack('>H',self.rfile.read(2))[0]
                k=self.rfile.read(4); b=bytes(c^k[i%4] for i,c in enumerate(self.rfile.read(n)))
                if h[0]&15!=1: continue
                m=json.loads(b); c=m.get('content',''); r='ok'; S['log'].append('ws '+c+('' if 'BEGIN PGP' in m.get('signature','') else ' UNSIGNED'))
                if self.path=='/ws/tb/': # the trollbox, asked by the app itself. Newest last, like a test writes them.
                    n,skip=map(int,c.split(' ')[1:3]); all=S.get('trollbox',[]); r=all[::-1][skip:skip+n][::-1]
                elif c=='fetch_convos_list': r=convos()
                elif c.startswith('fetch_messages'):
                    g=c.split(' ')[1]; r=messages(g)
                    if S['fetchmarks']: S['unread'][g]=0
                elif c.startswith('mark_as_read'): S['unread'][c.split(' ')[1]]=0
                push({'id':m['id'],'status':'success','message':{'content':r}})
        except Exception: pass
        if push in S['socks']: S['socks'].remove(push)
        S['log'].append('ws closed'); self.close_connection=True
    def do_GET(self):
        p=self.path.split('?')[0]
        if p in ('/ws/msg/','/ws/tb/') and self.headers.get('Upgrade'): return self.ws()
        if p.startswith('/wishlist/') and '/wishlist/' in S.get('pages',{}): p='/wishlist/' # whoever it belongs to
        if p in S.get('pages',{}): # pages that a test made up, see features.py
            S['log'].append('GET '+p+('' if self.headers.get('Cookie') else ' guest')); body=S['pages'][p].replace(LIVE,SITE)
            return self.send(200,body.replace('class="dark-mode"','class="light-mode"') if 'dark_mode=light' in (self.headers.get('Cookie') or '') else body)
        if S.get('pages') and re.search(r'\.(png|jpe?g|svg|webp)$',p): return self.send(200,'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"><rect width="200" height="140" fill="#888"/></svg>','image/svg+xml')
        if p=='/__state': return self.send(200,json.dumps({'push':S.get('push'),'key':S['key'],'unread':S['unread'],'ready':S['ready'],'people':PEOPLE,'talk':TALK}),'application/json')
        if p=='/__latest': S['log'].append('latest '+str(self.headers.get('User-Agent'))); self.send_response(302); self.send_header('Location',SITE+('/__renamed' if S.get('moved') else '/releases/tag/'+S.get('tag','v0.1.9-alpha'))); self.send_header('Content-Length','0'); self.end_headers(); return
        if p=='/__renamed': self.send_response(302); self.send_header('Location','/new/releases/tag/'+S.get('tag','v0.1.9-alpha')); self.send_header('Content-Length','0'); self.end_headers(); return
        if p=='/__apk':
            b=open(os.environ.get('NEW_APK','new.apk'),'rb').read(); S['log'].append('apk '+str(self.headers.get('User-Agent'))); self.send_response(200); self.send_header('Content-Length',str(len(b))); self.end_headers()
            n=len(b)//2 if S.get('cut') else len(b)
            for i in range(0,n,200000): self.wfile.write(b[i:min(n,i+200000)]); self.wfile.flush(); time.sleep(.12)
            self.close_connection=True; return
        if p=='/__log': l=S['log']; S['log']=[]; return self.send(200,json.dumps(l),'application/json')
        if p.startswith('/css/'):
            return self.send(200,kept(p).replace(b'url(/',b'url('+LIVE.encode()+b'/'),'text/css')
        if p.startswith('/js/'):
            return self.send(200,kept(p).replace(b'"https://xmrbazaar.com/ws/',f'"ws://localhost:{PORT}/ws/'.encode()).replace(LIVE.encode(),SITE.encode()),'text/javascript')
        S['log'].append('GET '+p+('' if self.headers.get('Cookie') else ' guest'))
        w=lambda b:self.send(200,'<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>Stand-in</title></head><body>'+b+'</body></html>')
        if p in ('/messenger/look/','/messenger/list/','/order/look/'): return self.send(200,looks(p.startswith('/order'),'list' in p,'light' if 'dark_mode=light' in self.headers.get('Cookie','') else 'dark'))
        if p.startswith('/messenger/'): return w(messenger())
        if p=='/my-sales/': return w(header()+sales())
        if p=='/my-purchases/': return w(header()+'<table></table>')
        m=re.match(r'/order/(\w+)/$',p)
        if m:
            if S['ordermarks']: S['items']=[k for k in S['items'] if ITEMS[k][1]!=p]
            return w(header()+order(m[1]))
        m=re.match(r'/forum/topic/\d+/post/(\d+)/$',p)
        if m: return w(header()+post(m[1]))
        if p=='/user/Kevin/': return w(header()+REVIEWS)
        if p=='/about/': return w(header()+'<h1>Stand-in</h1>'+pwa(self.headers.get('Cookie')))
        if p.startswith('/user/') or p in ('/','/about/'): return w(header()+'<h1>Stand-in</h1>')
        self.send(404,'nothing')
def start():
    http.server.ThreadingHTTPServer.handle_error=lambda *a:None
    s=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),R); s.daemon_threads=True; threading.Thread(target=s.serve_forever,daemon=True).start(); return s
def fetch(): # all the scripts a messenger page needs, one after another, for a computer that has none of them yet
    for l in LIBS:
        try: print(f'/js/{l}.js',len(kept(f'/js/{l}.js')),'bytes',flush=True)
        except Exception as e: raise SystemExit(f"xmrbazaar.com didn't give out /js/{l}.js: {e}. This says nothing about the app. Run it again later.")
        time.sleep(1.5+random.random()*2)
if __name__=='__main__':
    if sys.argv[1:]==['fetch']: fetch()
    else: start(); print('up',flush=True); time.sleep(float(sys.argv[1]) if len(sys.argv)>1 else 3000)
