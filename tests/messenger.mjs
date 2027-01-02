// The unseen messenger, which finds out who wrote: what it is asked, and that nobody you hide is named to it, because the site's own code
// runs right beside ours there. Needs Node and nothing else:
//
//   node tests/messenger.mjs
//
// listen.js and messenger.js are the real ones. The site's messenger and the browser are played.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
let good = 0, bad = 0;
const ok = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) good++; else { bad++; console.log('FAIL', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };

/** The site's messenger with these chats, and listen.js in it. asked: what reached the site's server, heard: what came into the page. */
function site(chats, { marks = false } = {}) {
  const asked = [], heard = [], world = { console, setTimeout, Date, Object, messenger_globals: { user_guid: 'me', prepared_private_key: 'k' }, message_store: {} };
  Object.assign(world, { addEventListener() {}, document: { getElementById: () => null }, WebSocket: class { constructor() { this.readyState = 1; } addEventListener() {} } });
  for (const [k, v] of Object.entries({ CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 })) world.WebSocket[k] = v;
  world.pgp_prepare_server_message = async (m) => m.content;
  world.pgp_decrypt_private_message = async (m) => ({ content: 'open ' + m.content });
  world.websocket_send_message = async (command) => {
    asked.push(command);
    if (command === 'fetch_convos_list') return { status: 'success', message: { content: chats.map((c) => ({ partner: c.chat, username: c.name, unread: c.unread, last_updated: c.at })) } };
    const chat = chats.find((c) => c.chat === command.split(' ')[1]);
    const content = [...Array(chat.unread)].map((_, i) => ({ id: i, sender: chat.chat, status: 'unread', content: `${chat.name} ${i}` }));
    if (marks) chat.unread = 0;
    return { status: 'success', message: { content } };
  };
  let answer = null;
  world.window = world; world.top = {}; world.bazaarShell = { framed: true, postMessage: (text) => answer?.(text) };
  vm.createContext(world); vm.runInContext(read('app/src/main/assets/listen.js'), world); vm.runInContext("new WebSocket('wss://x/ws/msg/')", world);
  return { asked, heard, look: (m, reply) => { heard.push(m); answer = reply; world.__bazaarShellLook(m.id, m.texts === true, m.check === true, String(m.only || '')); } };
}
/** messenger.js, with that page in its frame. */
async function look(page, wish) {
  let hear = null;
  const frame = { remove() {}, contentWindow: { postMessage: (m) => page.look(m, (text) => hear({ source: frame.contentWindow, origin: 'https://xmrbazaar.com', data: text })) } };
  const world = { Shell: { work: {}, tell() {} }, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {}, addEventListener: (_, f) => { hear = f; }, removeEventListener() {},
    document: { createElement: () => frame, body: { append: () => setImmediate(() => hear({ source: frame.contentWindow, origin: 'https://xmrbazaar.com', data: 'here' })) } } };
  vm.createContext(world); vm.runInContext(read('extension/messenger.js'), world);
  return world.Shell.work.chats({ chats: wish });
}
const CHATS = () => [{ chat: 'g-1', name: 'Alice', unread: 2, at: 30 }, { chat: 'g-2', name: 'Bob', unread: 1, at: 20 }, { chat: 'g-3', name: 'Carol', unread: 0, at: 10 }, { chat: 'group-9', name: '', unread: 4, at: 5 }];
const texts = (a) => a.chats.map((c) => [c.name, c.count, c.texts]);

{ const page = site(CHATS()), a = await look(page, { texts: true, check: false, skip: 'alice,Zoe' });
  ok('the texts of the others', texts(a), [['Alice', 2, []], ['Bob', 1, ['open Bob 0']]]); ok('a group counts', a.others, 4);
  ok('nobody you hide is named in the page', /alice|zoe/i.test(JSON.stringify(page.heard)), false); ok('and their chat is not opened', page.asked.filter((x) => x.startsWith('fetch_messages')), ['fetch_messages g-2 10 0']); }
{ const page = site(CHATS()), a = await look(page, { texts: true, check: false, skip: '' }); ok('nobody hidden', texts(a), [['Alice', 2, ['open Alice 0', 'open Alice 1']], ['Bob', 1, ['open Bob 0']]]); }
{ const page = site(CHATS()), a = await look(page, { texts: false, check: false, skip: 'alice' }); ok('only who wrote: one question', [texts(a), page.heard.length, page.asked], [[['Alice', 2, []], ['Bob', 1, []]], 1, ['fetch_convos_list']]); }
{ const page = site(CHATS()), a = await look(page, { texts: true, check: false, skip: 'alice,bob' }); ok('all of them hidden: no text is asked for', [texts(a), page.heard.length], [[['Alice', 2, []], ['Bob', 1, []]], 1]); }
{ const page = site(CHATS(), { marks: true }), a = await look(page, { texts: true, check: true, skip: 'alice' }); ok('reading that counts as read is noticed', [a.marks, page.asked.filter((x) => x.startsWith('fetch_messages')).length], [true, 1]); }
{ const page = site(CHATS()), a = await look(page, { texts: true, check: true, skip: '' }); ok('and reading that does not', a.marks, false); }
{ const many = [...Array(12)].map((_, i) => ({ chat: 'n' + i, name: 'N' + i, unread: 1, at: i })), page = site(many); await look(page, { texts: true, check: false, skip: 'n11' }); ok('the newest eight at most', page.asked.filter((x) => x.startsWith('fetch_messages')).length, 8); }
// the app asks the same two questions, see look() in InstantListener.kt
{ const kotlin = read('app/src/main/java/app/bazaarshell/InstantListener.kt'), at = kotlin.indexOf('suspend fun look('), body = kotlin.slice(at, kotlin.indexOf('private fun read(', at)); ok('the app names nobody either', [/ask\([^)]*skip/.test(body), (body.match(/ask\("__bazaarShellLook"/g) || []).length], [false, 2]); }
console.log(good, 'ok', bad, 'bad');
process.exit(bad ? 1 : 0);
