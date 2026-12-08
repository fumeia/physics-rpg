// The Tower in the browser: overview by key U, a floor as a 3D crypt, a door opens its card, a wrong answer costs a heart,
// a right one unseals the door, the weakness rune pick before a Duel, a boss floor with its timer, the campaign's Tower tab.
// Usage: node test/tower-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click());
const T = (f, a) => p.evaluate(f, a);

// overview
await p.keyboard.press('KeyT'); await p.waitForTimeout(500);
ck('the T key opens the tower overview', await p.isVisible('#tower .tw-col'));
const qm = await T(() => window.__game.tower.towers().qm);
ck('one floor per topic, boss floors between, a crown on top', qm.filter((f) => f.kind === 'floor').length >= 15 && qm.some((f) => f.kind === 'boss') && qm.at(-1).kind === 'crown', qm.length);
ck('three course tabs, three hearts, the assist toggle', await T(() => document.querySelectorAll('#tower [data-twc]').length === 3 && document.querySelectorAll('#tower .tw-top .tw-hearts i:not(.lost)').length === 3 && document.querySelectorAll('#tower [data-assist]').length === 3));
ck('every floor has a row in the tower', await T((n) => document.querySelectorAll('#tower [data-fl]').length === n, qm.length));
ck('the floor card shows attack sorts (in its quest chain) and session options', await T(() => document.querySelectorAll('#tower .tw-sort, #tower .tw-qs:not(.stop)').length >= 1 && document.querySelectorAll('#tower .tw-qs.stop').length >= 1 && !!document.querySelector('#tower [data-twgo="full"]') && !!document.querySelector('#tower [data-twgo="one"]')));
await p.click('#tower [data-twc="astrophysics"]'); await p.waitForTimeout(200);
ck('switching course redraws the tower', await T(() => document.getElementById('tower').classList.contains('c-astrophysics')));
await p.click('#tower [data-twc="qm"]'); await p.waitForTimeout(200);

// a full floor
const f1 = qm[0].key;
await p.click(`#tower [data-fl="${f1}"]`); await p.waitForTimeout(150); await p.click(`#tower [data-twgo="full"][data-twf="${f1}"]`); await p.waitForTimeout(2000);
ck('entering a floor walks into the 3D crypt with the floor HUD', await T(() => window.__game.tower.inFloor() && !!document.querySelector('#tw-hud .tw-htl') && getComputedStyle(document.getElementById('tower')).display === 'none'));
const doors = await T(() => window.__game.world().interactables.filter((x) => x.type === 'tw-door').map((x) => ({ id: x.ref.id, sort: x.ref.sort })));
ck('one sealed door per card of the floor', doors.length >= 3 && await T(() => window.__game.tower.run().ids.length) >= doors.length, doors.length);
const plain = doors.find((d) => !['duel', 'boss'].includes(d.sort));
await T((id) => window.__game.tower.interact(`tw-door:${id}`), plain.id); await p.waitForTimeout(1200);
ck('opening a door opens its card', await T(() => /show|open/.test(document.getElementById('panel')?.className || '') || document.body.classList.contains('p-side') || !!document.querySelector('#panel .bt-card, #panel h2, #panel h3')));
// the ⤢ button fills the screen with the card and a second click restores it (it used to only shift the panel to the left)
{ const w0 = await T(() => document.getElementById('side').getBoundingClientRect().width); await p.click('#side-max'); await p.waitForTimeout(200);
  const r = await T(() => { const b = document.getElementById('side').getBoundingClientRect(); return { l: b.left, w: b.width, h: b.height }; });
  ck('the card panel ⤢ fills the screen', r.l <= 1 && r.w >= 1270 && r.h >= 790, JSON.stringify(r));
  await p.click('#side-max'); await p.waitForTimeout(200); ck('a second ⤢ restores the panel', Math.abs(await T(() => document.getElementById('side').getBoundingClientRect().width) - w0) < 2); }
const h0 = await T(() => window.__game.tower.run().hearts);
await T((id) => window.__game.finish(id, false, 0), plain.id); await p.waitForTimeout(300);
ck('a failed card costs a heart', await T(() => window.__game.tower.run().hearts) === h0 - 1 && await T(() => document.querySelectorAll('#tw-hud .tw-hearts i.lost').length) === 1);
await T((id) => window.__game.finish(id, false, 0), plain.id); await p.waitForTimeout(300);
ck('the same card costs at most one heart per run', await T(() => window.__game.tower.run().hearts) === h0 - 1);
await T((id) => window.__game.finish(id, true, 10), plain.id); await p.waitForTimeout(600);
await T(() => window.__game.close?.()); await p.waitForTimeout(150);
ck('clearing the card unseals its door the moment the panel closes, with a burst', await T((id) => window.__game.tower.crypt().doorState(id) === 'open' && window.__game.tower.crypt().bursts() > 0, plain.id));
ck('the door swings open', await p.waitForFunction((id) => window.__game.tower.crypt().doorOpen(id) > 0.8, plain.id, { timeout: 6000 }).then(() => true, () => false)); // frame-rate bound: wait for it
ck('the HUD counts the cleared door', /1 of \d+/.test(await p.textContent('#tw-hud .tw-htl')));
// bug: cards finished by a path that sends no 'encounter-done' (reading marked done, sheet solved, skip, on paper) left the door sealed
{ const others = doors.filter((d) => d.id !== plain.id && !['duel', 'boss'].includes(d.sort));
  if (others.length >= 2) {
    const [q, a] = others;
    await T((id) => window.__game.tower.interact(`tw-door:${id}`), q.id); await p.waitForTimeout(600);
    await T((id) => window.__game.quietPass(id), q.id); await T((id) => window.__game.setVal('derivs', { [id]: { lv: 2 } }), a.id);
    await T(() => window.__game.close?.()); await p.waitForTimeout(300);
    ck('a card passed without the event still unseals its door on close', await T((id) => window.__game.tower.crypt().doorState(id) === 'open', q.id));
    ck('the HUD counter follows (2 cleared)', /2 of \d+/.test(await p.textContent('#tw-hud .tw-htl')));
    ck('a partly done card shows its door ajar', await T((id) => window.__game.tower.crypt().doorState(id) === 'ajar', a.id));
    await T(() => window.__game.setVal('derivs', {}));
  } else ck('enough doors for the silent-path check', false, others.length); }
// Phase 5: the floor is a quest chain, card doors and mode stops of its topic (drill dummy, units trap, shrine, oracle...)
{ const stops = await T(() => window.__game.tower.stops());
  ck('the floor quest has mode stops between its doors', stops.length >= 1 && await T(() => window.__game.world().interactables.filter((x) => x.type === 'tw-stop').length) === stops.length, JSON.stringify(stops.map((s) => s.mode)));
  ck('the HUD counts doors and stops together', /of \d+ stops cleared/.test(await p.textContent('#tw-hud .tw-htl')));
  const s1 = stops.find((s) => ['drills', 'units', 'runes', 'forge'].includes(s.mode)) || stops[0];
  await T((k) => window.__game.tower.interact(`tw-stop:${k}`), s1.key); await p.waitForTimeout(500);
  ck(`walking into a stop (${s1.mode}) plays it in place`, await T(() => !!document.querySelector('.tw-modal .tw-mcard') || /show|open/.test(document.getElementById('panel')?.className || '')));
  for (let k = 0; k < 12 && await T(() => !!document.querySelector('.tw-modal')); k++) { await T(() => { const m = document.querySelector('.tw-modal'); const b = m.querySelector('.tw-after:not([hidden]) [data-close], [data-close]:not(.tw-after [data-close])'); if (b && b.offsetParent) { b.click(); return; } const o = m.querySelector('[data-o]:not([disabled]), [data-rune="0"], .tw-rune:not([disabled]), [data-ok], [data-k]'); o?.click(); }); await p.waitForTimeout(350); }
  ck('a played-through stop counts toward the floor', await T((k) => window.__game.tower.stops().find((s) => s.key === k)?.done, s1.key), s1.mode);
  await T(() => document.querySelector('.tw-modal')?.remove()); }

// the weakness rune before a Duel
const duel = doors.find((d) => d.sort === 'duel') || (await T(() => window.__game.world().interactables.filter((x) => x.type === 'tw-door' && x.ref.sort === 'duel').map((x) => ({ id: x.ref.id }))))[0];
if (duel) {
  await T((id) => window.__game.tower.interact(`tw-door:${id}`), duel.id); await p.waitForTimeout(400);
  ck('a Duel starts with the weakness rune pick', await T(() => document.querySelectorAll('.tw-weak .tw-rune').length >= 2));
  await p.click('.tw-weak [data-rune="0"]'); await p.waitForTimeout(2300);
  ck('after the rune the duel card opens', await T(() => !document.querySelector('.tw-modal')));
  await T(() => window.__game.close?.());
} else console.log('SKIP no duel door on floor 1');

// leave, then a boss floor (forced) with its timer
await T(() => window.__game.tower.end('left')); await p.waitForTimeout(1500);
ck('leaving returns to the tower overview with a result', await T(() => !window.__game.tower.inFloor() && !!document.querySelector('#tower .tw-result')));
const boss = qm.find((f) => f.kind === 'boss');
await T((k) => window.__game.tower.enter(k, 'boss', { force: true }), boss.key); await p.waitForTimeout(2000);
const t1 = await p.textContent('#tw-hud .tw-time b').catch(() => '');
ck('a boss floor shows a countdown (2 min per point)', /^\d+:\d\d$/.test(t1.trim()), t1);
ck('boss floor: doors are old-exam problems', await T(() => window.__game.world().interactables.filter((x) => x.type === 'tw-door').every((x) => x.ref.sort === 'boss')));
await T(() => window.__game.tower.end('left')); await p.waitForTimeout(1200);

// persistence and the campaign tab
ck('tower state is stored (assist, the ended run)', await T(() => { const s = window.__game.tower.state(); return !!s && s.assist === 'standard' && !!s.run?.done; }));
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
await p.keyboard.press('KeyH'); await p.waitForTimeout(300);
ck('the hub has one tower card per course', await T(() => document.querySelectorAll('#hub .hb-card[data-hb^="tower:"]').length === 3));
await p.click('#hub [data-hb="tower:solid-state"]'); await p.waitForTimeout(400);
ck('a tower card opens that tower', await T(() => document.getElementById('tower')?.classList.contains('c-solid-state') && getComputedStyle(document.getElementById('tower')).display !== 'none'));
ck('no page errors', !errs.length, errs.join(' | '));
await b.close(); server.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
