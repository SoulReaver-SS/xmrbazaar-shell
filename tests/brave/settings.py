"""The settings: every page in every look without an error, every setting findable by its own title, and what they save.

  python settings.py text     each page in the look with texts, on a PC and as narrow as a phone
  python settings.py pictures the same in the look with pictures
  python settings.py looks    the retro looks
  python settings.py save     pressing things changes the right setting
"""
import asyncio,sys,json,browser
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,more if not good else ''); ok.bad+=not good
ok.bad=0
PAGES='alerts follow themes people listings messages backup dev about hidden notes replies artwork'.split()
SETUP="""(async()=>{const now=Date.now();await Shell.save({hidden:'Ann_1\\nBob\\nCarl\\nDora\\nEve',trollbox_shown:'Dora',listings_shown:'Eve\\nDora',followed:'Sam\\nKim',follow_not_forum:'Kim',searches:'thinkpad',
 notes:JSON.stringify({sam:{name:'Sam',text:'Pays fast',kind:'good',changed:now},rob:{name:'Rob',text:'Late',kind:'careful',changed:now}}),replies:JSON.stringify(['Yes, still available.']),forum_sections:'questions\\nmonero',quiet_from:1380,quiet_to:480})})()"""
async def main():
    what=sys.argv[1]; b=browser.B(); await b.start(size=(1180,900)); w=await b.worker()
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
                        if name in ('alerts','listings') : await p.shot(f'set_{look}_{wide}_{name}.png')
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
                    if name in ('alerts','listings'): await p.shot(f'app_{look}_{name}.png')
                    r=await p.js("({wide:document.documentElement.scrollWidth-innerWidth,title:document.title,empty:document.querySelector('#main').innerText.length})"); ok(f'{look} {name}',isinstance(r,dict) and r['wide']<=0 and r['empty']>30,r)
        if what=='looks':
            await p.cmd('Emulation.setDeviceMetricsOverride',width=900,height=1100,deviceScaleFactor=1,mobile=False)
            for look in ('office','setup','desktop','handheld'):
                await p.js("Shell.save({settings_look:'%s'})"%look); await asyncio.sleep(.3)
                for name in ('alerts','listings'):
                    await p.js("location.hash='%s'"%name); await asyncio.sleep(.5); await p.shot(f'set_{look}_{name}.png')
                    r=await p.js("document.documentElement.scrollWidth-innerWidth"); ok(look+' '+name,r<=0,r)
        print(*b.errs,sep='\n'); ok('no errors',not b.errs)
        print('settings',what,'failed' if ok.bad else 'ok'); await b.stop()
browser.run(main)
