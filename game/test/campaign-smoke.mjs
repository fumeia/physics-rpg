// Campaign and daily run in the browser: minimal HUD with the hub, topic progress (mastery per topic, weighted course totals), a run from start to summary.
// Usage: node test/campaign-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
ck('start screen carries the plan for today', (await p.textContent('#st-plan')).length > 10 && await p.evaluate(() => document.getElementById('st-run').style.display !== 'none'));
await p.evaluate(() => document.getElementById('tut-skip')?.click());
await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
ck('minimal HUD: hub, level/XP, gear; the old menu buttons are gone (places on the hub instead)', await p.evaluate(() => !!document.getElementById('btn-hub') && !!document.getElementById('btn-gear') && !!document.getElementById('xp') && ['btn-tower', 'btn-run', 'btn-campaign', 'btn-menu', 'btn-pile', 'btn-exam', 'btn-map'].every((x) => !document.getElementById(x))));
const todayCard = async () => { await p.evaluate(() => window.__game.hub.open('spread')); await p.waitForTimeout(150); const t = await p.evaluate(() => document.querySelector('#hub [data-hb="today"]')?.innerText || ''); await p.keyboard.press('Escape'); await p.waitForTimeout(100); return t; };
const mastery = () => p.evaluate(() => [...document.querySelectorAll('.cp-chead')].map((h) => parseFloat((h.textContent.match(/([\d.]+)% mastered/) || [])[1] || 0)).reduce((a, x) => a + x, 0));
await p.keyboard.press('KeyC'); await p.waitForTimeout(300);
ck('the campaign opens straight away: no placement by lecture week', !(await p.isVisible('#cp-setup-ok')) && await p.evaluate(() => document.querySelectorAll('.cp-node').length > 0));
const tab = (t) => p.evaluate((k) => document.querySelector(`[data-tab="${k}"]`)?.click(), t).then(() => p.waitForTimeout(200));
await tab('progress');
ck('three courses with one row per topic (no week tiles)', await p.evaluate(() => document.querySelectorAll('.cp-course').length === 3 && document.querySelectorAll('.cp-trow').length >= 60 && !document.querySelector('.cp-tile, [data-week]')));
ck('every course shows its mastery weighted by the old exams', await p.evaluate(() => [...document.querySelectorAll('.cp-chead')].every((h) => /\d+% mastered/.test(h.textContent))));
ck('a "Next" suggestion names a topic and a card', await p.evaluate(() => !!document.querySelector('.cp-nexttopic [data-wopen]') && /Next:/.test(document.querySelector('.cp-nexttopic').textContent)));
ck('progress table: three courses by five kinds of exercise', await p.evaluate(() => document.querySelectorAll('.cp-ptab tbody tr').length === 3 && document.querySelectorAll('.cp-ptab thead th').length === 7));
await tab('today');
const stops = await p.evaluate(() => [...document.querySelectorAll('.cp-node')].map((x) => x.dataset.stop));
ck('today has a run with 2+ stops', stops.length >= 2, stops.length);
{ const t = await todayCard(); ck('the hub Today card shows the run', /0\s*\/\s*\d/.test(t), t); await p.keyboard.press('KeyC'); await p.waitForTimeout(250); await tab('today'); }
{ // opening a run stop puts it in the run queue; "Next" (bar and after finishing) then follows the run, not the room order
  const encStops = await p.evaluate(() => { const ids = new Set(window.__game.catalog().flatMap((c) => c.rooms.flatMap((r) => r.encounters.map((e) => e.id)))); return [...document.querySelectorAll('.cp-node')].map((x) => x.dataset.stop).filter((id) => ids.has(id)); });
  const first = await p.$(`.cp-node[data-stop="${encStops[0]}"]`); if (first) await first.click(); await p.waitForTimeout(2000);
  const bar = await p.evaluate(() => document.querySelector('#panel .pilebar')?.textContent || '');
  ck('a run stop opens inside the run queue, showing the whole run (all stops, its length)', /Today’s run: \d+ of \d+ stops done/.test(bar), bar.slice(0, 120));
  await p.evaluate(() => window.__game.close()); await p.keyboard.press('KeyC'); await p.waitForTimeout(300);
}
await tab('progress');
await p.click('[data-topic="solid-state/lattice-bz"]'); await p.waitForTimeout(150);
ck('a topic unfolds with its reading, theory and its sheet questions grouped by sheet', await p.evaluate(() => { const d = document.querySelector('.cp-tdetail'); return !!d && /Sheet 1/.test(d.innerText) && /Script reading/.test(d.innerText) && d.querySelectorAll('[data-wopen]').length >= 8; }));
const before = await mastery();
// pass the cards of a topic that is not in today's run (bonding: in 1 of 3 exams), so the run checks below stay untouched
await p.click('[data-topic="solid-state/bonding"]'); await p.waitForTimeout(150);
const runIds = await p.evaluate(() => window.__game.runStops().map((s) => s.id));
const bonIds = await p.evaluate(() => [...document.querySelectorAll('.cp-tdetail [data-wopen]')].map((b) => b.dataset.wopen)).then((ids) => ids.filter((x) => !runIds.includes(x)).slice(0, 12));
for (const id of bonIds) await p.evaluate((x) => window.__game.finish(x, true, 10), id);
await p.evaluate(() => window.__game.close()); await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('KeyC'); await p.waitForTimeout(300); await tab('progress');
const after = await mastery();
ck('passing cards of a topic raises the course mastery (% mastered)', after > before, `${before} -> ${after}`);
ck('and fills that topic\u2019s bar', await p.evaluate(() => parseFloat(document.querySelector('[data-topic="solid-state/bonding"] .cp-tbar i').style.width) > 30));
await p.screenshot({ path: '/tmp/shots/campaign.png' });
await tab('today');
// a fork: take the risk, the stop is swapped for a harder one and can be swapped back
const hasAlt = await p.evaluate(() => !!document.querySelector('[data-alt]'));
if (hasAlt) { const t0 = await p.evaluate(() => document.querySelector('[data-alt]').closest('.cp-stop').querySelector('.cp-node').dataset.stop); await p.click('[data-alt]'); await p.waitForTimeout(200);
  ck('taking the risk swaps the stop', await p.evaluate((t) => { const n = document.querySelector('.cp-node.risk'); return !!n && n.dataset.stop !== t; }, t0));
  await p.click('.cp-node.risk ~ [data-alt]'); await p.waitForTimeout(200); ck('the safe stop can be taken back', await p.evaluate((t) => !document.querySelector('.cp-node.risk') && !!document.querySelector(`.cp-node[data-stop="${t}"]`), t0)); }
ck('week row: seven day pips and a locked chest', await p.evaluate(() => document.querySelectorAll('.cp-pip').length === 7 && document.getElementById('cp-chest').disabled));
ck('no weekly bosses and no minutes-a-day plan on the campaign page', await p.evaluate(() => !document.querySelector('.cp-boss') && !/min a day/.test(document.getElementById('ov-body').innerText)));
// run from start to end
const stops2 = await p.evaluate(() => [...document.querySelectorAll('.cp-node')].map((x) => x.dataset.stop));
const acts = stops2.filter((s) => s.startsWith('@')), encs = stops2.filter((s) => !s.startsWith('@'));
ck('the run mixes in guided practice (blitz, explain-it, a mistake hunt) or a guided script reading', acts.length >= 1 || stops2.some((s) => s.startsWith('ss-read-')), stops2.join());
// Phase 5: practice modes are quest steps of the run (a mode stop plays in place: a drill, units trap, shrine... modal or its page);
// the other guided stops (a script reading, a summary) still open their practice place and offer "I did it"
ck('the run interleaves quest stops (practice modes) between its cards', acts.some((a) => /^@q-/.test(a)), acts.join());
const plain = [];
for (const a of acts) { await p.evaluate((id) => document.querySelector(`.cp-node[data-stop="${id}"]`).click(), a); await p.waitForTimeout(350);
  const st = await p.evaluate(() => ({ modal: !!document.querySelector('.tw-modal'), pile: document.getElementById('overlay').dataset.kind === 'pile' && !!document.querySelector('#study-body[data-stab-cur]'), ov: document.getElementById('overlay').dataset.kind, vis: getComputedStyle(document.getElementById('overlay')).display }));
  ck(`practice stop ${a} plays in place or opens its practice place`, st.modal || st.pile || st.ov === 'missions' || st.ov === 'exam', JSON.stringify(st));
  if (!st.modal && st.pile && !/^@q-/.test(a)) plain.push(a);
  await p.evaluate(() => document.querySelector('.tw-modal')?.remove()); await p.keyboard.press('Escape'); await p.waitForTimeout(100); await p.keyboard.press('KeyC'); await p.waitForTimeout(250); }
ck('opening a stop does not tick it', await p.evaluate(() => document.querySelectorAll('.cp-node.done').length === 0));
await p.evaluate(() => document.querySelectorAll('[data-bdone]').forEach((b) => b.click()));
for (const a of acts) await p.evaluate((id) => window.__game.markStop(id), a);
await p.keyboard.press('Escape'); await p.waitForTimeout(100); await p.keyboard.press('KeyC'); await p.waitForTimeout(300);
ck('played-through quest stops and "I did it" tick their stops', await p.evaluate((n) => document.querySelectorAll('.cp-node.done').length === n, acts.length), `${await p.evaluate(() => document.querySelectorAll('.cp-node.done').length)} of ${acts.length}`);
await p.click('#cp-start'); await p.waitForTimeout(700);
ck('the run opens its first exercise with a progress bar of the whole run', await p.evaluate(() => /Today’s run: \d+ of \d+ stops done/.test(document.querySelector('.pilebar')?.innerText || '')), await p.evaluate(() => document.querySelector('.pilebar')?.innerText));
ck('the exercise is a fight: enemy with HP and your focus', await p.evaluate(() => !!document.querySelector('.battle .bt-hp') && !!document.querySelector('.battle .bt-fo')));
// regression: a combo pop ("critical hit · combo ×3 · +1 focus") must not blow the bar up into a half-panel frame with FOCUS set vertically
{ const r = await p.evaluate(() => { const b = document.querySelector('.battle'); b.querySelector('.bt-combo').textContent = 'combo \u00d73'; const pp = b.querySelector('.bt-pop'); pp.textContent = 'critical hit \u00b7 combo \u00d73 \u00b7 +1 focus'; pp.className = 'bt-pop crit go';
    const w = (s) => b.querySelector(s).getBoundingClientRect(); return { h: b.getBoundingClientRect().height, foe: w('.bt-foe').width, you: w('.bt-you').width, fv: w('.bt-you .bt-name b').height }; });
  ck('after a combo the battle bar stays one compact row', r.h < 140 && r.foe > 120 && r.you > 120 && r.fv < 40, JSON.stringify(r)); }
for (const id of encs) { await p.evaluate((x) => window.__game.finish(x, true, 10), id); await p.waitForTimeout(120); }
await p.evaluate(() => window.__game.close()); await p.waitForTimeout(1300); await p.keyboard.press('Escape');
{ const t = await todayCard(); ck('the hub Today card counts the stops (run done)', /run done/i.test(t), t); }
await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('KeyC'); await p.waitForTimeout(300);
ck('summary: run complete with XP', await p.evaluate(() => /Run complete/.test(document.querySelector('.cp-run')?.innerText || '')), await p.evaluate(() => document.querySelector('.cp-run')?.innerText.slice(0, 200)));
ck('all nodes ticked', await p.evaluate(() => document.querySelectorAll('.cp-node.done').length) === stops2.length);
await p.click('#cp-again'); await p.waitForTimeout(300);
ck('the finished run lights today\u2019s pip', await p.evaluate(() => !!document.querySelector('.cp-pip.today.on')));
ck('another run can be planned', await p.evaluate(() => /#2/.test(document.querySelector('.cp-run h3').textContent)));
// keys: hub, places, map, gear
await p.keyboard.press('Escape'); await p.evaluate(() => document.getElementById('btn-hub').click()); await p.waitForTimeout(200);
ck('the hub button opens the hub: six cards, no scrolling', await p.evaluate(() => window.__game.hub.isOpen() && document.querySelectorAll('#hub .hb-spread > .hb-card').length === 6 && document.documentElement.scrollHeight <= innerHeight + 2));
await p.keyboard.press('Escape'); await p.keyboard.press('Shift+KeyM'); await p.waitForTimeout(200);
ck('the map carries Nexus and connections', await p.evaluate(() => !!document.querySelector('.mapplaces [data-m="nexus"]') && !!document.querySelector('.mapplaces [data-m="allconn"]')));
await p.keyboard.press('Escape'); await p.evaluate(() => document.getElementById('btn-gear').click()); await p.waitForTimeout(200);
ck('the gear opens settings and help', await p.evaluate(() => document.getElementById('ov-title').textContent === 'Settings and help' && !!document.querySelector('[data-m="theme"]') && !!document.querySelector('[data-m="help"]')));
ck('the old full-top-bar toggle is gone', await p.evaluate(() => !document.querySelector('[data-m="hud"]')));
await p.keyboard.press('Escape'); await p.keyboard.press('KeyV'); await p.waitForTimeout(200);
ck('old shortcut V still opens a practice place', await p.evaluate(() => document.getElementById('overlay').dataset.kind === 'pile' && !!document.querySelector('#study-body')));
ck('no page errors', !errs.length, errs.join(' | '));
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
