"""Alerts that say who wrote and what, from the pretend site with the real messenger scripts."""
import asyncio,json,time,browser,pretend
browser.srv=pretend; S=pretend.S; ok=bad=0
def t(name,got,want=True):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'\n   got ',str(got)[:700],'\n   want',str(want)[:500])
async def main():
    b=browser.B(); await b.start(size=(1200,800)); w=await b.worker(); await asyncio.sleep(.8)
    await w.js('globalThis.shown=[];{const o=chrome.notifications.create.bind(chrome.notifications);chrome.notifications.create=(id,a)=>{shown.push([id,a.title,a.message]);return o(id,a)}};0')
    async def chk(): await w.js('shown.length=0'); line=await w.js('check()'); return str(line).split(': ',1)[-1],await w.js('shown')
    async def put(v): return await w.js('Shell.save(%s)'%json.dumps(v))
    async def badge(): await asyncio.sleep(.25); return await w.js("Promise.all([chrome.action.getBadgeText({}),chrome.action.getTitle({})])")
    p=await b.tab('https://xmrbazaar.com/login-now/',.4); await p.go('https://xmrbazaar.com/messenger/',1)
    for _ in range(60):
        if S['ready'] and await p.js('window.started===true'): break
        await asyncio.sleep(.25)
    await p.go('about:blank',.2); S['log'].clear()
    l,s=await chk(); t('first check',(l,s),('nothing new',[])); t('no count',await badge(),['','XmrBazaar Shell++'])
    S['unread']={'aliceguid':2,'bobguid':1}; S['last']={'aliceguid':2000,'bobguid':1900}
    l,s=await chk(); t('messages',(l,s),('new message',[['chat:Bob','Message from Bob','Tracking is ABC123, thanks!'],['chat:Alice','2 messages from Alice','• Hi, is the laptop still available?\n• I can pay today.\nDo you ship to Canada?']]))
    t('count',await badge(),['3','XmrBazaar Shell++: 3 unread messages']); t('nothing marked as read',(S['unread'],any('mark_as_read' in x for x in S['log'])),({'aliceguid':2,'bobguid':1},False))
    l,s=await chk(); t('quiet after that',(l,s),('nothing new',[]))
    S['unread']['carolguid']=1; S['last']['carolguid']=2100; await put({'state_look':0}); l,s=await chk(); t('someone else wrote',(l,s),('new message',[['chat:Carol','Message from Carol','Second person here <b>&amp;</b> "quotes"']]))
    t('link',await w.js("state('alerts').then(a=>a['chat:Carol'].link)"),'https://xmrbazaar.com/messenger/Carol/')
    # orders and the rest
    S['items']=['new','paid']; l,s=await chk(); print('ORDER',json.dumps(s,ensure_ascii=False)[:900]); t('order title',[x[1] for x in s],['New order from Alice','Order #EfGh: Payment confirmed']); t('order opened does not count as read',await w.js("state('order_marks')"),False)
    t('order text',s[0][2].split('\n')[:3],['Gift card -> Monero swap, $50.00 (0.14 XMR)','Status: Paid. Waiting for you to accept the order','Location: United States']); t('order note',('Order note: Please ship to 12 Example Street,\nTestville. Ring twice.' in s[0][2],'encrypted, open the order' in s[1][2]),(True,True))
    t('count with orders',await badge(),['6','XmrBazaar Shell++: 4 unread messages, 2 unread notifications'])
    S['items']=['new','paid','review','forum']; l,s=await chk(); t('review and forum',[x[1:] for x in s],[['Bob reviewed you: 5 stars','Fast and friendly, thank you!\nBob reviewed order #IjKl for Gift card -> Monero swap'],['Carol posted on the forum','I finished the third challenge today, who else did?\n\nIn: Monero challenges']])
    t('forum and review read as a stranger',[x for x in S['log'] if 'post/2832' in x or 'user/Kevin' in x],['GET /user/Kevin/ guest','GET /forum/topic/347/post/2832/ guest'])
    # never an order's page, whatever it found out before
    await put({'simple_orders':True,'state_seen':[]}); S['log'].clear(); l,s=await chk(); t('simple order alerts open no order',[x for x in S['log'] if ' /order/' in x],[]); t('but still say what it is',s[0][1],'New order from Alice'); t('and keep what was found out',await w.js("state('order_marks')"),False); await put({'simple_orders':None})
    # less detail
    await put({'full_alerts':False,'message_detail':1,'state_seen':[],'state_forum_told':[],'state_told_chats':{},'state_unread':False}); l,s=await chk(); t('one sentence and names',[x[1:] for x in s],[['New order','New order #AbCd for Gift card -> Monero swap'],['Order #EfGh: Payment confirmed','Alice marked your order #EfGh for Laptop, as is as Payment confirmed'],['Bob reviewed you','Bob reviewed order #IjKl for Gift card -> Monero swap'],['Carol posted on the forum','New post by Carol in subscribed topic Monero challenges'],['Message from Bob','Click to read it.'],['2 messages from Alice','Click to read them.'],['Message from Carol','Click to read it.']])
    await put({'message_detail':0,'state_unread':False}); S['log'].clear(); l,s=await chk(); t('only that',[x[:3] for x in s],[['messages','New message','You have unread messages.']]); t('messenger not opened',[x for x in S['log'] if 'messenger' in x or 'ws' in x],[])
    # hidden people, and a site that marks as read what gets fetched
    await put({'message_detail':2,'full_alerts':True,'hidden':'Bob','state_unread':False,'state_told_chats':{},'state_text_marks':None}); S['fetchmarks']=True; l,s=await chk(); t('hidden person, texts mark as read',[x[1:] for x in s],[['2 messages from Alice','Click to read them.'],['Message from Carol','Second person here <b>&amp;</b> "quotes"']]); t('learned',await w.js("state('text_marks')"),True)
    t('hidden not counted',(await badge())[0],'7'); S['fetchmarks']=False
    # an open page of the site brings the count up to date
    S['unread']={}; S['items']=['new']; await p.go('https://xmrbazaar.com/about/',1); t('page updates the count',await badge(),['1','XmrBazaar Shell++: 1 unread notification']); t('chat alerts gone',await w.js("chrome.notifications.getAll().then(a=>Object.keys(a).filter(k=>/^chat|^messages/.test(k)))"),[])
    await put({'show_count':False}); t('count off',(await badge())[0],''); await put({'show_count':True}); t('count on',(await badge())[0],'1')
    # the messenger is not set up here
    S['guid']='meguid2'; S['key']=False; S['unread']={'aliceguid':1}; S['last']={'aliceguid':9000}; await put({'hidden':'','state_text_marks':False}); l,s=await chk(); t('not set up',[x[1:] for x in s],[['New message','You have unread messages. Open the messenger in this browser once and enter your recovery code, then alerts can say who wrote and what.']])
    if not browser.FF: t('reader closed',await w.js('reader()'),False)
    print(ok,'ok',bad,'bad'); print([e for e in b.errs if 'chrome-extension' in e][:3],[l for l in b.logs if 'chrome-extension' in l or 'Shell' in l][:4]); await b.stop()
browser.run(main)
