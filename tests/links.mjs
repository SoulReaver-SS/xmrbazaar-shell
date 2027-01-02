// Whether links.js finds the web addresses in a text, and nothing else. Needs Node and nothing else:
//
//   node tests/links.mjs
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/links.js');
const world = { prefs: {}, URL };
vm.runInNewContext(fs.readFileSync(FILE, 'utf8'), world);
const find = (text) => [...world.prefs.addresses(text)].map(([from, to, leads]) => [text.slice(from, to), leads]);
let good = 0, bad = 0;
function ok(text, ...wanted) {
  const got = find(text), same = JSON.stringify(got) === JSON.stringify(wanted);
  same ? good++ : bad++;
  if (!same) console.log('FAIL', JSON.stringify(text.slice(0, 120)), 'gave', JSON.stringify(got).slice(0, 300), 'not', JSON.stringify(wanted).slice(0, 300));
}

// with https, http, www or nothing in front
ok('see https://example.com/a?b=c#d now', ['https://example.com/a?b=c#d', 'https://example.com/a?b=c#d']);
ok('http://example.com', ['http://example.com', 'http://example.com/']);
ok('HTTPS://Example.COM/Path', ['HTTPS://Example.COM/Path', 'https://example.com/Path']);
ok('www.example.de', ['www.example.de', 'https://www.example.de/']);
ok('www.example.photography', ['www.example.photography', 'https://www.example.photography/']);
ok('xmrbazaar.com', ['xmrbazaar.com', 'https://xmrbazaar.com/']);
ok('http://xmrbazaar.com/listing/AAAA/', ['http://xmrbazaar.com/listing/AAAA/', 'https://xmrbazaar.com/listing/AAAA/']);
ok('Xmrbazaar.com is down', ['Xmrbazaar.com', 'https://xmrbazaar.com/']);
ok('getmonero.org/downloads and docs.getmonero.org', ['getmonero.org/downloads', 'https://getmonero.org/downloads'], ['docs.getmonero.org', 'https://docs.getmonero.org/']);
ok('node.example.net:18089', ['node.example.net:18089', 'https://node.example.net:18089/']);
ok('expyuzz4wqqyqhjn.onion/x', ['expyuzz4wqqyqhjn.onion/x', 'http://expyuzz4wqqyqhjn.onion/x']);
ok('https://expyuzz4wqqyqhjn.onion', ['https://expyuzz4wqqyqhjn.onion', 'https://expyuzz4wqqyqhjn.onion/']);
ok('t.me/someone and youtu.be/abc', ['t.me/someone', 'https://t.me/someone'], ['youtu.be/abc', 'https://youtu.be/abc']);
ok('a.com\nb.org', ['a.com', 'https://a.com/'], ['b.org', 'https://b.org/']);

// what belongs to the sentence stays out of it
ok('Go to example.com.', ['example.com', 'https://example.com/']);
ok('example.com, or example.org!', ['example.com', 'https://example.com/'], ['example.org', 'https://example.org/']);
ok('(https://example.com/a)', ['https://example.com/a', 'https://example.com/a']);
ok('https://example.com/a_(b)', ['https://example.com/a_(b)', 'https://example.com/a_(b)']);
ok('(see https://example.com/a_(b)).', ['https://example.com/a_(b)', 'https://example.com/a_(b)']);
ok('"example.com/x"', ['example.com/x', 'https://example.com/x']);
ok('\u201chttps://example.com/x\u201d', ['https://example.com/x', 'https://example.com/x']);
ok('example.com...', ['example.com', 'https://example.com/']);
ok('is it example.com?', ['example.com', 'https://example.com/']);

// an @name inside of an address is a part of it
ok('https://nitter.net/@SoulReaver/1', ['https://nitter.net/@SoulReaver/1', 'https://nitter.net/@SoulReaver/1']);

// no addresses
for (const text of ['done.Then we go', 'done.Me too', 'That is it.In the end', 'version 0.1.65', '1.5.2', '3.14', 'README.md', 'run.sh', 'setup.py', 'files.zip', 'e.g. this', 'i.e. that', 'U.S.', 'a.b', 'paid.to him', 'hello...world', '.com', 'com', '192.168.1.1', 'http://192.168.1.1', 'localhost:80', 'http://localhost', '1.5.me', 'wait..com'])
  ok(text);
// files with a path or http in front are
ok('example.sh/x', ['example.sh/x', 'https://example.sh/x']);
ok('https://example.md', ['https://example.md', 'https://example.md/']);

// mail addresses, and other things that only look like one
for (const text of ['me@example.com', 'write to some.one@mail.example.com please', '@example.com', 'example.com@evil.org', '/home/me/example.com', 'C:\\example.com', 'x=example.com', 'example.com-old', 'example.com_old'])
  ok(text);

// nasty ones
for (const text of ['javascript:alert(1)', 'javascript://example.com/%0aalert(1)', 'data:text/html,x', 'file:///etc/passwd', 'ftp://example.com/x', 'intent://example.com/x', 'https://xmrbazaar.com@evil.com/', 'https://a:b@evil.com', 'https:\\\\evil.com', 'https://xmrb\u0430zaar.com', 'xmrb\u0430zaar.com', '\u0445mrbazaar.com', 'https://xmrbazaar.com\u3002evil.com', 'https://[::1]/', 'https://%65vil.com', 'https://', 'https://.com', 'https://a..com', 'https://-a.com', 'www.', 'https://ex\u200bample.com', 'https://0x7f.1', 'https://a.com:99999'])
  ok(text);
ok('https://example.com/<img src=x onerror=alert(1)>', ['https://example.com/', 'https://example.com/']);
ok('https://example.com\\@evil.com/');
ok('https://example.com/"onclick="x', ['https://example.com/', 'https://example.com/']);
ok('https://xmrbazaar.com.evil.com/', ['https://xmrbazaar.com.evil.com/', 'https://xmrbazaar.com.evil.com/']);
ok('xmrbazaar.com.evil.com', ['xmrbazaar.com.evil.com', 'https://xmrbazaar.com.evil.com/']);
ok('https://xn--80ak6aa92e.com', ['https://xn--80ak6aa92e.com', 'https://xn--80ak6aa92e.com/']);
ok('https://example.com/' + 'a'.repeat(3000));

// long texts don't hold up a page
const started = performance.now();
for (const piece of ['a.', 'a-', 'www.', 'https://', 'a.com/', '(', ').', 'a.b-', '.com', 'a'.repeat(63) + '.']) find(piece.repeat(Math.ceil(20000 / piece.length)));
const took = performance.now() - started;
took < 1500 ? good++ : (bad++, console.log('FAIL long texts took', took.toFixed(0), 'ms'));

console.log(good, 'ok', bad, 'bad');
process.exit(bad ? 1 : 0);
