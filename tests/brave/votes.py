"""Voting and subscribing without loading the page again, and the links on post numbers. Nothing here reaches the real site."""
import asyncio,json,os,re,browser,site_copy
S=site_copy.S; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got',str(got)[:300],'| want',str(want)[:300])
TOPIC='/forum/topic/29/'
async def main():
    b=browser.B(); await b.start(size=(1300,900)); w=await b.worker(); await asyncio.sleep(.5); S['account']={'items':[],'messages':False}
    topic=site_copy.account(open(os.path.join(site_copy.W,'topic.html'),encoding='utf8').read(),False); S['pages'][TOPIC]=topic
    p=await b.tab('https://xmrbazaar.com/login-now/',.3); await p.go('https://xmrbazaar.com'+TOPIC,1.5); await p.js("window.__same=1;document.getElementById('post_83').scrollIntoView()")
    num="document.querySelector('#post_83 .forum-post-upvotes-num').textContent.trim()"; before=await p.js(num); y=await p.js('scrollY')
    def voted(path,sent): return re.sub(r'(id="post_83".*?forum-post-upvotes-num[^>]*>)[^<]*',r'\g<1> (7) ',topic,count=1,flags=re.S).replace('name="validation" value="','name="validation" value="NEW')
    S['answer']=voted; S['posts'].clear(); up="document.querySelector('#post_83 .forum-post-upvote-button').click()"
    await p.js(up); await asyncio.sleep(1.2)
    t('one request, to the address of the form',[x[0] for x in S['posts']],[TOPIC+'post/83/']); t('what it sends',S['posts'][0][1].startswith('action=upvote_forum_post&validation='))
    t('page stayed',await p.js('window.__same'),1); t('did not move',await p.js('scrollY'),y); t('new number',[before,await p.js(num)],['(0)','(7)'])
    t('new code everywhere',await p.js("[...document.querySelectorAll('.main input[name=validation]')].every(i=>i.value.startsWith('NEW'))")); await p.js(up); await asyncio.sleep(1); t('works again',len(S['posts']),2)
    # subscribing
    sub="document.querySelector('.forum-topic-subscribe-form')"; t('there is a subscribe form',await p.js('!!'+sub))
    S['answer']=lambda path,sent: topic.replace('value="subscribe_to_topic"','value="unsubscribe_from_topic"'); S['posts'].clear()
    await p.js(sub+".querySelector('[type=submit]').click()"); await asyncio.sleep(1.2); t('subscribed',(len(S['posts']),await p.js(sub+".querySelector('[name=action]').value"),await p.js('window.__same')),(1,'unsubscribe_from_topic',1))
    # refused, and no connection: nothing is sent twice
    S['answer']=lambda path,sent: topic.replace('<div class="main">','<div class="main"><div class="main-error"> You can not vote on your own post </div>',1); S['posts'].clear(); await p.js(up); await asyncio.sleep(1.2)
    t('says why not',await p.js("document.querySelector('#post_83 .bazaar-shell-said')?.textContent"),'You can not vote on your own post'); t('still the same page',await p.js('window.__same'),1)
    S['answer']=lambda path,sent: None; S['posts'].clear(); await p.js(up); await asyncio.sleep(1.5); t('no connection',(await p.js("document.querySelector('#post_83 .bazaar-shell-said')?.textContent") or '')[:24],'Could not reach the site'); print('requests without an answer',len(S['posts']))
    S['answer']=lambda path,sent: '<html><body><div class="main">Log in</div></body></html>'; S['posts'].clear(); await p.js(up); await asyncio.sleep(1.5); t('something else: loads the page',(len(S['posts']),await p.js('window.__same||null')),(1,None))
    # other forms go their normal way
    t('a reply is left alone',await p.js("(()=>{const f=[...document.querySelectorAll('.main form[method=post]')].filter(f=>!/vote|subscribe/.test(f.querySelector('[name=action]')?.value||''));return f.every(f=>{const e=new Event('submit',{cancelable:true,bubbles:true});f.addEventListener('submit',x=>x.stopPropagation());f.dispatchEvent(e);return !e.defaultPrevented})})()"))
    # post numbers
    a="document.querySelector('#post_83 .forum-post-id a')"; t('link',await p.js(f"[{a}.href,{a}.textContent]"),['https://xmrbazaar.com/forum/topic/29/post/83/#post_83','#83']); t('every post has one',await p.js("document.querySelectorAll('.forum-post[id^=post_]').length===document.querySelectorAll('.forum-post-id a').length"))
    await p.cmd('Page.bringToFront'); await p.js("window.__same=2;document.getElementById('post_83').scrollIntoView();0"); x=await p.js(f"(()=>{{const r={a}.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
    m=lambda kind: p.cmd('Input.dispatchMouseEvent',type=kind,x=x[0],y=x[1],button='left',clickCount=1)
    if x[1]<60: await p.js('scrollBy(0,-120);0'); x[1]+=120
    try: await b.cmd('Browser.grantPermissions',origin='https://xmrbazaar.com',permissions=['clipboardReadWrite','clipboardSanitizedWrite'])
    except Exception as e: print('no permission call',e)
    await m('mousePressed'); await asyncio.sleep(.9); await m('mouseReleased'); await asyncio.sleep(.6); t('holding does not open it',await p.js('[window.__same,location.pathname]'),[2,TOPIC]); print('clipboard',await p.js("navigator.clipboard.readText().catch(e=>'can not read: '+e.message)")); await p.shot('votes.png')
    await m('mousePressed'); await m('mouseReleased'); await asyncio.sleep(1.2); t('clicking opens it',await p.js('location.pathname+location.hash'),'/forum/topic/29/post/83/#post_83')
    # off: like the website
    await w.js('Shell.save({quiet_votes:false,post_links:false})'); await asyncio.sleep(.4); await p.go('https://xmrbazaar.com'+TOPIC,1.3); await p.js('window.__same=3'); S['answer']=voted; S['posts'].clear(); await p.js(up); await asyncio.sleep(1.4)
    t('off: the page loads again',(len(S['posts']),await p.js('window.__same||null')),(1,None)); t('off: no links',await p.js("document.querySelectorAll('.forum-post-id a').length"),0)
    print(ok,'ok',bad,'bad','errs',[e for e in b.errs if 'ServiceWorker' not in e][:5]); await b.stop()
browser.run(main)
