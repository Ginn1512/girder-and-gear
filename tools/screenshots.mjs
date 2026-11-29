// Takes the entry's screenshots: serves game/ on a local port, opens each ?shot= scene in
// headless Chromium at 1280 x 720, waits for window.__shotReady and saves a JPEG under
// screenshots/ (each under 256 KiB, as the gate asks). Also reports any console error.
//   node tools/screenshots.mjs            (needs the `playwright` package and its Chromium)
import { createServer } from 'node:http';
import { readFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = fileURLToPath(new URL('..', import.meta.url));
const root = join(here, 'game');
const out = join(here, 'screenshots');
const SHOTS = [['1-bridge-fails.jpg', 'failure'], ['2-kiln-collapse.jpg', 'collapse'], ['3-rover-editor.jpg', 'roverBuild'], ['4-lob-job-done.jpg', 'lobResult']];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html';
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const port = server.address().port;

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await mkdir(out, { recursive: true });
for (const [file, scene] of SHOTS.slice(0, Number(process.env.SHOT_COUNT ?? SHOTS.length))) {
  await page.goto(`http://127.0.0.1:${port}/index.html?shot=${scene}`);
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
  const jpg = await page.screenshot({ type: 'jpeg', quality: Number(process.env.SHOT_QUALITY ?? 84) });
  await writeFile(join(out, file), jpg);
  console.log(`${file}: ${(await stat(join(out, file))).size} bytes`);
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
