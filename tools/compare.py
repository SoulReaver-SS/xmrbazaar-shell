"""Is this the same app? python tools/compare.py yours.apk theirs.apk

Two builds of the same code are the same byte for byte, except for the signature: only we have our key, so yours is
signed with another one. This leaves the signature out and compares everything else. The extension's zip has no
signature, so there the whole file has to be the same.
"""
import hashlib
import struct
import sys
import zipfile

MAGIC = b'APK Sig Block 42'


def unsigned(path):
    """The file without its signature, and without the one number that says where the signature ends."""
    data = open(path, 'rb').read()
    end = data.rfind(b'PK\5\6')
    directory = struct.unpack('<I', data[end + 16:end + 20])[0]
    if data[directory - 16:directory] != MAGIC:
        return data
    size = struct.unpack('<Q', data[directory - 24:directory - 16])[0]
    return data[:directory - size - 8] + data[directory:end + 16] + data[end + 20:]


def main(mine, theirs):
    a, b = unsigned(mine), unsigned(theirs)
    for path, data in ((mine, a), (theirs, b)):
        print(hashlib.sha256(data).hexdigest(), path)
    if a == b:
        print('The same, apart from the signature.' if mine.endswith('.apk') else 'The same.')
        return 0
    x, y = zipfile.ZipFile(mine), zipfile.ZipFile(theirs)
    names = sorted({*x.namelist(), *y.namelist()})
    other = [n for n in names if n not in x.namelist() or n not in y.namelist() or x.read(n) != y.read(n)]
    print('NOT the same.', f'{len(other)} of {len(names)} files inside differ:' if other else 'The files inside are, but not how they are packed.')
    print(*other[:30], sep='\n')
    return 1


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:]))
