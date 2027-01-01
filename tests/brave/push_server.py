"""The pretend push server for push.py and native_log.py, an account page that says who is logged in, and a browser that may use
its real push service. With PAGES=made_up the address is pretend too, so nothing goes to Google."""
import asyncio,json,os,urllib.parse,browser,site_copy as srv
S=srv.S; real=browser.subprocess.Popen; bad=[]
def t(n,got,want=True):
    ok=got==want; print(' ok ' if ok else 'FAIL',n,'' if ok else (got,want)); ok or bad.append(n)
ALLOWED={'on':True}
def popen(a,*r,**k): # the switch "Use Google services for push messaging", and no other address than ours and the push service's
    if '--headless=new' in a:
        f=[x for x in a if x.startswith('--user-data-dir=')][0].split('=',1)[1]+'/Default/Preferences'; p=json.load(open(f)); p['brave']={'gcm':{'channel_status':ALLOWED['on']}}; json.dump(p,open(f,'w'))
        a=['--host-resolver-rules=MAP xmrbazaar.com 127.0.0.1:%s'%os.environ['PORT'] if x.startswith('--host-resolver-rules') else x for x in a]
    return real(a,*r,**k)
browser.subprocess.Popen=popen
workers=[]; plain=json.loads
def loads(s,*a,**k):
    r=plain(s,*a,**k)
    if isinstance(r,dict) and str(r.get('method',''))=='ServiceWorker.workerRegistrationUpdated': workers.extend((x['registrationId'],x['scopeURL']) for x in r['params']['registrations'])
    return r
json.loads=loads
me={'user_guid':'guest','session_name':'guest','session_token':'guest','push_enabled':'disabled'}; page0=srv.about
srv.about=lambda: page0().replace('</body>',"<script>document.title='ran'</script><script>var pwa_globals = {\n"+''.join(f" {k}: '{v}',\n" for k,v in me.items())+'}</script></body>')
posts=[]; answer={'code':200}
def said(path,sent):
    if path!='/api/push': return 'ok'
    posts.append(dict(urllib.parse.parse_qsl(sent,keep_blank_values=True))); return (answer['code'],answer.get('words','done'))
S['answer']=said

# The part of the browser that gives out addresses, played by the worker itself. What arrives still comes through the browser's own tools.
PRETEND="""(()=>{let mine=null,n=0;const key=(b)=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(b))));
Object.assign(PushManager.prototype,{getSubscription:async()=>mine,subscribe:async()=>{const url='https://fcm.googleapis.com/fcm/send/pretend'+(++n),keys={p256dh:key(65),auth:key(16)};mine={endpoint:url,toJSON:()=>({endpoint:url,keys}),unsubscribe:async()=>{mine=null;return true}};return mine}});return 1})()"""
async def pretend(w):
    if os.environ.get('PAGES')=='made_up': await w.js(PRETEND)
