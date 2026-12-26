"""The same as browser.py for Firefox: BROWSER=firefox python alerts.py. A throwaway profile without a window, your own Firefox is left alone.

Pages are driven through WebDriver BiDi, the extension's background part through the debugger. In there xmrbazaar.com leads to
site_copy.py or pretend.py on this machine, and every other address leads nowhere.
"""
import asyncio,json,subprocess,os,base64,shutil,sys,threading,time
import websockets, site_copy as srv
for out in (sys.stdout,sys.stderr): out.reconfigure(encoding='utf8',errors='replace')
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(H,exist_ok=True)
FF=True; EXT=os.environ.get('EXT',os.path.join(H,'..','..','..','build','firefox')); PORT=int(os.environ.get('PORT','8443'))
FIREFOX=os.environ.get('FIREFOX') or next((p for p in ('C:/Program Files/Mozilla Firefox/firefox.exe','/Applications/Firefox.app/Contents/MacOS/firefox','/usr/bin/firefox') if os.path.exists(p)),None) or sys.exit('Firefox was not found. Set FIREFOX to its program file.')

# Test browsers must never reach the real notifications of the computer. This copy also refuses what the real ones refuse.
MUTE="""{const all={};const real=chrome.notifications;const need=['type','iconUrl','title','message'];
real.create=async(id,o)=>{for(const k of need)if(!o[k])throw new Error('Some of the required properties are missing: '+k);for(const k in o)if(!need.includes(k))throw new Error('Firefox does not know '+k);all[id]=o;return id};real.clear=async(id)=>{const had=id in all;delete all[id];return had};real.getAll=async()=>Object.fromEntries(Object.keys(all).map(k=>[k,true]))}
"""
def quiet(ext):
    '''The copy to test: with silent alerts, and with its menus and buttons where a test can find them.'''
    to=os.path.join(H,'quietff%d'%PORT)
    if os.path.abspath(ext)==to: return ext
    shutil.rmtree(to,ignore_errors=True); shutil.copytree(ext,to)
    for f in os.listdir(to):
        if not f.endswith('.js'): continue
        s=open(to+'/'+f,encoding='utf8').read()
        if f=='background.js': a="'use strict';\n"; assert s.count(a)==1; s=s.replace(a,a+MUTE)
        open(to+'/'+f,'w',encoding='utf8',newline='\n').write(s.replace("mode: 'closed'","mode: 'open'"))
    return to

def plain(v):
    '''What the page answered, as Python has it.'''
    k,x=v.get('type'),v.get('value')
    if k in ('undefined','null'): return None
    if k in ('array','set','nodelist','htmlcollection'): return [plain(i) for i in x or []]
    if k in ('object','map'): return {a if isinstance(a,str) else str(plain(a)):plain(b) for a,b in x or []}
    if k=='number' and x in ('NaN','Infinity','-Infinity','-0'): return float(x)
    return x if x is not None else f'<{k}>'

# Roles and names the way a screen reader gets them, as far as the tests need it.
TREE="""(()=>{const out=[];window.__ax=[];const said=e=>[...e.childNodes].map(c=>c.nodeType===3?c.data:c.nodeType===1?(getComputedStyle(c).display==='inline'?'':' ')+said(c):'').join('');const name=e=>(e.getAttribute('aria-label')||[...(e.labels||[])].map(said).join(' ')||(e.getAttribute('aria-labelledby')||'').split(' ').map(i=>e.getRootNode().getElementById?.(i)?.textContent||'').join(' ')||said(e)||e.title||'').replace(/\\s+/g,' ').trim();
const walk=n=>{for(const c of n.childNodes){if(c.nodeType===3){const v=c.data.trim();if(v)out.push(['StaticText',v,-1,null]);continue}if(c.nodeType!==1||/^(script|style|template|noscript)$/i.test(c.tagName))continue;const s=getComputedStyle(c);if(s.display==='none'||s.visibility==='hidden'||c.getAttribute('aria-hidden')==='true')continue;
const t=c.tagName.toLowerCase(),r=c.getAttribute('role')||(t==='button'||t==='summary'?'button':t==='a'&&c.href?'link':/^h[1-6]$/.test(t)?'heading':t==='dialog'?'dialog':t==='iframe'?'Iframe':t==='input'&&c.type==='checkbox'?'checkbox':'');if(r)out.push([r,name(c),window.__ax.push(c)-1,r==='checkbox'?String(c.checked):null]);walk(c.shadowRoot||c)}};walk(document.documentElement);return JSON.stringify(out)})()"""
KEYS={'Escape':'\ue00c','Enter':'\ue007','Tab':'\ue004'}

class Tab:
    def __init__(s,b,context,url=''): s.b,s.sid,s.info=b,context,{'targetId':context,'url':url}
    async def js(s,e,ctx=None):
        r=await s.b.bidi('script.evaluate',expression=e,target={'context':s.sid},awaitPromise=True,userActivation=True)
        if r.get('type')=='exception': return 'EXC '+r['exceptionDetails']['text'][:500]
        return plain(r['result']) if 'result' in r else r
    async def shot(s,name,**k):
        r=await s.b.bidi('browsingContext.captureScreenshot',context=s.sid); open(os.path.join(H,'ff_'+name),'wb').write(base64.b64decode(r['data']))
    async def go(s,u,wait=1.2): await s.b.bidi('browsingContext.navigate',context=s.sid,url=s.b.home(u),wait='none'); await asyncio.sleep(wait+.4)
    async def act(s,*sources): await s.b.bidi('input.performActions',context=s.sid,actions=list(sources))
    async def click(s,x,y,button='left'):
        n={'left':0,'right':2}[button]; await s.act({'type':'pointer','id':'mouse','actions':[{'type':'pointerMove','x':round(x),'y':round(y)},{'type':'pointerDown','button':n},{'type':'pointerUp','button':n}]})
    async def hold(s,x,y,time=.9): await s.act({'type':'pointer','id':'mouse','actions':[{'type':'pointerMove','x':round(x),'y':round(y)},{'type':'pointerDown','button':0},{'type':'pause','duration':round(time*1000)},{'type':'pointerUp','button':0}]})
    async def type(s,text): await s.act({'type':'key','id':'keys','actions':[{'type':t,'value':KEYS['Enter'] if c=='\n' else c} for c in text for t in ('keyDown','keyUp')]})
    async def key(s,k,code=None): await s.type(KEYS.get(k,k))
    async def cmd(s,m,**k):
        '''The few commands of Brave's debugger that the tests use directly.'''
        if m=='Page.bringToFront': return await s.b.bidi('browsingContext.activate',context=s.sid)
        if m in ('Accessibility.enable','DOM.enable'): return {}
        if m=='Accessibility.getFullAXTree':
            r=await s.js(TREE); return {'nodes':[{'role':{'value':a},'name':{'value':b},'backendDOMNodeId':c,'properties':[{'name':'checked','value':{'value':d}}] if d else []} for a,b,c,d in (json.loads(r) if r and r[0]=='[' else [])]}
        if m=='DOM.scrollIntoViewIfNeeded': return await s.js("window.__ax[%d].scrollIntoView({block:'nearest'})"%k['backendNodeId'])
        if m=='DOM.getBoxModel':
            r=await s.js("(()=>{const r=window.__ax[%d].getBoundingClientRect();return r.width?[r.x,r.y,r.right,r.y,r.right,r.bottom,r.x,r.bottom]:null})()"%k['backendNodeId']); return {'model':{'content':r}} if isinstance(r,list) else {}
        if m=='Emulation.setDeviceMetricsOverride': return await s.b.bidi('browsingContext.setViewport',context=s.sid,viewport={'width':k['width'],'height':k['height']})
        if m=='Emulation.setTouchEmulationEnabled': return {}
        if m=='Input.dispatchTouchEvent':
            if k['type']=='touchEnd': return {}
            q=k['touchPoints'][0]; more={'width':2*q.get('radiusX',1),'height':2*q.get('radiusY',1)}
            return await s.act({'type':'pointer','id':'finger','parameters':{'pointerType':'touch'},'actions':[{'type':'pointerMove','x':round(q['x']),'y':round(q['y']),**more},{'type':'pointerDown','button':0,**more},{'type':'pointerUp','button':0}]})
        if m=='Runtime.evaluate': return {'result':{'objectId':k['expression']}} # to pick a file, below
        if m=='DOM.setFileInputFiles':
            f=k['files'][0]; return await s.js("(()=>{const i=%s,d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob('%s'),c=>c.charCodeAt(0))],'%s',{type:'image/png'}));i.files=d.files;i.dispatchEvent(new Event('change'))})()"%(k['objectId'],base64.b64encode(open(f,'rb').read()).decode(),os.path.basename(f)))
        raise SystemExit('not for Firefox: '+m)

class Background:
    '''The extension's background part. Expressions run there as if typed into its console.'''
    def __init__(s,b): s.b=b
    async def js(s,e,ctx=None):
        for _ in range(60):
            if s.b.console: break
            await asyncio.sleep(.1)
        r=await s.b.say(e)
        if r.get('hasException'): return 'EXC '+str(r.get('exceptionMessage'))[:500]
        if not isinstance(r.get('result'),dict): return r.get('result')
        if r['result'].get('type') in ('undefined','null'): return None
        r=await s.b.say('(async()=>{const v=JSON.stringify(await $_);return v===undefined?"null":v})()',True)
        if r.get('hasException'): return 'EXC '+str(r.get('exceptionMessage'))[:500]
        v=r['result']
        if isinstance(v,dict) and v.get('type')=='longString': v=(await s.b.rdp(v['actor'],'substring',start=0,end=v['length']))['substring']
        return json.loads(v) if isinstance(v,str) else v

# Like B in browser.py, so the same tests run in both. Pages go over WebDriver BiDi, the extension's background over Firefox's own debugger.
class B:
    debug=True
    def __init__(s): s.n=0; s.wait={}; s.ctx={}; s.errs=[]; s.logs=[]; s.console=None; s.asked={}; s.results={}; s.turns=[]; s.base='moz-extension://'
    async def start(s,size=(1920,1080),args=(),profile=None):
        global EXT; EXT=quiet(EXT); s.srv=srv.start(); s.size=size; s.prof=os.path.join(H,profile or 'profff%d'%PORT); shutil.rmtree(s.prof,ignore_errors=True); os.makedirs(s.prof)
        at=10000+PORT%1000*4; s.proxy=await asyncio.start_server(s.lead,'127.0.0.1',at)
        P={'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':at,'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':at,'network.proxy.socks_remote_dns':True,'app.update.auto':False,'datareporting.policy.dataSubmissionEnabled':False,
          'toolkit.telemetry.enabled':False,'browser.shell.checkDefaultBrowser':False,'devtools.debugger.remote-enabled':True,'devtools.chrome.enabled':True,'devtools.debugger.prompt-connection':False,'alerts.useSystemBackend':False,'extensions.update.enabled':False,
          'browser.startup.homepage_override.mstone':'ignore','extensions.webextOptionalPermissionPrompts':False,**getattr(s,'prefs',{})}
        open(s.prof+'/user.js','w').write(''.join(f'user_pref({json.dumps(k)},{json.dumps(v)});\n' for k,v in P.items()))
        s.p=subprocess.Popen([FIREFOX,'-headless','-no-remote','-profile',s.prof,'--remote-debugging-port',str(at+1),'--start-debugger-server',str(at+2)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env={**os.environ,'MOZ_REMOTE_ALLOW_SYSTEM_ACCESS':'1','MOZ_HEADLESS_WIDTH':str(size[0]),'MOZ_HEADLESS_HEIGHT':str(size[1]+90)})
        def late(): print('TIME UP',flush=True); s.kill(); os._exit(3)
        s.timer=threading.Timer(float(os.environ.get('LIMIT','55')),late); s.timer.daemon=True; s.timer.start()
        for _ in range(100):
            try: s.ws=await websockets.connect(f'ws://127.0.0.1:{at+1}/session',max_size=None); break
            except Exception: await asyncio.sleep(.2)
        asyncio.create_task(s.read()); v=await s.bidi('session.new',capabilities={'alwaysMatch':{'acceptInsecureCerts':True}}); await s.bidi('session.subscribe',events=['log.entryAdded'])
        await s.load(EXT); s.id=s.addon
        if not s.debug: # the background part may sleep, as it does for everyone
            while not (t:=[x['url'] for x in await s.targets() if x['url'].startswith('moz-extension')]): await asyncio.sleep(.2)
            s.base='/'.join(t[0].split('/')[:3])+'/'; return v['capabilities']['browserVersion']
        for _ in range(50):
            try: s.r,s.w=await asyncio.open_connection('127.0.0.1',at+2,limit=1<<26); break
            except OSError: await asyncio.sleep(.2)
        await s.packet(); asyncio.create_task(s.hear())
        a=next(x for x in (await s.rdp('root','listAddons'))['addons'] if x['id']==s.addon); s.descriptor=a['actor']; w=await s.rdp(a['actor'],'getWatcher'); await s.rdp(w['actor'],'watchTargets',targetType='frame')
        s.base=await Background(s).js("chrome.runtime.getURL('')"); return v['capabilities']['browserVersion']
    async def load(s,path): s.addon=(await s.bidi('webExtension.install',extensionData={'type':'path','path':os.path.abspath(path)}))['extension']
    async def cmd(s,m,**k):
        assert m=='Extensions.loadUnpacked',m; s.console=None; await s.load(EXT)
    def home(s,u): return s.base+u.split('/',3)[3] if u.startswith('chrome-extension://') else u
    async def lead(s,r,w):
        '''xmrbazaar.com to this machine, everything else nowhere.'''
        try:
            head=await r.readuntil(b'\r\n\r\n')
            if not head.startswith(b'CONNECT xmrbazaar.com:443'): w.write(b'HTTP/1.1 502 Nowhere\r\nContent-Length: 0\r\n\r\n'); await w.drain(); w.close(); return
            r2,w2=await asyncio.open_connection('127.0.0.1',PORT); w.write(b'HTTP/1.1 200 OK\r\n\r\n')
            async def pipe(a,b):
                try:
                    while d:=await a.read(65536): b.write(d); await b.drain()
                except Exception: pass
                finally: b.close()
            await asyncio.gather(pipe(r,w2),pipe(r2,w))
        except Exception: w.close()
    async def bidi(s,m,**k):
        s.n+=1; f=asyncio.get_event_loop().create_future(); s.wait[s.n]=f; await s.ws.send(json.dumps({'id':s.n,'method':m,'params':k})); return await asyncio.wait_for(f,40)
    async def read(s):
        try:
            async for raw in s.ws:
                r=json.loads(raw)
                if r.get('id') is not None:
                    f=s.wait.pop(r['id'],None)
                    if f and not f.done(): f.set_result(r.get('result') if r['type']=='success' else {'error':r.get('message')})
                elif r.get('method')=='log.entryAdded':
                    p=r['params']
                    if p['type']=='javascript': s.errs.append(p['text'][:400])
                    elif p['level'] in('error','warn'): s.logs.append(p['text'][:300])
        except websockets.exceptions.ConnectionClosed: pass
    async def packet(s): return json.loads(await s.r.readexactly(int((await s.r.readuntil(b':'))[:-1])))
    async def hear(s):
        try:
            while True:
                p=await s.packet(); k=p.get('type')
                if k=='target-available-form':
                    t=p['target']
                    if 'background' in t.get('url',''): s.console=t['consoleActor']
                elif k=='target-destroyed-form':
                    if p['target'].get('consoleActor')==s.console: s.console=None
                elif k=='evaluationResult':
                    f=s.results.pop(p['resultID'],None)
                    if f: f.set_result(p)
                    else: s.results[p['resultID']]=p
                elif k is None or 'error' in p:
                    q=s.asked.get(p['from'])
                    if q: q.pop(0).set_result(p)
        except (asyncio.IncompleteReadError,ConnectionError): pass
    async def rdp(s,to,kind,**k):
        f=asyncio.get_event_loop().create_future(); s.asked.setdefault(to,[]).append(f); d=json.dumps({'to':to,'type':kind,**k}).encode(); s.w.write(str(len(d)).encode()+b':'+d); r=await asyncio.wait_for(f,40)
        if 'error' in r: raise RuntimeError(str(r)[:300])
        return r
    async def say(s,text,wait=False):
        i=(await s.rdp(s.console,'evaluateJSAsync',text=text,**({'mapped':{'await':True}} if wait else {})))['resultID']
        got=s.results.pop(i,None)
        if got is None: f=s.results[i]=asyncio.get_event_loop().create_future(); got=await asyncio.wait_for(f,40)
        return got
    async def worker(s): return Background(s)
    async def targets(s):
        out=[]
        def add(list_,kind):
            for c in list_: out.append({'type':kind,'url':c['url'],'targetId':c['context']}); add(c['children'] or [],'iframe')
        add((await s.bidi('browsingContext.getTree'))['contexts'],'page'); return out
    async def attach(s,t): return Tab(s,t['targetId'],t['url'])
    async def tab(s,url,wait=1.2,size=None):
        c=(await s.bidi('browsingContext.create',type='tab'))['context']; w,h=size or s.size; await s.bidi('browsingContext.setViewport',context=c,viewport={'width':w,'height':h}); p=Tab(s,c,url); await p.go(url,wait); return p
    def kill(s):
        if s.p.poll() is not None: return
        if os.name!='nt': s.p.kill()
        else: subprocess.run(['taskkill','/T','/F','/PID',str(s.p.pid)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    async def stop(s):
        try: await asyncio.wait_for(s.bidi('browser.close'),5)
        except Exception: pass
        await asyncio.sleep(.8); s.kill(); s.timer.cancel(); s.srv.shutdown(); time.sleep(.3); shutil.rmtree(s.prof,ignore_errors=True)

def run(main):
    '''Whatever goes wrong, the browser started here gets closed.'''
    keep=[]; first=B.__init__
    def init(self): first(self); keep.append(self)
    B.__init__=init
    try: asyncio.run(main())
    finally:
        for b in keep:
            if hasattr(b,'p'): b.kill()
