"""The pretend site of tests/standin.py, answering as https://xmrbazaar.com with a login cookie, for the throwaway Brave."""
import os,sys,ssl,threading,http.server,re
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(H,'..'))
import standin as X
from site_copy import certificate
X.SITE='https://xmrbazaar.com'; S=X.S
class R(X.R):
    def do_GET(s):
        p=s.path.split('?')[0]
        if p=='/login-now/':
            s.send_response(200); s.send_header('Set-Cookie','session=yes; Path=/; Secure; HttpOnly; SameSite=Lax'); s.send_header('Content-Length','2'); s.end_headers(); s.wfile.write(b'in'); return
        if p.startswith('/js/'):
            import hashlib,urllib.request
            f=os.path.join(X.CACHE,hashlib.md5(p.encode()).hexdigest())
            if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(X.LIVE+p,headers={'User-Agent':'Mozilla/5.0'}),timeout=25).read())
            return s.send(200,open(f,'rb').read(),'text/javascript')
        if p.startswith('/messenger/') and 'session=yes' not in (s.headers.get('Cookie') or ''):
            S['log'].append('messenger without a login'); s.send_response(302); s.send_header('Location','https://xmrbazaar.com/login/'); s.send_header('Content-Length','0'); s.end_headers(); return
        if p=='/login/': return s.send(200,'<html><body>please log in</body></html>')
        return super().do_GET()
def start(port=int(os.environ.get('PORT','8443'))):
    http.server.ThreadingHTTPServer.handle_error=lambda *a:None
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),R); x=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); x.load_cert_chain(*certificate()); s.daemon_threads=True
    s.socket=x.wrap_socket(s.socket,server_side=True); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
