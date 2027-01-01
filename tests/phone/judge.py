"""Says whether a phone test went right: python judge.py alerts taps [shots/log.txt]

The tests write down what they see. What has to be in there, and what must not, stands in expected.txt for each of their steps, so a
run on GitHub can be green or red. Every step has to be there, and nothing may be missing on the screen, unless expected.txt says so.
New tests can judge by themselves instead, with ok() from phone.py. The exit code is 1 when something is wrong.
"""
import os,re,sys
H=os.path.dirname(os.path.abspath(__file__))
WRONG=r'^(NOT FOUND|NOT ON PAGE|ERROR(?! +\|)|CRASH|NO SETTINGS PAGE|FAIL)|NOT THERE|^(\[?.?)NEVER '
def wanted(name):
    steps,here,now=[],False,None
    for line in open(os.path.join(H,'expected.txt'),encoding='utf8'):
        line=line.rstrip('\n')
        if re.fullmatch(r'\[.+\]',line): here=name in [n.strip() for n in line[1:-1].split(',')]; continue
        if not here or not line or line.startswith('#'): continue
        if line.startswith('== '): now=(line[3:],[]); steps.append(now)
        elif line[:2] in ('+ ','- ','~ '): now[1].append((line[0],line[2:]))
        else: raise SystemExit('expected.txt: '+line)
    return steps
def seen(text):
    steps,now={},[]
    steps['']=now
    for line in text.split('\n'):
        line=re.sub(r'^\d{4}-\d\d-\d\dT[\d:.]+Z ','',line) # a log copied from GitHub has the time in front
        if line.startswith('PICTURE '): continue
        if line.startswith('== '): now=steps.setdefault(line[3:].strip(),[]); continue
        now.append(line)
    return steps
def judge(name,text):
    want,got=wanted(name),seen(text); good,bad=[],[]
    def say(right,what): (good if right else bad).append(what)
    if not want and not re.search(r'^ok  ',text,re.M): raise SystemExit(f'expected.txt says nothing about "{name}", and it did not judge itself either')
    for step,rules in want:
        lines=got.get(step)
        if lines is None: say(False,f'{step}: this step never ran'); continue
        for kind,what in rules:
            if kind=='~': continue
            there=[l for l in lines if re.search(what,l)]
            if kind=='+': say(bool(there),f'{step}: not seen: {what}')
            else: say(not there,f'{step}: should not be there: {(there or [""])[0][:200]}')
    allowed={s:[w for k,w in r if k=='~'] for s,r in want}
    for step,lines in got.items():
        for l in lines:
            if re.search(WRONG,l) and not any(re.search(w,l) for w in allowed.get(step,[])): say(False,f'{step}: {l.strip()[:300]}')
            elif l.startswith('ok  '): good.append(l)
    say(bool(re.search(r'^(\S+ )?done\r?$',text,re.M)),'it did not get to its end')
    return good,bad
if __name__=='__main__':
    name=' '.join(sys.argv[1:3]); log=sys.argv[3] if len(sys.argv)>3 else 'shots/log.txt'
    good,bad=judge(name,open(log,encoding='utf8').read() if os.path.exists(log) else '')
    line=f'{name}: {len(good)} checks right, {len(bad)} wrong'; print(line)
    for b in bad: print('  FAIL',b)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf8') as f: f.write(f"{'❌' if bad else '✅'} {line}{' on Android '+os.environ['API'] if os.environ.get('API') else ''}\n"+''.join(f'- `{b[:300]}`\n' for b in bad)+'\n')
    sys.exit(1 if bad else 0)
