"""Snow and the other scenes behind a chat, with the keyboard open and while scrolling, and the red dot once
you have read everything. Parts: chat, read."""
from phone import *

SEEN="(()=>{const v=s=>[...document.querySelectorAll(s)].filter(e=>getComputedStyle(e).opacity!=='0'&&getComputedStyle(e).display!=='none').length,b=document.querySelector('.msg-chatbox');return {path:location.pathname,pieces:v('.bz'),corner:v('.bz-corner'),canvases:document.querySelectorAll('canvas.bz').length,typing:document.documentElement.classList.contains('bz-typing'),behind:[...document.querySelectorAll('body>.bz:not(.bz-corner)')].every(e=>+getComputedStyle(e).zIndex<0),box:b&&getComputedStyle(b).backgroundColor,bubble:b&&getComputedStyle(b.querySelector('.msg-message-body')).backgroundColor,field:b&&getComputedStyle(document.querySelector('.msg-enter-message')).backgroundColor,high:innerHeight}})()"
if part('chat'):
    sh('settings put secure show_ime_with_hard_keyboard 1')
    @step('scenes on the messages page')
    def _():
        for th in ('christmas','christmas-snow','matrix','anonymous','halloween','onion','robot','silkroad'):
            put(S('theme',th)); view('/messenger/look/',9); say(th,page(SEEN)); shot('chat_'+th)
    @step('snow moves behind the chat')
    def _():
        put(S('theme','christmas')); view('/messenger/look/',8)
        say(page("(async()=>{const c=[...document.querySelectorAll('canvas.bz')].find(c=>c.style.position!=='absolute');const g=()=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0,n=0;for(let i=3;i<d.length;i+=20)if(d[i]>60){n++;h=(h*31+i)%1000003}return [n,h]};const a=g();await new Promise(r=>setTimeout(r,900));const b=g();return {flakes:a[0],moving:a[1]!==b[1]}})()"))
        time.sleep(20); shot('later'); say(page(SEEN))
    @step('typing and scrolling')
    def _():
        press("document.querySelector('.msg-enter-message')",4); say('keyboard open',page(SEEN),sh('dumpsys input_method | grep -m1 mInputShown').strip()); shot('typing'); sh("input text 'hello%sthere'"); time.sleep(1.5); say('typed',page("document.querySelector('.msg-enter-message').value")); shot('typed')
        sh('input keyevent 4'); time.sleep(2); page("document.activeElement.blur()"); time.sleep(1); say('closed again',page(SEEN)); a=page("document.querySelector('.msg-chatbox').scrollTop=0;0"); p=at("document.querySelector('.msg-chatbox')"); sh(f'input swipe {p[0]} {p[1]+250} {p[0]} {p[1]-250} 300'); time.sleep(.5); say('scrolled',page("document.querySelector('.msg-chatbox').scrollTop"),page(SEEN)['corner'],'corner pieces while scrolling')
    @step('the list of chats')
    def _():
        for th in ('matrix','christmas','christmas-snow'):
            put(S('theme',th)); view('/messenger/list/',9); say(th,page("getComputedStyle(document.querySelector('.msg-convo')).backgroundColor+' '+getComputedStyle(document.querySelector('.msg-convo-username')).color")); shot('list_'+th)
    @step('orders stay clear')
    def _(): view('/order/look/',8); say(page(SEEN)); shot('order')
DOT="(()=>{const i=document.querySelector('.header-nav-link-messages img');return [location.pathname,i?i.className:null]})()"
if part('read'):
    @step('read everything, then go back')
    def _():
        begin(); world(unread={'aliceguid':1},last={'aliceguid':1004}); check(); view('/',6); say('before',page(DOT)); page("document.querySelector('.header-nav-link-messages a').click()"); time.sleep(8)
        say('in the messenger',page("[location.pathname,window.started,[...document.querySelectorAll('.msg-convo')].map(e=>e.className)]")); page('window.__stay=1')
        world(unread={}); page("document.querySelectorAll('.msg-convo-unread').forEach(e=>e.classList.remove('msg-convo-unread'))"); time.sleep(2); say('dot in the messenger',page(DOT)); say('alerts left',alerts()); asked()
        sh('input keyevent 4'); time.sleep(2.5); say('after going back',page(DOT),'loaded again:',[l for l in asked() if l.startswith('GET')]); shot('back')
    @step('switched off')
    def _():
        put(S('theme','amber')+EVERY+B('read_now','false')); world(unread={'aliceguid':1}); view('/',8); say('before',page(DOT)); page("document.querySelector('.header-nav-link-messages a').click()"); time.sleep(8)
        world(unread={}); page("document.querySelectorAll('.msg-convo-unread').forEach(e=>e.classList.remove('msg-convo-unread'))"); time.sleep(2); say('stays, like on the site',page(DOT))
done()
