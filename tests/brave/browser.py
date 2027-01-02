"""Drives the installed Brave with a throwaway profile and the built extension, without a window. Your own Brave is left alone.

In there xmrbazaar.com leads to site.py or pretend.py on this machine, and every other address leads nowhere.
"""
import asyncio,json,subprocess,os,base64,urllib.request,random,shutil,sys
import websockets, site_copy as srv, threading, time
for out in (sys.stdout,sys.stderr): out.reconfigure(encoding='utf8',errors='replace') # Windows would trip over signs it does not know
if os.environ.get('BROWSER')=='firefox': import firefox; sys.modules['browser']=firefox # the same tests, there
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(H,exist_ok=True)
FF=False; EXT=os.environ.get('EXT',os.path.join(H,'..','..','..','build','extension'))
BRAVE=os.environ.get('BROWSER') or next((p for p in ('C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe','/Applications/Brave Browser.app/Contents/MacOS/Brave Browser','/usr/bin/brave-browser','/usr/bin/brave') if os.path.exists(p)),None) or sys.exit('Brave was not found. Set BROWSER to its program file.')

# Test browsers must never reach the real notifications of the computer: the copy they load keeps its alerts to itself.
MUTE="""{const all={};const real=chrome.notifications;const need=['type','iconUrl','title','message'];
real.create=async(id,o)=>{for(const k of need)if(!o[k])throw new Error('Some of the required properties are missing: '+k);all[id]=o;return id};real.clear=async(id)=>{const had=id in all;delete all[id];return had};real.getAll=async()=>Object.fromEntries(Object.keys(all).map(k=>[k,true]));globalThis.muted=real.create.toString().includes('need')}
"""
def quiet(ext):
    to=os.path.join(H,'quiet'+os.environ.get('PORT','8443'))
    if os.path.abspath(ext)==to: return ext
    shutil.rmtree(to,ignore_errors=True); shutil.copytree(ext,to)
    p=to+'/background.js'; s=open(p,encoding='utf8').read(); a="'use strict';\n"; assert s.count(a)==1; open(p,'w',encoding='utf8',newline='\n').write(s.replace(a,a+MUTE)); return to
# One page or background part of the browser, over the DevTools protocol.
class Tab:
    def __init__(s,b,ws,sid,info): s.b,s.ws,s.sid,s.info=b,ws,sid,info
    async def cmd(s,m,**k): return await s.b.cmd(m,s.sid,**k)
    # Runs a script there and returns the result. ctx picks the extension's own world instead of the page's.
    async def js(s,e,ctx=None):
        k={'expression':e,'returnByValue':True,'awaitPromise':True,'userGesture':True}
        if ctx: k['contextId']=ctx
        r=await s.cmd('Runtime.evaluate',**k)
        if 'exceptionDetails' in r: d=r['exceptionDetails']; return 'EXC '+str((d.get('exception') or {}).get('description',d.get('text')))[:500]
        return r.get('result',{}).get('value',r)
    async def shot(s,name,**k):
        await s.cmd('Page.bringToFront') # the settings open by themselves after installing, and a page behind them draws nothing
        r=await s.cmd('Page.captureScreenshot',format='png',**k); open(os.path.join(H,name),'wb').write(base64.b64decode(r['data']))
    async def go(s,u,wait=1.2):
        '''Waits that long, and longer if the page is still loading then, because a busy computer takes its time.'''
        await s.cmd('Page.navigate',url=u); await asyncio.sleep(wait)
        for _ in range(20):
            if (await s.js('document.readyState'))!='interactive' and (await s.js('document.readyState'))!='loading': return
            await asyncio.sleep(.2)
    async def click(s,x,y,button='left'):
        for t in ('mousePressed','mouseReleased'): await s.cmd('Input.dispatchMouseEvent',type=t,x=x,y=y,button=button,clickCount=1)
    async def hold(s,x,y,time=.9):
        for t in ('mousePressed','mouseReleased'): await s.cmd('Input.dispatchMouseEvent',type=t,x=x,y=y,button='left',clickCount=1); await asyncio.sleep(time if t=='mousePressed' else 0)
    async def type(s,text): await s.cmd('Input.insertText',text=text)
    async def key(s,k,code=None):
        for t in ('keyDown','keyUp'): await s.cmd('Input.dispatchKeyEvent',type=t,key=k,code=code or k,windowsVirtualKeyCode={'Escape':27,'Enter':13,'Tab':9}.get(k,0))
    def world(s): # the extension's own world in the top frame
        c=[c for c in s.b.ctx.get(s.sid,[]) if c.get('auxData',{}).get('type')=='isolated' and 'XmrBazaar' in c['name'] and c['auxData'].get('frameId')==s.info['targetId']]; return c[-1]['id'] if c else None
# A Brave without a window and with an empty profile of its own. It never touches the one you use.
class B:
    def __init__(s): s.id=None; s.n=0; s.wait={}; s.ctx={}; s.errs=[]; s.logs=[]; s.sessions={}
    async def start(s,size=(1920,1080),args=(),profile=None):
        global EXT; EXT=quiet(EXT)
        profile=profile or 'prof'+os.environ.get('PORT','8443')
        s.srv=srv.start(); s.prof=os.path.join(H,profile); shutil.rmtree(s.prof,ignore_errors=True)
        os.makedirs(s.prof+'/Default'); open(s.prof+'/Default/Preferences','w').write('{"extensions":{"ui":{"developer_mode":true}}}')
        port=9400+int(os.environ.get('PORT','8443'))%100*5+random.randint(0,4)
        s.p=subprocess.Popen([BRAVE,'--headless=new','--no-first-run','--no-default-browser-check','--remote-debugging-port=%d'%port,'--user-data-dir='+s.prof,'--load-extension='+EXT,'--disable-extensions-except='+EXT,
          '--disable-features=DisableLoadExtensionCommandLineSwitch','--host-resolver-rules=MAP xmrbazaar.com 127.0.0.1:%s, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'%os.environ.get('PORT','8443'),'--ignore-certificate-errors','--window-size=%d,%d'%size,*args,'about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        def late(): print('TIME UP',flush=True); s.kill(); os._exit(3)
        s.timer=threading.Timer(float(os.environ.get('LIMIT','50')),late); s.timer.daemon=True; s.timer.start()
        for _ in range(80):
            try: v=json.load(urllib.request.urlopen('http://127.0.0.1:%d/json/version'%port)); break
            except Exception: await asyncio.sleep(.2)
        s.ws=await websockets.connect(v['webSocketDebuggerUrl'],max_size=None); asyncio.create_task(s.read()); s.size=size
        return v['Browser']
    async def cmd(s,m,sid=None,**k):
        s.n+=1; f=asyncio.get_event_loop().create_future(); s.wait[s.n]=f; q={'id':s.n,'method':m,'params':k}
        if sid: q['sessionId']=sid
        await s.ws.send(json.dumps(q)); return await asyncio.wait_for(f,40)
    async def read(s):
        try: await s.read2()
        except websockets.exceptions.ConnectionClosed: pass
    async def read2(s):
        async for raw in s.ws:
            r=json.loads(raw)
            if 'id' in r:
                f=s.wait.pop(r['id'],None)
                if f and not f.done(): f.set_result(r.get('result',{'error':r.get('error')}))
            else:
                m,p,sid=r['method'],r['params'],r.get('sessionId')
                if m=='Runtime.executionContextCreated': s.ctx.setdefault(sid,[]).append(p['context'])
                elif m=='Runtime.executionContextsCleared': s.ctx[sid]=[]
                elif m=='Runtime.exceptionThrown': d=p['exceptionDetails']; s.errs.append(str((d.get('exception') or {}).get('description',d.get('text')))[:400])
                elif m=='Runtime.consoleAPICalled' and p['type'] in('error','warning'): s.logs.append(' '.join(str(a.get('value',a.get('description','')))[:300] for a in p['args']))
    async def targets(s): return (await s.cmd('Target.getTargets',filter=[{}]))['targetInfos']
    async def attach(s,info):
        r=await s.cmd('Target.attachToTarget',targetId=info['targetId'],flatten=True); t=Tab(s,s.ws,r['sessionId'],info)
        await t.cmd('Runtime.enable')
        if info['type']=='page': await t.cmd('Page.enable')
        return t
    async def tab(s,url,wait=1.5,size=None):
        r=await s.cmd('Target.createTarget',url='about:blank'); t=await s.attach({'targetId':r['targetId'],'type':'page'})
        w,h=size or s.size; await t.cmd('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False); await t.go(url,wait); return t
    async def worker(s):
        # Chrome brings extensions of its own, and their background parts have the same file name as ours.
        for _ in range(30):
            for t in await s.targets():
                if t['type']!='service_worker' or 'background.js' not in t['url'] or s.id and s.id not in t['url']: continue
                w=await s.attach(t)
                if str(await w.js('chrome.runtime.getManifest().name')).startswith('XmrBazaar'): s.id=t['url'].split('/')[2]; return w
            await asyncio.sleep(.2)
        raise SystemExit('extension not loaded: '+str([(t['type'],t['url'][:80]) for t in await s.targets()]))
    def kill(s):
        if s.p.poll() is not None: return
        if os.name!='nt': s.p.kill()
        else: subprocess.run(['taskkill','/T','/F','/PID',str(s.p.pid)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    async def stop(s):
        try: await s.cmd('Browser.close')
        except Exception: pass
        await asyncio.sleep(.5)
        s.kill(); s.timer.cancel(); s.srv.shutdown(); time.sleep(.3); shutil.rmtree(s.prof,ignore_errors=True)

# On the settings page: a row by its title, and the buttons people press there. Without the ? and the links at the bottom.
def row(title): return "[...document.querySelectorAll('#main .row')].find(r=>r.querySelector('b')?.textContent===%s)"%json.dumps(title)
BUTTONS="[...document.querySelectorAll('#main .side button:not(.help)')].map(b=>b.textContent).filter(t=>t!=='Open')"
if 'firefox' in sys.modules: firefox.row,firefox.BUTTONS=row,BUTTONS
class Judge:
    '''Passes on what a test prints, and remembers what went wrong, so a run of it ends like that for whoever started it.'''
    def __init__(s,to): s.to,s.bad,s.line=to,[],''
    def write(s,t):
        s.to.write(t); s.line+=t
        *whole,s.line=s.line.split('\n'); s.bad+=[l.strip()[:300] for l in whole if l.lstrip().startswith('FAIL')]
    def flush(s): s.to.flush()
    def __getattr__(s,k): return getattr(s.to,k)
def run(main):
    '''Whatever goes wrong, the browser started here gets closed. A check that failed makes the exit code 1.'''
    keep=[]; first=B.__init__; judge=sys.stdout=Judge(sys.stdout)
    def init(self): first(self); keep.append(self)
    B.__init__=init
    try: asyncio.run(main())
    finally:
        for b in keep:
            if hasattr(b,'p'): b.kill()
        sys.stdout=judge.to
    for b in keep: # an error of ours that nothing caught. b.provoked=True is for tests that cause some on purpose.
        ours=[] if getattr(b,'provoked',False) else [e for e in b.errs if 'chrome-extension://' in e and not any(x in e for x in ('ServiceWorker','Extension context invalidated'))]
        for e in ours[:3]: print('FAIL an error in the extension that nothing caught:',e.replace('\n',' ')[:300]); judge.bad.append(e)
    if judge.bad: print(len(judge.bad),'FAILED'); sys.exit(1)
