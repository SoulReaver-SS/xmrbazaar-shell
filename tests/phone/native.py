"""Native notifications on the phone: real ones, sent through Google with a key made for this test. Part: push."""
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
def jobs(): # lets everything run that waits for its time
    for j in sorted(set(re.findall(r'JOB #u0a\d+/(\d+).*app\.bazaarshell',sh('dumpsys jobscheduler')))): sh(f'cmd jobscheduler run -f app.bazaarshell {j}')
def later(hours): sh('settings put global auto_time 0'); sh(f'date @$(($(date +%s)+{int(hours*3600)}))')
if part('push'):
    @step('turning it on')
    def _():
        say('Play services',sh('dumpsys package com.google.android.gms | grep -m1 versionName')); begin()
        before=alerts(); settings('ALERTS'); switch('Native notifications'); came(before,45); settings('ALERTS'); say(texts('Native|Signed|came this|Nothing has|Backup|answer|address|did not')); say(state())
        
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
    def _(): b=alerts(); settings('ALERTS'); tap('^Signed up$',8,1); came(b,30); sh('input keyevent 3')
    @step('for someone else, and one about nothing new')
    def _(): b=alerts(); say(push('/',body='NOT FOR YOU',recipient='someone')); came(b,15); b=alerts(); say(push('/messenger/alice/',body='New message from Alice')); came(b,25)
    @step('after Android closed the app')
    def _(): sh('am kill app.bazaarshell'); time.sleep(2); say('running',repr(sh('pidof app.bazaarshell'))); b=alerts(); world(items=['new','paid']); say(push('/order/EfGh/',body='Order paid')); came(b)
    @step('while the phone sleeps')
    def _():
        sh('input keyevent 223; dumpsys battery unplug'); say(sh('dumpsys deviceidle force-idle')); b=alerts(); world(items=['new','paid','review']); say(push('/order/IjKl/',body='A review',urgency='high')); came(b,60)
        sh('dumpsys deviceidle unforce; dumpsys battery reset; input keyevent 224'); sh('wm dismiss-keyguard'); time.sleep(2); say('awake',[a[0] for a in alerts()])
    @step('what the backup check finds, two hours later')
    def _(): asked(); b=alerts(); world(items=['new','paid','review','forum']); jobs(); time.sleep(8); say('too early',asked()); later(2); jobs(); came(b,30); say(state()['pushes'])
    @step('fast checks need no permanent notification any more')
    def _():
        flip('check_every',5,'int'); view('/',8); say('works',state()['push'] and json.loads(state()['push']).get('trouble'),'permanent',forever())
        world(pushcode=500); settings('ALERTS'); tap('^Signed up$',8,8); say(texts('did not|answer|Signed')); shot('refused'); say('refused, permanent',forever()); world(pushcode=None); tap('did not take',8,14); say(texts('did not|answer|Signed|came this')); say('again, permanent',forever()); say(asked())
    @step('turning it off')
    def _(): settings('ALERTS'); old=json.loads(site('/__state')).get('push'); switch('Native notifications'); time.sleep(9); say(state(),asked()); b=alerts(); say('sent anyway',site('/__webpush',{'to':old,'body':'TOO LATE','link':SITE+'/'})); came(b,20); say('permanent',forever())
    @step('logged out')
    def _(): view('/',6); page('document.cookie="session=;path=/;max-age=0"'); settings('ALERTS'); switch('Native notifications'); time.sleep(8); say(texts('logged|Log in|Signed')); shot('logged_out')
done()
