"""Every font on every kind of page, at every text size, on a phone and as wide as a PC, compared with the site's own font. Parts: home, lists, listing, forum on the
real site as a guest, and chats with the pretend site. Says where a text wraps, sticks out, is cut off or moves, and by how much. See tests/layout.js."""
from phone import *
HERE=os.path.dirname(os.path.abspath(__file__)); read=lambda f: open(os.path.join(HERE,*f.split('/')),encoding='utf8').read()
FONTJS=read('../../app/src/main/assets/font.js'); LAYOUT=read('../layout.js')
IDS=[i for i in re.findall(r"\{ id: '(\w+)', group:",read('../../app/src/main/assets/settings/themes.js'))]
class Line: # one connection, because a page is only as wide as a PC for as long as it lasts
    def __enter__(s):
        t=([t for t in pages() if shown(t)] or pages())[0]; s.ws=connect(t['webSocketDebuggerUrl'].replace('localhost','127.0.0.1'),max_size=None,open_timeout=15); return s
    def __exit__(s,*a): s.ws.close()
    def js(s,x): return ev(s.ws,x)
    def wide(s,on):
        s.ws.send(json.dumps({'id':999999,'method':'Emulation.setDeviceMetricsOverride' if on else 'Emulation.clearDeviceMetricsOverride','params':{'width':1280,'height':900,'deviceScaleFactor':1,'mobile':False} if on else {}}))
        while json.loads(s.ws.recv(timeout=20)).get('id')!=999999: pass
        time.sleep(1.5)
def check_page(at,size):
    with Line() as l:
        l.js('window.fontjs=function(app,prefs){'+FONTJS+'};0'); l.js(LAYOUT+';0')
        for wide in (False,True):
            l.wide(wide); bad={}; fine=[]
            for id in IDS:
                r=l.js("(async()=>{await layout.font('site');const was=layout.look();const s=await layout.font('%s');const r=layout.compare(was,layout.look());r.state=s.join();r.texts=was.all.length;return r})()"%id)
                if not isinstance(r,dict) or 'loaded' not in str(r.get('state')): bad[id]=r; continue
                r.pop('state'); texts=r.pop('texts'); high=r.pop('height')
                if r or abs(high)>3: bad[id]={**r,**({'height %':high} if abs(high)>3 else {})}
                else: fine.append(id)
            say(f'{at} text {size} {"PC" if wide else "phone"}, {texts} texts: fine {len(fine)} of {len(IDS)}')
            for id,r in bad.items(): say('   ',id,json.dumps(r)[:900])
        l.wide(False); l.js("layout.font('site')")
def every(paths):
    for size in ('100','125','90','112'):
        put(S('theme','matrix')+S('theme_changes',json.dumps({'matrix':{'font':'site','size':size}}))+I('check_every',0))
        for at in paths: view(at,9); check_page(at,size)
if part('home'):
    @step('the homepage')
    def _(): every(['/'])
if part('lists'):
    @step('search, and List view')
    def _():
        every(['/search/']); view('/toggle-list/',9); every(['/search/?action=search_listings&sort_by_form=new'])
if part('listing'):
    @step('a listing and a profile')
    def _():
        view('/search/boosted/',10); link=page("[...document.querySelectorAll('.listings-product a[href*=\"/listing/\"]')].map(a=>a.pathname)[0]"); every([link,'/user/SoulReaver/'])
if part('forum'):
    @step('the forum and a topic')
    def _(): every(['/forum/','/forum/topic/29/'])
if part('chats'):
    @step('messages and an order, on the pretend site')
    def _(): every(['/messenger/look/','/messenger/list/','/order/look/'])
if part('themes'): # the homepage of each theme that comes in a font of its own
    @step('themes in their own font')
    def _():
        named=dict(re.findall(r'"([\w-]+)" to "(\w+)"',re.search(r'FONTS = mapOf\((.*?)\n        \)',read('../../app/src/main/java/app/bazaarshell/ShellTheme.kt'),re.S)[1]))
        for id,font in named.items():
            put(S('theme',id)+I('check_every',0)); view('/',12); say(id,font,page("[getComputedStyle(document.body).fontFamily.split(',')[0],[...document.fonts].map(f=>f.weight+' '+f.status).join()]")); shot('theme_'+id); picture('theme_'+id)
done()
