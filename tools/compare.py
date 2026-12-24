"""Is this the same app? python tools/compare.py yours.apk theirs.apk

Two builds of the same code are the same byte for byte, except for the signatures: only we have our key, so yours are
made with another one. This leaves them out and compares everything else. The app has one signature, and so has each of
the small pieces for its icon that it carries in assets/icons. The zip for Brave has none, so there the whole file has to
be the same. Mozilla signs the one for Firefox and packs it again on the way, so there every file inside has to be:
python tools/compare.py build/xmrbazaar-shell-firefox.zip theirs.xpi
"""
import hashlib
import io
import struct
import sys
import zipfile

MAGIC = b'APK Sig Block 42'
PIECES = 'assets/icons/'
MOZILLA = 'META-INF/'  # where an add-on for Firefox has its signature


def unsigned(data):
    """An app without its signature, and without the one number that says where the signature ends."""
    end = data.rfind(b'PK\5\6')
    directory = struct.unpack('<I', data[end + 16:end + 20])[0]
    if data[directory - 16:directory] != MAGIC:
        return data
    size = struct.unpack('<Q', data[directory - 24:directory - 16])[0]
    return data[:directory - size - 8] + data[directory:end + 16] + data[end + 20:]


def parts(data):
    """Everything in an app, in its order: how each file is packed, and its bytes. A piece counts without its signature."""
    out = []
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for i in z.infolist():
            how = i.filename, i.date_time, i.compress_type, i.flag_bits, i.create_version, i.create_system, i.extract_version, i.external_attr, i.comment
            if i.filename.startswith(PIECES):
                out.append((*how, unsigned(z.read(i))))
                continue
            name, extra = struct.unpack('<HH', data[i.header_offset + 26:i.header_offset + 30])
            start = i.header_offset + 30 + name + extra
            out.append((*how, i.CRC, data[start:start + i.compress_size]))
    return out


def addon(data):
    """The files in an add-on for Firefox, without the signature."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        return sorted((i.filename, z.read(i)) for i in z.infolist() if not i.is_dir() and not i.filename.startswith(MOZILLA))


def main(mine, theirs):
    files = [open(path, 'rb').read() for path in (mine, theirs)]
    app, firefox = mine.endswith('.apk'), theirs.endswith('.xpi')
    both = [parts(data) for data in files] if app else [addon(data) for data in files] if firefox else files
    for path, found in zip((mine, theirs), both):
        print(hashlib.sha256(repr(found).encode() if app or firefox else found).hexdigest(), path)
    if both[0] == both[1]:
        pieces = sum(p[0].startswith(PIECES) for p in both[0]) if app else 0
        print(f'The same, apart from the signatures: {len(both[0]) - pieces} files and {pieces} pieces for icons.' if app else f'The same, apart from the signature: {len(both[0])} files.' if firefox else 'The same.')
        return 0
    x, y = (zipfile.ZipFile(io.BytesIO(data)) for data in files)
    names = sorted(n for n in {*x.namelist(), *y.namelist()} if not (firefox and n.startswith(MOZILLA)))
    other = [n for n in names if n not in x.namelist() or n not in y.namelist() or
             (unsigned(x.read(n)) != unsigned(y.read(n)) if n.startswith(PIECES) else x.read(n) != y.read(n))]
    print('NOT the same.', f'{len(other)} of {len(names)} files inside differ:' if other else 'The files inside are, but not how they are packed.')
    print(*other[:30], sep='\n')
    return 1


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:]))
