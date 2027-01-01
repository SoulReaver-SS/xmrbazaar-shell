"""The tests on the real xmrbazaar.com, one after another on one phone: python real.py run "live people, live tabs"
and, when every phone is through, one page with what each of them saw: python real.py overview FOLDER

They read as a guest, like someone who looks around: nobody logs in, writes or orders anything. To go easy on the site
  - only one test runs at a time, with a pause of varying length between the tests and between the pages,
  - what a page loaded once (pictures, scripts, styles) stays on the phone for the tests after it,
  - every page that gets opened counts, with all it loads, and MOST says when it is enough,
  - the first page that is refused (403, 429), fails (500 and up), takes too long or asks for proof that a person is there
    ends the run on all phones. Nothing here tries again or finds a way around that.
The exit code is 3 when the site stopped it. What the app did wrong stands in the overview, which is red for it.
"""
import base64,glob,html,json,os,random,re,subprocess,sys,time
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
MOST={'pages':int(os.environ.get('MOST_PAGES','260')),'requests':int(os.environ.get('MOST_REQUESTS','5000'))}
def sh(c): return subprocess.run(['adb','shell',c],capture_output=True,timeout=90).stdout.decode('utf8','replace')
def like_new(): # as after an install, except for what the phone kept of the site's pictures and scripts
    D='/data/data/app.bazaarshell'; sh('am force-stop app.bazaarshell; settings put system font_scale 1.0; cmd uimode night yes; cmd statusbar collapse; input keyevent 3')
    for k in ('window_animation_scale','transition_animation_scale','animator_duration_scale'): sh(f'settings put global {k} 1')
    sh(f'rm -rf {D}/shared_prefs {D}/databases {D}/files {D}/app_webview {D}/no_backup'); time.sleep(1)
def pictures(name,out): # small copies, for the overview
    from PIL import Image
    made=[]
    for f in sorted(glob.glob('shots/*.png')):
        try: p=Image.open(f).convert('RGB')
        except Exception: continue
        p.thumbnail((420,1000)); to=f"{out}/{re.sub(r'[^0-9A-Za-z]+','_',name)}_{os.path.basename(f)[:-4]}.webp"; p.save(to,'WEBP',quality=60); made.append(os.path.basename(to))
    return made
def run(tests):
    import judge
    api=os.environ.get('API','?'); out='seen'; os.makedirs(out,exist_ok=True); visits=os.path.abspath(os.path.join(out,'visits.json')); got=[]; stopped=''
    for n,name in enumerate(tests):
        if n: wait=random.uniform(20,60); print(f'a pause of {wait:.0f} seconds',flush=True); like_new(); time.sleep(wait)
        file,part=name.split(); subprocess.run('rm -rf shots',shell=True)
        try: code=subprocess.run([sys.executable,os.path.join(H,file+'.py'),part],env={**os.environ,'VISITS':visits,**{'MOST_'+k.upper():str(v) for k,v in MOST.items()}},timeout=3600).returncode
        except subprocess.TimeoutExpired: code=-1
        text=open('shots/log.txt',encoding='utf8').read() if os.path.exists('shots/log.txt') else ''
        good,bad=judge.judge(name,text); site=re.search(r'^THE SITE .*',text,re.M) or re.search(r'.*HTTP Error (?:403|429|5\d\d).*',text)
        if site: stopped=site[0][:300]; bad=[]
        seen={k:v for k,v in (json.load(open(visits)) if os.path.exists(visits) else {}).items() if k!='list'}
        got.append({'test':name,'api':api,'good':len(good),'bad':bad,'site':stopped,'pictures':pictures(name,out),'so far':seen})
        open(f"{out}/{file}_{part}_{api}.txt",'w',encoding='utf8').write(text); json.dump(got,open(f'{out}/result_{api}.json','w'))
        print(f'{name}: {len(good)} right, {len(bad)} wrong. So far {seen}',flush=True)
        for b in bad: print('  FAIL',b,flush=True)
        if stopped: print('Stopped, because of the site and not because of the app:',stopped); sys.exit(3)
def overview(folder):
    got=[]; files=sorted(glob.glob(folder+'/**/result_*.json',recursive=True))
    for f in files: got+=[{**r,'in':os.path.relpath(os.path.dirname(f),folder)} for r in json.load(open(f))]
    bad=[r for r in got if r['bad']]; site=[r for r in got if r['site']]
    last={r['api']:r['so far'] for r in got}; total=', '.join(f"{sum(v.get(k,0) for v in last.values())} {k}" for k in ('pages','requests'))
    head=('❌ The app did something else than expected' if bad else '✅ Nothing wrong in what ran' if got else '❌ Nothing ran')+(f". ⚠️ The site ended the run early: {site[0]['site']}" if site else '')
    lines=[head,'',f'{len(got)} tests, {total} loaded from xmrbazaar.com in all.','','| Test | Android | Right | Wrong |','| --- | --- | --- | --- |']
    lines+=[f"| {r['test']} | {r['api']} | {r['good']} | {'the site stopped it' if r['site'] else '<br>'.join(x[:200].replace('|','/') for x in r['bad']) or '0'} |" for r in got]
    print('\n'.join(lines))
    if os.environ.get('GITHUB_STEP_SUMMARY'): open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf8').write('\n'.join(lines)+'\n\nThe pictures are in the artifact "overview": open its overview.html.\n')
    E=html.escape; p=['<!doctype html><meta charset="utf-8"><title>What the phones saw</title><style>body{font:15px system-ui;margin:24px;background:#16181c;color:#ddd}img{width:200px;margin:4px;vertical-align:top;border:1px solid #444}figure{display:inline-block;margin:4px;font-size:12px;width:208px}.bad{color:#ff8a80}</style>',f'<h1>{E(head)}</h1><p>{total} loaded from the site in all.</p>']
    for r in got:
        p.append(f"<h2>{E(r['test'])}, Android {E(r['api'])}</h2><p>{r['good']} right</p>"+''.join(f'<p class="bad">{E(b)}</p>' for b in r['bad'])+(f"<p class=bad>{E(r['site'])}</p>" if r['site'] else ''))
        p+=[f'<figure><img loading="lazy" src="{E(r["in"])}/{E(x)}"><figcaption>{E(x.rsplit(".",1)[0])}</figcaption></figure>' for x in r['pictures']]
    open(os.path.join(folder,'overview.html'),'w',encoding='utf8').write('\n'.join(p)); sys.exit(1 if bad or site or not got else 0)
if __name__=='__main__':
    if sys.argv[1]=='run': run([t.strip() for t in sys.argv[2].split(',') if t.strip()])
    else: overview(sys.argv[2])
