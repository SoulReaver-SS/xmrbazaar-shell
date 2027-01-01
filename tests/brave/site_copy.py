"""Stands in for xmrbazaar.com: public pages that pages.py fetched, a made up account, and the site's own files, fetched once and kept.
With PAGES=made_up in the environment the pages are those of site_pages.py, and nothing at all comes from the site."""
import http.server,ssl,threading,os,re,json,urllib.request,hashlib
H=os.path.dirname(os.path.abspath(__file__)); W=os.path.join(H,'cache','pages'); K=os.path.join(H,'cache','files'); os.makedirs(K,exist_ok=True)
MADE_UP=os.environ.get('PAGES')=='made_up'
if MADE_UP: import site_pages; W=os.path.join(H,'cache','made_up'); site_pages.write(W)
PAGES={'/':'home.html','/user/SoulReaver/':'user.html','/listing/TEST/':'listing.html','/forum/topic/29/':'topic.html','/search/':'search.html','/forum/':'forum.html','/forum/discussion/':'section.html'}

def certificate():
    '''A throwaway one for this machine. The test browser is told to accept it.'''
    both=os.path.join(H,'cache','certificate.pem')
    if not os.path.exists(both):
        import subprocess
        k,c,new=[f'{both}.{os.getpid()}.{x}' for x in ('key','cert','new')]
        subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','3650','-subj','/CN=xmrbazaar.com','-keyout',k,'-out',c],check=True,capture_output=True)
        with open(new,'w') as f: f.write(open(k).read()+open(c).read())
        os.remove(k); os.remove(c); os.replace(new,both) # in one go, for tests that start at the same moment
    return (both,)
S={'log':[],'account':None,'pages':{},'posts':[]}
def header():
    a=S['account']; I='https://xmrbazaar.com/img/icons/'
    if a is None: return '<ul class="header-nav-links"><li class="header-nav-link header-nav-link-login"><a href="https://xmrbazaar.com/login/"> Login </a></li></ul>',''
    n=a.get('items',[]); u=a.get('messages')
    links=f'''<ul class="header-nav-links"><li class="header-nav-link header-nav-link-notifications"><label class="pointer" for="header_notifications_toggle"><img class="header-nav-link-img icon-{'unread' if n else 'read'}" src="{I}icon_notifications_read.png"></label></li>
    <li class="header-nav-link header-nav-link-messages"><a href="https://xmrbazaar.com/messenger/"><img class="header-nav-link-img icon-{'unread' if u else 'read'}" src="{I}icon_message.png"></a></li>
    <li class="header-nav-link header-nav-link-profile"><a href="https://xmrbazaar.com/user/Me/"><img class="header-nav-link-avatar img-avatar" src="https://xmrbazaar.com/img/avatars/default2.jpeg"></a></li></ul>'''
    drop=f'<p> {len(n)} unread notifications: </p><ul>'+''.join(f'<li><a href="{l}"> {t} </a></li>' for t,l in n)+'</ul>' if n else '<p> No unread notifications </p>'
    return links,drop
def account(html,light):
    if light: html=html.replace('class="dark-mode"','class="light-mode"')
    links,drop=header()
    if S['account'] is not None:
        html=re.sub(r'<ul class="header-nav-links">.*?</ul>',lambda m:links,html,count=1,flags=re.S)
        html=re.sub(r'(<div class="header-notifications">).*?(</div>)',lambda m:m[1]+drop+m[2],html,count=1,flags=re.S)
    return html
def about():
    links,drop=header(); return f'<html class="dark-mode"><body><div class="header"><div class="header-nav">{links}<div class="header-notifications">{drop}</div></div></div><h1>About</h1></body></html>'
KIND={'svg':'image/svg+xml','css':'text/css','js':'text/javascript','png':'image/png','jpg':'image/png','jpeg':'image/png'}
def picture(path): # a small gray one for everything that is a picture
    import base64
    if path.endswith('.svg'): return '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"><rect width="200" height="140" fill="#888"/></svg>'
    return base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAAAAACMmsGiAAAADklEQVR4nGPoAAIGVAIAVRQIgd2i6LIAAAAASUVORK5CYII=') if KIND.get(path.rsplit('.')[-1],'').startswith('image') else ''
class R(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,*a): pass
    def send(self,code,body,kind='text/html; charset=utf-8',more=()):
        if isinstance(body,str): body=body.encode()
        self.send_response(code); self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(body)))
        for k,v in more: self.send_header(k,v)
        self.end_headers(); self.wfile.write(body)
    def do_POST(self):
        n=int(self.headers.get('Content-Length',0)); sent=self.rfile.read(n).decode(); S['posts'].append([self.path,sent[:200]])
        a=S.get('answer'); a=a and a(self.path,sent) # a test can say what the site answers: a page, (code, page), or None for no answer at all
        if a is None and S.get('answer'): self.connection.shutdown(2); self.close_connection=True; return
        self.send(*(a if isinstance(a,tuple) else (200,a or 'ok')))
    # The trollbox and the messenger, as far as the tests need them.
    def ws(self):
        import base64,struct
        a=base64.b64encode(hashlib.sha1((self.headers['Sec-WebSocket-Key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
        self.wfile.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+a+'\r\n\r\n').encode()); self.wfile.flush()
        me={'open':True,'got':[]}; S.setdefault('ws',[]).append(me)
        def push(o):
            b=json.dumps(o).encode(); self.wfile.write(bytes([129])+(bytes([len(b)]) if len(b)<126 else bytes([126])+struct.pack('>H',len(b)))+b); self.wfile.flush()
        me['push']=push; me['drop']=lambda: self.connection.shutdown(2)
        M={'alpha1':[{'id':1,'sender':'alpha1','recipient':'me1','content':'one, ask @SoulReaver','date':1}],'beta1':[{'id':5,'sender':'beta1','recipient':'me1','content':'hey','date':5}]}
        try:
            while True:
                h=self.rfile.read(2)
                if len(h)<2 or h[0]&15==8: break
                n=h[1]&127
                if n==126: n=struct.unpack('>H',self.rfile.read(2))[0]
                k=self.rfile.read(4); b=bytes(c^k[i%4] for i,c in enumerate(self.rfile.read(n)))
                if h[0]&15!=1: continue
                m=json.loads(b); c=m.get('content',''); me['got'].append(c); r=[]
                if S.get('silent'): continue # a connection that is gone, and nobody said so
                if c=='fetch_convos_list': r=[{'partner':g,'username':u,'avatar':'x','public_key':'k','last_updated':d,'unread':0,'badges':'[]'} for g,u,d in (('alpha1','Alpha',2),('beta1','Beta',5))]
                elif c.startswith('fetch_messages') and self.path=='/ws/tb/':
                    n,at=map(int,c.split(' ')[1:3]); r=S.get('trollbox',[])[::-1][at:at+n][::-1]; me['who']=[m.get('user_guid'),m.get('session_token'),self.headers.get('Cookie'),self.headers.get('Origin')] # newest last, like a test writes them
                elif c.startswith('fetch_messages'): r=M[c.split(' ')[1]]
                push({'id':m['id'],'status':'success','message':{'content':r}})
        except Exception: pass
        me['open']=False; self.close_connection=True
    def do_GET(self):
        if self.path in ('/ws/msg/','/ws/tb/') and self.headers.get('Upgrade'): return self.ws()
        path=self.path.split('?')[0]; c=self.headers.get('Cookie','')
        if not re.search(r'\.(css|js|png|svg|webp|jpg|woff2?|ico|json|webmanifest)$',path): S['log'].append([self.path,c,self.headers.get('Sec-Fetch-Mode','')])
        inside='session=yes' in c; was=S['account']
        if path=='/about/':
            if S.get('down'): return self.send(503,'busy')
            if not inside and S['account'] is not None: S['account']=None; body=about(); S['account']=was; return self.send(200,body)
            return self.send(200,about())
        if path=='/login-now/': return self.send(200,'in',more=[('Set-Cookie','session=yes; Path=/; Secure; HttpOnly; SameSite=Lax')])
        if S.get('hook'):
            r=S['hook'](self.path)
            if r: return self.send(*r)
        if S.get('forum') and path.startswith('/forum/'): c2,b2=S['forum'].page(path); return self.send(c2,b2)
        if path in S['pages']:
            p=S['pages'][path]; return self.send(*(p if isinstance(p,tuple) else (200,p.replace('class="dark-mode"','class="light-mode"') if p and 'dark_mode=light' in c else p)))
        if path in PAGES:
            f=os.path.join(W,PAGES[path])
            return self.send(200,account(open(f,encoding='utf8').read(),'dark_mode=light' in c),more=[('Cache-Control','no-store')])
        if re.search(r'\.(css|js|png|svg|webp|jpg|jpeg|woff2?|ico)$',path):
            f=os.path.join(K,hashlib.md5(self.path.encode()).hexdigest())
            if MADE_UP and path.startswith('/js/') and os.path.exists(kept:=os.path.join(H,'..','cache',hashlib.md5(path.encode()).hexdigest())): return self.send(200,open(kept,'rb').read(),KIND['js']) # the messenger's own, see standin.py
            if MADE_UP: return self.send(200,picture(path),KIND.get(path.rsplit('.')[-1],'text/plain'),more=[('Cache-Control','max-age=600')])
            if not os.path.exists(f):
                try:
                    r=urllib.request.urlopen(urllib.request.Request('https://xmrbazaar.com'+self.path,headers={'User-Agent':'Mozilla/5.0'}),timeout=20); b=r.read(); t=r.headers.get('Content-Type','')
                except Exception as e: b=b''; t='text/plain'
                open(f,'wb').write(b); open(f+'.t','w').write(t)
            return self.send(200,open(f,'rb').read(),open(f+'.t').read(),more=[('Cache-Control','max-age=600')])
        self.send(404,'nothing here')
def start(port=int(os.environ.get('PORT','8443'))):
    http.server.ThreadingHTTPServer.handle_error=lambda *a:None
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),R); x=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); x.load_cert_chain(*certificate())
    s.socket=x.wrap_socket(s.socket,server_side=True); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
