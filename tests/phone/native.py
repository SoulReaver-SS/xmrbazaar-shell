"""Native notifications on the phone: real ones, sent through Google with a key made for this test. Parts: push, log."""
from phone import *
import html
def push(link='/',**k): return site('/__webpush',{'link':SITE+link,**k})
def state(): return {k:html.unescape(pref(k)[2] or pref(k)[1] or '') for k in ('native_push','push','pushes')}
def came(before,wait=60): # waits until an alert is new, and writes down which
    t0=time.time()
    while time.time()-t0<wait:
        new=[a for a in alerts() if a not in before and a[3]!='running' and a[0]]
        if new: time.sleep(3); new=[a for a in alerts() if a not in before and a[3]!='running' and a[0]]; break
        time.sleep(1)
    say('  after',round(time.time()-t0),'s:'); [say('  ALERT',json.dumps(a,ensure_ascii=False)) for a in new] or say('  NOTHING'); say('  asked',asked()); say('  pushes',state()['pushes'])
def forever(): return re.findall(r'isForeground=\w+',sh('dumpsys activity services app.bazaarshell'))
def lines(): return sh('cat /data/data/app.bazaarshell/files/log.txt').strip().split('\n')
def since(n): [say('  LOG',l[25:]) for l in lines()[n:] if l]
def flipped(k,on): # a switch that was never touched is not in the file yet
    fresh(); f='/data/data/app.bazaarshell/shared_prefs/shell.xml'; sh(f"sed -i '/name=\"{k}\"/d; s#</map>#<boolean name=\"{k}\" value=\"{str(on).lower()}\" /></map>#' {f}")
def jobs(): # lets everything run that waits for its time
    for j in sorted(set(re.findall(r'JOB #u0a\d+/(\d+).*app\.bazaarshell',sh('dumpsys jobscheduler')))): sh(f'cmd jobscheduler run -f app.bazaarshell {j}')
def later(hours): sh('settings put global auto_time 0'); sh(f'date @$(($(date +%s)+{int(hours*3600)}))')
if part('push'):
    @step('turning it on')
    def _():
        say('Play services',sh('dumpsys package com.google.android.gms | grep -m1 versionName')); begin(B('keep_log',True))
        before=alerts(); settings('alerts'); switch('Native notifications'); came(before,60); settings('alerts'); shot('dimmed'); say(texts('How often|Replaced|Experimental|Native|Signed|came this|arrived|Backup|answer|address|did not')); since(0); say(state())
        
        for _ in range(8):
            if find('^Backup check$'): break
            sh('input swipe 500 1700 500 900 400'); time.sleep(.8)
        shot('settings'); say(texts('Signed|came this|Nothing has|Backup'))
    @step('an order while another app is in front')
    def _(): sh('input keyevent 3'); time.sleep(2); asked(); b=alerts(); world(items=['new']); say(push('/order/AbCd/',body='You have a new order')); came(b)
    @step('a message')
    def _(): b=alerts(); world(unread={'aliceguid':2},last={'aliceguid':1004}); say(push('/messenger/alice/',body='New message from Alice')); came(b)
    @step('something its pages do not list')
    def _(): b=alerts(); say(push('/news/',body='Something else happened')); came(b)
    @step('the test button, soon after an alert')
    def _(): b=alerts(); settings('alerts'); tap('^Signed up$',8,1); came(b,30); sh('input keyevent 3')
    @step('for someone else, and one about nothing new')
    def _(): n=len(lines()); b=alerts(); say(push('/',body='NOT FOR YOU',recipient='someone')); came(b,15); since(n); b=alerts(); say(push('/messenger/alice/',body='New message from Alice')); came(b,25)
    @step('after Android closed the app')
    def _(): sh('am kill app.bazaarshell'); time.sleep(2); say('running',repr(sh('pidof app.bazaarshell'))); b=alerts(); world(items=['new','paid']); say(push('/order/EfGh/',body='Order paid')); came(b)
    @step('while the phone sleeps')
    def _():
        sh('input keyevent 223; dumpsys battery unplug'); say(sh('dumpsys deviceidle force-idle')); b=alerts(); world(items=['new','paid','review']); say(push('/order/IjKl/',body='A review',urgency='high')); came(b,60)
        sh('dumpsys deviceidle unforce; dumpsys battery reset; input keyevent 224'); sh('wm dismiss-keyguard'); time.sleep(2); say('awake',[a[0] for a in alerts()])
    @step('what the backup check finds, two hours later')
    def _():
        flipped('check_after',False); view('/',7); sh('input keyevent 3'); time.sleep(2); n=len(lines()) # or that look would be quicker
        asked(); b=alerts(); world(items=['new','paid','review','forum']); jobs(); time.sleep(8); say('too early',asked()); later(2); jobs(); came(b,30); say(state()['pushes']); since(n)
    @step('fast checks need no permanent notification any more')
    def _():
        flip('check_every',5,'int'); view('/',8); say('works',state()['push'] and json.loads(state()['push']).get('trouble'),'permanent',forever())
        world(pushcode=500); settings('alerts'); tap('^Signed up$',8,8); say(texts('did not|answer|Signed')); shot('refused'); say('refused, permanent',forever()); world(pushcode=None); tap('did not take',8,14); say(texts('did not|answer|Signed|came this')); say('again, permanent',forever()); say(asked())
    @step('turning it off')
    def _(): settings('alerts'); old=json.loads(site('/__state')).get('push'); switch('Native notifications'); time.sleep(9); say(state(),asked()); b=alerts(); say('sent anyway',site('/__webpush',{'to':old,'body':'TOO LATE','link':SITE+'/'})); came(b,20); say('permanent',forever())
    @step('logged out')
    def _(): view('/',6); page('document.cookie="session=;path=/;max-age=0"'); settings('alerts'); switch('Native notifications'); time.sleep(8); say(texts('logged|Log in|Signed')); shot('logged_out')
if part('log'):
    @step('turning it on')
    def _(): begin(B('keep_log',True)); settings('alerts'); switch('Native notifications'); time.sleep(40); say(state()['pushes']); since(0)
    @step('six minutes after you leave the site')
    def _():
        view('/',7); n=len(lines()); b=alerts(); sh('input keyevent 3'); time.sleep(3); world(items=['new']); asked(); jobs(); time.sleep(6); say('too early',asked()); since(n); n=len(lines())
        later(.12); jobs(); came(b,30); since(n); say('jobs that wait',len(re.findall(r'JOB #u0a\d+/\d+.*app\.bazaarshell',sh('dumpsys jobscheduler'))))
    @step('without that look')
    def _(): sh('am force-stop app.bazaarshell'); flipped('check_after',False); view('/',7); b=alerts(); n=len(lines()); sh('input keyevent 3'); time.sleep(3); asked(); later(.12); jobs(); time.sleep(8); say(asked()); since(n)
    @step('no backup check')
    def _():
        settings('alerts'); tap('^Backup check$',8,2); say(texts('.')[-8:]); tap('^Off$',0,2); shot('ask_off'); say(texts('Turn off|Then only')); tap('^Turn off$',0,2); say(pref('backup_every'),texts('Backup|sends nothing')); n=len(lines()); b=alerts(); world(items=['new','paid']); asked(); later(2.5); jobs(); time.sleep(12); say(asked()); came(b,8); later(1); jobs(); time.sleep(12); say('renewed',asked()); came(b,8); since(n); b=alerts(); say(push('/order/EfGh/',body='Order paid')); came(b,40)
    @step('signing up five times')
    def _():
        for _ in range(5):
            settings('alerts'); switch('Native notifications'); time.sleep(7); asked(); switch('Native notifications'); time.sleep(26); say([a for a in asked() if 'push' in a or 'thrown' in a])
    @step('the log')
    def _():
        fresh(); settings('dev')
        for _ in range(12):
            if find('^Empty the log$'): break
            sh('input swipe 500 1700 500 700 400'); time.sleep(.8)
        shot('log'); say(texts('log|line')); tap('^Copy the log$',0,2); say('LOG FILE',len(lines()),'lines'); tap('^Share the log$',0,4); shot('share'); sh('input keyevent 4'); time.sleep(1); tap('^Save the log as a file$',0,4); shot('save'); sh('input keyevent 4'); time.sleep(1)
        text='\n'.join(lines()); say('private in it',[w for w in ('alice','Alice','bob','Bob','NOT FOR','aliceguid','session=','/order/Ab','fcm/send') if w in text])
        settings('alerts'); switch('Keep a log'); n=len(lines()); view('/',6); say('off, new lines',len(lines())-n); settings('alerts'); tap('^Empty the log$',14,2); tap('^Empty it$',0,2); say('emptied',lines(),texts('log'))
done()
