"""Alerts on the phone, from the pretend site with made up people. Parts: alerts, modes, say, instant, asleep, taps, stacks, who."""
from phone import *

if part('alerts'):
    @step('first look, nothing new')
    def _(): begin()
    @step('messages from two people, orders, a review and forum posts')
    def _():
        world(unread={'aliceguid':2,'bobguid':1},last={'aliceguid':1004,'bobguid':1005},items=['new','paid','review','forum','reply']); check()
        say('asked the site for',asked()); say('kept',{k:pref(k) for k in ('text_marks_read','order_marks_read','told_chats','messages_unread')}); say('pages alive',[t['url'] for t in pages()])
        sh('cmd statusbar expand-notifications'); time.sleep(2.5); shot('shade'); p=find('from Alice')
        for x in ('messages from Alice','New order from'):
            for i,(t,d,b,c) in enumerate(nodes()):
                if re.search(x,t): say(x,'at',b)
        tap('^Expand$',0,1.5); shot('shade_open'); sh('input swipe 540 1700 540 700 400'); time.sleep(1.5); shot('shade_more'); sh('cmd statusbar collapse')
    @step('the same again')
    def _(): check(); say('asked',asked())
    @step('someone else writes while the others are unread')
    def _():
        flip('last_look',1); world(unread={'aliceguid':2,'bobguid':1,'carolguid':1},last={'aliceguid':1004,'bobguid':1005,'carolguid':int(time.time())}); check(); say('asked',asked())
    @step('mark as read from the alert')
    def _():
        sh('cmd statusbar expand-notifications'); time.sleep(2); tap('^Expand$',0,1.5); shot('buttons'); say('buttons',texts('read|remind|later')); tap('^Mark as read$',0,14); say('asked',asked()); show('after')
        sh('cmd statusbar collapse')
if part('modes'):
    @step('a site that counts an opened order as read')
    def _():
        begin(); world(ordermarks=True,items=['new']); check(); say('asked',asked()); say('kept',pref('order_marks_read'))
        world(items=['paid']); check(); say('asked',asked())
    @step('only who, only that')
    def _():
        fresh(); world(items=[]); put(S('theme','amber')+EVERY+I('message_detail',1)); check(); world(unread={'aliceguid':2,'bobguid':1},last={'aliceguid':1004,'bobguid':1005}); check(); say('asked',asked())
        world(unread={}); check(); put(S('theme','amber')+EVERY+I('message_detail',0)+B('full_alerts','false')); check(); world(unread={'aliceguid':2},items=['new','forum','review']); check(); say('asked',asked())
    @step('a messenger without the code')
    def _():
        world(unread={},items=[],key=False,guid='otherguid'); put(S('theme','amber')+EVERY); check(); world(unread={'aliceguid':1},last={'aliceguid':1004}); check(); say('asked',asked()); world(key=True,guid='meguid1',unread={})
if part('say'):
    @step('what alerts say')
    def _():
        put(S('theme','amber')+EVERY); settings('alerts')
        shot('say'); tap('^What message alerts say$',3,2); shot('say_choose'); say(texts()); tap('^Only who wrote$',0,2); say(pref('message_detail')); tap('^Full details$',4,1); say(pref('full_alerts')); shot('say_after')
    @step('on a locked phone')
    def _():
        begin(); world(unread={'aliceguid':2},last={'aliceguid':1004},items=['new']); check()
        for hide in (1,0):
            sh(f'settings put secure lock_screen_allow_private_notifications {1-hide}'); say(sh('locksettings set-pin 1234')) if hide else 0
            sh('input keyevent 26'); time.sleep(2); sh('input keyevent 224'); time.sleep(3); shot('locked_hides' if hide else 'locked_shows'); say('hides' if hide else 'shows',texts('message|order|Alice|laptop|Gift'))
if part('instant'):
    @step('instant messages')
    def _():
        sh('cmd uimode night yes'); begin(); world(unread={},items=[],upto=6); put(S('theme','amber')+B('instant','true')+I('check_every',5)); asked(); view('/',25); say('asked',asked()); sh('input keyevent 3'); time.sleep(2)
        for n,what in ((7,'1st'),(8,'2nd')): say('sent to',site('/__push',n)); time.sleep(7); show(what)
        shade(); shot('instant'); sh('cmd statusbar collapse'); say('asked',asked())
    @step('and with something unread from before')
    def _():
        world(unread={'aliceguid':2,'bobguid':1},items=['new'],last={'aliceguid':1004,'bobguid':1005},upto=6); put(S('theme','amber')+B('instant','true')+I('check_every',5)); asked(); view('/',25); say('asked',asked()); show('before'); sh('input keyevent 3'); time.sleep(2); say('sent to',site('/__push',7)); time.sleep(7); show('after'); say('asked',asked())
    @step('staying connected, the new way and the old one')
    def _():
        world(unread={},items=[],upto=6); put(S('theme','amber')+B('instant','true')+I('check_every',5)+B('keep_log','true')); asked(); view('/',25); sh('input keyevent 3')
        def look(way):
            asked(); time.sleep(130); pings=[a for a in asked() if a.startswith('ws ')]; say(way,'sent to the messenger',pings)
            say('sent to',site('/__push',7 if way=='new' else 8)); time.sleep(7); show(way); settings('dev'); switch('Instant messages the old way'); say(way,'now',pref('instant_old')); sh('input keyevent 3'); time.sleep(65)
            for l in sh('cat /data/data/app.bazaarshell/files/log.txt').splitlines():
                if 'instant messages' in l: say(way,'LOG',l[24:])
        look('new'); look('old')
if part('asleep'): # Android's deep sleep with its rules for apps. The processor of an emulator never really stops, so the battery and a page's own clock need a real phone.
    def lines(p): return [l[24:] for l in sh('cat /data/data/app.bazaarshell/files/log.txt').splitlines() if re.search(p,l)]
    def until(f,most): # seconds until something is there, or None
        t0=time.time()
        while time.time()-t0<most:
            if f(): return round(time.time()-t0,1)
            time.sleep(.5)
    def night(more=''):
        world(unread={},items=[],upto=6); put(S('theme','amber')+B('instant','true')+I('check_every',5)+B('keep_log','true')+more); sh('rm -f /data/data/app.bazaarshell/files/log.txt'); view('/',25) # what the night before wrote is gone
        sh('input keyevent 3; input keyevent 223; dumpsys battery unplug'); time.sleep(2); say(sh('dumpsys deviceidle force-idle').strip()); deep=lambda: sh('dumpsys deviceidle get deep').strip()
        ok('the phone is in deep sleep',deep()=='IDLE',deep()); ok('the app has no exception from it','app.bazaarshell' not in sh('dumpsys deviceidle whitelist')); asked(); time.sleep(190)
        got=asked(); ok('the messenger stayed connected','ws open' not in got and 'ws ping' in got,got); say('sent to',site('/__push',7)); t=until(lambda: any('number one' in str(a) for a in alerts()),90); ok(f'a message alerts after {t} s',t is not None and t<20,alerts())
        site('/__hangup',1); t=until(lambda: 'ws open' in asked(),200); ok(f'after the site hung up it is connected again in {t} s',t is not None and t<150); time.sleep(8)
        say('sent to',site('/__push',8)); t=until(lambda: any('number two' in str(a) for a in alerts()),90); ok(f'and the next message alerts after {t} s',t is not None and t<20,alerts())
        until(lambda: lines('way: woke up'),240); l=lines('way: woke up|connection was lost'); [say('LOG',x) for x in l]
        m=re.search(r'woke up (\d+) times, (\d+) of them in deep sleep, at most (\d+) s apart',' '.join(l)); ok('it woke up every minute, in deep sleep too',m and int(m[2])>=3 and int(m[3])<=75,l)
        ok('still in deep sleep at the end',deep()=='IDLE',deep()); sh('dumpsys deviceidle unforce; dumpsys battery reset; input keyevent 224'); sh('wm dismiss-keyguard'); time.sleep(2)
    @step('before')
    def _(): begin()
    @step('instant messages in deep sleep, the new way')
    def _(): night()
    @step('instant messages in deep sleep, the old way')
    def _(): night(B('instant_old','true'))
if part('taps'):
    @step('an order, opened up')
    def _():
        sh('cmd uimode night yes'); begin(); world(items=['new']); check(); shade(); shot('order_small')
        if not find('Order note'): tap('^Expand$',0,1.5)
        say(texts('Order note|Payment|Status|read|remind')); shot('order_open'); sh('cmd statusbar collapse')
    @step('tapping the order')
    def _(): follow('New order from Alice','order_page')
    @step('tapping a message')
    def _(): world(unread={'aliceguid':1},items=[],last={'aliceguid':1004}); check(); follow('from Alice','chat')
    @step('tapping a message while another chat is open')
    def _():
        flip('last_look',1); world(unread={'bobguid':1},last={'aliceguid':1004,'bobguid':1005}); check(); view('/messenger/alice/',7); say('before',page('location.pathname')); follow('from Bob','other_chat')
    @step('tapping a message after Android closed the app')
    def _():
        flip('last_look',1); world(unread={'carolguid':1},last={'aliceguid':1004,'bobguid':1005,'carolguid':int(time.time())}); check(); sh('input keyevent 3'); time.sleep(3); sh('am kill app.bazaarshell'); time.sleep(2); say('running',repr(sh('pidof app.bazaarshell').strip())); follow('from Carol','cold_chat',16)
    @step('a forum reply on its own')
    def _(): fresh(); world(unread={},items=['reply']); check(); follow('replied to your post','forum')
if part('stacks'):
    @step('three people and three orders and forum posts')
    def _():
        sh('cmd uimode night yes'); begin(); world(unread={'aliceguid':2,'bobguid':1,'carolguid':1},last={'aliceguid':1004,'bobguid':1005,'carolguid':1006},items=['new','paid','reply','forum']); check(); shade(); shot('stacks'); say(texts('Message from|order|replied|posted')); sh('cmd statusbar collapse')
    @step('tapping the stack of messages')
    def _(): follow('Message from|messages from','messages_stack')
    @step('tapping the stack of orders and the one of forum posts')
    def _(): follow('New order from|paid|Alice paid','orders_stack'); follow('replied to your post|posted','forum_stack')
    @step('one of each opens itself, and leaves no empty stack behind')
    def _():
        fresh(); world(unread={},items=[]); check(); flip('last_look',1); world(unread={'bobguid':1},last={'aliceguid':1004,'bobguid':int(time.time())},items=['new']); check(); follow('from Bob','one_message'); follow('New order from Alice','one_order')
    @step('marked as read, the last one takes its stack along')
    def _():
        fresh(); world(unread={},items=[]); check(); flip('last_look',1); world(unread={'aliceguid':1},last={'aliceguid':int(time.time())}); check(); shade(); tap('^Mark as read$',0,1) if find('^Mark as read$') else (tap('^Expand$',0,1.5),tap('^Mark as read$',0,1)); time.sleep(12); shot('read'); say('left',[a[0] for a in alerts()]); sh('cmd statusbar collapse')
if part('who'): # people whose messages you hide, a group, and the switch that leaves your account alone
    DOT="(()=>{const i=document.querySelector('.header-nav-link-messages img');return [location.pathname,i?i.className:null]})()"
    def dot(name,wait=14): view('/',wait); say(name,'dot',page(DOT))
    @step('only someone you hide writes')
    def _():
        begin(S('hidden','Alice')); world(unread={'aliceguid':2},last={'aliceguid':1004}); check(); say('asked',asked()); dot('hidden only'); shot('no_dot'); say('still unread there',json.loads(site('/__state')).get('unread'),{k:pref(k) for k in ('messages_unread','only_hidden','last_who')})
    @step('someone else writes too')
    def _():
        flip('last_look',1); world(unread={'aliceguid':2,'bobguid':1},last={'aliceguid':1004,'bobguid':int(time.time())}); check(); dot('Bob too')
    @step('Bob is read again')
    def _(): flip('last_look',1); flip('last_who',1); world(unread={'aliceguid':2}); check(); dot('Bob read')
    @step('a page finds out by itself')
    def _(): put(S('theme','amber')+EVERY+S('hidden','Alice')); view('/',18); say('dot',page(DOT),pref('only_hidden')); show('nothing expected')
    @step('a group')
    def _(): flip('last_look',1); world(unread={'groupguid':3}); check(); dot('group')
    @step('hidden, but not in messages')
    def _(): put(S('theme','amber')+EVERY+S('hidden','Alice')+S('messages_shown','Alice')); world(unread={},items=[]); check(); world(unread={'aliceguid':1},last={'aliceguid':1004}); check(); dot('Alice counts')
    @step('leaving the account alone')
    def _():
        fresh(); settings('dev'); shot('dev'); say(texts()); tap('^Keep every feature that touches my account off$',2,3); shot('dev_off'); say(pref('account_off'),'alerts left',alerts()); asked()
        world(unread={'aliceguid':1,'bobguid':1},items=['new']); fresh(); check(); say('asked',asked()); view('/',8); say('page',page(DOT),'reconnect',page('typeof window.__bazaarShellReconnect')); fresh(); settings('alerts'); shot('alerts_off'); say(texts()); fresh(); settings('messages'); shot('chats_off'); say(texts('Tap to get|under Dev'))
    @step('and back')
    def _(): fresh(); settings('dev'); tap('^Keep every feature that touches my account off$',2,25); say(pref('account_off')); show('after'); say('asked',asked())
done()
