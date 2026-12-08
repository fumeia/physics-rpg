// Extras around the runs (Phase 3: on the hub): the simulation gallery (Codex), every practice mode as a place (courtyard or codex),
// mock exam and mixed practice; mock exams and summary stops inside the runs.
// Usage: node test/campaign-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
p.on('pageerror', (e) => { fails++; console.log('pageerror', e.message); });
await p.evaluate(() => document.getElementById('tut-skip')?.click());
await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
await p.keyboard.press('KeyC'); await p.waitForTimeout(500);
const tab = (t) => p.evaluate((k) => document.querySelector(`[data-tab="${k}"]`)?.click(), t).then(() => p.waitForTimeout(200));
// a mastered solid-state topic (all lattice cards passed, a fresh day's run): a My summary stop comes into the run
await tab('progress'); await p.click('[data-topic="solid-state/lattice-bz"]'); await p.waitForTimeout(200);
const latIds = await p.evaluate(() => [...document.querySelectorAll('.cp-tdetail [data-wopen]')].map((b) => b.dataset.wopen));
await p.evaluate((ids) => { const s = JSON.parse(localStorage.getItem('physics-rpg-v1') || '{}'); s.solved = Object.fromEntries(ids.map((id) => [id, { at: Date.now() - 3600e3 }])); s.flags = { ...(s.flags || {}), run: null }; s.updated = Date.now(); localStorage.setItem('physics-rpg-v1', JSON.stringify(s)); }, latIds);
await p.reload(); await p.waitForFunction(() => !!window.__game); await p.evaluate(() => document.getElementById('tut-skip')?.click());
await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
await p.keyboard.press('KeyC'); await p.waitForTimeout(500);
await p.keyboard.press('Escape'); await p.keyboard.press('KeyH'); await p.waitForTimeout(300); await p.click('#hub [data-hb="codex-spread"]'); await p.waitForTimeout(200); await p.click('#hub [data-hb="sims"]'); await p.waitForTimeout(400);
const ex = await p.evaluate(() => ({ html: document.querySelector('.cp-extras')?.innerText || '', sims: document.querySelectorAll('.cp-extras [data-wopen]').length }));
ck(`the Codex has a simulation gallery (${ex.sims})`, ex.sims >= 5 && /Simulation gallery/i.test(ex.html), ex.html.slice(0, 200));
const ALL = ['exam', 'mix', 'drills', 'units', 'quick', 'missions', 'script', 'sheets', 'derivs', 'forge', 'feynman', 'summary', 'codex', 'mistakes', 'weak', 'pile', 'calib', 'radar', 'nexus', 'connections', 'map'];
await p.keyboard.press('KeyH'); await p.waitForTimeout(200); const yard = await p.evaluate(() => [...document.querySelectorAll('#hub .hb-places [data-portal]')].map((b) => b.dataset.portal));
await p.click('#hub [data-hb="codex-spread"]'); await p.waitForTimeout(200); const codex = await p.evaluate(() => [...document.querySelectorAll('#hub .hb-codex [data-portal]')].map((b) => b.dataset.portal));
ck('every practice mode is a place: the courtyard or the codex (21)', ALL.every((k) => yard.includes(k) || codex.includes(k)) && yard.length + codex.length === 21, JSON.stringify({ yard, codex }));
await p.keyboard.press('Escape');
ck('a mastered solid-state topic brings a My summary stop into the run', await p.evaluate(() => window.__game.runStops().some((s) => s.kind === 'summary')), JSON.stringify(await p.evaluate(() => window.__game.runStops())));
await p.keyboard.press('KeyH'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#hub [data-portal="exam"]').click()); await p.waitForTimeout(600);
ck('Mock exam opens the exam hall', await p.evaluate(() => /Exam hall/.test(document.getElementById('ov-body')?.innerText || '')));
await p.keyboard.press('Escape'); await p.keyboard.press('KeyH'); await p.waitForTimeout(400);
await p.evaluate(() => document.querySelector('#hub [data-portal="mix"]').click()); await p.waitForTimeout(600);
console.log('   tab:', await p.evaluate(() => [...document.querySelectorAll('.studytabs .cur, [data-stab].cur')].map((x) => x.textContent + '|' + x.dataset.stab).join(',')));
ck('Mixed practice opens its page', await p.evaluate(() => document.querySelector('[data-stab-cur]')?.dataset.stabCur === 'mix' || /Interleaved practice|Mixed topics/.test(document.getElementById('ov-body')?.innerText || '')));
await p.keyboard.press('Escape'); await p.keyboard.press('KeyC'); await p.waitForTimeout(400); await tab('today'); await p.evaluate(() => { const d = document.querySelector('details.cp-settings'); if (d) d.open = true; });
// final phase: a target 7 days away puts a mock exam into the run and into the finish plan
await p.evaluate(() => { const d = new Date(Date.now() + 7 * 86400000); const i = document.getElementById('cp-finish-date'); i.value = d.toISOString().slice(0, 10); i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(500);
await tab('today');
await p.evaluate(() => [...document.querySelectorAll('[data-len]')].find((b) => b.classList.contains('cur'))?.click()); await p.waitForTimeout(500);
ck('in the last 14 days a timed mock exam is a run stop', await p.evaluate(() => window.__game.runStops().some((s) => s.kind === 'mock')), JSON.stringify(await p.evaluate(() => window.__game.runStops())));
ck('the mock exam shows on the run path', await p.evaluate(() => !!document.querySelector('.cp-node.mock')));
ck('Phase 5: the mock exam is a quest stop of the run (played in the exam hall)', await p.evaluate(() => window.__game.runStops().some((s) => s.kind === 'mock' && s.mode === 'exam')));
// Phase 5: the practice modes are quest steps. The free-practice places name the floor quest or bounty that uses them, and bounties chain 2-3 modes
await p.evaluate(() => window.__game.hub.open('spread')); await p.waitForTimeout(300);
{ const used = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#hub .hb-place')].map((x) => [x.dataset.portal, x.querySelector('.hb-used')?.textContent.trim() || ''])));
  ck('the drill yard, trap and shrine are used by floor quests', ['drills', 'units', 'feynman'].every((k) => Object.entries(used).some(([h, t]) => h.endsWith(k) && /QM|SS|Astro|bounty/i.test(t))), JSON.stringify(used)); }
{ const bs = await p.evaluate(() => window.__game.tower.bounties());
  ck('bounties combine 2-3 modes each', bs.length >= 3 && bs.every((b) => b.modes.length >= 2 && b.modes.length <= 3), JSON.stringify(bs.map((b) => b.modes)));
  await p.evaluate((id) => window.__game.tower.startBounty(id), bs[0].id); await p.waitForTimeout(400);
  ck('taking a bounty shows its first step', await p.evaluate(() => !!document.querySelector('.tw-modal, #overlay[data-kind]'))); await p.evaluate(() => document.querySelector('.tw-modal')?.remove()); }
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
