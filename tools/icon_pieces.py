"""Makes the small pieces that change the icon Android itself has for the app: python tools/icon_pieces.py app.apk folder

Phones with newer versions of Android put this icon on alerts, and an app cannot change it while it is installed. But an
app may add pieces to itself, the same way the Play Store delivers one app in parts. Each piece made here holds a single
line: "app_icon is the icon X now". It has no code and no picture, the pictures are in the app already. Android only
takes a piece that is signed with the same key as the app and made for exactly the same version of it.
"""
import os
import struct
import sys
import zipfile

ICON = 'app_icon'
PREFIX = 'ic_launcher_'


def pool(data, at):
    """The strings of a string pool, in both ways Android writes them."""
    _, _, _, count, _, flags, start, _ = struct.unpack_from('<HHIIIIII', data, at)
    out = []
    for i in range(count):
        p = at + start + struct.unpack_from('<I', data, at + 28 + 4 * i)[0]
        if flags & 0x100:
            p += 2 if data[p] & 0x80 else 1
            n = data[p]
            p += 1
            if n & 0x80:
                n = (n & 0x7F) << 8 | data[p]
                p += 1
            out.append(data[p:p + n].decode('utf8'))
        else:
            n = struct.unpack_from('<H', data, p)[0]
            out.append(data[p + 2:p + 2 + 2 * n].decode('utf-16-le'))
    return out


def icons(table):
    """The number of every mipmap in the app's list of resources, by name, and the names of all kinds of resources."""
    at = 12 + struct.unpack_from('<I', table, 16)[0]  # behind the header and the pool with the values
    size, package = struct.unpack_from('<II', table, at + 4)
    kinds, keys = (pool(table, at + struct.unpack_from('<I', table, at + o)[0]) for o in (268, 276))
    found, p = {}, at + 288
    while p < at + size:
        chunk, header, length = struct.unpack_from('<HHI', table, p)
        if chunk == 0x0201 and kinds[table[p + 8] - 1] == 'mipmap':
            kind, flags, count, start = table[p + 8], table[p + 9], *struct.unpack_from('<II', table, p + 12)
            for i in range(count):
                if flags & 1:
                    entry, offset = struct.unpack_from('<HH', table, p + header + 4 * i)
                    offset *= 4
                elif flags & 2:
                    entry, offset = i, struct.unpack_from('<H', table, p + header + 2 * i)[0]
                    offset = -1 if offset == 0xFFFF else offset * 4
                else:
                    entry, offset = i, struct.unpack_from('<i', table, p + header + 4 * i)[0]
                if offset < 0:
                    continue
                length_, how, key = struct.unpack_from('<HHI', table, p + start + offset)
                found[keys[length_ if how & 8 else key]] = package << 24 | kind << 16 | entry
        p += length
    return found, kinds


def strings(words):
    body, starts = b'', []
    for w in words:
        starts.append(len(body))
        raw = w.encode('utf8')
        body += bytes([len(w), len(raw)]) + raw + b'\0'
    body += b'\0' * (-len(body) % 4)
    start = 28 + 4 * len(words)
    return struct.pack('<HHIIIIII', 1, 28, start + len(body), len(words), 0, 0x100, start if words else 0, 0) + b''.join(struct.pack('<I', s) for s in starts) + body


def table(package, app_icon, kinds, target):
    kind, entry = app_icon >> 16 & 0xFF, app_icon & 0xFFFF
    # For every screen that is at least 1 wide, which is all of them. That beats the line in the app, which is for any screen.
    config = struct.pack('<I20xHHBBH32x', 64, 13, 0, 0, 0, 1)
    value = struct.pack('<HHIHBBI', 8, 0, 0, 8, 0, 1, target)
    offsets = b'\xff\xff\xff\xff' * entry + struct.pack('<I', 0)
    spec = struct.pack('<HHIBBHI', 0x0202, 16, 16 + 4 * (entry + 1), kind, 0, 0, entry + 1) + bytes(4 * entry) + struct.pack('<I', 0x0800)
    line = struct.pack('<HHIBBHII', 0x0201, 84, 84 + len(offsets) + len(value), kind, 0, 0, entry + 1, 84 + len(offsets)) + config + offsets + value
    names, keys = strings(kinds[:kind]), strings([ICON])
    body = names + keys + spec + line
    head = struct.pack('<HHII', 0x0200, 288, 288 + len(body), app_icon >> 24) + package.encode('utf-16-le').ljust(256, b'\0') + struct.pack('<IIIII', 288, 0, 288 + len(names), 0, 0)
    values = strings([])
    return struct.pack('<HHII', 2, 12, 12 + len(values) + len(head) + len(body), 1) + values + head + body


def manifest(package, version):
    space = 'http://schemas.android.com/apk/res/android'
    words = ['versionCode', 'hasCode', 'android', space, 'package', package, 'split', 'icon', 'manifest', 'application']
    w = {s: i for i, s in enumerate(words)}
    none = 0xFFFFFFFF

    def node(kind, body):
        return struct.pack('<HHIII', kind, 16, 16 + len(body), 1, none) + body

    def start(name, *attributes):
        body = struct.pack('<IIHHHHHH', none, w[name], 20, 20, len(attributes), 0, 0, 0)
        for where, key, text, kind, value in attributes:
            body += struct.pack('<IIIHBBI', where, w[key], text, 8, 0, kind, value)
        return node(0x0102, body)

    def text(key, value):
        return none, key, w[value], 3, w[value]
    body = strings(words) + struct.pack('<HHIII', 0x0180, 8, 16, 0x0101021B, 0x0101000C)
    body += node(0x0100, struct.pack('<II', w['android'], w[space]))
    body += start('manifest', (w[space], 'versionCode', none, 0x10, version), text('package', package), text('split', 'icon'))
    body += start('application', (w[space], 'hasCode', none, 0x12, 0))
    body += node(0x0103, struct.pack('<II', none, w['application'])) + node(0x0103, struct.pack('<II', none, w['manifest']))
    body += node(0x0101, struct.pack('<II', w['android'], w[space]))
    return struct.pack('<HHI', 3, 8, 8 + len(body)) + body


def version(data):
    """The version number in the app's own manifest."""
    at = 8 + struct.unpack_from('<I', data, 12)[0]
    ids = [struct.unpack_from('<I', data, at + 8 + 4 * i)[0] for i in range((struct.unpack_from('<I', data, at + 4)[0] - 8) // 4)]
    while struct.unpack_from('<H', data, at)[0] != 0x0102:
        at += struct.unpack_from('<I', data, at + 4)[0]
    for i in range(struct.unpack_from('<H', data, at + 28)[0]):
        _, key, _, _, _, _, value = struct.unpack_from('<IIIHBBI', data, at + 36 + 20 * i)
        if key < len(ids) and ids[key] == 0x0101021B:
            return value


def main(app, folder):
    z = zipfile.ZipFile(app)
    number = version(z.read('AndroidManifest.xml'))
    found, kinds = icons(z.read('resources.arsc'))
    os.makedirs(folder, exist_ok=True)
    package = 'app.bazaarshell'
    names = sorted(n for n in found if n.startswith(PREFIX))
    for name in names:
        with zipfile.ZipFile(os.path.join(folder, name[len(PREFIX):] + '.apk'), 'w') as out:
            for file, data in (('AndroidManifest.xml', manifest(package, number)), ('resources.arsc', table(package, found[ICON], kinds, found[name]))):
                info = zipfile.ZipInfo(file, (1981, 1, 1, 1, 1, 2))
                info.create_system = 0
                # Android reads both right out of the file, so they have to start at a multiple of 4.
                at = out.fp.tell() + 30 + len(file)
                info.extra = b'\0' * (-at % 4)
                out.writestr(info, data)
    print(f'{len(names)} icons for version {number}: {" ".join(n[len(PREFIX):] for n in names)}')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
