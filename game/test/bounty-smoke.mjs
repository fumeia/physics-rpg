// Bounty windows (and the other tower working windows): a visible × closes them, Esc closes them, and they are docked on the right
// without a backdrop, so B or the Formulas button opens the formula drawer beside them (1440x900: side by side, both readable;
// phone width: the drawer comes on top, B again goes back to the bounty).
// Usage: node test/bounty-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
// the window a bounty step opened: a tower popup, a docked practice page, or the card panel
const WIN = () => { const vis = (el) => !!el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== 'none';
  const m = document.querySelector('.tw-modal'); if (m) return { kind: 'modal', sel: '.tw-modal .tw-mcard', x: '.tw-modal .tw-mx' };
  const o = document.getElementById('overlay'); if (vis(o)) return { kind: o.classList.contains('dock') ? 'page' : 'overlay', sel: '#overlay .ov-card', x: '#ov-close' };
  const s = document.getElementById('side'); if (!s.classList.contains('hidden')) return { kind: 'panel', sel: '#side', x: '#close' };
  return null; };
const rect = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width, h: r.height }; };
const onTop = ([sel, x, y]) => { const e = document.querySelector(sel); const h = document.elementFromPoint(x, y); return !!e && !!h && (e === h || e.contains(h)); };
for (const [W, H, phone] of [[1440, 900, false], [390, 844, true]]) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
  await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click());
  const T = (f, a) => p.evaluate(f, a), tag = `${W}px`;
  const n = await T(() => { window.__game.hub.open('spread'); return document.querySelectorAll('#hub .hb-bounty[data-bounty]').length; }); await p.waitForTimeout(300);
  ck(`${tag}: the Camp shows bounties`, n >= 1, n);
  for (let k = 0; k < n; k++) {
    await T(() => window.__game.hub.open('spread')); await p.waitForTimeout(300);
    const bid = await T((k) => document.querySelectorAll('#hub .hb-bounty[data-bounty]')[k].dataset.bounty, k);
    await T((k) => document.querySelectorAll('#hub .hb-bounty[data-bounty]')[k].click(), k); await p.waitForTimeout(900);
    const w = await T(`(${WIN})()`); if (!w) { ck(`${tag} bounty ${k + 1}: opens a window`, false); continue; }
    const xr = await T(`(${rect})(${JSON.stringify(w.x)})`);
    ck(`${tag} bounty ${k + 1} (${w.kind}): a visible × in the top-right corner`, !!xr && xr.w >= 24 && xr.r > W * (phone ? 0.75 : 0.85) && xr.t < 70 && await T(`(${onTop})(${JSON.stringify([w.x, xr.l + xr.w / 2, xr.t + xr.h / 2])})`), JSON.stringify(xr));
    ck(`${tag} bounty ${k + 1}: no full-screen backdrop (docked working window)`, w.kind !== 'overlay' && (await T(`(${rect})(${JSON.stringify(w.sel)})`)).l > (phone ? -1 : W * 0.3));
    await p.keyboard.press('KeyB'); await p.waitForTimeout(300);
    const cx = await T(() => { const r = document.getElementById('cx').getBoundingClientRect(); return { open: !document.getElementById('cx').classList.contains('hidden'), r: r.right, w: r.width, text: document.getElementById('cx').innerText.length }; });
    const wr = await T(`(${rect})(${JSON.stringify(w.sel)})`);
    if (!phone) ck(`${tag} bounty ${k + 1}: B opens the formulas beside it, both readable`, cx.open && cx.text > 200 && cx.r <= wr.l + 2 && cx.w >= 380 && wr.w >= 500 && await T(`(${onTop})(${JSON.stringify(['#cx', cx.r / 2, H / 2])})`) && await T(`(${onTop})(${JSON.stringify([w.sel, wr.l + wr.w / 2, H / 2])})`), JSON.stringify({ cx, wr }));
    else { ck(`${tag} bounty ${k + 1}: B brings the formulas on top`, cx.open && cx.text > 200 && await T(`(${onTop})(${JSON.stringify(['#cx', 100, H / 2])})`), JSON.stringify(cx));
      await p.keyboard.press('KeyB'); await p.waitForTimeout(300); ck(`${tag} bounty ${k + 1}: B again goes back to the bounty`, await T(() => document.getElementById('cx').classList.contains('hidden')) && await T(`(${onTop})(${JSON.stringify([w.sel, W / 2, H / 2])})`)); }
    if (!phone) { const want = await T((id) => window.__game.tower.bounties().find((x) => x.id === id)?.cid, bid);
      if (want) { const t = await T(() => document.getElementById('cx-title').textContent), names = { qm: /quantum/i, 'solid-state': /solid/i, astrophysics: /astro/i };
        ck(`${tag} bounty ${k + 1}: the formulas follow the bounty's course (${want})`, names[want]?.test(t), t); } }
    if (!(await T(() => document.getElementById('cx').classList.contains('hidden')))) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
    if (k === 0) { await p.click(w.x); await p.waitForTimeout(400); ck(`${tag} bounty ${k + 1}: × closes it`, !(await T(`(${WIN})()`)), JSON.stringify(await T(`(${WIN})()`))); }
    else { await p.keyboard.press('Escape'); await p.waitForTimeout(400); ck(`${tag} bounty ${k + 1}: Esc closes it`, !(await T(`(${WIN})()`)), JSON.stringify(await T(`(${WIN})()`))); }
    if (!phone && k === 0) await p.screenshot({ path: '/tmp/shots/bounty-formulas.png' }).catch(() => {});
  }
  ck(`${tag}: no page errors`, errs.length === 0, errs.slice(0, 3).join(' | '));
  await p.close();
}
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
