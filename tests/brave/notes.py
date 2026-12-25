"""The labels on people: five kinds to pick from, and the icon beside a name in lists, listings, the forum, reviews and the trollbox."""
import asyncio,json,browser,site_copy
S=site_copy.S; ok=bad=0; NAMES="[...document.querySelectorAll('%s')].map(a=>(a.pathname.match(/^\\/user\\/(\\w+)\\/?$/)||[])[1]).filter(Boolean)"
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1; print('ok  ',name)
    else: bad+=1; print('FAIL',name,'| got ',str(got)[:300],'| want',str(want)[:200])
async def main():
    b=browser.B(); await b.start(size=(1500,950)); w=await b.worker(); await asyncio.sleep(.5); base=await w.js("chrome.runtime.getURL('')")
    put=lambda v: w.js('Shell.save(%s)'%json.dumps(v)); notes=lambda: w.js('Shell.load().then(s=>s.notes)')
    # the box you write in, as a page of its own
    p=await b.tab(base+'note.html#SomeBot',.8); t('five kinds',await p.js("[...document.querySelectorAll('#kinds label')].map(l=>l.textContent).join()"),'Just a note,Good,Careful,Avoid,AI account')
    await p.shot('n_box.png'); await p.js("document.querySelector('input[value=ai]').click();document.querySelector('.main').click()"); await asyncio.sleep(.5)
    n=(await notes()).get('somebot',{}); t('a label without any text',(n.get('kind'),n.get('text'),n.get('name')),('ai','AI account','SomeBot'))
    p=await b.tab(base+'note.html#SomeBot',.8); t('still picked when you come back',await p.js("document.querySelector('#kinds input:checked').value"),'ai')
    await p.js("document.querySelector('#text').value='Answers in seconds, always the same words';document.querySelector('.main').click()"); await asyncio.sleep(.5); n=(await notes())['somebot']; t('with your own words',(n['kind'],n['text']),('ai','Answers in seconds, always the same words'))
    t('named in the list',await w.js("['ai','careful','plain','new'].map(kind=>Shell.kindText({kind})).join('|')"),' (AI account)| (careful)||')
    # beside names, for each place that shows them
    for page,where in (('forum/topic/29/','.forum-post-username a'),('search/','.listings-product-user a'),('listing/TEST/','.view-listing-publisher-username a, .comment-username a'),('user/SoulReaver/','.review-username a')):
        p=await b.tab('https://xmrbazaar.com/'+page,1.2); who=list(dict.fromkeys(await p.js(NAMES%where) or []))[:5]
        if not who: print('nobody on',page or 'the homepage'); continue
        await put({'notes':json.dumps({x.lower():{'name':x,'text':'test','kind':k,'changed':1} for x,k in zip(who,('ai','good','careful','avoid','plain'))})}); await asyncio.sleep(.7)
        t('icons on '+(page or 'the homepage'),await p.js("[...document.querySelectorAll('%s')].filter(a=>%s.includes((a.pathname.split('/')[2]||''))).every(a=>a.nextElementSibling&&a.nextElementSibling.classList.contains('bazaar-shell-noted'))"%(where,json.dumps(who))))
    # the trollbox, for messages that were there and ones that come in, and nobody else gets one
    await put({'notes':json.dumps({'somebot':{'name':'SomeBot','text':'test','kind':'ai','changed':1}})}); p=await b.tab('https://xmrbazaar.com/',2.2)
    for n in (1,2):
        await p.js("trollbox_action_init();for(const [i,n] of ['SomeBot','alice'].entries())trollbox_display_message({id:%d+i,sender:'x'+n,username:n,content:'hello',date:1700000000})"%(900+10*n)); await asyncio.sleep(.4)
        t('trollbox, round %d'%n,await p.js("JSON.stringify([...document.querySelectorAll('.trollbox-message')].map(m=>m.querySelector('a').textContent+':'+m.querySelectorAll('.bazaar-shell-noted').length))"),json.dumps(['SomeBot:1','alice:0']*n,separators=(',',':')))
    # the icon in a dark, a light and a one color theme
    p=await b.tab('https://xmrbazaar.com/forum/topic/29/',1.2); who=list(dict.fromkeys(await p.js(NAMES%'.forum-post-username a')))
    await put({'notes':json.dumps({who[0].lower():{'name':who[0],'text':'test','kind':'ai','changed':1}})})
    for theme in ('dracula','solarized-light','amber'):
        await put({'theme':theme}); await asyncio.sleep(1.6); r=await p.js("(()=>{const a=document.querySelector('.bazaar-shell-noted');a.scrollIntoView({block:'center'});const r=a.getBoundingClientRect();return [r.x,r.y,r.width]})()"); print(theme,r); await p.shot('n_%s.png'%theme)
    print(ok,'ok',bad,'bad'); await b.stop()
browser.run(main)
