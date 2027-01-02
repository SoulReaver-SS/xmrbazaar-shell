"""What the phone tests share: starts the app on a connected phone or emulator, taps, reads the screen, looks into pages.

They write down what they see in shots/log.txt and take pictures. judge.py compares that with expected.txt, and ok() is for tests that
judge by themselves.
They need root on the phone, so use an emulator without the Play Store.
"""
import subprocess,time,re,os,html,sys,random
os.makedirs('shots',exist_ok=True); n=0; log=open('shots/log.txt','w')
def say(*a): print(*a,flush=True); print(*a,file=log,flush=True)
def ok(name,good,more=''): say(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:600])
def adb(*a,b=False):
    r=subprocess.run(['adb',*a],capture_output=True,timeout=90); return r.stdout if b else r.stdout.decode('utf8','replace')
def sh(c): return adb('shell',c)
def picture(name,width=540,quality=70): # a shot in the log as well, for whoever can read the log but not the files of a run: lines of PICTURE name number base64
    import base64,io
    from PIL import Image
    p=Image.open(f'shots/{n:02}_{name}.png').convert('RGB'); p.thumbnail((width,width*3)); b=io.BytesIO(); p.save(b,'WEBP',quality=quality); t=base64.b64encode(b.getvalue()).decode()
    for i in range(0,len(t),3000): say('PICTURE',name,i//3000,t[i:i+3000])
def shot(name):
    global n; n+=1; open(f'shots/{n:02}_{name}.png','wb').write(adb('exec-out','screencap','-p',b=True))
# Everything on the phone's screen, as Android's accessibility tools see it.
def nodes():
    for _ in range(4):
        sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml'); x=sh('cat /sdcard/u.xml')
        if '<node' in x: break
        time.sleep(1)
    out=[]
    for m in re.finditer(r'<node [^>]*>',x):
        t=m[0]; g=lambda k:html.unescape((re.search(rf' {k}="([^"]*)"',t) or [0,''])[1])
        b=list(map(int,re.findall(r'\d+',g('bounds')))); out.append((g('text'),g('content-desc'),b,g('class')))
    return out
def find(p,ns=None):
    if ns is None and panel(): return ask('at',p)
    for t,d,b,c in (ns or nodes()):
        if (re.search(p,t,re.I|re.S) or re.search(p,d,re.I|re.S)) and b[3]>b[1]: return ((b[0]+b[2])//2,(b[1]+b[3])//2)
# Taps what has this text, and scrolls down to it if asked to.
def tap(p,scroll=0,wait=1.5):
    if panel(): # it finds things on the whole page and scrolls there by itself
        at=ask('at',p,True)
        if at: time.sleep(.5); at=ask('at',p); sh(f'input tap {at[0]} {at[1]}'); time.sleep(wait); return True
        say('NOT FOUND',p); shot('notfound'); return False
    for i in range(scroll+1):
        at=find(p)
        if at: sh(f'input tap {at[0]} {at[1]}'); time.sleep(wait); return True
        if i<scroll: sh('input swipe 500 1700 500 700 400'); time.sleep(.8)
    say('NOT FOUND',p); shot('notfound'); return False
def ticks(): # the checkboxes in an open question, and whether they are ticked
    if panel(): return ask('ticks')
    sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml'); g=lambda t,k:html.unescape((re.search(rf' {k}="([^"]*)"',t) or [0,''])[1])
    return {g(m[0],'text').split('\n')[0]:g(m[0],'checked')=='true' for m in re.finditer(r'<node [^>]*CheckBox[^>]*>',sh('cat /sdcard/u.xml'))}
def go(cls,data=''): return sh(f"am start -W -n app.bazaarshell/app.bazaarshell.{cls} {data}")

import json,urllib.request,threading
from websockets.sync.client import connect
PART=sys.argv[1]; SITE=os.environ.get('SITE','http://localhost:8080')
def step(name):
    def w(f):
        say('==',name)
        try: f()
        except Exception as e: say('ERROR',name,repr(e)); say('  the app runs:',bool(sh('pidof app.bazaarshell').strip()),'its last end:',gone()); shot('error')
        c=adb('logcat','-b','crash','-d')
        if 'bazaarshell' in c: say('CRASH in',name,'\n',c[-3500:]); adb('logcat','-b','crash','-c')
    return w
def calm():
    for _ in range(3):
        if not find("isn't responding"): return
        tap('^Wait$',wait=4)
# Runs a script in the app's page. The emulator's Android allows that for every app, a real phone does not.
def ev(ws,js,i=[0]):
    i[0]+=1; ws.send(json.dumps({'id':i[0],'method':'Runtime.evaluate','params':{'expression':js,'returnByValue':True,'awaitPromise':True}}))
    while True:
        r=json.loads(ws.recv(timeout=20))
        if r.get('id')==i[0]: return r['result'].get('result',{}).get('value',r['result'])
def pages():
    pid=sh('pidof app.bazaarshell').strip().split(' ')[0]
    adb('forward','tcp:9333',f'localabstract:webview_devtools_remote_{pid}')
    return [t for t in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=15)) if t['url'].startswith(SITE)]
def shown(t):
    d=json.loads(t.get('description') or '{}'); return d.get('visible',True) and d.get('attached',True)
def page(js):
    ts=pages(); t=([t for t in ts if shown(t)] or ts)[0]
    with connect(t['webSocketDebuggerUrl'].replace('localhost','127.0.0.1'),max_size=None,open_timeout=15) as ws: return ev(ws,js)
# The same where our own code runs: behind the wall on a phone that has one, and among the site's scripts on any other.
def ours(js):
    ts=pages(); t=([t for t in ts if shown(t)] or ts)[0]
    with connect(t['webSocketDebuggerUrl'].replace('localhost','127.0.0.1'),max_size=None,open_timeout=15) as ws:
        def call(method,**params):
            ws.send(json.dumps({'id':9000,'method':method,'params':params})); heard=[]
            while True:
                r=json.loads(ws.recv(timeout=20)); heard.append(r)
                if r.get('id')==9000: return r,heard
        worlds=[r['params']['context'] for r in call('Runtime.enable')[1] if r.get('method')=='Runtime.executionContextCreated']
        for w in worlds:
            if call('Runtime.evaluate',expression='typeof __bazaarShell',contextId=w['id'],returnByValue=True)[0].get('result',{}).get('result',{}).get('value')=='boolean':
                r=call('Runtime.evaluate',expression=js,contextId=w['id'],returnByValue=True,awaitPromise=True)[0]['result']; return r.get('result',{}).get('value',r)
        return ev(ws,js)
def tunnel(): # the phone's way to the pretend site. It goes when the connection to an emulator drops for a moment, and doesn't come back by itself
    if REAL or 'tcp:8080' in adb('reverse','--list'): return
    say('  the way to the pretend site was gone, once more'); adb('reverse','tcp:8080','tcp:8080')
# Why the app last ended, as Android noted it, for example "04:22:48.120 reason=12 (DEPENDENCY DIED) ... description=...". The
# processes that only draw pages have entries of their own, and a name with a colon.
def gone(r=None):
    r=r or sh('dumpsys activity exit-info app.bazaarshell'); ends=[' '.join(x.split()) for x in r.split('ApplicationExitInfo #')[1:]]
    main=[x for x in ends if re.search(r'process=app\.bazaarshell(?!\S)',x)]; x=(main or ends or [r[:300]])[0]
    return ' '.join(re.sub(r'(pid|realUid|packageUid|definingUid|user|pss|rss|state|trace)=\S*','',re.sub(r'^.*?timestamp=\S+ ','',x)).split())
def view(u,wait=10):
    tunnel()
    if REAL: time.sleep(random.uniform(1,5)) # nobody opens pages like a clock
    for again in (False,True):
        go('MainActivity',f'-a android.intent.action.VIEW -d {SITE}{u}'); time.sleep(wait)
        if sh('pidof app.bazaarshell').strip(): break
        why=gone(); say('  the app is gone:',why)
        if again or 'DEPENDENCY DIED' not in why: break # a new emulator updates its Play services, and Android then ends every app that uses them. Nothing else gets a second try
    calm()
    if REAL: visited(u)
# On the real site every page counts, with all it loads, and the first sign that the site has enough ends the test. See real.py.
REAL=SITE.startswith('https://xmrbazaar.com'); VISITS=os.environ.get('VISITS','visits.json')
COUNT='''(()=>{const n=performance.getEntriesByType('navigation')[0]||{},r=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)&&e.transferSize>0);
return {status:n.responseStatus||0,ms:Math.round((n.responseStart||0)-(n.requestStart||0)),requests:r.length+1,refused:r.filter(e=>e.responseStatus===429||e.responseStatus===403).length,
words:(document.title+' '+(document.body?document.body.innerText.slice(0,300):'')).replace(/\\s+/g,' ')}})()'''
def enough(why): say('THE SITE',why); done(); os._exit(3)
def visited(u):
    v=json.load(open(VISITS)) if os.path.exists(VISITS) else {'pages':0,'requests':0,'unseen':0,'list':[]}
    try: r=page(COUNT); r['status']
    except Exception: r=None
    if r is None:
        v['unseen']+=1; json.dump(v,open(VISITS,'w')) # not every view ends on a page of the site
        if v['unseen']>=5: enough('did not show five of the pages that were opened')
        return
    v['pages']+=1; v['requests']+=r['requests']; v['list'].append([u,r['status'],r['ms'],r['requests']]); json.dump(v,open(VISITS,'w')); say(f"  visit {v['pages']}: {u} answered {r['status'] or ''} after {r['ms']} ms, {r['requests']} requests, {v['requests']} in all")
    if r['status'] in (403,429) or r['status']>=500: enough(f"answered {r['status']} at {u}")
    if r['refused']: enough(f"refused {r['refused']} files of {u}")
    if re.match(r'(Just a moment|Attention Required|Access denied|403 Forbidden|429 |Too many requests|50\d )',r['words'],re.I): enough(f"shows something else at {u}: {r['words'][:80]}")
    if r['ms']>15000: enough(f"took {r['ms']} ms to answer at {u}")
    if v['pages']>=int(os.environ.get('MOST_PAGES','260')) or v['requests']>=int(os.environ.get('MOST_REQUESTS','5000')): enough(f"had enough visits for one run, {v['pages']} pages with {v['requests']} requests. The rest waits for another day")
def texts(p='.'):
    if panel(): return [t[:110] for t in ask('texts') if re.search(p,t,re.I)]
    return [t[:110] for t,d,_,_ in nodes() if t and re.search(p,t,re.I)]
def at(js): # the middle of something on the page, in screen pixels
    page('(()=>{const e='+js+';window.__at=e;e&&e.scrollIntoView({block:"center",behavior:"instant"})})()'); time.sleep(.9)
    r=page('(()=>{const e=window.__at;if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,innerWidth]})()')
    if not r: say('NOT ON PAGE',js); return None
    top=web()[1]; k=1080/r[2]; return int(r[0]*k),int(top+r[1]*k)
def web():
    for t,d,b,c in nodes():
        if c=='android.webkit.WebView': return b
    return [0,128,1080,2300]
def press(js,wait=6):
    p=at(js); time.sleep(.6)
    if p: sh(f'input tap {p[0]} {p[1]}'); time.sleep(wait)
def switch(name,scroll=14): tap('^'+name+'$',scroll)
def prefs(): return sh('cat /data/data/app.bazaarshell/shared_prefs/shell.xml')
def pref(k):
    m=re.search(rf'name="{k}"(?: value="([^"]*)"|>([^<]*)<)',prefs()); return [m[0],m[1],m[2]] if m else [0,None,None]
def fresh(): # a slow phone takes the app's alerts away a while after the stop, new ones included, so wait for that
    sh('am force-stop app.bazaarshell; timeout 25 am wait-for-broadcast-idle'); time.sleep(1)
# The tests run in parts, each on a phone of its own.
def part(n): return PART==n

P='/data/data/app.bazaarshell/shared_prefs'
def put(m):
    open('p.xml','w').write("<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>"+m+'</map>')
    for _ in range(3):
        fresh(); adb('push','p.xml','/data/local/tmp/p.xml')
        sh(f'mkdir -p {P}; cp /data/local/tmp/p.xml {P}/shell.xml; U=$(stat -c %u /data/data/app.bazaarshell); chown -R $U:$U {P}; chmod 771 {P}; chmod 660 {P}/shell.xml; restorecon -R {P}')
        if not sh('pidof app.bazaarshell').strip() and sh(f'cmp /data/local/tmp/p.xml {P}/shell.xml && echo same').strip()=='same': return
        say('  the app was back before its settings were written, once more') # a job of Android can start it, and then it goes on with the old ones
def version(): return sh('dumpsys package app.bazaarshell | grep -E "versionName|versionCode"').split()
def tidy():
    sh('settings put global sysui_demo_allowed 1')
    for c in ('enter','clock -e hhmm 1200','battery -e level 100 -e plugged false','network -e wifi show -e level 4 -e mobile hide','notifications -e visible false'): sh('am broadcast -a com.android.systemui.demo -e command '+c)
AIR="[...document.querySelectorAll('canvas.bz')].find(c=>getComputedStyle(c).zIndex==='96')"
def falling(name):
    r=ours("(async()=>{const c="+AIR+";const o={reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,season:!!window.__bazaarShellSeason,canvas:!!c,path:location.pathname,hidden:document.hidden};if(!c)return o;const g=()=>{const d=c.getContext('2d').getImageData(0,Math.floor(c.height*.12),c.width,Math.floor(c.height*.5)).data;let n=0,h=0;for(let i=3;i<d.length;i+=20)if(d[i]>60){n++;h=(h*31+i)%1000003}return [n,h]};const a=g();await new Promise(r=>setTimeout(r,1500));const b=g();o.flakes=[a[0],b[0]];o.moved=a[1]!==b[1];return o})()")
    say(name,r)
def scale(v):
    for k in ('window_animation_scale','transition_animation_scale','animator_duration_scale'): sh(f'settings put global {k} {v}')
    fresh()
def pile(): return page("(()=>{const s=JSON.parse(localStorage.getItem('__bazaarShellSnow')||'null');if(!s)return null;const n=s.d.length,part=(a,b)=>s.d.slice(Math.floor(n*a),Math.floor(n*b)).reduce((x,y)=>x+y,0)/2;return {n:n,left:part(0,.12),middle:part(.2,.7),right:part(.85,1)}})()")
def seed(): # a full pile, laid down on a page that has no snow of its own
    view('/login/',9); page("localStorage.setItem('__bazaarShellSnow',JSON.stringify({t:Date.now(),d:Array(140).fill(60)}))"); view('/',9)


def B(k,v): return f'<boolean name="{k}" value="{v}" />'
def S(k,v): return f'<string name="{k}">{html.escape(v)}</string>'
EVERY='<int name="check_every" value="30" />'
def L(k,v): return I(k,v,'long')
def I(k,v,t='int'): return f'<{t} name="{k}" value="{v}" />'
# The settings are a page of the app's own, in a view of their own.
PANEL='https://appassets.androidplatform.net/'
FINDS='''(what,wanted,scroll)=>{const open=document.querySelector('dialog[open]')||document.body,like=wanted&&new RegExp(wanted,'i');
const seen=(e)=>e.getClientRects().length>0,text=(e)=>(e.getAttribute('aria-label')&&!e.textContent.trim()?e.getAttribute('aria-label'):e.innerText||'').split('\\n')[0].trim();
if(what==='texts')return open.innerText.split('\\n').map((t)=>t.trim()).filter(Boolean);
if(what==='ticks')return Object.fromEntries([...open.querySelectorAll('label')].filter((l)=>l.querySelector('input[type=checkbox]')).map((l)=>[text(l),l.querySelector('input').checked]));
let e=[...open.querySelectorAll('button,a,label,summary,input[aria-label],.row b,h2,h3,b,small,p,span')].filter((x)=>seen(x)&&like.test(text(x)))[0];if(!e)return null;
const row=e.matches('.row b')&&e.closest('.row');if(row)e=row.querySelector('input.switch,.side button.go,.side button:not(.help),.pic button')||row;
if(scroll){e.scrollIntoView({block:'center',behavior:'instant'});return true}
const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,innerWidth]}'''
def panel(): return 'SettingsActivity' in sh('dumpsys window | grep mCurrentFocus') # not while the shade or a question of Android is over it
def inside(js):
    pages(); t=[t for t in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=15)) if t['url'].startswith(PANEL)][0]
    with connect(t['webSocketDebuggerUrl'].replace('localhost','127.0.0.1'),max_size=None,open_timeout=15) as ws: return ev(ws,js)
def ask(what,p='',scroll=False):
    r=inside(f'({FINDS})({json.dumps(what)},{json.dumps(p)},{json.dumps(scroll)})')
    if what!='at' or scroll or not r: return r
    top=web()[1]; k=1080/r[2]; return int(r[0]*k),int(top+r[1]*k)
def settings(page,wait=2):
    go('SettingsActivity')
    for _ in range(12):
        time.sleep(1)
        try:
            if inside(f"document.querySelector('#main')?(location.hash={json.dumps(page)},true):false") is True: break
        except Exception as e: last=e
    else: say('NO SETTINGS PAGE',repr(last) if 'last' in locals() else '')
    time.sleep(wait)
def hide_someone(name): tap('^Hide someone$',2,1); sh(f"input text '{name}'"); time.sleep(1)
def schemes(): settings('themes'); tap('^Color schemes$',0,1.5) # the page opens on the half of the theme in use
def site(path,data=None): return urllib.request.urlopen(urllib.request.Request(SITE+path,json.dumps(data).encode() if data is not None else None),timeout=20).read().decode()
def world(**k): site('/__set',k)
def asked(): return json.loads(site('/__log'))
def alerts():
    out=[]
    for r in re.split(r'\n\s*NotificationRecord\(',sh('dumpsys notification --noredact'))[1:]:
        if 'pkg=app.bazaarshell' not in r[:300]: continue
        g=lambda k:(re.search(r'android\.'+k+r'=(?:String|SpannableString) \((.*?)\)\n\s+(?:android\.|\}|[a-z]+\.)',r,re.S) or [0,None])[1]
        out.append((g('title'),g('text'),g('bigText'),(re.search(r'channel=(\w+)',r) or [0,''])[1]))
    return sorted(set(out),key=str)
def show(what=''):
    for t in alerts():
        if t[3]!='running' and t[0]: say('  ALERT',what,json.dumps(t,ensure_ascii=False))
def check(wait=25):
    tunnel()
    asked=lambda: sh("grep -c 'asked for by you' /data/data/app.bazaarshell/files/log.txt").strip()
    settings('alerts'); t0=time.time(); before=asked(); tap('^Check now$',7,1)
    if before.isdigit() and int(before): # with a log that is on, it shows whether the tap landed
        time.sleep(2)
        if asked()==before: say('  the button was not hit, once more'); shot('missed'); tap('^Check now$',7,1)
    for _ in range(wait):
        x=texts('^(nothing|.*(?:AM|PM|\\d):? .*(?:new|logged|reach|nothing))')
        if x and time.time()-t0>4: break
        time.sleep(1)
    time.sleep(2); say('  check says',texts('nothing new|logged out|new |reach'),round(time.time()-t0),'s'); show()
def begin(more=''): # once more if it fails: a new emulator updates its Play services, and Android takes down every app that uses them
    try: start(more)
    except Exception as e: say('once more after',repr(e)); time.sleep(25); start(more)
def start(more):
    put(S('theme','amber')+EVERY+more); world(unread={},items=[],upto=6,last={}); view('/',9); page('document.cookie="session=yes;path=/;max-age=99999"'); view('/messenger/',6)
    for _ in range(25):
        if json.loads(site('/__state'))['ready'] and page('window.started===true'): break
        time.sleep(1)
    say('messenger ready',json.loads(site('/__state'))['ready']); view('/',5); check(); asked()
def flip(k,v,t='long'): # change one stored value
    fresh(); sh(f"sed -i 's#<{t} name=\"{k}\"[^>]*>#<{t} name=\"{k}\" value=\"{v}\" />#' {P}/shell.xml")


def shade(): sh('input keyevent 3'); time.sleep(1.5); sh('cmd statusbar expand-notifications'); time.sleep(2.5)
def follow(p,name,wait=9): # tap an alert in the shade and see which page opens
    shade(); ok=tap(p,0,wait); say(name,'tapped' if ok else 'NOT THERE',page('[location.pathname,document.visibilityState]') if ok else ''); shot(name)
    say('  left',[a[0] for a in alerts()]); sh('cmd statusbar collapse')
def done():
    say('done'); c=adb('logcat','-d'); open('shots/logcat.txt','w').write('\n'.join(l for l in c.splitlines() if re.search(r'bazaar|AndroidRuntime|chromium.*CONSOLE|WM-',l) and 'NodeInfoDumper' not in l)[-400000:]); log.close()


# Starts the phone. This comes last, because it already uses what stands above.
adb('root'); time.sleep(4); adb('wait-for-device')
say(adb('install','-r','app-release.apk')); sh('pm grant app.bazaarshell android.permission.POST_NOTIFICATIONS'); say(adb('reverse','tcp:8080','tcp:8080'))
WEBVIEW=sh('dumpsys package com.google.android.webview | grep versionName'); say(WEBVIEW); WALLED=int((re.search(r'versionName=(\d+)',WEBVIEW) or [0,0])[1])>145 # Chromium has what the wall needs in every version after this one
adb('logcat','-G','16M'); adb('logcat','-b','crash','-c'); adb('logcat','-c'); say('permission',sh('dumpsys package app.bazaarshell | grep -m2 POST_NOTIFICATIONS'))
time.sleep(20); sh('input keyevent 3'); calm()
