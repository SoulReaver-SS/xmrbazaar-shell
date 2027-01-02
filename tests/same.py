"""Whether the app and the extension still agree, read from their code: python tests/same.py

Every switch that both have starts the same way in both, each one is part of the app's backup, and every app icon has all its parts.
It needs nothing but Python, and runs in every build."""
import os,re,sys
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); read=lambda p: open(os.path.join(H,p),encoding='utf8').read(); bad=0
def ok(name,good,more=''):
    global bad
    bad+=not good; print(('ok   ' if good else 'FAIL ')+name,'' if good else more)
K='app/src/main/java/app/bazaarshell/'; prefs=read(K+'Prefs.kt'); js=read('app/src/main/assets/settings/prefs.js'); names=lambda n: re.findall(r"'([a-z_]+)'",re.search(r'const '+n+r' = \[(.*?)\];',js,re.S)[1])
# switches
app={m[1]:'usual = false' not in m[2] for m in re.finditer(r'by flag\("(\w+)"([^)]*)\)',prefs)}
app.update({m[1]:m[2]=='true' for m in re.finditer(r'getBoolean\("(\w+)", (true|false)\)',prefs)})
on=set(names('FLAGS')); every=on|set(names('SWITCHES'))|set(names('TELLS'))
both=sorted(every&set(app)); ok(f'{len(both)} switches are in both',len(both)>60,len(both))
ok('and start the same way',not [k for k in both if app[k]!=(k in on)],[k for k in both if app[k]!=(k in on)])
ok('the ones that start on are in the app',on-set(app)<={'show_count'},on-set(app)) # a number on the icon is a thing of browsers
# new in the release after 0.1.106, as it was decided
NEW={**dict.fromkeys('look_alikes chat_warnings review_check scam_report new_sellers fit_photos report_black quiet_socket watch_prices'.split(),True),**dict.fromkeys('hide_repeats top_only link_addresses chat_plain simple_orders instant_old hide_gone hide_old hide_no_photo hide_flagged forum_daily report_cards report_page forum_link'.split(),False)}
ok('what starts on and off is what was decided',not [k for k,v in NEW.items() if (k in on)!=v],[k for k,v in NEW.items() if (k in on)!=v])
tells=names('TELLS'); ok(f'all {len(tells)} small texts about what the app does start off',not set(tells)&on,set(tells)&on)
ok('the wall is up from the start','val WALL = true' in prefs)
kept=prefs[prefs.index('"message_detail", "icon_on_alerts"')-6000:]; lost=[k for k in both if f'"{k}"' not in kept and not k.startswith('tell_')]; ok('each is in a backup of the app',not lost,lost)
# icons
manifest=read('app/src/main/AndroidManifest.xml'); icons=re.findall(r'^    (\w+)\((SITE|PARROT|PIRATE), "([^"]+)", R\.mipmap\.(\w+)',read(K+'AppIcon.kt'),re.M); ok('31 app icons, the ones like the website first and the pirate logo last',len(icons)==31 and [i[1] for i in icons]==['SITE']*12+['PARROT']*16+['PIRATE']*3,len(icons))
res=os.path.join(H,'app/src/main/res'); files={f.split('.')[0] for d in os.listdir(res) if d.startswith('mipmap') for f in os.listdir(os.path.join(res,d))}
entry={'Coin':'Pirate','Pirate':'PirateOrange'}; gone=[n for n,_,_,image in icons if f'".Icon{entry.get(n,n)}"' not in manifest or f'@mipmap/{image}"' not in manifest or image not in files]; ok('each has its picture and its entry in the manifest',not gone,gone)
aliases=re.findall(r'<activity-alias.*?</activity-alias>',manifest,re.S); ok('exactly one is on in a new install',len(aliases)==31 and sum('android:enabled="false"' not in a for a in aliases)==1,len(aliases))
# what stands in the documents
sellers=re.findall(r'\w+',re.search(r"var SELLERS = \((.*?)\)\.split",read('app/src/main/assets/names.js'),re.S)[1]); listed=re.search(r'<summary>The (\d+) names</summary>\s*(.*?)</details>',read('FEATURES.md'),re.S)
ok('FEATURES.md lists the names that the look-alike warning starts with',int(listed[1])==len(sellers) and set(re.findall(r'`(\w+)`',listed[2]))==set(sellers),(listed[1],len(sellers)))
# the tests themselves
covered=re.findall(r'^\| \[(.*?)\]\(\.\./FEATURES\.md#',read('tests/README.md'),re.M); there=re.findall(r'^### (.*)$',read('FEATURES.md'),re.M); ok('tests/README.md says for every feature how it is tested',set(covered)==set(there),set(covered)^set(there))
pages=re.findall(r"^  \('(\w+)','/",read('tests/brave/switches.py'),re.M); every=set(re.findall(r"from\.on\('(\w+)'\)",read('extension/parts.js')))
OTHER={'js_free','reconnect','read_now','quiet_votes','trollbox_full','hide_flagged','look_alikes','chat_warnings','scam_report','keep_photos','keep_drafts','fit_photos','report_black','map_fix','quiet_socket'} # each has checks of its own, see the table
ok('every switch that changes a page is tried on and off',not every-set(pages)-OTHER,every-set(pages)-OTHER)
flow=read('.github/workflows/build.yml'); listed=re.findall(r'"(\w+) (\w+) [\d.]+ \w+"',flow); rules=read('tests/phone/expected.txt'); own=read('tests/phone/features.py'); none=[f'{f} {p}' for f,p in listed if not (f'{f} {p}' in rules or f=='features' and f"part('{p}')" in own)]
ok(f'the {len(listed)} phone tests of every build can say whether it went right',listed and not none,none)
runs=read('tests/brave/all.py'); missing=[f for f in re.findall(r'^(\w+\.py)',runs,re.M) if not os.path.exists(os.path.join(H,'tests','brave',f))]; ok('the browser tests of every build exist',not missing,missing)
sys.exit(1 if bad else 0)
