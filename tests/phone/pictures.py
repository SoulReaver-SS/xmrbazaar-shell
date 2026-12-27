"""The phone pictures on the GitHub page. Parts: alerts, update (pretend site), settings, pages, themes, search (released app, real site).

Run it again after changing how the app looks, then crop what you need into docs. Listings and sponsors get blurred before
the picture is taken, because they are other people's.
"""
from phone import *

DEFAULT=S('theme','site-dark')
CALM=B('hide_banner','true')+B('hide_featured','true') # artwork and sponsor change every few days
BLUR="""(()=>{const f=(e,n)=>e.style.setProperty('filter','blur('+n+'px)','important');
document.querySelectorAll('.listings-product').forEach(c=>[...c.children].forEach(e=>/^\\s*boosted\\s*$/i.test(e.textContent)||f(e,7)));
const s=[...document.querySelectorAll('.main a, .main div, body > div a, body > div div')].filter(e=>/^\\s*sponsored by/i.test(e.textContent)&&e.offsetHeight&&e.offsetHeight<200)[0];s&&f(s,6);
return [document.querySelectorAll('.listings-product').length,!!s]})()"""
def turn(page): fresh(); settings(page,3); tidy(); time.sleep(1) # an open settings screen would stay on its page
def look(more='',name='',path='/',wait=12):
    put(more); view(path,wait); say(name,'blurred',page(BLUR)); tidy(); time.sleep(1.2); shot(name)
sh('cmd uimode night yes'); time.sleep(2)

if part('alerts'):
    @step('one order')
    def _():
        begin(); world(items=['new']); check(); shade(); shot('order_small')
        if not find('Order note'): tap('^Expand$',0,1.5)
        tidy(); time.sleep(1); shot('order_open'); sh('cmd statusbar collapse')
    @step('some of everything')
    def _():
        fresh(); flip('last_look',1); world(unread={'aliceguid':2,'bobguid':1},last={'aliceguid':1004,'bobguid':1005},items=['new','paid','review','reply','forum']); check(); shade(); tidy(); shot('shade')
        for i in range(4):
            if not tap('^Expand$',0,1.6): break
            shot('shade_open%d'%i)
        sh('input swipe 540 1700 540 900 400'); time.sleep(1.5); shot('shade_more'); say(texts())
if part('update'):
    @step('a newer version')
    def _(): put(DEFAULT); go('UpdateActivity'); time.sleep(8); tidy(); time.sleep(1); shot('update'); say(texts())
if part('settings'):
    @step('settings')
    def _():
        put(DEFAULT+EVERY+S('hidden','Bob\nCarol\nZed')+S('listings_shown','Bob\nZed')+''.join(S(p+'_shown','Zed') for p in ('forum','comments','messages'))+S('followed','Alice\nDave')+S('searches','thinkpad')); go('SettingsActivity'); time.sleep(3); tidy(); time.sleep(1); shot('settings'); say(texts())
        turn('SITE')
        for i in range(8):
            if find('^Banner$') and find('^Featured section$') and find('^Hide sellers gone'): break
            sh('input swipe 500 1500 500 1150 500'); time.sleep(1)
        shot('switches')
        turn('ALERTS')
        for i in range(8):
            if find('^What alerts say$') and find('^Full details$'): break
            sh('input swipe 500 1600 500 1100 500'); time.sleep(1)
        shot('say')
    @step('hidden people')
    def _():
        turn('HIDDEN'); shot('hidden'); tap('^Hide someone$',2,2); sh("input text 'Dave'"); time.sleep(1); say(texts()); tap('^(Hide|OK|Next|Go on)$',0,2); tidy(); time.sleep(1); shot('hide_ask'); say(texts())
    @step('hours')
    def _():
        rows=[{'from':480,'to':1020,'days':'WEEKDAYS','speed':5},{'from':1020,'to':1380,'days':'EVERY','speed':15},{'from':1380,'to':480,'days':'EVERY','speed':0}]
        put(DEFAULT+EVERY+B('by_schedule','true')+S('schedule',json.dumps(rows))); turn('ALERTS'); shot('schedule'); say(texts())
if part('pages'):
    NOW=int(time.time()*1000)
    @step('menu')
    def _(): look(DEFAULT+CALM,'home'); tap('^App settings$',0,2); shot('menu'); say(texts())
    @step('a profile with a note')
    def _():
        put(DEFAULT+S('notes',json.dumps({'soulreaver':{'name':'SoulReaver','text':'Good seller, answers fast','kind':'good','changed':NOW}}))); view('/user/SoulReaver/',14); tidy(); time.sleep(1); shot('profile'); say(texts('Follow|Hide|note|Good'))
        page("scrollTo({top:120,behavior:'instant'})"); time.sleep(1); shot('profile_down')
    @step('the homepage with and without')
    def _():
        sh('wm size 1080x2600'); time.sleep(4); calm(); look(DEFAULT,'before'); look(DEFAULT+CALM,'after'); sh('wm size reset')
if part('themes'):
    for t in ('amber','dracula','matrix','halloween','anonymous','robot','silkroad','onion','lich','sovereign','manifesto','cypherpunk','dandelion','bazaar','rings','localmonero'):
        @step(t)
        def _(): look(S('theme',t)+CALM,t); time.sleep(3); shot(t+'_later')
    @step('christmas')
    def _():
        look(S('theme','christmas')+CALM,'christmas',wait=22)
        for i in range(12): time.sleep(2.5); shot('christmas%02d'%i)
    @step('theme settings')
    def _(): put(S('theme','matrix')); go('ThemeActivity','--es theme matrix'); time.sleep(4); tidy(); time.sleep(1); shot('theme_settings'); say(texts())
if part('search'):
    @step('forum')
    def _():
        put(DEFAULT); view('/forum/',12); go('ForumSearchActivity'); time.sleep(2); calm(); tap('^Download$',wait=4)
        for i in range(56):
            time.sleep(10); x=texts('Reading|Up to date|topic')
            if i%6==0: say(x[:1])
            if not any('Reading' in t for t in x): break
        go('ForumSearchActivity'); time.sleep(3); p=find('Search the forum'); sh(f'input tap {p[0]} {p[1]}') if p else None
        for i,w in enumerate(('notifications','hide%slistings')):
            sh(f"input text '{w}'"); time.sleep(3); sh('input keyevent 111'); time.sleep(1); tidy(); time.sleep(1); shot('search%d'%i); say(texts()[:14]); q=[b for t,d,b,c in nodes() if 'EditText' in c]
            if q: sh(f'input tap {(q[0][0]+q[0][2])//2} {(q[0][1]+q[0][3])//2}'); sh('input keyevent 123'); sh('input keyevent '+' '.join(['67']*24))
done()
