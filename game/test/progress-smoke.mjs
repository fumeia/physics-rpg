// Campaign tabs: done shares per course and kind of exercise, trophies, run settings; no minutes-a-day or hours-left arithmetic.
// Usage: node test/progress-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1&hud=compact`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
p.on('pageerror', (e) => { fails++; console.log('pageerror', e.message); });
await p.evaluate(() => document.getElementById('tut-skip')?.click());
await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
await p.keyboard.press('KeyC'); await p.waitForTimeout(500);
const tab = (t) => p.evaluate((k) => document.querySelector(`[data-tab="${k}"]`)?.click(), t).then(() => p.waitForTimeout(250));
const body = () => p.evaluate(() => document.getElementById('ov-body').innerText);
ck('five suits: Run, Progress, Trophies, Stats, Log (the tower and extras live on the hub)', await p.evaluate(() => [...document.querySelectorAll('.cp-suit')].map((b) => b.dataset.tab).join() === 'today,progress,trophies,stats,log'));
ck('the ledger opens on Today with the run', await p.evaluate(() => document.querySelector('.cp-suit.cur')?.dataset.tab === 'today' && document.querySelectorAll('.cp-node').length > 0));
for (const t of ['today', 'progress', 'trophies', 'tower', 'more', 'stats']) { await tab(t); const tx = await body(); ck(`${t}: no minutes a day, no hours left, no weekly boss`, !/min a day|min\/day|h left|Weekly boss|Warden/.test(tx), tx.slice(0, 160)); }
await tab('progress');
const cells = await p.evaluate(() => [...document.querySelectorAll('.cp-ptab tbody tr')].map((r) => [...r.querySelectorAll('td')].map((td) => td.textContent)));
ck('progress table: 3 courses x (5 kinds + all)', cells.length === 3 && cells.every((r) => r.length === 6), JSON.stringify(cells));
ck('progress table columns: Script, Theory, Sheets, Exercises, Old exams', await p.evaluate(() => [...document.querySelectorAll('.cp-ptab thead th')].map((t) => t.textContent).join() === ',Script,Theory,Sheets,Exercises,Old exams,All'));
const pct = () => p.evaluate(() => +(document.querySelector('.cp-ptab tbody tr:nth-child(2) td:last-child .cp-pc')?.textContent || '0').replace('%', ''));
const mast = () => p.evaluate(() => +(document.querySelectorAll('.cp-chead')[1]?.textContent.match(/(\d+)% mastered/)?.[1] || 0));
const p0 = await pct(), m0 = await mast();
await p.click('[data-topic="solid-state/magnetism"]'); await p.waitForTimeout(200);
const ids = await p.evaluate(() => [...document.querySelectorAll('.cp-tdetail [data-wopen]')].map((b) => b.dataset.wopen));
for (const id of ids) await p.evaluate((x) => window.__game.finish(x, true, 10), id);
await p.evaluate(() => window.__game.close()); await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('KeyC'); await p.waitForTimeout(400); await tab('progress');
const p1 = await pct(), m1 = await mast(); ck(`passing a solid-state topic raises its share (${p0}% -> ${p1}%) and its weighted mastery (${m0}% -> ${m1}%)`, p1 > p0 && m1 > m0);
ck('the topic row shows it done with a full bar', await p.evaluate(() => document.querySelector('[data-topic="solid-state/magnetism"]').classList.contains('done')));
ck('no lecture weeks anywhere on the progress tab', !/lecture week|Week \d|weeks behind/i.test(await body()));
await tab('today'); ck('run settings live under the run (target date, buffer, cap)', await p.evaluate(() => !!document.getElementById('cp-finish-date') && !!document.getElementById('cp-buffer') && !!document.getElementById('cp-cap')));
await tab('trophies'); const n = await p.evaluate(() => document.querySelectorAll('.ach').length); ck(`trophy grid with progress bars (${n})`, n >= 60 && await p.evaluate(() => document.querySelectorAll('.ach .achbar').length > 20));
await p.keyboard.press('Escape'); await p.keyboard.press('KeyC'); await p.waitForTimeout(400);
ck('the suit is remembered', await p.evaluate(() => document.querySelector('.cp-suit.cur')?.dataset.tab === 'trophies'));
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
