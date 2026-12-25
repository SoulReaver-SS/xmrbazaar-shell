"""Gets a version that Mozilla has already signed: python tools/signed.py 0.1.63 to.xpi

Mozilla signs each version number only once. The keys of our account come from the environment, like for web-ext."""
import base64, hashlib, hmac, json, os, sys, time, urllib.error, urllib.request, uuid

ADDON = 'https://addons.mozilla.org/api/v5/addons/addon/xmrbazaar-shell@soulreaver-ss.github.io/versions/v'


def ask(url):
    """Mozilla wants a new pass for each question, signed with the secret, which itself is never sent."""
    part = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=')
    now = int(time.time())
    claims = {'iss': os.environ['WEB_EXT_API_KEY'], 'jti': uuid.uuid4().hex, 'iat': now, 'exp': now + 60}
    text = part(b'{"alg":"HS256","typ":"JWT"}') + b'.' + part(json.dumps(claims).encode())
    text += b'.' + part(hmac.new(os.environ['WEB_EXT_API_SECRET'].encode(), text, hashlib.sha256).digest())
    if not url.startswith('https://addons.mozilla.org/'):
        sys.exit('Mozilla named an address that is not theirs: ' + url)
    return urllib.request.urlopen(urllib.request.Request(url, headers={'Authorization': 'JWT ' + text.decode()}), timeout=60).read()


version, to = sys.argv[1:]
try:
    file = json.loads(ask(ADDON + version + '/'))['file']
except urllib.error.HTTPError as e:
    sys.exit(f'Mozilla does not have {version} ({e.code}).')
print(version, file['status'], file['size'], 'bytes', file['hash'])
data = ask(file['url'])
if 'sha256:' + hashlib.sha256(data).hexdigest() != file['hash']:
    sys.exit('That is not the file Mozilla describes.')
open(to, 'wb').write(data)
