"""Puts the Brave and Chrome extension together: python extension/build.py [version]

The code that changes the site's pages, the themes and their options are the app's own. This copies them in,
so there is one place for each. The result is the folder build/extension, and a zip of it next to that.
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
KOTLIN = ROOT / 'app/src/main/java/app/bazaarshell'
OUT = ROOT / 'build/extension'
ZIP = ROOT / 'build/xmrbazaar-shell-brave.zip'

# In the order they run. Reconnecting needs the site's own functions, so it goes in separately.
PAGE = ['theme.js', 'shell.js', 'browse.js', 'people.js', 'trollbox.js', 'drafts.js', 'listing.js', 'access.js', 'season.js']

# Where the app's wording speaks of a phone.
WORDS = {
    'Push it aside with your finger, or shake the phone. The last two blow across the page with a fast wind, and use more battery.': 'Push it aside with your mouse. The last two blow across the page with a fast wind.',
    'One ghost comes to wherever you tap.': 'One ghost comes to wherever you click.',
}
WORDS_ABOUT_COLORS = {'If it would be hard to read, the app adjusts it for you.': 'If it would be hard to read, it gets adjusted for you.'}
PAGE_WORDS = {'Nothing yet, tap to add a note': 'Nothing yet, click to add a note'}


def read(path):
    return path.read_text(encoding='utf8')


def pairs(text):
    return [list(p) for p in re.findall(r'"([^"]*)" to "([^"]*)"', text)]


def themes():
    source = read(KOTLIN / 'ShellTheme.kt')
    color = r'"(#[0-9A-F]{6})"'
    found = re.findall(rf'theme\(Group\.(\w+), "([^"]+)", "([^"]+)", {color}, {color}, {color}, {color}\)', source)
    assert len(found) == source.count('theme(Group.') > 50, 'a theme was not understood'
    keys = ['group', 'id', 'name', 'bg', 'surface', 'text', 'accent']
    groups = pairs(re.sub(r'(\w+)\("([^"]+)"\)', r'"\1" to "\2"', re.search(r'enum class Group.*?\{(.*?)\n\}', source, re.S)[1]))
    seasons = re.findall(r'"(\w+)"', re.search(r'season: String\? get\(\) = listOf\((.*?)\)', source)[1])
    accents = re.findall(color, re.search(r'val ACCENTS = listOf\((.*?)\)', source, re.S)[1])
    first, earlier = (re.search(rf'val {name} = PRESETS\.first {{ it\.id == "([^"]+)" }}', source)[1] for name in ('DEFAULT', 'EARLIER'))
    assert {first, earlier} <= {t[1] for t in found}
    assert len(groups) == 6 and len(seasons) > 6 and len(accents) > 9
    return {'themes': [dict(zip(keys, t)) for t in found], 'groups': dict(groups), 'seasons': seasons, 'accents': accents, 'first': first, 'earlier': earlier}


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
    found = re.findall(r'([A-Z]+)\("(\w+)", "([^"]*)", "([^"]*)",\s*(ON_OFF|listOf\(.*?\)), (ON|"[^"]*")(?:, "(\w+)")?\)', body, re.S)
    assert len(found) == len(re.findall(r'^    [A-Z]+\(', body, re.M)) > 20, 'an option was not understood'
    words = dict(WORDS)
    choices = []
    for _, key, title, detail, values, usual, season in found:
        choices.append({
            'key': key, 'title': title, 'detail': words.pop(detail, detail), 'season': season or None, 'usual': 'on' if usual == 'ON' else usual.strip('"'),
            'options': None if values == 'ON_OFF' else pairs(values),
        })
    assert not words, f'no longer in the app: {list(words)}'
    return {'shades': shades, 'picks': picks, 'choices': choices}


def page_code():
    parts = ['// Put together by build.py from the code the Android app adds to a page: app/src/main/assets.', 'var Shell = globalThis.Shell || (globalThis.Shell = {});', 'Shell.page = {}; Shell.art = {};']
    for name in PAGE:
        parts.append(f'Shell.page[{json.dumps(name)}] = function (app, prefs, theme, ART) {{\n{read(ASSETS / name)}\n}};')
    for path in sorted(ASSETS.glob('art-*.js')):
        parts.append(f'Shell.art[{json.dumps(path.stem[4:])}] = function () {{\n{read(path)}\nreturn ART;\n}};')
    code = '\n'.join(parts) + '\n'
    for phone, computer in PAGE_WORDS.items():
        assert phone in code, f'no longer in the app: {phone}'
        code = code.replace(phone, computer)
    return code


def messenger_code(manifest):
    """listen.js among the site's own scripts, but only in the frame the extension opens itself. The browser makes the
    extension's address out of its key, so no other extension or page can pose as this one."""
    home = ''.join(chr(ord('a') + int(c, 16)) for c in hashlib.sha256(base64.b64decode(manifest['key'])).hexdigest()[:32])
    return (
        '// Put together by build.py from listen.js of the Android app. Runs in the messenger the alerts open, see messenger.js.\n'
        f"(function () {{\nconst HOME = 'chrome-extension://{home}';\n"
        'if (window.top === window || window.parent !== window.top || location.ancestorOrigins[0] !== HOME) return;\n'
        'const home = window.parent;\n'
        'window.bazaarShell = { framed: true, postMessage: (text) => home.postMessage(text, HOME) };\n'
        "window.addEventListener('message', (e) => {\n"
        '  if (e.source === home && e.origin === HOME && e.data) window.__bazaarShellLook(e.data.id, e.data.texts === true, e.data.check === true);\n'
        f'}});\n{read(ASSETS / "listen.js")}\n}})();\n')


def pack():
    """The same files give the same zip, byte for byte, on any computer: a fixed date and order, and nothing
    compressed, because that comes out differently from one Python to the next."""
    files = {path.relative_to(OUT).as_posix(): path.read_bytes() for path in OUT.rglob('*') if path.is_file()}
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_STORED) as out:
        for name in sorted(files):
            info = zipfile.ZipInfo('xmrbazaar-shell-brave/' + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, files[name] if name.endswith('.png') else files[name].replace(b'\r\n', b'\n'))


def build(version):
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(HERE, OUT, ignore=shutil.ignore_patterns('build.py', 'tests', '__pycache__'))
    manifest = json.loads(read(HERE / 'manifest.json'))
    manifest['version'] = version
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf8', newline='\n')
    data = json.dumps(themes() | options(), ensure_ascii=False, indent=1)
    (OUT / 'data.js').write_text(
        '// Put together by build.py from the Android app: ShellTheme.kt and Look.kt.\nvar Shell = globalThis.Shell || (globalThis.Shell = {});\n'
        f'Shell.data = {data};\n', encoding='utf8', newline='\n')
    (OUT / 'site.js').write_text(page_code(), encoding='utf8', newline='\n')
    (OUT / 'reconnect.js').write_text(f'(function (prefs) {{\n{read(ASSETS / "reconnect.js")}\n}})({{}});\n', encoding='utf8', newline='\n')
    (OUT / 'listen.js').write_text(messenger_code(manifest), encoding='utf8', newline='\n')
    pack()
    print(f'{ZIP.relative_to(ROOT).as_posix()}: version {version}, {ZIP.stat().st_size // 1024} KB')


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else '0.0.1')
