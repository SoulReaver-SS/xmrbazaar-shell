"""Only Firefox: it puts the background part to sleep after half a minute. BROWSER=firefox sleep.py forum, or alarm.
forum: loading the forum takes longer than that and has to go on. alarm: the clock has to wake it for a check."""
import asyncio,json,sys,time,browser,site_copy
S=site_copy.S; WHAT=sys.argv[1]; N=130
class Forum: # one section with more topics than half a minute is enough for
    def page(s,path):
        p=path.strip('/').split('/')
        if len(p)==1: return 200,'<div class="forum-category"><div class="forum-category-title"><a href="https://xmrbazaar.com/forum/talk/">talk</a></div><div class="forum-category-stat"><a>%d</a></div></div>'%N
        if p[1]=='talk': return 200,''.join(f'<div class="forum-topic"><div class="forum-topic-title"><a href="https://xmrbazaar.com/forum/topic/{i}/">Topic {i}</a></div><div class="forum-topic-stat"><span class="forum-topic-stat-label">Posts:</span><a>1</a></div></div>' for i in range(1,N+1)) if len(p)==2 else ''
        return 200,f'<div class="forum-post" id="post_{p[2]}"><div class="forum-post-username"><a href="/user/a/">a</a></div><div class="forum-post-message-content">word{p[2]}</div></div>'
async def main():
    browser.B.debug=False; b=browser.B(); await b.start(size=(1000,800)); await asyncio.sleep(1); t0=time.time(); S['account']={'items':[],'messages':False}
    p=await b.tab(b.base+'settings.html',.5)
    if WHAT=='forum':
        S['forum']=Forum(); await p.js("chrome.runtime.sendMessage({forum:'copy'})"); await asyncio.sleep(1)
        for x in [x for x in await b.targets() if 'moz-ext' in x['url']]: await b.bidi('browsingContext.close',context=x['targetId']) # nothing of the extension stays open
        await asyncio.sleep(43); p=await b.tab(b.base+'forum.html',.8); read=await p.js("Shell.forum.pages().then(p=>p.length)"); print(f'{read} of {N} topics after {time.time()-t0:.0f} s'); ok=read>105
    else:
        await p.js("chrome.storage.local.set({state_run:1}).then(()=>chrome.alarms.create('check',{when:Date.now()+36000}))"); await b.bidi('browsingContext.close',context=p.sid)
        for x in [x for x in await b.targets() if 'moz-ext' in x['url']]: await b.bidi('browsingContext.close',context=x['targetId'])
        await asyncio.sleep(2); S['log'].clear(); await asyncio.sleep(31); before=len(S['log']); await asyncio.sleep(8); seen=[x[0] for x in S['log']]; print('asked the site:',before,'before the clock rang,',seen[before:],'after'); ok=before==0 and '/about/' in seen
    print('ok' if ok else 'FAIL'); await b.stop()
browser.run(main)
