"""The trollbox connects again by itself after the site or the network dropped it, and not more often than it should. On a made up
page with the names of the site's own functions. messenger.py does the same for chats, with the site's own scripts."""
import asyncio,json,browser,site_copy,made_up as M
S=site_copy.S; SITE='https://xmrbazaar.com'
def ok(name,good,more=''): print(('ok   ' if good else 'FAIL ')+name,'' if good else str(more)[:500],flush=True)
BOX='''<script>var trollbox_globals={backscroll:0,user_guid:'guest',session_token:'guest',ws:null},calls=[];
function ask(c){trollbox_globals.ws.send(JSON.stringify({id:Math.floor(Math.random()*9e5)+1e5,recipient:'server',content:c,user_guid:'guest',session_token:'guest',date:1}))}
function trollbox_websocket_connect(){calls.push('connect');return new Promise(function(y){var w=trollbox_globals.ws=new WebSocket('wss://xmrbazaar.com/ws/tb/');w.onopen=function(){y(true)};w.onerror=function(){y(false)}})}
function trollbox_clear_errors(){calls.push('clear')}function trollbox_inactivity_timer_update(){calls.push('timer')}function trollbox_action_send_ping(){ask('ping')}
function trollbox_action_fetch_messages(){trollbox_globals.backscroll=90;ask('fetch_messages 90 0');return Promise.resolve()}
window.addEventListener('load',function(){trollbox_websocket_connect().then(trollbox_action_fetch_messages).then(function(){trollbox_globals.backscroll=7})})</script>'''
async def main():
    b=browser.B(); await b.start(size=(1000,800)); w=await b.worker(); await asyncio.sleep(.8)
    S['ws']=[]; S['trollbox']=[]; S['pages']['/']=M.home(M.card('AAAA','Laptop','Ann'),troll=M.TROLL).replace('</body>',BOX+'</body>')
    p=await b.tab(SITE+'/',1.5); await p.cmd('Page.bringToFront'); live=lambda: [x for x in S['ws'] if x['open']]
    async def until(what,seconds=8):
        for _ in range(int(seconds*10)):
            if what(): return True
            await asyncio.sleep(.1)
        return False
    ok('the page connects, once',len(S['ws'])==1 and len(live())==1,len(S['ws']))
    live()[0]['drop'](); await until(lambda: not live()); await asyncio.sleep(.6); ok('dropped, and nobody touched the page: it stays like that',len(S['ws'])==1)
    for _ in range(3): await p.click(300,500); await asyncio.sleep(.15)
    ok('a tap brings it back, with the newest messages',await until(lambda: len(live())==1 and 'fetch_messages 90 0' in live()[0]['got']),[x['got'] for x in S['ws']])
    await asyncio.sleep(.5); r=await p.js('[calls,trollbox_globals.backscroll]'); ok('once for three taps, the error line and the idle timer are cleared, and your place in the box stays',r==[['connect','connect','clear','timer'],7],r)
    await asyncio.sleep(5); S['silent']=True; n=len(S['ws']); await p.js("dispatchEvent(new Event('online'));0"); ok('a connection that is gone without a word is noticed and replaced',await until(lambda: len(S['ws'])==n+1,12),len(S['ws'])); S['silent']=False
    await w.js("Shell.save({reconnect:false})"); await asyncio.sleep(1); await p.go(SITE+'/',1.5); n=len(S['ws']); live()[-1]['drop'](); await asyncio.sleep(.6); await p.click(300,500); await asyncio.sleep(1.5)
    ok('switched off: a tap does nothing',len(S['ws'])==n,(n,len(S['ws'])))
    await b.stop()
browser.run(main)
