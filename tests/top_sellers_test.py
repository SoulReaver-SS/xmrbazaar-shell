"""The refresh of the Top Sellers, tools/top_sellers.py, on a made up site on this machine: python tests/top_sellers_test.py

It asks the real site for nothing. The pages have the blocks and the order of the real ones from January 1, 2027, and made up people.
Ends with "N ok 0 bad", and with an error if something is bad.
"""
import contextlib, http.server, io, json, os, re, sys, tempfile, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'tools'))
import top_sellers as T

TOP, MED, ON = 'badge_verified_seller.png', 'badge_verified_mediator.png', 'badge_online.png'
# Who has a listing on which page: name and badges. Ada is on two pages.
LISTED = [[('Ada', [ON, TOP]), ('Plain_Jo', [ON])], [('Bert', [TOP, MED]), ('NewOne', [TOP]), ('Med', [MED])], [('Ada', [TOP]), ('Flip', []), ('Odd.Name', [TOP])]]
# The profiles of those without a badge in a listing. Gone has none, and a reviewer with one. Broken and Left don't open.
PROFILES = {'Quiet': [ON, TOP], 'Gone': [ON], 'Flip': [TOP], 'Forum_Fan': [TOP], 'Forum_Nobody': []}
OLD = ['Quiet', 'Ada', 'Gone', 'Bert', 'Broken', 'Left', 'Flip']
CHECK = '<html><title>Just a moment...</title><body>Are you human?</body></html>'
asked, trouble, sleeps = [], {}, []
ok = bad = 0


def check(what, right, seen=''):
    global ok, bad
    ok, bad = ok + bool(right), bad + (not right)
    print('ok ' if right else 'BAD', what, '' if right else repr(seen)[:600])


def images(badges):
    return ''.join(f'<img class="user-badge" src="https://xmrbazaar.com/img/icons/{b}" alt="x" title="x">' for b in badges)


def search(number):
    cards = ''.join(f'''<div class="listings-product "><div class="listings-product-title"><a class="no-format inline" href="https://xmrbazaar.com/listing/L{number}{i}/">
      <span class="listing-title-text">Made up, by /user/Nobody/</span></a></div>
      <div class="listings-product-heart"><a href="https://xmrbazaar.com/listing/L{number}{i}/add-wishlist-Pxv8/"><img src="heart.png"></a></div>
      <div class="listings-product-user"><a class="no-format inline" href="https://xmrbazaar.com/user/{name}/"><div class="listings-product-username">
      <img class="listings-product-avatar img-avatar" src="a.jpeg"><span class="text-username"> {name} </span><span class="user-badges">{images(badges)}</span></div></a></div></div>'''
                    for i, (name, badges) in enumerate(LISTED[number - 1]))
    options = ''.join(f'<option {"selected " if n == number else ""}value="{n}">{n}</option>' for n in range(1, len(LISTED) + 1))
    return f'''<select name="sort_by_form"><option selected value="new">New</option></select><p class="listings-gallery-subtitle"> 8 listings available </p>
      <div class="listings-gallery-listings">{cards}</div><select name="per_page"><option selected value="100">100</option></select>
      <select class="input" name="page_num" id="page_num">{options}</select>'''


def profile(name):
    return f'''<div class="view-profile-sidebar centered"><div class="view-profile-avatar"><img class="img-avatar" src="a.jpeg"></div>
      <div class="view-profile-username"> {name} <span class="user-badges">{images(PROFILES[name])}</span></div><div class="view-profile-reviews">5.00</div></div>
      <div class="review"><div class="review-username"><a href="https://xmrbazaar.com/user/Ada/">Ada</a>{images([TOP])}</div></div>'''


class Site(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        asked.append((self.path, self.headers.get('Cookie')))
        number, name = re.search(r'page_num=(\d+)', self.path), re.search(r'^/user/(\w+)/$', self.path)
        what = trouble.get(number and int(number[1]) or name and name[1])
        code, text = 200, ''
        if what == 'slow':
            time.sleep(1.5)
        elif what:
            code, text = what if isinstance(what, tuple) else (200, what)
        elif number:
            text = search(int(number[1]))
        elif name[1] in PROFILES:
            text = profile(name[1])
        elif name[1] == 'Broken':
            code = 500
        else:
            text = '<title>Profile not found | XmrBazaar</title><div class="result-box">Sorry, this profile could not be found</div>'
        with contextlib.suppress(OSError):  # who gave up waiting is gone
            self.send_response(code)
            self.end_headers()
            self.wfile.write(text.encode())

    def log_message(self, *a):
        pass


def run(more=None, **wrong):
    """One run of the script. What it prints, its result, and the paths it asked for."""
    asked.clear(), sleeps.clear(), trouble.clear()
    trouble.update({int(k[1:]) if re.fullmatch(r'p\d', k) else k: v for k, v in wrong.items()})
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        result = T.main(more)
    return out.getvalue(), result, [p for p, _ in asked]


def read(name):
    path = os.path.join(T.OUT, name)
    return open(path, encoding='utf8').read() if os.path.exists(path) else None


def line(start):
    return re.search(r'\*\*' + re.escape(start) + r'.*?:\*\* (.*)', read('summary.md'))[1]


def clean():
    for name in os.listdir(T.OUT) if os.path.isdir(T.OUT) else ():
        os.remove(os.path.join(T.OUT, name))


real = T.current()
check('the list in names.js can be read', len(real) > 100 and 'AilliA' in real and all(T.NAME.fullmatch(n) for n in real), real)

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Site)
threading.Thread(target=server.serve_forever, daemon=True).start()
with tempfile.TemporaryDirectory() as folder:
    T.SITE, T.OUT, T.WAIT = f'http://127.0.0.1:{server.server_port}', os.path.join(folder, 'out'), 1
    T.time = type('Clock', (), {'time': staticmethod(time.time), 'sleep': staticmethod(sleeps.append)})
    T.CODE = os.path.join(folder, 'names.js')
    code = "  // Before.\n  var SELLERS = ('Quiet Ada Gone Bert ' +\n    'Broken Left Flip').split(' ');\n  var STAFF = ['AilliA'];\n"
    open(T.CODE, 'w').write(code)
    check('a list over several lines', T.current() == OLD, T.current())

    said, result, paths = run()
    new = read('sellers.txt')
    check('a full run ends well', result == 0 and read('state.json') is None, said)
    check('each page once, in order', [p[-1] for p in paths[:3]] == ['1', '2', '3'] and len(set(paths)) == len(paths), paths)
    check('only the profiles that are in question', sorted(paths[3:]) == [f'/user/{n}/' for n in ('Broken', 'Flip', 'Gone', 'Left', 'Quiet')], paths)
    check('as a guest', all(c is None for _, c in asked), asked)
    check('a pause before every page, not always the same', len(sleeps) == len(paths) and min(sleeps) >= 1.5 and len(set(sleeps)) > 1, sleeps)
    check('nothing in the code changed', open(T.CODE).read() == code)
    check('added', line('Added') == 'NewOne', read('summary.md'))
    check('dropped only without a badge on the profile, and a reviewer\'s badge is not theirs', line('Dropped') == 'Gone', read('summary.md'))
    check('not reachable', line('Not reachable') == 'Broken (error 500), Left (no such profile anymore)', read('summary.md'))
    check('mediators without the badge', line('Mediators') == 'Med', read('summary.md'))
    check('counted', line('Read') == '8 listings of the 8 the site counts, and 5 profiles', read('summary.md'))
    check('a name that names.js does not take is left out', line('Left out') == 'Odd.Name' and 'Odd' not in new, read('summary.md'))
    open(T.CODE, 'w').write(re.sub(r"  // Before\.\n[\s\S]*?\.split\(' '\);\n", lambda _: new, code))
    check('the new list fits into names.js, old ones first', T.current() == ['Quiet', 'Ada', 'Bert', 'Broken', 'Left', 'Flip', 'NewOne'] and 'STAFF' in open(T.CODE).read(), T.current())
    open(T.CODE, 'w').write(code)

    for what, wrong, tell in (('the site says no', (403, 'no'), 'error 403'), ('too many questions', (429, ''), 'error 429'), ('a check', CHECK, 'something else'),
                              ('a slow site', 'slow', 'did not come'), ('another page than asked', search(1), 'something else')):
        clean()
        said, result, paths = run(p2=wrong)
        check(f'{what}: it stops at once', result == 1 and tell in said and len(paths) == 2 and read('sellers.txt') is None, (said, paths))
        said, result, paths = run()
        check(f'{what}: and goes on from there', result == 0 and [p[-1] for p in paths[:3]] == ['1', '2', '3'] and read('sellers.txt') == new, (said, paths))

    clean()
    said, result, paths = run(Gone=CHECK)
    check('a check in place of a profile drops nobody', result == 1 and read('sellers.txt') is None, said)
    said, result, paths = run()
    check('the listings are not read again after that', result == 0 and not any('page_num' in p for p in paths) and '/user/Quiet/' not in paths and read('sellers.txt') == new, paths)

    clean()
    run(p3=CHECK)
    had = json.loads(read('state.json'))
    had['started'] -= 2 * T.DAY
    T.write('state.json', json.dumps(had))
    said, result, paths = run()
    check('after a day it starts over', result == 0 and 'Going on' not in said and paths[0].endswith('=1'), said)

    more = os.path.join(folder, 'more.txt')
    open(more, 'w', encoding='utf-8-sig').write('Forum_Fan\nForum_Nobody\nPlain_Jo\nada\nsome-thing\n')
    clean()
    said, result, paths = run(more)
    check('names from a file', result == 0 and line('Added') == 'NewOne, Forum_Fan' and '/user/Plain_Jo/' not in paths and not {'/user/ada/', '/user/some-thing/'} & set(paths), (read('summary.md'), paths))

    clean()
    T.SELLER = 'badge_other',
    said, result, paths = run()
    check('another image for the badge empties no list', result == 1 and 'changed its image' in said and not any('/user/' in p for p in paths) and not os.listdir(T.OUT), said)

server.shutdown()
print(ok, 'ok', bad, 'bad')
sys.exit(bool(bad))
