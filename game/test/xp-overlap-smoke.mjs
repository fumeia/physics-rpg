// The "+N XP" pop and the level/XP readout must never overlap a button: hub (desktop and phone), room HUD, room with the
// exercise panel, tower overview, tower floor. Samples the pop through its whole animation and writes proof screenshots
// to docs/shots/style/xp-*.png. Usage: node test/xp-overlap-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname, out = new URL('../../docs/shots/style/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0; const ck = (n, c, extra = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + extra}`); };
async function page(o = {}) {
  const p = await b.newPage({ viewport: { width: o.w || 1440, height: o.h || 900 }, deviceScaleFactor: o.shots ? 2 : 1, hasTouch: !!o.touch, isMobile: !!o.touch });
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1&theme=${o.theme || 'dark'}`); await p.waitForFunction(() => !!window.__game, null, { timeout: 90000 });
  await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('tut-skip')?.click());
  return p;
}
// earn XP for real (an unpassed lesson card) and sample the pop; returns the overlaps found
const ids = { n: 0 };
async function earnAndCheck(p, name, shot) {
  await p.evaluate((n) => window.__game.addXp(n), 9 + ids.n++);
  const hits = new Set(); let seen = 0;
  for (let t = 0; t < 6; t++) {
    const r = await p.evaluate(() => {
      const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && (e.classList.contains('xpfloat') || +s.opacity > 0.05) && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
      const isTop = (e, r) => { const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const h = document.elementFromPoint(x, y); return !h || e.contains(h) || h.contains(e) || h.classList.contains('xpfloat'); };
      const name = (e) => e.id ? '#' + e.id : (e.dataset.hb ? `[data-hb=${e.dataset.hb}]` : e.className.baseVal !== undefined ? 'svg' : '.' + String(e.className).split(' ').join('.'));
      const pops = [...document.querySelectorAll('.xpfloat')].filter(vis);
      const readouts = [...document.querySelectorAll('#xp, .tw-lv')].filter(vis);
      const btns = [...document.querySelectorAll('button, .hud-btn, #reviews.review')].filter((e) => vis(e) && isTop(e, e.getBoundingClientRect()));
      const ov = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
      const res = [];
      for (const x of [...pops, ...readouts]) { const a = x.getBoundingClientRect(); for (const bt of btns) { if (bt.contains(x) || x.contains(bt)) continue; if (ov(a, bt.getBoundingClientRect())) res.push(`${x.classList.contains('xpfloat') ? 'pop' : name(x)} x ${name(bt)}`); } }
      for (const x of pops) { const a = x.getBoundingClientRect(); for (const rd of readouts) if (ov(a, rd.getBoundingClientRect())) res.push(`pop x readout ${name(rd)}`); if (a.top < 0 || a.bottom > innerHeight || a.left < 0 || a.right > innerWidth) res.push('pop off screen'); }
      return { res, pops: pops.length };
    });
    r.res.forEach((x) => hits.add(x)); seen += r.pops;
    if (t === 1 && shot) await p.screenshot({ path: out + shot });
    await p.waitForTimeout(200);
  }
  ck(`${name}: the XP pop shows`, seen > 0);
  ck(`${name}: XP pop and readout overlap no button`, hits.size === 0, [...hits].join(', '));
}

const d = await page({ shots: true });
await d.evaluate(() => window.__game.loadRoom('qm', 'tunneling-bridge')); await d.waitForTimeout(1500); await d.evaluate(() => document.getElementById('tut-skip')?.click());
await earnAndCheck(d, 'room HUD', 'xp-1-room-hud.png');
await d.evaluate(() => window.__game.open('qm-tunnel-Q1')); await d.waitForTimeout(800);
await earnAndCheck(d, 'room with the exercise panel', 'xp-2-room-panel.png'); await d.evaluate(() => window.__game.close());
await d.evaluate(() => window.__game.hub.open()); await d.waitForTimeout(600);
await earnAndCheck(d, 'hub', 'xp-3-hub.png');
await d.evaluate(() => window.__game.tower.open('qm')); await d.waitForTimeout(600);
await earnAndCheck(d, 'tower overview', 'xp-4-tower.png');
const f = await d.evaluate(() => window.__game.tower.towers().qm.filter((x) => x.kind === 'floor')[0].key);
await d.evaluate((k) => window.__game.tower.enter(k, 'full'), f); await d.waitForTimeout(1500);
await earnAndCheck(d, 'tower floor', 'xp-5-tower-floor.png');
await d.evaluate(() => window.__game.tower.end('left')); await d.close();
for (const [w, h] of [[1024, 700], [820, 1180]]) { const m = await page({ w, h }); await m.evaluate(() => window.__game.hub.open()); await m.waitForTimeout(500); await earnAndCheck(m, `hub ${w}x${h}`); await m.close(); }
const m = await page({ w: 390, h: 844, touch: true, shots: true });
await m.evaluate(() => window.__game.hub.open()); await m.waitForTimeout(600);
await earnAndCheck(m, 'hub on a phone', 'xp-6-hub-phone.png');
await m.evaluate(() => document.getElementById('btn-hub')?.click() || window.__game.hub.open()); await m.evaluate(() => { document.querySelector('[data-hb="walk"]')?.click(); }); await m.waitForTimeout(800);
await earnAndCheck(m, 'room HUD on a phone', 'xp-7-room-phone.png');
await b.close(); server.close();
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
