// Prime Shifa WhatsApp gateway: links to one WhatsApp number (QR / pairing code) and sends
// messages when the website's backend calls POST /send. Unofficial; use a spare number.
import http from 'node:http';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';

const PORT = Number(process.env.PORT ?? 3000);
const API_KEY = process.env.GATEWAY_KEY;
const PAIR_PHONE = (process.env.PAIR_PHONE ?? '').replace(/\D/g, ''); // optional: link by 8-letter code instead of QR
const AUTH_DIR = process.env.AUTH_DIR ?? './auth';
if (!API_KEY || API_KEY.length < 16) {
  console.error('Set GATEWAY_KEY to a long random secret (16+ characters).');
  process.exit(1);
}

const log = pino({ level: 'warn' });
let sock = null;
let ready = false;

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();
  sock = makeWASocket({ version, auth: state, logger: log, printQRInTerminal: false, browser: ['Prime Shifa', 'Chrome', '1.0'] });
  sock.ev.on('creds.update', saveCreds);

  if (!state.creds.registered && PAIR_PHONE) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PAIR_PHONE);
        console.log(`\nPairing code: ${code}\nWhatsApp > Linked devices > Link with phone number instead\n`);
      } catch (e) {
        console.error('Could not get pairing code:', e?.message);
      }
    }, 3000);
  }

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr && !PAIR_PHONE) {
      console.log('\nScan this QR: WhatsApp > Linked devices > Link a device\n');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') {
      ready = true;
      console.log('WhatsApp connected.');
    }
    if (connection === 'close') {
      ready = false;
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        console.error('Logged out from the phone. Delete the auth folder and restart to link again.');
        process.exit(1);
      }
      console.log('Connection closed, reconnecting...');
      setTimeout(connect, 3000);
    }
  });
}

// One message at a time with a small random delay, which looks more natural to WhatsApp.
let chain = Promise.resolve();
function enqueue(job) {
  const run = chain.then(job);
  chain = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1500 + Math.random() * 2500)));
  return run;
}

async function send(to, text) {
  if (!ready || !sock) throw new Error('WhatsApp is not connected');
  const digits = String(to).replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) throw new Error('Invalid phone number');
  const [found] = (await sock.onWhatsApp(digits)) ?? [];
  if (!found?.exists) throw new Error('That number is not on WhatsApp');
  await sock.sendMessage(found.jid, { text });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 20_000) reject(new Error('Body too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

http
  .createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/health') return json(res, 200, { ok: true, connected: ready });
      if (req.method === 'POST' && req.url === '/send') {
        if (req.headers['x-api-key'] !== API_KEY) return json(res, 401, { ok: false, error: 'unauthorized' });
        const { to, text } = JSON.parse((await readBody(req)) || '{}');
        if (!to || !text || String(text).length > 2000) return json(res, 400, { ok: false, error: 'to and text required' });
        await enqueue(() => send(to, String(text)));
        return json(res, 200, { ok: true });
      }
      json(res, 404, { ok: false, error: 'not found' });
    } catch (e) {
      json(res, 502, { ok: false, error: e?.message ?? 'failed' });
    }
  })
  .listen(PORT, () => console.log(`Gateway listening on :${PORT}`));

connect();
