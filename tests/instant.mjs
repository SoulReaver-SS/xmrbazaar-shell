// How the unseen messenger page (listen.js) keeps the connection for instant messages. Needs Node and nothing else:
//
//   node tests/instant.mjs
//
// It runs the real file with a made up site around it: a socket that notes what is sent, and functions that only mark what the site's
// own would sign. What happens while a phone really sleeps can only be seen on one.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const code = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/listen.js'), 'utf8');

function open({ key = 'my key' } = {}) {
  const told = [], sockets = [], timers = [];
  let now = 1e12;
  class WebSocket {
    constructor() { this.readyState = 1; this.sent = []; this.on = []; sockets.push(this); }
    addEventListener(name, f) { if (name === 'message') this.on.push(f); }
    send(text) { this.sent.push(JSON.parse(text)); }
    says(data) { this.on.forEach((f) => f({ data: typeof data === 'string' ? data : JSON.stringify(data) })); }
  }
  const world = {
    WebSocket, console: { warn() {} }, document: {}, addEventListener() {}, bazaarShell: { postMessage: (text) => told.push(text) },
    setTimeout: (f, ms, ...rest) => timers.push({ at: now + ms, run: () => f(...rest) }), Date: { now: () => now },
    messenger_globals: { user_guid: 'me', prepared_private_key: key }, message_store: { them: { username: 'Someone' } },
    pgp_prepare_server_message: async (message, keys) => ({ ...message, signed: keys.sender_prv }), pgp_decrypt_private_message: async () => ({ content: 'Hello' }),
  };
  world.window = world.top = world;
  vm.runInNewContext(code, world);
  const connect = () => new world.WebSocket('wss://site/ws/msg/');
  const rest = () => new Promise((done) => setImmediate(done));
  return {
    world, told, connect, socket: connect(), rest,
    ping: async (number) => { world.__bazaarShellPing(number); await rest(); },
    pass: async (ms) => { now += ms; timers.splice(0).forEach((t) => (t.at <= now ? t.run() : timers.push(t))); await rest(); },
  };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const PING = { sender: 'me', recipient: 'server', content: 'ping', signed: 'my key' }, PUSH = { id: 999999, sender: 'them', message: { id: 7, sender: 'them', recipient: 'me', content: 'secret' } };
const MESSAGE = 'message:{"name":"Someone","chat":"them","text":"Hello"}';
const TESTS = {
  'one signed ping goes out, the one the site sends itself, and nothing else': async () => {
    const p = open(); await p.ping(1); p.socket.says({ id: 5, sender: 'server', message: 'pong' }); await p.pass(60000);
    return same(p.socket.sent, [PING]);
  },
  'the app hears of the answer once, and not before it is there': async () => {
    const p = open(); await p.ping(1); const before = [...p.told];
    p.socket.says({ id: 5, sender: 'server' }); p.socket.says({ id: 6, sender: 'server' });
    return same([before, p.told], [['here'], ['here', 'pong:1']]);
  },
  'an answer that is no JSON counts too': async () => { const p = open(); await p.ping(1); p.socket.says('pong'); return same(p.told, ['here', 'pong:1']); },
  'what came before the ping is no answer to it': async () => { const p = open(); p.socket.says({ id: 5 }); await p.ping(1); return same(p.told, ['here']); },
  'a message goes to the app before the answer does': async () => {
    const p = open(); await p.ping(1); p.socket.says(PUSH); p.socket.says({ id: 5, sender: 'server' }); const before = [...p.told];
    await p.pass(1500);
    return same([before, p.told], [['here'], ['here', MESSAGE, 'pong:1']]);
  },
  'a second ping counts instead of one that got no answer': async () => { const p = open(); await p.ping(1); await p.ping(2); p.socket.says({ id: 5 }); return same(p.told, ['here', 'pong:2']); },
  'a closed connection gets no ping': async () => { const p = open(); p.socket.readyState = 3; await p.ping(1); return same([p.socket.sent, p.told], [[], ['here']]); },
  'an old connection can\'t answer for the new one': async () => { const p = open(), now = p.connect(); await p.ping(1); p.socket.says({ id: 5 }); return same([p.socket.sent, now.sent, p.told], [[], [PING], ['here']]); },
  'without the recovery code nothing is sent': async () => { const p = open({ key: null }); await p.ping(1); return same([p.socket.sent, p.told], [[], ['here']]); },
  'five silent minutes still mean a dead line, and an answer starts them over': async () => {
    const p = open(), alive = () => p.world.__bazaarShellAlive(); await p.pass(290000); const early = alive(); await p.ping(1); p.socket.says({ id: 5 });
    await p.pass(290000); const later = alive(); await p.pass(20000); return same([early, later, alive()], [true, true, false]);
  },
  'the old way sends nothing by itself, and messages arrive as before': async () => { const p = open(); p.socket.says(PUSH); await p.pass(1500); return same([p.socket.sent, p.told], [[], ['here', MESSAGE]]); },
};
let bad = 0;
for (const [name, run] of Object.entries(TESTS)) {
  const fine = await run().catch((e) => (console.log(e), false));
  if (!fine) bad++;
  console.log(fine ? 'ok  ' : 'FAIL', name);
}
process.exit(bad ? 1 : 0);
