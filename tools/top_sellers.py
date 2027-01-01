"""Refreshes the list of Top Sellers that names.js starts with. Python 3.10 or newer, nothing to install. In the main folder:

    python tools/top_sellers.py             everyone with a live listing, and everyone who is on the list now
    python tools/top_sellers.py MORE.txt    the same, and the profiles of the names in a file, one on each line

It reads the public listing pages as a guest, without signing in, one at a time and with pauses, so it takes several minutes.
Then it opens the profiles of those on the list who showed no badge there. It goes by the image of the badge, like names.js.

If the site is slow, says no or shows something else, like a check, it stops there and never tries to get around it. What it has
is kept: the same command goes on from there within a day. Ctrl+C is fine too. It sends nothing and changes no code. You get, in
build/top-sellers:

    sellers.txt    the list as names.js wants it, to put in place of SELLERS by hand
    summary.md     who is new, who dropped off and who could not be looked up

A name only drops off when its profile opened and showed no badge. Everyone else stays. Top Sellers without a live listing who
were not on the list yet are only found through MORE.txt, for example with names from the forum.
"""
import datetime, http.client, json, os, random, re, sys, time, urllib.error, urllib.parse, urllib.request
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://xmrbazaar.com'
CODE = os.path.join(HERE, '..', 'app', 'src', 'main', 'assets', 'names.js')
OUT = os.path.join(HERE, '..', 'build', 'top-sellers')
PAUSE = 1.5, 3.5  # seconds between two pages, never the same
WAIT = 30  # seconds for one page
DAY = 24 * 60 * 60
SELLER = 'badge_verified_seller', 'badge_verified.png'  # the same as BADGES in names.js
MEDIATOR = 'badge_verified_mediator',
NAME = re.compile(r'[A-Za-z0-9_]{1,40}')  # the names that names.js takes


class Stop(Exception):
    """The site does not want to, or not now."""


class Missing(Exception):
    """This one page does not open."""


class Page(HTMLParser):
    """Who is on a page, with the images of their badges. The blocks follow each other, so the next one ends the last."""

    def __init__(self, text):
        super().__init__()
        self.cards, self.pages, self.number, self.profile, self.badges = [], 0, 0, None, []
        self.into, self.numbers, self.named = None, False, False
        self.feed(text)
        self.close()
        said = re.search(r'([\d,.]+) listings available', text)
        self.said = int(re.sub(r'\D', '', said[1])) if said else 0

    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k, v in attrs}
        classes = a.get('class', '').split()
        if 'listings-product' in classes:
            self.cards.append({'listing': '', 'name': '', 'badges': []})
            self.into = self.cards[-1]
        elif 'view-profile-username' in classes:
            self.into, self.named, self.profile = 'profile', True, ''
        elif self.into == 'profile' and any(c.startswith('view-profile-') for c in classes):
            self.into = None  # below it are reviews, with the badges of other people
        elif tag == 'select':
            self.into, self.numbers = None, a.get('name') == 'page_num'
        elif tag == 'option' and self.numbers:
            self.pages += 1
            if 'selected' in a:
                self.number = int(a.get('value') or 0)
        elif tag == 'img' and 'user-badge' in classes and self.into:
            (self.badges if self.into == 'profile' else self.into['badges']).append(a.get('src', '').split('/')[-1])
        elif tag == 'a' and isinstance(self.into, dict):
            link = re.search(r'/(listing|user)/([^/?#]+)', a.get('href', ''))
            key = link and {'listing': 'listing', 'user': 'name'}[link[1]]
            if key and not self.into[key]:
                self.into[key] = urllib.parse.unquote(link[2])

    def handle_endtag(self, tag):
        if tag == 'select':
            self.numbers = False

    def handle_data(self, data):
        if self.named and self.into == 'profile' and data.strip():
            self.profile, self.named = data.split()[0], False


def has(badges, which):
    return any(b.startswith(w) for b in badges for w in which)


def load(path):
    """One page, as a guest. The pause comes first, so nothing can skip it."""
    time.sleep(random.uniform(*PAUSE))
    try:
        with urllib.request.urlopen(urllib.request.Request(SITE + path, headers={'User-Agent': 'Mozilla/5.0'}), timeout=WAIT) as answer:
            return answer.read().decode('utf8', 'replace')
    except urllib.error.HTTPError as e:
        if e.code in (404, 410, 500):
            raise Missing(f'error {e.code}')
        raise Stop(f'The site answered {path} with error {e.code}.')
    except (OSError, http.client.HTTPException) as e:  # no connection, too slow, or cut off
        raise Stop(f'{path} did not come: {getattr(e, "reason", e)}.')


def look(name):
    """True or False for the badge on a profile, or a text that says why nobody can tell."""
    try:
        text = load('/user/' + urllib.parse.quote(name, safe='') + '/')
    except Missing as e:
        return str(e)
    page = Page(text)
    if page.profile is not None and page.profile.lower() == name.lower():
        return has(page.badges, SELLER)
    if 'Profile not found' in text:
        return 'no such profile anymore'
    raise Stop(f'The profile of {name} shows something else than a profile.')


def current():
    """The list in names.js."""
    code = open(CODE, encoding='utf8').read()
    return ' '.join(re.findall(r"'([^']*)'", re.search(r'var SELLERS = \(([\s\S]*?)\)\.split', code)[1])).split()


def write(name, text):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    with open(path + '.new', 'w', encoding='utf8', newline='\n') as f:
        f.write(text)
    os.replace(path + '.new', path)


def listings(had, keep):
    """Goes through the listing pages. had['next'] is the one that comes next."""
    had['next'] = max(1, had['next'] - 1)  # listings move on meanwhile, so the last one again
    while had['next'] <= had['pages']:
        number = had['next']
        try:
            page = Page(load(f'/search/?sort_by_form=new&per_page=100&page_num={number}'))
        except Missing as e:
            raise Stop(f'Listing page {number} did not open: {e}.')
        if page.pages and number > page.pages:
            break  # it got shorter meanwhile
        if not page.cards or page.number != number:
            raise Stop(f'Listing page {number} shows something else than listings.')
        for card in page.cards:
            had['listings'][card['listing']] = 1
            if card['name']:
                who = had['people'].setdefault(card['name'].lower(), {'name': card['name']})
                who['seller'] = who.get('seller', False) or has(card['badges'], SELLER)
                who['mediator'] = who.get('mediator', False) or has(card['badges'], MEDIATOR)
        had.update(next=number + 1, pages=page.pages, said=page.said)
        keep()
        print(f'Listing page {number} of {page.pages}, {sum(w["seller"] for w in had["people"].values())} Top Sellers so far')


def results(had, old, extra, today):
    """The files. Those on the list keep their place, new ones come after them."""
    people, looks = had['people'], had['looks']
    known = {n.lower() for n in old}
    shown = {low: who['name'] for low, who in people.items() if who['seller']}
    for name in extra:
        if looks.get(name.lower()) is True:
            shown.setdefault(name.lower(), name)
    strange = sorted(n for n in shown.values() if not NAME.fullmatch(n))
    dropped = [n for n in old if n.lower() not in shown and looks.get(n.lower()) is False]
    unsure = [f'{n} ({looks[n.lower()]})' for n in old if n.lower() not in shown and isinstance(looks.get(n.lower()), str)]
    new = [n for low, n in shown.items() if low not in known and n not in strange]
    now = [shown.get(n.lower(), n) for n in old if n not in dropped] + new
    lines = ['']
    for name in now:
        if len(lines[-1]) + len(name) > 140:
            lines.append('')
        lines[-1] += name + ' '
    day = f'{today:%b} {today.day}, {today.year}'
    write('sellers.txt', f'  // Everyone seen with the Top Seller badge on {day}, from tools/top_sellers.py. Update it with each release.\n  var SELLERS = (' +
          ' +\n    '.join(f"'{line}'" for line in lines[:-1] + [lines[-1].strip()]) + ").split(' ');\n")
    say = lambda names: ', '.join(names) or 'nobody'
    text = f'''# Top Sellers on {day}

- **Now:** {len(now)} names, before {len(old)}
- **Added:** {say(new)}
- **Dropped, their profile shows no badge anymore:** {say(dropped)}
- **Not reachable, so they stay:** {say(unsure)}
- **Mediators without the badge, so not on the list:** {say(sorted(w['name'] for w in people.values() if w['mediator'] and not w['seller']))}
- **Read:** {len(had['listings'])} listings of the {had['said']} the site counts, and {len(looks)} profiles
'''
    if strange:
        text += f'- **Left out, names.js does not take such names:** {say(strange)}\n'
    write('summary.md', text)
    return text


def main(more=None):
    old, state = current(), os.path.join(OUT, 'state.json')
    extra = [n for n in open(more, encoding='utf-8-sig').read().split() if NAME.fullmatch(n)] if more else []
    had = {'started': time.time(), 'next': 1, 'pages': 1, 'said': 0, 'listings': {}, 'people': {}, 'looks': {}}
    if os.path.exists(state):
        before = json.load(open(state, encoding='utf8'))
        if time.time() - before['started'] < DAY:
            had = before
            print('Going on where it stopped.')
    keep = lambda: write('state.json', json.dumps(had))
    try:
        if had['next'] <= had['pages']:
            listings(had, keep)
        people, looks = had['people'], had['looks']
        met = [n for n in old if n.lower() in people]
        if 2 * sum(people[n.lower()]['seller'] for n in met) < len(met) or not any(w['seller'] for w in people.values()):
            os.remove(state)  # it was read with the wrong image
            print('Stopped. Most of the list shows no badge, so the site probably changed its image. Look at SELLER here and at BADGES in names.js.')
            return 1
        # Seen in a listing without the badge is no reason to drop someone yet, the profile decides. For a name from the file it is enough.
        ask = [n for n in old if not people.get(n.lower(), {}).get('seller')] + [n for n in extra if n.lower() not in people]
        ask = [n for n in dict.fromkeys(ask) if n.lower() not in looks]
        for i, name in enumerate(ask, 1):
            if name.lower() in looks:
                continue
            looks[name.lower()] = look(name)
            keep()
            print(f'Profile {i} of {len(ask)}')
        print('\n' + results(had, old, extra, datetime.date.today()))
        os.remove(state)
        print(f'The list is in {os.path.normpath(os.path.join(OUT, "sellers.txt"))}. Put it into names.js in place of SELLERS, and into FEATURES.md.')
        return 0
    except Stop as e:
        print(f'Stopped. {e}\nWhat was read is kept. Try the same command again later, it goes on from there within a day.')
    except KeyboardInterrupt:
        print('\nStopped. What was read is kept, the same command goes on from there within a day.')
    return 1


if __name__ == '__main__':
    if len(sys.argv) > 2 or sys.argv[1:2] in (['-h'], ['--help']):
        sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:]))
