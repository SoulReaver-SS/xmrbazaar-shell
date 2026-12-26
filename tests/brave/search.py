"""The rules of the forum search, with the same examples as ForumQueryTest.kt, so that the app and the extension find the same."""
import asyncio,json,os,browser,site_copy
H=os.path.dirname(os.path.abspath(__file__)); ok=bad=0
def t(name,got,want):
    global ok,bad
    if got==want: ok+=1
    else: bad+=1; print('FAIL',name,'| got',str(got)[:300],'| want',str(want)[:300])
# What forum.js does with the copy in the browser.
RUN="""(all, typed) => { const S = Shell.search, posts = all.map((p) => ({ ...p, tokens: S.tokens(p.text) })), known = new Map();
  posts.forEach((p) => new Set(p.tokens.map((w) => w.plain)).forEach((w) => known.set(w, (known.get(w) || 0) + 1)));
  let q = S.parse(typed); if (q.isEmpty) return { found: [], meant: [] };
  const having = (word) => posts.filter((p) => p.tokens.some((w) => w.plain.startsWith(word))).length, swapped = {};
  q.words.forEach((w) => { const other = !having(w) && S.meant(w, known); if (other) swapped[w] = other; });
  q = S.parse(typed, swapped);
  const rare = [...q.words.map(having), ...q.phrases.map((phrase) => posts.filter((p) => S.spots({ ...q, words: [], phrases: [phrase] }, p.tokens).length).length)].map((n) => S.rarity(posts.length, n));
  const average = posts.reduce((n, p) => n + p.text.length, 0) / posts.length;
  const found = posts.map((p, i) => { const spots = S.find(q, p.author, p.tokens); return spots && [i, S.score(q, spots, p.text.length, average, S.spots(q, S.tokens(p.title)), rare, 0)]; }).filter(Boolean);
  return { found: found.sort((a, b) => b[1] - a[1]).map((f) => f[0]), meant: Object.entries(swapped).flat() }; }"""
async def main():
    E=json.load(open(os.path.join(H,'..','search.json'),encoding='utf8'))
    b=browser.B(); await b.start(size=(1200,900)); w=await b.worker(); await asyncio.sleep(.4)
    p=await b.tab(await w.js("chrome.runtime.getURL('forum.html')"),1.5)
    for e in E['searches']:
        r=await p.js(f"({RUN})({json.dumps(E['posts'])},{json.dumps(e['typed'])})"); name=e['typed']+': '+e['why']
        t(name,r['found'],e['found']); t(name,r['meant'],e.get('meant',[]))
    for e in E['parts']:
        got=await p.js("((text,typed)=>{const S=Shell.search,q=S.parse(typed);return text.slice(...S.around(text,S.spots(q,S.tokens(text))))})(%s,%s)"%(json.dumps(e['text']),json.dumps(e['typed'])))
        t('part '+e['typed'],got.startswith(e['from']),True)
    print(ok,'ok',bad,'bad','errs',b.errs[:4]); await b.stop()
browser.run(main)
