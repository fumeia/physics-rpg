// The hub (Phase 3): visible on load, each card opens its thing, the hub key returns, every former practice portal is a place.
// Usage: node test/hub-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
p.on('pageerror', (e) => { fails++; console.log('pageerror', e.message); });
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1&hub=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game); await p.waitForTimeout(300);
const st = () => p.evaluate(() => window.__game.state().overlay);
const hubOn = () => p.evaluate(() => getComputedStyle(document.getElementById('hub')).display !== 'none');
const toHub = async () => { await p.evaluate(() => window.__game.hub.open()); await p.waitForTimeout(150); };
ck('the hub is visible on load', await hubOn() && await st() === 'hub');
ck('six cards on the spread: Today, three towers, Codex, Stats', await p.evaluate(() => ['today', 'tower:qm', 'tower:solid-state', 'tower:astrophysics', 'codex-spread', 'stats'].every((k) => document.querySelector(`#hub .hb-card[data-hb="${k}"]`))));
ck('each tower card has a mastery ring with one segment per topic', await p.evaluate(() => [...document.querySelectorAll('#hub .hb-card[data-hb^="tower:"]')].every((c) => c.querySelectorAll('.hb-ring > path').length >= 10)));
ck('the hub fits the screen without scrolling (1280x800)', await p.evaluate(() => { const h = document.getElementById('hub'); return h.scrollHeight <= h.clientHeight + 1 && [...h.querySelectorAll('.hb-card, .hb-place')].every((e) => { const r = e.getBoundingClientRect(); return r.right <= innerWidth + 2 && r.bottom <= innerHeight + 2 && r.left >= -2; }); }));
ck('no top-bar buttons for map, practice, formulas, campaign, run, exam hall, tower', await p.evaluate(() => ['btn-map', 'btn-pile', 'btn-codex', 'btn-campaign', 'btn-run', 'btn-exam', 'btn-tower', 'btn-menu'].every((id) => !document.getElementById(id))));
// Phase 5: the Camp (not "hub"), the Logbook card, the bounty board, the small free-practice row naming its quest
ck('it is called the Camp (title and top-bar button)', await p.evaluate(() => /camp/i.test(document.querySelector('#hub .hb-title b')?.textContent || '') && /Camp/.test(document.getElementById('btn-hub')?.textContent || '') && !/\bhub\b/i.test(document.getElementById('hub').innerText)));
ck('the Logbook card: level, streak, time today, hearts, rank as flavour', await p.evaluate(() => { const c = document.querySelector('#hub [data-hb="stats"]'); return !!c && /Logbook/i.test(c.innerText) && !/Nobel/i.test(c.innerText) && !!c.querySelector('.hb-lvl') && c.querySelectorAll('.hb-logrow > span').length >= 3 && !!c.querySelector('.hb-rank'); }));
ck('a bounty board with three bounties of 2-3 modes', await p.evaluate(() => { const bs = [...document.querySelectorAll('#hub .hb-bounty[data-bounty]')]; return bs.length === 3 && bs.every((b) => { const n = b.querySelectorAll('.hb-bstep').length; return n >= 2 && n <= 3; }); }));
ck('free practice: each place says which quest or bounty uses it', await p.evaluate(() => { const ps = [...document.querySelectorAll('#hub .hb-place')]; return ps.length >= 10 && ps.every((x) => !!x.querySelector('.hb-used')) && ps.some((x) => x.classList.contains('used')); }));
ck('the minimal HUD: hub button, level/XP, gear', await p.evaluate(() => !!document.getElementById('btn-hub') && !!document.querySelector('#xp .hx-lv') && !!document.getElementById('btn-gear')));
// each card
await p.click('#hub [data-hb="today"]'); await p.waitForTimeout(300);
ck('Today opens the run (ledger, Run suit)', await st() === 'campaign' && await p.evaluate(() => !!document.querySelector('.cp-suit.cur[data-tab="today"]') && !!document.querySelector('.cp-run')));
ck('the ledger has suits, not tabs, and no Tower/Extras', await p.evaluate(() => document.querySelectorAll('.cp-suit').length === 4 && !document.querySelector('[data-tab="log"]') && !document.querySelector('[data-tab="tower"], [data-tab="more"], .cp-tabs')));
await p.click('#ov-back'); await p.waitForTimeout(200); ck('the Hub button of a page returns to the hub', await hubOn());
await p.click('#hub [data-hb="stats"]'); await p.waitForTimeout(300);
ck('Stats opens the Stats suit', await p.evaluate(() => !!document.querySelector('.cp-suit.cur[data-tab="stats"]') && !!document.querySelector('#cp-stats')));
await p.keyboard.press('KeyH'); await p.waitForTimeout(200); ck('the H key returns to the hub', await hubOn());
await p.click('#hub [data-hb="tower:solid-state"]'); await p.waitForTimeout(400);
ck('a tower card opens that tower', await st() === 'tower' && await p.evaluate(() => document.getElementById('tower').classList.contains('c-solid-state')));
await p.click('#tower [data-twx]'); await p.waitForTimeout(200); ck('the tower closes back to the hub', await hubOn());
await p.click('#hub [data-hb="codex-spread"]'); await p.waitForTimeout(200);
ck('Codex turns the table to the codex spread', await p.evaluate(() => document.querySelectorAll('#hub .hb-codex .hb-card').length === 10));
await p.click('#hub [data-hb="glossary"]'); await p.waitForTimeout(400);
ck('Glossary opens a page of symbols', await st() === 'glossary' && await p.evaluate(() => document.querySelectorAll('.gl-list > div').length > 10));
await p.click('#ov-back'); await p.waitForTimeout(200); ck('back from a codex page lands on the codex spread', await hubOn() && await p.evaluate(() => window.__game.hub.view() === 'codex'));
await p.click('#hub [data-hb="sims"]'); await p.waitForTimeout(300); ck('Simulations opens the gallery', await p.evaluate(() => document.querySelectorAll('#ov-body [data-wopen]').length >= 5));
await p.click('#ov-back'); await p.waitForTimeout(200); await p.click('#hub [data-hb="spread"]'); await p.waitForTimeout(150);
ck('the Hub button of the codex returns to the spread', await p.evaluate(() => window.__game.hub.view() === 'spread'));
await p.keyboard.press('Escape'); await p.waitForTimeout(200); ck('Esc leaves the hub for the world', !(await hubOn()) && await st() === null);
await p.keyboard.press('KeyM'); await p.waitForTimeout(200); ck('M opens the hub (it replaced the menu)', await hubOn());
await p.keyboard.press('Escape'); await p.waitForTimeout(150); await p.keyboard.press('KeyT'); await p.waitForTimeout(400); ck('T opens the tower', await p.isVisible('#tower .tw-col'));
await p.keyboard.press('KeyT'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(150); await p.keyboard.press('KeyU'); await p.waitForTimeout(400); ck('U still opens the tower (alias)', await p.isVisible('#tower .tw-col'));
await p.keyboard.press('KeyU'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(150); await p.keyboard.press('KeyJ'); await p.waitForTimeout(300); ck('J opens the daily missions (journal)', await st() === 'missions');
await p.keyboard.press('Escape'); await p.waitForTimeout(150); await p.keyboard.press('KeyM'); await p.waitForTimeout(200);
await p.keyboard.press('Escape'); await p.click('#btn-hub'); await p.waitForTimeout(200); ck('the HUD hub button opens the hub', await hubOn());
await p.click('#hub [data-hb="gear"]'); await p.waitForTimeout(200); ck('the gear opens the settings', await st() === 'settings' && await p.evaluate(() => !!document.querySelector('[data-m="theme"]') && !!document.querySelector('[data-m="profile"]') && !!document.querySelector('[data-m="guide"]')));
// every former practice portal is reachable as a place (courtyard) or a codex card, and opens something
const ALL = ['exam', 'mix', 'drills', 'units', 'quick', 'missions', 'script', 'sheets', 'derivs', 'forge', 'feynman', 'summary', 'codex', 'mistakes', 'weak', 'pile', 'calib', 'radar', 'nexus', 'connections', 'map'];
const opened = [];
for (const k of ALL) {
  await toHub(); const inYard = await p.evaluate((x) => !!document.querySelector(`#hub .hb-places [data-portal="${x}"]`), k);
  if (!inYard) { await p.click('#hub [data-hb="codex-spread"]'); await p.waitForTimeout(100); }
  const there = await p.evaluate((x) => !!document.querySelector(`#hub [data-portal="${x}"]`), k);
  if (!there) { ck(`portal ${k} is on the hub`, false); continue; }
  await p.click(`#hub [data-portal="${k}"]`); await p.waitForTimeout(450);
  const s = await p.evaluate(() => ({ ov: window.__game.state().overlay, codex: window.__game.state().codex, panel: window.__game.state().panelOpen, nexus: !!window.__game.nexus(), side: !document.getElementById('side').classList.contains('hidden') }));
  const ok = !!(s.ov && s.ov !== 'hub') || s.codex || s.panel || s.side || (k === 'nexus' && s.nexus) || k === 'quick';
  opened.push(`${k}:${s.ov || (s.codex ? 'codex' : s.panel || s.side ? 'panel' : s.nexus ? 'nexus' : '-')}`); if (!ok) ck(`portal ${k} opens its mode`, false, JSON.stringify(s));
  await p.evaluate(() => window.__game.close()); await p.keyboard.press('Escape'); await p.evaluate(() => { const c = document.getElementById('cx-close'); if (!document.getElementById('cx').classList.contains('hidden')) c.click(); });
}
ck('all 21 former practice portals are places on the hub and open their mode', opened.length === 21, opened.join(' '));
console.log('   ', opened.join(' '));
// practice pages: one mode, no tab row
await toHub(); await p.click('#hub [data-portal="forge"]'); await p.waitForTimeout(300);
ck('a practice place opens one mode without a tab row', await p.evaluate(() => !document.querySelector('.studytabs') && /Anvil/.test(document.getElementById('ov-title').textContent)));
// tower side doors
await p.evaluate(() => window.__game.tower.open('qm')); await p.waitForTimeout(300);
ck('tower floor cards carry side doors of the courtyard', await p.evaluate(() => document.querySelectorAll('#tower [data-twportal]').length >= 1));
await p.click('#tower [data-twportal="drills"]'); await p.waitForTimeout(300); ck('the drill yard side door opens the drills', await st() === 'pile');
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
