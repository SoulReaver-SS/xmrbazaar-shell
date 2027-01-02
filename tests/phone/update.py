"""An old version finds a newer one and installs it. Parts: silent, ask (Android 11 and older), real (the real release page), and
published: the app that people have now, from the release page, gets the one from this build over it. It has to keep everything."""
from phone import *

def until(p,seconds=60):
    for _ in range(seconds//3):
        x=texts(p)
        if x: return x
        time.sleep(3)
    return 'NEVER '+p

if PART=='published':
    HAD={'theme':'dracula','hidden':'Mallory\nZed','trollbox_shown':'Zed','followed':'Alice\nDave','searches':'thinkpad','notes':json.dumps({'alice':{'name':'Alice','text':'Paid late','kind':'careful','changed':1760000000000}}),
      'check_every':15,'message_detail':1,'hide_old':True,'hide_gone':True,'reconnect':False,'forum_icon':False,'trollbox_place':'left','trollbox_clear':40,'remind_every':60}
    def kept(): # what is stored now and differs from before
        out=[]
        for k,v in HAD.items():
            x=pref(k); now=html.unescape(x[2] or '') if isinstance(v,str) else x[1]
            if now!=(str(v).lower() if isinstance(v,bool) else str(v)): out.append((k,v,now))
        return out
    def planned(): return len(re.findall(r'JOB #\S+: .*app\.bazaarshell|app\.bazaarshell/androidx\.work',sh('dumpsys jobscheduler')))
    @step('the version that people have')
    def _(): # without a network, because this one only knows the real site, and no build goes there
        sh('svc wifi disable; svc data disable'); time.sleep(3); say(version()); put(''.join(B(k,str(v).lower()) if isinstance(v,bool) else I(k,v) if isinstance(v,int) else S(k,v) for k,v in HAD.items()))
        sh('am start -W -n app.bazaarshell/app.bazaarshell.MainActivity'); time.sleep(8) # only then does it plan its checks
        settings('alerts'); shot('before'); settings('hidden'); r=inside('document.body.innerText'); ok('it has our settings','Mallory' in r and 'Zed' in r,r[:400]); ok('nothing changed by looking at them',not kept(),kept()); ok('checks are planned',planned()>0)
    @step('the new one over it')
    def _():
        old=version(); r=adb('install','-r','apks/signed.apk'); new=version(); ok('it installs over the old one','Success' in r,r); ok('with a higher number',old!=new,(old,new)); say(old,new); time.sleep(8)
        ok('everything is still stored before it was even opened',not kept(),kept())
        fresh(); settings('hidden'); r=inside('document.body.innerText'); shot('hidden'); ok('the hidden people are there','Mallory' in r and 'Zed' in r,r[:400]); settings('notes'); r=inside('document.body.innerText'); ok('the note too','Alice' in r,r[:300])
        settings('alerts'); r=inside("document.documentElement.className+document.body.innerText.slice(0,600)"); shot('alerts'); ok('and how often it checks','15' in r,r); ok('checks are still planned',planned()>0); ok('nothing was lost on the way',not kept(),kept())
    @step('it opens')
    def _():
        sh('am start -W -n app.bazaarshell/app.bazaarshell.MainActivity'); time.sleep(4); r=until("No internet|didn't load",30); shot('open'); ok('without a network it says so, and does not crash',isinstance(r,list),[r,texts()[:10]]) # the page in it takes a moment to tell Android what it says
    done(); sys.exit()

def shade(): sh('cmd statusbar expand-notifications'); time.sleep(2)
def screen(what): say('  ',what,texts('version|update|install|allow|download|work|github|newest|look')[:9])
def replaced(seconds=60):
    for _ in range(seconds//2):
        if 'versionCode=9' in ' '.join(version()): return True
        time.sleep(2)
    return False
def allow():
    say('button',tap('^Update$',0,2)); screen('asked to allow'); shot('allow'); say('go there',tap('^Go there$',0,4)); screen('settings of Android'); shot('android'); 
    say('switch',tap('^(Allow (from|app)|Always allow$)',0,3)); say('allowed',sh('appops get app.bazaarshell REQUEST_INSTALL_PACKAGES').strip()); sh('input keyevent 4'); time.sleep(1)
OWN='<string name="hidden">Mallory</string>'
@step('the alert opens the update screen')
def _():
    sh('pm enable app.bazaarshell/.IconSanta; pm disable app.bazaarshell/.IconPirate'); time.sleep(3) # the Christmas icon, which has to stay
    say(version()); put(S('theme','dracula')+EVERY+B('new_version','true')); view('/',14); show(); shade(); shot('alert'); say('tapped',tap('is out$',0,6)); say(re.findall(r'topResumedActivity=.*',sh('dumpsys activity activities'))[:1]); screen('update screen'); shot('update')
if PART=='real':
    @step('what GitHub says')
    def _(): go('UpdateActivity'); time.sleep(7); screen('asked'); say(pref('version_out'))
    @step('the real download from GitHub, which this test copy must not take')
    def _(): allow(); say(until('did not work',90)); screen('after'); shot('refused'); say(version(),'updating',pref('updating'))
else:
    @step('a download that is cut off')
    def _(): world(cut=True); asked(); allow(); say(until('did not work')); shot('cut'); say(version(),asked(),'updating',pref('updating'))
    @step('the update')
    def _():
        world(cut=False); say('button',tap('^Update$',0,1)); shot('loading'); screen('while loading')
        if PART=='ask': say('Android asks',until('^(update|install)$|want to (install|update)')); shot('question'); say('no first',tap('^cancel$',0,3)); screen('canceled'); shot('canceled'); tap('^Update$',0,1); say(until('want to (install|update)')); say('yes',tap('^(update|install)$',0,2))
        else: time.sleep(4); screen('no question'); shot('installing')
        say('replaced',replaced(),version()); time.sleep(6); show('after'); shade(); shot('updated'); say('icon goes along',re.findall(r'splits=\[[^\]]*\]',sh('dumpsys package app.bazaarshell'))[:1]); say('kept',pref('theme'),pref('version_told'),'updating',pref('updating')); say('log',asked())
        say('open again',tap('^Updated to version',0,12)); shot('opened'); say(re.findall(r'topResumedActivity=.*',sh('dumpsys activity activities'))[:1])
    @step('the button in the new version')
    def _():
        sh('cmd statusbar collapse'); press("document.querySelector('#bazaar-shell-button')",3); say('menu',texts('update|settings|reload')); shot('menu'); fresh()
        if PART=='ask': go('UpdateActivity'); time.sleep(6) # its web view is too old for the settings, and they say so
        else: go('SettingsActivity','--es page about'); time.sleep(3); screen('about'); shot('about'); say(tap('^Check for updates$',3,6))
        screen('newest'); shot('newest')
        world(tag='v0.1.12-alpha',moved=True); tap('^Look again$',0,5); screen('newer again'); shot('newer')
    @step('works with the daily check off')
    def _(): put(S('theme','amber')+EVERY+B('new_version','false')); asked(); view('/',9); say('daily',[l for l in asked() if 'latest' in l]); show('off'); go('UpdateActivity'); time.sleep(5); screen('button'); say('asked',[l for l in asked() if 'latest' in l])
done()
