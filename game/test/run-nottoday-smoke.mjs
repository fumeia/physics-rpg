// "Not today" on a run stop: the stop is swapped for a lighter card (or dropped), the skipped card is not failed and moves to
// tomorrow: the next day's run opens with it, and with any stop you opened yesterday but did not pass (carry-over). Usage: node test/run-nottoday-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
await p.keyboard.press('KeyC'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-tab="today"]')?.click()); await p.waitForTimeout(250);
const before = await p.evaluate(() => window.__game.runStops().map((s) => s.id));
const btns = await p.$$('.cp-skip'); ck('open stops offer "Not today"', btns.length >= 1, btns.length);
const i = await p.evaluate(() => +document.querySelector('.cp-skip').dataset.nt), skipped = before[i];
await p.evaluate(() => document.querySelector('.cp-skip').click()); await p.waitForTimeout(400);
const after = await p.evaluate(() => window.__game.runStops().map((s) => s.id));
ck('the skipped card leaves today’s run', !after.includes(skipped), skipped);
ck('it is swapped for another card (same length of run) or dropped', after.length === before.length || after.length === before.length - 1, `${before.length} -> ${after.length}`);
ck('a toast says it comes back, nothing lost', await p.evaluate(() => /moves to tomorrow|Moved to tomorrow/.test(document.getElementById('toast')?.textContent || '')));
ck('the skipped card is not failed', await p.evaluate((id) => !window.__game.isPassed?.(id) && !(JSON.parse(JSON.stringify(window.__game.state?.() || {})).fails || {})[id], skipped));
const snz = await p.evaluate(() => { try { return Object.keys(window.__game.val?.('snoozed', {}) || {}); } catch { return null; } });
if (snz) ck('it is remembered as snoozed', snz.includes(skipped), JSON.stringify(snz));
// the next day: yesterday's run had another stop opened but not passed; the new run must open with both
const other = after.find((id) => id !== skipped && !/^@/.test(id));
await p.evaluate(({ other }) => { const g = window.__game, y = new Date(Date.now() - 86400000), ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  const r = g.val('run', null); r.date = ys; r.touched = { [other]: Date.now() - 86400000 }; g.setVal('run', r);
  const c = g.val('carry', {}); for (const k of Object.keys(c)) c[k].day -= 1; g.setVal('carry', c); }, { other });
await p.evaluate(() => document.querySelector('[data-tab="progress"]')?.click()); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('[data-tab="today"]')?.click()); await p.waitForTimeout(400);
const next = await p.evaluate(() => window.__game.val('run', null).stops.map((s) => ({ id: s.id, why: s.why })));
ck('next day: the card moved with "Not today" opens the run', next.slice(0, 3).some((s) => s.id === skipped && /moved it here yesterday/.test(s.why)), JSON.stringify(next.slice(0, 3)));
if (other) ck('next day: a stop opened yesterday but not passed is carried over', next.slice(0, 3).some((s) => s.id === other && /Carried over/.test(s.why)), JSON.stringify(next.slice(0, 3)));
ck('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); server.close(); process.exit(fails ? 1 : 0);
