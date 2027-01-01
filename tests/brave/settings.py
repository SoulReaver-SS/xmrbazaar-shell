"""The settings: every page in every look without an error, every setting findable by its own title, and what they save.

  python settings.py text     each page in the look with texts, on a PC and as narrow as a phone
  python settings.py pictures the same in the look with pictures
  python settings.py looks    the retro looks
  python settings.py save     every setting can be found and saves, in the browser and in the app
"""
import asyncio,sys,json,browser
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,more if not good else ''); ok.bad+=not good
ok.bad=0
PAGES='alerts people listings trollbox forum messages browsing themes backup dev about hidden notes replies artwork'.split()
SETUP="""(async()=>{const now=Date.now();await Shell.save({hidden:'Ann_1\\nBob\\nCarl\\nDora\\nEve',trollbox_shown:'Dora',listings_shown:'Eve\\nDora',followed:'Sam\\nKim',follow_not_forum:'Kim',searches:'thinkpad',
 notes:JSON.stringify({sam:{name:'Sam',text:'Pays fast',kind:'good',changed:now},rob:{name:'Rob',text:'Late',kind:'careful',changed:now}}),replies:JSON.stringify(['Yes, still available.']),forum_sections:'questions\\nmonero',quiet_from:1380,quiet_to:480})})()"""
# Looks for every setting by its title, flips every switch and picks every choice once, and looks at what got saved.
SAVES="""(async()=>{const S=Shell.settings,wait=(ms)=>new Promise(r=>setTimeout(r,ms)),read=()=>chrome.storage.local.get(null),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const all=S.everything(),lost=[],stuck=[],keys=[],choices=[],words=[];
for(const e of all){const t=e.i?e.i.title:e.theme?e.theme.name:e.link;if(!S.found(t).some(f=>(f.i?f.i.title:f.theme?f.theme.name:f.link)===t))lost.push(t)}
for(const [w,t] of [['dark mode','Site dark'],['snow','Snow and rain'],['trolbox','Trollbox'],['bakup','ackup'],['spam','ide'],['wallpaper','picture'],['report','eport'],['map','Map']])if(!S.found(w).some(f=>(f.i?f.i.title:f.theme?f.theme.name:f.link).toLowerCase().includes(t.toLowerCase())))words.push(w);
for(const e of all){const i=e.i;if(!i||i.kind!=='switch'||!i.key)continue;keys.push(i.key);const was=(await read())[i.key];i.set(!i.on);await wait(8);const now=(await read())[i.key];if(now!==!i.on)stuck.push([i.key,i.on,now]);if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').close();if(was===undefined)await chrome.storage.local.remove(i.key);else await chrome.storage.local.set({[i.key]:was})}
for(const e of all){const i=e.i;if(!i||i.kind!=='choice')continue;const other=i.options.find(([v])=>v!==i.now);if(!other)continue;const before=await read();i.set(other[0]);await wait(15);for(let n=0;n<12&&!document.querySelector('dialog[open]')&&same(before,await read());n++)await wait(20);const d=document.querySelector('dialog[open]');if(d){d.close();continue}if(same(before,await read()))choices.push(i.title);await chrome.storage.local.clear();await chrome.storage.local.set(before)}
return {count:all.length,lost,stuck,keys,same:choices,words}})()"""
async def main():
    what=sys.argv[1]; b=browser.B(); await b.start(size=(1180,900)); w=await b.worker(); await asyncio.sleep(1.5) # the extension opens its settings by itself after the first start
    p=await b.tab(await w.js("chrome.runtime.getURL('settings.html')"),1.2)
    if 1:
        await p.js(SETUP); await asyncio.sleep(.4)
        if what in ('text','pictures'):
            for look in (what,):
                for wide,size in (('pc',(1180,900)),('phone',(390,840))):
                    await p.cmd('Emulation.setDeviceMetricsOverride',width=size[0],height=size[1],deviceScaleFactor=1,mobile=False)
                    await p.js("Shell.save({settings_look:'%s'})"%look); await asyncio.sleep(.3)
                    for name in PAGES:
                        await p.js("location.hash='%s'"%name); await asyncio.sleep(.15)
                        if name in ('alerts','browsing') : await p.shot(f'set_{look}_{wide}_{name}.png')
                        r=await p.js("({rows:document.querySelectorAll('.row').length,wide:document.documentElement.scrollWidth-innerWidth,title:document.title,empty:document.querySelector('#main').innerText.length})")
                        ok(f'{look} {wide} {name}',isinstance(r,dict) and r['wide']<=0 and r['empty']>60,r)
        if what=='app':
            info={'instant':True,'serviceShown':True,'icon':'Pirate','logLines':0,'icons':[{'set':'Pirate','items':[{'id':'a','title':'Orange','on':True},{'id':'b','title':'Dark','on':False}]}],'builtIn':{'on':False}}
            await p.cmd('Page.addScriptToEvaluateOnNewDocument',source="globalThis.Shell={app:true}"); await p.cmd('Emulation.setDeviceMetricsOverride',width=400,height=1500,deviceScaleFactor=1,mobile=True)
            await p.js("chrome.storage.local.set({state_info:%s})"%json.dumps(info)); u=(await p.js('location.href')).split('#')[0]
            for look in ('text','pictures','office','handheld'):
                await p.js("Shell.save({settings_look:'%s'})"%look); await p.go('about:blank',.1); await p.go(u,.7); await p.shot(f'app_{look}_front.png')
                for name in PAGES+['icon']:
                    await p.js("location.hash='%s'"%name); await asyncio.sleep(.2)
                    if name in ('alerts','browsing'): await p.shot(f'app_{look}_{name}.png')
                    r=await p.js("({wide:document.documentElement.scrollWidth-innerWidth,title:document.title,empty:document.querySelector('#main').innerText.length})"); ok(f'{look} {name}',isinstance(r,dict) and r['wide']<=0 and r['empty']>30,r)
        if what=='save':
            import re
            src=open('../../app/src/main/assets/settings/prefs.js',encoding='utf8').read(); names=lambda n: re.findall(r"'([a-z_]+)'",re.search(r'const '+n+r' = \[(.*?)\];',src,re.S)[1])
            known={*names('FLAGS'),*names('SWITCHES'),*names('TELLS')}; seen=set()
            for app in (False,) if browser.FF else (False,True): # Firefox can't play the app's page
                if app: await p.cmd('Page.addScriptToEvaluateOnNewDocument',source="globalThis.Shell={app:true}"); u=(await p.js('location.href')).split('#')[0]; await p.go('about:blank',.1); await p.go(u,.8)
                await p.js("Shell.save({by_schedule:false,check_every:15})"); await asyncio.sleep(.3)
                r=await p.js(SAVES); tag='app' if app else 'browser'
                if not isinstance(r,dict): ok(tag+' went through',False,r); continue
                seen|=set(r['keys']); ok(f"{tag}: {r['count']} settings, each found by its title",not r['lost'],r['lost']); ok(f"{tag}: {len(r['keys'])} switches save and go back",not r['stuck'],r['stuck']); ok(tag+': choices save',not r['same'],r['same'])
                ok(tag+': words people may use',not r['words'],r['words'])
            # These have a place of their own: a choice, a speed, a row that only shows with another setting on, an old name, or the search page.
            left=set() if browser.FF else known-seen-{'account_off','instant','by_schedule','check_after','follow_forum','forum_newest','chat_plain'}; ok('every switch has its place in the settings',not left,left)
        if what=='looks':
            await p.cmd('Emulation.setDeviceMetricsOverride',width=900,height=1100,deviceScaleFactor=1,mobile=False)
            for look in ('office','setup','desktop','handheld'):
                await p.js("Shell.save({settings_look:'%s'})"%look); await asyncio.sleep(.3)
                for name in ('alerts','browsing'):
                    await p.js("location.hash='%s'"%name); await asyncio.sleep(.5); await p.shot(f'set_{look}_{name}.png')
                    r=await p.js("document.documentElement.scrollWidth-innerWidth"); ok(look+' '+name,r<=0,r)
        print(*b.errs,sep='\n'); ok('no errors',not b.errs)
        print('settings',what,'failed' if ok.bad else 'ok'); await b.stop()
browser.run(main)
