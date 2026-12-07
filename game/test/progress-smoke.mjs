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
await p.keyboard.press('KeyC'); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('cp-setup-ok').click()); await p.waitForTimeout(600);
const tab = (t) => p.evaluate((k) => document.querySelector(`[data-tab="${k}"]`)?.click(), t).then(() => p.waitForTimeout(250));
const body = () => p.evaluate(() => document.getElementById('ov-body').innerText);
ck('six tabs: Today, Progress, Trophies, Exam dungeon, Extras, Stats', await p.evaluate(() => [...document.querySelectorAll('.cp-tab')].map((b) => b.dataset.tab).join() === 'today,progress,trophies,dungeon,more,stats'));
ck('the campaign opens on Today with the run', await p.evaluate(() => document.querySelector('.cp-tab.cur')?.dataset.tab === 'today' && document.querySelectorAll('.cp-node').length > 0));
for (const t of ['today', 'progress', 'trophies', 'dungeon', 'more', 'stats']) { await tab(t); const tx = await body(); ck(`${t}: no minutes a day, no hours left, no weekly boss`, !/min a day|min\/day|h left|Weekly boss|Warden/.test(tx), tx.slice(0, 160)); }
await tab('progress');
const cells = await p.evaluate(() => [...document.querySelectorAll('.cp-ptab tbody tr')].map((r) => [...r.querySelectorAll('td')].map((td) => td.textContent)));
ck('progress table: 3 courses x (5 kinds + all)', cells.length === 3 && cells.every((r) => r.length === 6), JSON.stringify(cells));
const pct = () => p.evaluate(() => +(document.querySelector('.cp-ptab tbody tr:nth-child(2) td:last-child .cp-pc')?.textContent || '0').replace('%', ''));
const p0 = await pct();
await p.evaluate(() => document.querySelector('.cp-tile[data-week="solid-state/10"]').click()); await p.waitForTimeout(200);
await p.evaluate(() => document.querySelector('.cp-week [data-knownto]')?.click()); await p.waitForTimeout(300);
const p1 = await pct(); ck(`marking solid-state weeks done raises its share (${p0}% -> ${p1}%)`, p1 > p0);
await tab('more'); ck('run settings live in Extras (target date, buffer, cap)', await p.evaluate(() => !!document.getElementById('cp-finish-date') && !!document.getElementById('cp-buffer') && !!document.getElementById('cp-cap')));
await tab('trophies'); const n = await p.evaluate(() => document.querySelectorAll('.ach').length); ck(`trophy grid with progress bars (${n})`, n >= 60 && await p.evaluate(() => document.querySelectorAll('.ach .achbar').length > 20));
await p.keyboard.press('Escape'); await p.keyboard.press('KeyC'); await p.waitForTimeout(400);
ck('the tab is remembered', await p.evaluate(() => document.querySelector('.cp-tab.cur')?.dataset.tab === 'trophies'));
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
