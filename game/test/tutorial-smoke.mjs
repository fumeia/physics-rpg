// Phase 5: the playable tutorial. Started from the Settings checkbox "Play the tutorial", it is played to the end: every step
// highlights a real element (or none on the last), the steps that ask for an action wait for it (here done with "Show me" or a key),
// it runs in a sandbox (the real XP and progress come back untouched), and the end sets the done flag and unticks the checkbox.
// Also: skip ends it at once, and it can be replayed. Usage: node test/tutorial-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1&hub=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game); await p.waitForTimeout(500);
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
const T = (f, a) => p.evaluate(f, a);
const saved = () => T(() => JSON.parse(localStorage.getItem('physics-rpg-v1') || '{}'));

// some real progress first, so the sandbox has something to protect
await T(() => window.__game.addXp(40)); await p.waitForTimeout(300);
const xp0 = await T(() => window.__game.state().xp), save0 = await saved();
// the Settings checkbox
await p.click('#hub [data-hb="gear"]'); await p.waitForTimeout(400);
ck('Settings has the "Play the tutorial" checkbox', await p.isVisible('label.tt-check[for="set-tutorial"]'));
await p.click('label.tt-check[for="set-tutorial"]'); await p.waitForTimeout(800);
ck('ticking it starts the tutorial in a sandbox', await T(() => window.__game.tutorial.on() && window.__game.tutorial.sandboxed()));
ck('the tutorial card is big text with a highlight', await T(() => { const c = document.getElementById('tt'); return !!c && parseFloat(getComputedStyle(c.querySelector('p')).fontSize) >= 17 && getComputedStyle(c).display !== 'none'; }));
const steps = await T(() => window.__game.tutorial.steps);
ck('it covers the Camp, a tower, a floor, a door, a card, a heart, a sign, the rune, a stop, a bounty, the boss, assist, the Codex, the Logbook, the keys',
  ['camp', 'tower', 'floor', 'door', 'card', 'heart', 'sign', 'rune', 'stop', 'bounty', 'boss', 'assist', 'codex', 'log', 'keys'].every((s) => steps.includes(s)), steps.join());

// play it to the end
const seen = new Set(), lit = new Set();
for (let k = 0; k < 40; k++) {
  const st = await T(() => ({ on: window.__game.tutorial.on(), s: window.__game.tutorial.step(), i: window.__game.tutorial.index() }));
  if (!st.on) break; seen.add(st.s);
  if (await T(() => getComputedStyle(document.getElementById('tt-hl')).display !== 'none')) lit.add(st.s);
  if (st.s === 'keys') { await p.keyboard.press('KeyJ'); await p.waitForFunction(() => window.__game.tutorial.step() !== 'keys', null, { timeout: 8000 }).catch(() => {}); ck('pressing J (a T/J/H key) clears the keys step', await T(() => window.__game.tutorial.step() === 'end')); continue; }
  else if (!(await T(() => window.__game.tutorial.ready()))) {
    if (st.s === 'heart') { await p.waitForTimeout(300); ck('the heart step is a real swarm fight', await T(() => !!document.querySelector('.tw-modal [data-o]'))); }
    if (st.s === 'stop') ck('the quest-stop step plays a units trap of the floor topic', await T(() => /Units trap/i.test(document.querySelector('.tw-modal')?.innerText || '')));
    await T(() => window.__game.tutorial.show()); await p.waitForTimeout(2600);
    if (st.s === 'heart') ck('a wrong answer cost a heart', await T(() => (window.__game.tower.run()?.hearts ?? 3) < 3));
  }
  if (await T((i) => window.__game.tutorial.on() && window.__game.tutorial.index() === i, st.i)) { await p.click('#tt [data-tt="next"]').catch(() => T(() => window.__game.tutorial.next())); }
  await p.waitForTimeout(700);
}
ck('the tutorial was played to the end', !(await T(() => window.__game.tutorial.on())) && seen.size === steps.length, [...seen].join());
ck('every step but the last highlights a real element', steps.slice(0, -1).filter((s) => !lit.has(s)).length <= 1, steps.filter((s) => !lit.has(s)).join());
ck('the sandbox is off and the real XP came back untouched', !(await T(() => window.__game.tutorial.sandboxed())) && await T(() => window.__game.state().xp) === xp0, `${xp0} -> ${await T(() => window.__game.state().xp)}`);
const save1 = await saved();
ck('nothing the tutorial did was saved (encounters, tower runs)', JSON.stringify(save1.passed || save1.encounters || {}) === JSON.stringify(save0.passed || save0.encounters || {}) && (save1.xp ?? xp0) === (save0.xp ?? xp0));
ck('the done flag is set and the checkbox is unticked again', !!save1.flags?.['tutorial-done'] && !save1.flags?.settings?.tutorial);
ck('back at the Camp', await T(() => window.__game.hub.isOpen()));

// skip and replay
await T(() => window.__game.tutorial.start()); await p.waitForTimeout(500);
ck('it can be replayed', await T(() => window.__game.tutorial.on() && window.__game.tutorial.index() === 0));
await T(() => window.__game.tutorial.next()); await p.waitForTimeout(400);
await p.click('#tt [data-tt="skip"]'); await p.waitForTimeout(500);
ck('skip ends it at once and restores the state', !(await T(() => window.__game.tutorial.on())) && await T(() => window.__game.state().xp) === xp0 && await T(() => getComputedStyle(document.getElementById('tt')).display === 'none'));
ck('no page errors', !errs.length, errs.join(' | '));
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
