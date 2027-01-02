"""The browser pictures on the GitHub page, into tests/brave/out: python pictures.py. Crop what you need into docs.

homepage.html has the site's class names and about its look, with made up people and listings. So nobody's listing has to be blurred."""
import asyncio,json,os,browser,site_copy
SITE='https://xmrbazaar.com'; S=site_copy.S; S['account']=None
S['pages']['/']=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'homepage.html'),encoding='utf-8').read()
async def main():
    b=browser.B(); await b.start(size=(1280,720)); w=await b.worker(); await asyncio.sleep(1)
    async def put(v): await w.js('Shell.save(%s)'%json.dumps(v))
    for theme,wait in (('christmas',16),('halloween',8)):
        await put({'theme':theme}); p=await b.tab(SITE+'/',1); await p.cmd('Page.bringToFront'); await asyncio.sleep(wait); await p.shot(f'brave-{theme}.png')
    await put({'theme':'site-dark'}); p=await b.tab(f'chrome-extension://{b.id}/settings.html#alerts',2,size=(1164,985)); await p.shot('brave-alerts.png')
    await b.stop()
asyncio.run(main())
