"""Every test of the extension that can say by itself whether all is well, on pages with made up people. This is what runs in each build.

  python all.py            all of them
  python all.py 1/3        the first of three shares, for three machines
  python all.py messenger  the ones that run the site's own messenger scripts against a made up server
  python all.py chat words  only what has these words in its name, with a comma any of them: page.py,push

AT_ONCE says how many go at the same time, 3 if it is left out. Nothing here asks the real site for anything. It ends with how many checks there
were and which ones failed, and with exit code 1 if any did. Everything they printed is in out/log.
"""
import asyncio,os,re,sys,time
H=os.path.dirname(os.path.abspath(__file__)); LOG=os.path.join(H,'out','log')
# a file, what stands behind it, and for some an environment. The ones that take longest come first.
TESTS='''
switches.py
reconnect.py
themes.py scenes 1/2
themes.py scenes 2/2
themes.py schemes 1/2
themes.py schemes 2/2
themes.py paper 1/6
themes.py paper 2/6
themes.py paper 3/6
themes.py paper 4/6
themes.py paper 5/6
themes.py paper 6/6
themes.py options 1/3
themes.py options 2/3
themes.py options 3/3
additions.py fonts
settings.py text
settings.py pictures
settings.py looks
settings.py save
settings.py app
page.py HALF=1
page.py HALF=2
dev.py ONLY=account
dev.py ONLY=page
dev.py ONLY=themes
additions.py small
additions.py trollbox
additions.py words
additions.py bell
additions.py unplug
additions.py log
additions.py sellers
additions.py deals
additions.py tells
additions.py rest
additions.py loading
additions.py jsfree
additions.py colors
chat.py words
chat.py repeats
chat.py saved
chat.py alerts
chat.py people
chat.py links
chat.py box
alerts.py
drafts.py
first.py
hiding.py places
hiding.py reach
hiding.py dialog
hiding.py settings
notes.py
votes.py
trollbox.py
picture.py
search.py
push.py
native_log.py
version.py
parts.py ONLY=home
parts.py ONLY=write
everyday.py forum
everyday.py write
everyday.py report
everyday.py chat
everyday.py follow
everyday.py look
everyday.py map
everyday.py old
'''.split('\n')[1:-1]
# These need the messenger scripts of the site itself, which standin.py fetches once and keeps: python ../standin.py fetch
MESSENGER='''
details.py
messenger.py
read.py
who.py ONLY=people
who.py ONLY=number
'''.split('\n')[1:-1]
ALONE=['chat.py saved'] # says how fast something is, so it waits until the others are done
def picked(args):
    if 'messenger' in args: return MESSENGER
    share=next((a for a in args if re.fullmatch(r'\d+/\d+',a)),None); words=[a for a in args if a!=share]; some=[t for t in TESTS if all(any(x in t for x in w.split(',')) for w in words)]
    if share: n,of=map(int,share.split('/')); some=some[n-1::of]
    return some
async def one(test,port):
    parts=test.split(); env={**os.environ,'PAGES':'made_up','PORT':str(port),'LIMIT':os.environ.get('LIMIT','240'),'PYTHONIOENCODING':'utf8',**dict(p.split('=') for p in parts if '=' in p)}
    t=time.time(); p=await asyncio.create_subprocess_exec(sys.executable,*[x for x in parts if '=' not in x],cwd=H,env=env,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.STDOUT)
    out=(await p.communicate())[0].decode('utf8','replace'); open(os.path.join(LOG,re.sub(r'\W+','_',test)+'.txt'),'w',encoding='utf8').write(out)
    good=len(re.findall(r'^ *ok\b',out,re.M))+sum(int(n) for n in re.findall(r'^(\d+) ok\b',out,re.M)) # some name each check, some only count them
    bad=[l.strip() for l in out.split('\n') if l.lstrip().startswith('FAIL')]
    if p.returncode and not bad: bad=['did not finish: '+' | '.join(l.strip() for l in out.strip().split('\n')[-3:])[-500:]]
    if not p.returncode and not good: bad=['said nothing about any check']
    print(f"{'ok  ' if not bad else 'FAIL'} {test:28} {good:4} checks, {time.time()-t:4.0f} s",flush=True)
    for l in bad: print('     ',l[:400],flush=True)
    return test,good,bad
async def main():
    os.makedirs(LOG,exist_ok=True); tests=picked(sys.argv[1:]); free=asyncio.Queue(); first=int(os.environ.get('PORT','8443'))
    for n in range(int(os.environ.get('AT_ONCE','3'))): free.put_nowait(first+n)
    async def turn(t):
        port=await free.get()
        try: return await one(t,port)
        finally: free.put_nowait(port)
    done=await asyncio.gather(*[turn(t) for t in tests if t not in ALONE])
    for t in tests:
        if t in ALONE: done.append(await turn(t))
    checks=sum(g for _,g,_ in done); failed=[(t,b) for t,_,b in done if b]
    line=f'{checks} checks in {len(done)} tests of the extension, '+(f'{len(failed)} of them failed' if failed else 'all fine'); print('\n'+line)
    if os.environ.get('GITHUB_STEP_SUMMARY'): # the page of the run says it without opening a log
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf8') as f: f.write(f"{'❌' if failed else '✅'} {line}\n\n"+''.join(f'- **{t}**\n'+''.join(f'  - `{l[:300]}`\n' for l in b) for t,b in failed)+'\n')
    sys.exit(1 if failed else 0)
if __name__=='__main__': asyncio.run(main())
