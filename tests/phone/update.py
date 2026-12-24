"""An old version finds a newer one and installs it. Parts: silent, ask (Android 11 and older), real (the real release page)."""
from phone import *

def shade(): sh('cmd statusbar expand-notifications'); time.sleep(2)
def screen(what): say('  ',what,texts('version|update|install|allow|download|work|github|newest|look')[:9])
def until(p,seconds=60):
    for _ in range(seconds//3):
        x=texts(p)
        if x: return x
        time.sleep(3)
    return 'NEVER '+p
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
        sh('cmd statusbar collapse'); press("document.querySelector('#bazaar-shell-button')",3); say('menu',texts('update|settings|reload')); shot('menu'); fresh(); go('SettingsActivity','--es page ABOUT'); time.sleep(3); screen('about'); shot('about'); say(tap('^Check for updates$',3,6)); screen('newest'); shot('newest')
        world(tag='v0.1.12-alpha',moved=True); tap('^Look again$',0,5); screen('newer again'); shot('newer')
    @step('works with the daily check off')
    def _(): put(S('theme','amber')+EVERY+B('new_version','false')); asked(); view('/',9); say('daily',[l for l in asked() if 'latest' in l]); show('off'); go('UpdateActivity'); time.sleep(5); screen('button'); say('asked',[l for l in asked() if 'latest' in l])
done()
