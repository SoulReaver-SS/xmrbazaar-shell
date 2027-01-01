"""Puts the extension together, for Brave and Chrome and for Firefox: python extension/build.py [version]

The code that changes the site's pages, the themes and their options are the app's own. This copies them in,
so there is one place for each. The results are the folders build/extension and build/firefox, and a zip of each next to
them. The zip for Firefox is what Mozilla signs.
"""
import base64
import hashlib
import json
import pathlib
import re
import shutil
import sys
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
ASSETS = ROOT / 'app/src/main/assets'
SETTINGS = ASSETS / 'settings'  # the settings page, which the app shows as well
KOTLIN = ROOT / 'app/src/main/java/app/bazaarshell'
# For each: its folder, its zip, and the folder inside the zip. Firefox wants none.
BRAVE = ROOT / 'build/extension', ROOT / 'build/xmrbazaar-shell-brave.zip', 'xmrbazaar-shell-brave/'
FIREFOX = ROOT / 'build/firefox', ROOT / 'build/xmrbazaar-shell-firefox.zip', ''

# In the order they run. Reconnecting and the map need the site's own functions, so they go in separately.
PAGE = ['problems.js', 'words.js', 'theme.js', 'font.js', 'tell.js', 'shell.js', 'layout.js', 'browse.js', 'forum.js', 'write.js', 'report.js', 'people.js', 'names.js', 'safety.js', 'trollbox.js', 'repeats.js', 'drafts.js', 'listing.js', 'photos.js', 'access.js', 'player.js', 'season.js']

# Where the app's wording speaks of a phone.
WORDS = {
    'For the whole site, on top of the text size of your phone.': '',  # a browser has its own zoom, so nobody sees this one
    'Push it aside with your finger, or shake the phone. The last two blow across the page with a fast wind, and use more battery.': 'Push it aside with your mouse. The last two blow across the page with a fast wind.',
    'One ghost comes to wherever you tap.': 'One ghost comes to wherever you click.',
}
WORDS_ABOUT_COLORS = {'If it would be hard to read, the app adjusts it for you.': 'If it would be hard to read, it gets adjusted for you.'}
PAGE_WORDS = {'Nothing yet, tap to add a note': 'Nothing yet, click to add a note'}


# A file of the project as text.
def read(path):
    return path.read_text(encoding='utf8')


# The key and value pairs in a Kotlin map.
def pairs(text):
    return [list(p) for p in re.findall(r'"([^"]*)" to "([^"]*)"', text)]


# The app and the extension must never have different themes, so there is only one list, in Kotlin.
def themes():
    source = read(KOTLIN / 'ShellTheme.kt')
    color = r'"(#[0-9A-F]{6})"'
    found = re.findall(rf'theme\(Group\.(\w+), "([^"]+)", "([^"]+)", {color}, {color}, {color}, {color}\)', source)
    assert len(found) == source.count('theme(Group.') > 50, 'a theme was not understood'
    keys = ['group', 'id', 'name', 'bg', 'surface', 'text', 'accent']
    groups = pairs(re.sub(r'(\w+)\("([^"]+)"\)', r'"\1" to "\2"', re.search(r'enum class Group.*?\{(.*?)\n\}', source, re.S)[1]))
    shared = {kind: re.findall(r'"(\w+)"', names) for kind, names in re.findall(r'"(\w+)" to listOf\((.*?)\)', re.search(r'SHARED = mapOf\((.*?)\n        \)', source, re.S)[1])}
    fonts = dict(re.findall(r'"([\w-]+)" to "(\w+)"', re.search(r'FONTS = mapOf\((.*?)\n        \)', source, re.S)[1]))
    tints = {key: dict(re.findall(r'"(\w+)" to "(#[0-9A-F]{6})"', colors)) for key, colors in re.findall(r'"(\w+)" to mapOf\((.*?)\)', re.search(r'TINTS = mapOf\((.*?)\n        \)', source, re.S)[1])}
    seasons = re.findall(r'"(\w+)"', re.search(r'SEASONS = listOf\((.*?)\)', source)[1])
    accents = re.findall(color, re.search(r'val ACCENTS = listOf\((.*?)\)', source, re.S)[1])
    first, earlier = (re.search(rf'val {name} = PRESETS\.first {{ it\.id == "([^"]+)" }}', source)[1] for name in ('DEFAULT', 'EARLIER'))
    assert {first, earlier} <= {t[1] for t in found}
    assert len(groups) == 6 and len(seasons) > 14 and len(accents) > 9 and len(shared) == 6 and len(tints) == 2 and all(tints.values()) and all(set(s) <= set(seasons) for s in shared.values())
    assert set(fonts) <= {t[1] for t in found} and len(fonts) > 10
    return {'themes': [dict(zip(keys, t)) for t in found], 'groups': dict(groups), 'seasons': seasons, 'shared': shared, 'fonts': fonts, 'tints': tints, 'accents': accents, 'first': first, 'earlier': earlier}


# The same for the options that each scene has.
def options():
    source = read(KOTLIN / 'Look.kt')
    shades = re.search(r'enum class Shade.*?\{\n(.*?);\n', source, re.S)[1]
    shades = [dict(zip(['key', 'title', 'detail'], s)) for s in re.findall(r'[A-Z]+\("(\w+)", "([^"]*)", "([^"]*)", \{', shades)]
    picks = {}
    for name, dark, light in re.findall(r'(TEXT|SURFACE|BG) -> if \(dark\) colors\((.*?)\) else colors\((.*?)\)', source):
        picks[name.lower()] = [re.findall(r'"(#\w{6})"', dark), re.findall(r'"(#\w{6})"', light)]
    assert len(shades) == 5 and len(picks) == 3
    for shade in shades:
        shade['detail'] = WORDS_ABOUT_COLORS.get(shade['detail'], shade['detail'])

    body = re.search(r'enum class Choice\(.*?\) \{\n(.*?);\n\n', source, re.S)[1]
    found = re.findall(r'([A-Z_]+)\("(\w+)", "([^"]*)", "([^"]*)",\s*(ON_OFF|listOf\(.*?\)), (ON|"[^"]*")(?:, "(\w+)")?\)', body, re.S)
    assert len(found) == len(re.findall(r'^    [A-Z_]+\(', body, re.M)) > 20, 'an option was not understood'
    words = dict(WORDS)
    choices = []
    for _, key, title, detail, values, usual, season in found:
        choices.append({
            'key': key, 'title': title, 'detail': words.pop(detail, detail), 'season': season or None, 'usual': 'on' if usual == 'ON' else usual.strip('"'),
            'options': None if values == 'ON_OFF' else pairs(values),
        })
    assert not words, f'no longer in the app: {list(words)}'
    return {'shades': shades, 'picks': picks, 'choices': choices}


# The scripts that run on the site are the app's own files. Here they only get what the app would have given them.
def page_code():
    parts = ['// Put together by build.py from the code the Android app adds to a page: app/src/main/assets.', 'var Shell = globalThis.Shell || (globalThis.Shell = {});', 'Shell.page = {}; Shell.art = {};']
    starts = []  # where each file begins in the whole, so that the log can say which one an error is in

    def begin(name):
        starts.append([name, sum(part.count('\n') + 1 for part in parts) + 2])

    for name in PAGE:
        begin(name)
        parts.append(f'Shell.page[{json.dumps(name)}] = function (app, prefs, theme, ART) {{\n{read(ASSETS / name)}\n}};')
    for path in sorted(ASSETS.glob('art-*.js')):
        begin(path.name)
        parts.append(f'Shell.art[{json.dumps(path.stem[4:])}] = function () {{\n{read(path)}\nreturn ART;\n}};')
    parts.append(f'Shell.starts = {json.dumps(starts)};')
    code = '\n'.join(parts) + '\n'
    for phone, computer in PAGE_WORDS.items():
        assert phone in code, f'no longer in the app: {phone}'
        code = code.replace(phone, computer)
    return code


def firefox(manifest):
    """The same manifest for Firefox. Its background part is a page, so it has the files of the unseen one as well."""
    del manifest['key'], manifest['minimum_chrome_version']
    manifest['permissions'].remove('offscreen')
    manifest['content_scripts'] = [c for c in manifest['content_scripts'] if c['js'] != ['signup.js']]  # Firefox has no push for extensions
    manifest['background'] = {'scripts': ['data.js', 'themes.js', 'schedule.js', 'prefs.js', 'log.js', 'news.js', 'words.js', 'chat.js', 'parser.js', 'store.js', 'copy.js', 'messenger.js', 'music.js', 'sound.js', 'background.js']}
    manifest['content_scripts'].append({'matches': ['https://xmrbazaar.com/messenger/*'], 'js': ['frame.js'], 'run_at': 'document_start', 'all_frames': True})
    manifest['action']['default_area'] = 'navbar'  # otherwise it goes into the menu behind the puzzle piece
    manifest['browser_specific_settings'] = {'gecko': {
        'id': 'xmrbazaar-shell@soulreaver-ss.github.io', 'strict_min_version': '140.0',
        'update_url': 'https://raw.githubusercontent.com/SoulReaver-SS/xmrbazaar-shell/main/extension/firefox-updates.json',
        'data_collection_permissions': {'required': ['none']},
    }}


def messenger_code(manifest):
    """listen.js among the site's own scripts, but only in the frame the extension opens itself. Chromium makes the
    extension's address out of its key, so no other extension or page can pose as this one. In Firefox frame.js checks that."""
    if 'key' not in manifest:
        return (
            '// Put together by build.py from listen.js of the Android app. Runs in the messenger the alerts open, see frame.js.\n'
            '(function () {\nif (window.top === window || window.parent !== window.top) return;\n'
            "window.bazaarShell = { framed: true, postMessage: (text) => document.dispatchEvent(new CustomEvent('bazaar-shell', { detail: text })) };\n"
            f'{read(ASSETS / "listen.js")}\n}})();\n')
    home = ''.join(chr(ord('a') + int(c, 16)) for c in hashlib.sha256(base64.b64decode(manifest['key'])).hexdigest()[:32])
    return (
        '// Put together by build.py from listen.js of the Android app. Runs in the messenger the alerts open, see messenger.js.\n'
        f"(function () {{\nconst HOME = 'chrome-extension://{home}';\n"
        'if (window.top === window || window.parent !== window.top || location.ancestorOrigins[0] !== HOME) return;\n'
        'const home = window.parent;\n'
        'window.bazaarShell = { framed: true, postMessage: (text) => home.postMessage(text, HOME) };\n'
        "window.addEventListener('message', (e) => {\n"
        '  if (e.source === home && e.origin === HOME && e.data) window.__bazaarShellLook(e.data.id, e.data.texts === true, e.data.check === true, String(e.data.skip));\n'
        f'}});\n{read(ASSETS / "listen.js")}\n}})();\n')


def pack(out, to, folder):
    """The same files give the same zip, byte for byte, on any computer: a fixed date and order, and nothing
    compressed, because that comes out differently from one Python to the next."""
    files = {path.relative_to(out).as_posix(): path.read_bytes() for path in out.rglob('*') if path.is_file()}
    with zipfile.ZipFile(to, 'w', zipfile.ZIP_STORED) as packed:
        for name in sorted(files):
            info = zipfile.ZipInfo(folder + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            packed.writestr(info, files[name] if name.endswith(('.png', '.webp', '.avif', '.woff2', '.jpg')) else files[name].replace(b'\r\n', b'\n'))


# browser is 'brave' (also for Chrome) or 'firefox'. Files are packed in a fixed order with a fixed date, so everyone gets the same file.
def build(version, browser):
    out, packed, folder = browser
    shutil.rmtree(out, ignore_errors=True)
    not_here = ['parser.html', 'reader.js', 'push.js', 'signup.js'] if browser is FIREFOX else ['frame.js']
    shutil.copytree(HERE, out, ignore=shutil.ignore_patterns('build.py', 'firefox-updates.json', 'tests', '__pycache__', *not_here))
    shutil.copytree(SETTINGS, out, ignore=shutil.ignore_patterns('host-app.js'), dirs_exist_ok=True)
    for name in ('photos', 'fonts', 'cursors', 'zone'):
        shutil.copytree(ASSETS / name, out / name)
    manifest = json.loads(read(HERE / 'manifest.json'))
    manifest['version'] = version
    if browser is FIREFOX:
        firefox(manifest)
    wide = [re.search(r'(?:var|const) WIDE = (.*?);\n', read(ASSETS / name))[1] for name in ('font.js', 'settings/themes.js')]
    assert wide[0] == wide[1], 'run tools/fonts.py'
    data = json.dumps(themes() | options(), ensure_ascii=False, indent=1)
    made = {
        'manifest.json': json.dumps(manifest, indent=2) + ('' if browser is FIREFOX else '\n'), # Mozilla writes it anew, without the last line break
        'data.js': (
            '// Put together by build.py from the Android app: ShellTheme.kt and Look.kt.\nvar Shell = globalThis.Shell || (globalThis.Shell = {});\n'
            f'Shell.firefox = {json.dumps(browser is FIREFOX)};\nShell.data = {data};\n'),
        'site.js': page_code(),
        'words.js': read(ASSETS / 'words.js'),
        **{name: f'(function (prefs) {{\n{read(ASSETS / name)}\n}})({{}});\n' for name in ('reconnect.js', 'read.js', 'quiet.js', 'map.js')},  # among the site's own scripts
        'listen.js': messenger_code(manifest),
    }
    for name, text in made.items():
        (out / name).write_text(text, encoding='utf8', newline='\n')
    pack(*browser)
    print(f'{packed.relative_to(ROOT).as_posix()}: version {version}, {packed.stat().st_size // 1024} KB')


if __name__ == '__main__':
    for browser in (BRAVE, FIREFOX):
        build(sys.argv[1] if len(sys.argv) > 1 else '0.0.1', browser)
