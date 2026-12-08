// Screenshots of the Phase 4 tarot look for docs/shots/style/ (deviceScaleFactor 2). Usage: node test/style-shots.mjs [only-prefix]
import { createServer } from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname, out = new URL('../../docs/shots/style/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const only = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function page(theme, o = {}) {
  const p = await b.newPage({ viewport: { width: o.w || 1440, height: o.h || 900 }, deviceScaleFactor: 2, hasTouch: !!o.touch, isMobile: !!o.touch });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1${o.hub ? '&hub=1' : ''}&theme=${theme}`); await p.waitForFunction(() => !!window.__game, null, { timeout: 90000 });
  await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('tut-skip')?.click());
  // some progress so bars and rings are not empty
  await p.evaluate(async () => { const g = window.__game, T = g.tower.towers();
    for (const [c, n] of [['qm', 2], ['solid-state', 1]]) for (const f of T[c].filter((x) => x.kind === 'floor').slice(0, n)) { await g.tower.enter(f.key, 'full'); const ids = g.tower.run().ids; ids.forEach((id, i) => g.finish(id, i !== 3, 5)); g.tower.end('left'); }
  });
  await p.waitForTimeout(1200);
  return p;
}
const quiet = (p, on) => p.evaluate((v) => { let st = document.getElementById('shot-quiet'); if (!st) { st = document.createElement('style'); st.id = 'shot-quiet'; document.head.appendChild(st); } st.textContent = v ? '#toast, .tw-lvup, #tour-chip, #brk-offer { display: none !important; }' : ''; }, on);
const want = (name) => !only || name.startsWith(only);
const shot = async (p, name) => { await quiet(p, true); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: out + name }); await quiet(p, false); console.log('wrote', name); };
const room = async (p) => { await p.evaluate(() => { window.__game.hub?.isOpen?.() && document.getElementById('btn-hub').click(); }); await p.evaluate(() => window.__game.loadRoom('qm', 'tunneling-bridge')); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('tut-skip')?.click()); };

const d = await page('dark');
if (want('1')) { // a card fight: a door card opened on a tower floor
  const f = await d.evaluate(() => window.__game.tower.towers().qm.filter((x) => x.kind === 'floor')[2].key);
  await d.evaluate((k) => window.__game.tower.enter(k, 'full'), f); await d.waitForTimeout(1500);
  await d.keyboard.down('KeyW'); await d.waitForTimeout(900); await d.keyboard.up('KeyW');
  await shot(d, '1a-corridor.png');
  { const its = await d.evaluate(() => window.__game.world().interactables.filter((x) => x.type === 'tw-door').map((x) => ({ id: x.id, x: x.pos.x, z: x.pos.z })));
    const r = its.find((x) => x.x > 0) || its[0]; await d.evaluate((q) => window.__game.teleport(-q.x * 0.15, q.z, q.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0.42), r); await d.waitForTimeout(1200); await shot(d, '1d-plaque-close.png');
    const l = its.find((x) => x.x < 0); if (l) { await d.evaluate((q) => window.__game.teleport(-q.x * 0.15, q.z, Math.PI / 2, 0.42), l); await d.waitForTimeout(1200); await shot(d, '1e-plaque-close-left.png'); }
    await d.evaluate((q) => window.__game.teleport(0, q.z + 3, 0, 0), r); await d.waitForTimeout(600); }
  const door = await d.evaluate(() => window.__game.world().interactables.find((x) => x.type === 'tw-door' && x.ref.sort === 'swarm')?.id || window.__game.world().interactables.find((x) => x.type === 'tw-door')?.id);
  await d.evaluate((id) => window.__game.tower.interact(id), door); await d.waitForTimeout(800);
  await d.evaluate(() => document.querySelector('.tw-weak [data-rune="skip"]')?.click()); await d.waitForTimeout(1200);
  await shot(d, '1-card-fight.png');
  await d.evaluate((id) => { window.__game.close(); window.__game.finish(id.replace('tw-door:', ''), true, 5); }, door); await d.waitForTimeout(2500);
  // look at the opened door from across the corridor
  await d.evaluate((id) => { const g = window.__game, it = g.world().interactables.find((x) => x.id === id); const p = it.pos; g.teleport(-p.x * 0.6, p.z + 2.2, p.x > 0 ? -0.75 : 0.75, 0); }, door); await d.waitForTimeout(1500);
  await shot(d, '1b-floor-open-door.png');
  await d.evaluate(() => window.__game.tower.end('left')); await d.waitForTimeout(1000);
  await d.evaluate(() => window.__game.tower.open('qm')); await d.waitForTimeout(600); await shot(d, '1c-tower-boss-icons.png');
  await d.keyboard.press('Escape'); await d.waitForTimeout(300);
}
await room(d);
if (want('2')) { await d.evaluate(() => window.__game.open('qm-tunnel-c1')); await d.waitForTimeout(1200); await shot(d, '2-battle.png'); await d.evaluate(() => window.__game.close()); }
if (want('8')) { await d.evaluate(() => window.__game.open('qm-tunnel-Q1')); await d.waitForTimeout(1200); await shot(d, '8-room-hud-question.png'); await d.evaluate(() => window.__game.close()); }
if (want('4')) { await d.click('#btn-fx'); await d.waitForTimeout(800); await shot(d, '4-formulas.png'); await d.click('#btn-fx'); }
if (want('3')) { await d.evaluate(() => window.__game.hub.open()); await d.click('[data-hb="today"]'); await d.waitForTimeout(500); await d.click('.cp-suit[data-tab="progress"]'); await d.waitForTimeout(500); await shot(d, '3-ledger-progress.png');
  await d.click('.cp-suit[data-tab="today"]'); await d.waitForTimeout(400); await shot(d, '3b-ledger-run.png'); }
if (want('5')) { await d.evaluate(() => window.__game.hub.open()); await d.click('[data-portal="forge"]'); await d.waitForTimeout(600); await shot(d, '5-forge.png'); }
if (want('6')) { await d.evaluate(() => window.__game.hub.open()); await d.click('[data-portal="exam"]'); await d.waitForTimeout(800); await shot(d, '6-exam-hall.png'); }
if (want('7')) { await d.keyboard.press('Escape'); await d.evaluate(() => { if (window.__game.hub.isOpen()) document.getElementById('btn-hub').click(); }); await d.waitForTimeout(300); await d.click('#btn-gear'); await d.waitForTimeout(500); await shot(d, '7-settings.png'); }
await d.close();
if (want('9')) { const m = await page('dark', { w: 390, h: 844, touch: true, hub: true }); await m.evaluate(() => window.__game.hub.open()); await m.waitForTimeout(600); await shot(m, '9-hub-phone.png');
  await m.evaluate(() => { const h = document.getElementById('hub'); h.scrollTop = h.scrollHeight; }); await m.waitForTimeout(300); await shot(m, '9b-hub-phone-yard.png'); await m.close(); }
if (want('10') || want('11')) { const l = await page('light'); await room(l);
  if (want('10')) { await l.evaluate(() => window.__game.open('qm-tunnel-c1')); await l.waitForTimeout(1200); await shot(l, '10-light-battle.png'); await l.evaluate(() => window.__game.close()); }
  if (want('11')) { await l.evaluate(() => window.__game.hub.open()); await l.click('[data-hb="today"]'); await l.waitForTimeout(500); await l.click('.cp-suit[data-tab="progress"]'); await l.waitForTimeout(500); await shot(l, '11-light-ledger.png'); }
}
await b.close(); server.close();
