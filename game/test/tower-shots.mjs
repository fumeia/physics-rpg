// Screenshots of the Tower for docs/shots/tower/ (deviceScaleFactor 2). Usage: node test/tower-shots.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname, out = new URL('../../docs/shots/tower/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function page(theme) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1&theme=${theme}`); await p.waitForFunction(() => !!window.__game);
  await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click());
  return p;
}
const quiet = (p, on) => p.evaluate((v) => { let st = document.getElementById('shot-quiet'); if (!st) { st = document.createElement('style'); st.id = 'shot-quiet'; document.head.appendChild(st); } st.textContent = v ? '#toast, .toast, .tw-lvup { display: none !important; }' : ''; }, on);
const shot = async (p, name) => { await quiet(p, true); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({ path: out + name }); await quiet(p, false); console.log('wrote', name); };
// some progress so the tower is not empty: the first two QM floors cleared, a few cards of floor 3 passed and one failed
const seed = (p) => p.evaluate(async () => { const g = window.__game; const qm = g.tower.towers().qm.filter((f) => f.kind === 'floor');
  for (const f of qm.slice(0, 2)) { await g.tower.enter(f.key, 'full'); const ids = g.tower.run().ids; for (const id of ids) g.finish(id, true, 5); g.tower.end('left'); }
  await g.tower.enter(qm[2].key, 'full'); const ids = g.tower.run().ids; ids.slice(0, 3).forEach((id) => g.finish(id, true, 5)); g.finish(ids[3], false, 0); g.tower.end('left'); });

const d = await page('dark'); await seed(d); await d.waitForTimeout(1500);
await d.evaluate(() => window.__game.tower.open('qm')); await d.waitForTimeout(600); await shot(d, '1-tower-qm.png');
// inside a floor: walk a few steps in
const f = await d.evaluate(() => window.__game.tower.towers().qm.filter((x) => x.kind === 'floor')[2].key);
await d.evaluate((k) => window.__game.tower.enter(k, 'full'), f); await d.waitForTimeout(1500);
await d.keyboard.down('KeyW'); await d.waitForTimeout(1300); await d.keyboard.up('KeyW'); await d.waitForTimeout(600);
await shot(d, '2-floor-crypt.png');
const duel = await d.evaluate(() => window.__game.world().interactables.find((x) => x.type === 'tw-door' && x.ref.sort === 'duel' && x.ref.state !== 'open')?.id);
if (duel) { await d.evaluate((id) => window.__game.tower.interact(id), duel); await d.waitForTimeout(600); await shot(d, '3a-weakness-rune.png'); await d.click('.tw-weak [data-rune="skip"]'); await d.waitForTimeout(1500); }
else { const any = await d.evaluate(() => window.__game.world().interactables.find((x) => x.type === 'tw-door')?.id); await d.evaluate((id) => window.__game.tower.interact(id), any); await d.waitForTimeout(1500); }
await shot(d, '3-door-card.png');
await d.evaluate(() => window.__game.close?.()); await d.evaluate(() => window.__game.tower.end('left')); await d.waitForTimeout(1200);
const boss = await d.evaluate(() => window.__game.tower.towers().qm.find((x) => x.kind === 'boss').key);
await d.evaluate((k) => { const g = window.__game; document.querySelector(`#tower [data-fl="${k}"]`)?.click(); }, boss); await d.waitForTimeout(300); await shot(d, '4a-boss-floor-card.png');
await d.evaluate((k) => window.__game.tower.enter(k, 'boss', { force: true }), boss); await d.waitForTimeout(1800);
await shot(d, '4-boss-floor-timer.png');
const l = await page('light'); await seed(l); await l.waitForTimeout(1500);
await l.evaluate(() => window.__game.tower.open('solid-state')); await l.waitForTimeout(600); await shot(l, '5-tower-light-ss.png');
await l.evaluate(() => window.__game.tower.open('qm')); await l.waitForTimeout(400); await shot(l, '5b-tower-light-qm.png');
await b.close(); server.close();
