// Still image of the home hero (assets/hero/poster.jpg): shown instead of the 3D in browsers without WebGL
// (and without the script). By default: the end of the opening shot, the whole jet on its stand.
// Run after changing the scene: node tools/hero-poster.mjs (needs Google Chrome and Node 22+).
// node tools/hero-poster.mjs <scene 1-6> <file.jpg> [seconds] saves another scene (1 is the opening, 2-5 the apps, 6 Ops Sched), at a given moment, somewhere else.
// It serves the site on a free local port, opens /?poster (scene only, no animation) in headless Chrome,
// waits until the scene says it is drawn, and saves a 1600x900 JPEG.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, dirname, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCENE = process.argv[2] || '1';
const OUT = process.argv[3] || join(ROOT, 'assets', 'hero', 'poster.jpg');
const AT = process.argv[4] ? `&at=${encodeURIComponent(process.argv[4])}` : '';
// optional fifth argument: more of the query string, e.g. ops=flap
const EXTRA = process.argv[5] ? `&${process.argv[5]}` : '';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.json': 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(join(tmpdir(), 'hero-poster-'));
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1600,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });

try {
  // Chrome prints the DevTools address on stderr
  const wsBrowser = await new Promise((resolve, reject) => {
    let buf = '';
    chrome.stderr.on('data', (d) => { buf += d; const m = buf.match(/ws:\/\/[^\s]+/); if (m) resolve(m[0]); });
    setTimeout(() => reject(new Error('Chrome did not start')), 20000);
  });
  const port = new URL(wsBrowser).port;
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const waiting = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.enable');
  await send('Page.navigate', { url: `${site}/?poster&scene=${SCENE}${AT}${EXTRA}` });
  const until = Date.now() + 120000;
  for (;;) {
    const r = await send('Runtime.evaluate', { expression: 'document.documentElement.dataset.heroReady || ""', returnByValue: true });
    if (r.result?.result?.value === '1') break;
    if (Date.now() > until) throw new Error('The scene never finished drawing');
    await sleep(500);
  }
  await sleep(1500);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1600, height: 900, scale: 1 } });
  await writeFile(OUT, Buffer.from(shot.result.data, 'base64'));
  console.log(OUT + ' written');
  ws.close();
} finally {
  chrome.kill();
  server.close();
  await sleep(300);
  await rm(profile, { recursive: true, force: true });
}
