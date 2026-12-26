"""Sends a real push, the way the site's push server does: encrypted for the phone, and signed with the key it signed up for.

Only the tests on emulated phones use this. The key is made for each run by tests/phone/build.sh and belongs to nobody.
Needs the Python package cryptography.
"""
import base64,json,os,struct,time,urllib.error,urllib.parse,urllib.request
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import ec,utils
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
text=lambda b:base64.urlsafe_b64encode(b).rstrip(b'=').decode()
data=lambda t:base64.urlsafe_b64decode(t+'='*(-len(t)%4))
opened=lambda key:key.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint)
derived=lambda salt,secret,info,size:HKDF(hashes.SHA256(),size,salt,info).derive(secret)
def encrypt(message,keys): # RFC 8291
    phone,mine,salt=data(keys['p256dh']),ec.generate_private_key(ec.SECP256R1()),os.urandom(16)
    agreed=mine.exchange(ec.ECDH(),ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),phone))
    secret=derived(data(keys['auth']),agreed,b'WebPush: info\0'+phone+opened(mine),32)
    key,nonce=derived(salt,secret,b'Content-Encoding: aes128gcm\0',16),derived(salt,secret,b'Content-Encoding: nonce\0',12)
    return salt+struct.pack('>IB',4096,65)+opened(mine)+AESGCM(key).encrypt(nonce,message.encode()+b'\2',None)
def send(subscription,message,pem,urgency='normal'):
    """Returns the number that the push service answers with, 201 when it took it."""
    key=serialization.load_pem_private_key(open(pem,'rb').read(),None); to=urllib.parse.urlparse(subscription['endpoint'])
    claims='.'.join(text(json.dumps(x).encode()) for x in ({'typ':'JWT','alg':'ES256'},{'aud':f'{to.scheme}://{to.netloc}','exp':int(time.time())+3600,'sub':'https://github.com/SoulReaver-SS/xmrbazaar-shell'}))
    r,s=utils.decode_dss_signature(key.sign(claims.encode(),ec.ECDSA(hashes.SHA256()))); signed=claims+'.'+text(r.to_bytes(32,'big')+s.to_bytes(32,'big'))
    ask=urllib.request.Request(subscription['endpoint'],encrypt(json.dumps(message),subscription['keys']),{'TTL':'600','Urgency':urgency,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream','Authorization':f'vapid t={signed}, k={text(opened(key))}'})
    try: return urllib.request.urlopen(ask,timeout=20).status
    except urllib.error.HTTPError as e: return f'{e.code} {e.read()[:200].decode("utf8","replace")}'
