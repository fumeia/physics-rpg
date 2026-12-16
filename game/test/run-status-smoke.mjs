// The study-lock phone app's link: a fully finished run is recorded in flags.fullRuns ({date, n, at}); a run ticked off early is not.
// serve.py GET /api/run-status/<profile> returns them (token-checked). Usage: node test/run-status-smoke.mjs
import { createServer } from 'node:http'; import { readFile, mkdtemp, writeFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process'; import { tmpdir } from 'node:os';
import { chromium } from 'playwright-core';
import { mergeSaves } from '../src/merge.js';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForFunction(() => !!window.__game);
await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
await p.keyboard.press('KeyC'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-tab="today"]')?.click()); await p.waitForTimeout(250);
// a started run whose one core stop (a mock exam) gets done: fully finished
const full = await p.evaluate(() => { const g = window.__game, r = g.val('run', null);
  g.setVal('run', { ...r, n: 1, startedAt: Date.now() - 60000, summarized: false, ticked: undefined, stops: [{ id: 'mock-a', action: 'exam', kind: 'mock', min: 10, why: 't' }], bonusDone: {} });
  g.markStop('mock-a'); return { run: g.val('run', null), full: g.val('fullRuns', []) }; });
ck('the finished run is summarized', full.run.summarized === true, JSON.stringify(full.run));
ck('a fully finished run is recorded in fullRuns with date, n and at', full.full.length === 1 && full.full[0].date === full.run.date && full.full[0].n === 1 && full.full[0].at === full.run.finishedAt, JSON.stringify(full.full));
// a second run, ticked off early with its core stop still open: summarized, but not a full run
const tick = await p.evaluate(() => { const g = window.__game, r = g.val('run', null);
  g.setVal('run', { ...r, n: 2, startedAt: Date.now(), summarized: false, finishedAt: undefined, ticked: Date.now(), stops: [{ id: 'mock-b', action: 'exam', kind: 'mock', min: 10, why: 't' }, { id: 'q-bonus', mode: 'drill', min: 5 }], bonusDone: {} });
  g.markStop('q-bonus'); return { run: g.val('run', null), full: g.val('fullRuns', []) }; });
ck('the ticked run is summarized too', tick.run.summarized === true);
ck('a ticked-off run is NOT recorded', tick.full.length === 1, JSON.stringify(tick.full));
ck('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); server.close();
// the save merge keeps fullRuns from both devices (a log keyed by at)
const e1 = { date: '2026-12-13', n: 1, at: 1000 }, e2 = { date: '2026-12-13', n: 2, at: 2000 };
const base = { updated: 1, flags: { fullRuns: [] } }, m = mergeSaves(base, { updated: 2, flags: { fullRuns: [e1] } }, { updated: 3, flags: { fullRuns: [e2] } });
ck('the save merge keeps the full runs of both devices', JSON.stringify(m.flags.fullRuns) === JSON.stringify([e1, e2]), JSON.stringify(m.flags.fullRuns));
// serve.py endpoint
const dir = await mkdtemp(join(tmpdir(), 'rs-')); await writeFile(join(dir, 'default.json'), JSON.stringify({ updated: 1, state: { flags: { fullRuns: [e1, { date: '', at: 5 }, e2] } } }));
const port = 20000 + Math.floor(Math.random() * 20000);
const py = spawn('python3', [join(root, 'serve.py'), '--port', String(port), '--host', '127.0.0.1'], { env: { ...process.env, PHYSICS_RPG_PROFILES: dir, PHYSICS_RPG_TOKEN: 'tok' }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
const get = async (path, tok) => { const r = await fetch(`http://127.0.0.1:${port}${path}`, { headers: tok ? { 'X-Token': tok } : {} }); return { status: r.status, body: await r.json().catch(() => null) }; };
const ok = await get('/api/run-status/default', 'tok');
ck('run-status returns the valid full runs and the server time', ok.status === 200 && JSON.stringify(ok.body.fullRuns) === JSON.stringify([e1, e2]) && typeof ok.body.now === 'number', JSON.stringify(ok));
ck('run-status needs the token', (await get('/api/run-status/default')).status === 401 || (await get('/api/run-status/default')).status === 403);
ck('run-status: unknown profile is 404', (await get('/api/run-status/nobody', 'tok')).status === 404);
py.kill();
process.exit(fails ? 1 : 0);
