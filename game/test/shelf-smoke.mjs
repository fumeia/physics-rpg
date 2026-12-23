// Usage: node test/bounty-smoke.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname; const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0; const ck = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
// Courses this semester (Profile page): switching solid state off takes it out of the game (hub, tower, runs) without deleting
// its cards or the progress on them; switching it on brings it back. Usage: node test/shelf-smoke.mjs
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const T = (f, a) => p.evaluate(f, a);
const ready = async () => { await p.waitForFunction(() => !!window.__game, null, { timeout: 60000 }); await T(() => document.getElementById('tut-skip')?.click()); await p.click('#st-go').catch(() => {}); await p.waitForTimeout(600); await T(() => document.getElementById('tut-skip')?.click()); };
const towers = async () => { await T(() => window.__game.hub.open('spread')); await p.waitForTimeout(300); return T(() => [...document.querySelectorAll('#hub .hb-card[data-hb^="tower:"]')].map((x) => x.dataset.hb.slice(6))); };
await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1`); await T(() => localStorage.clear()); await p.reload(); await ready();
ck('before: three towers on the hub', (await towers()).length === 3);
const before = await T(() => window.__game.runStops().map((s) => s.id)); ck('before: today\'s run has solid-state stops', before.some((id) => id.startsWith('ss-')), before.join());
const ssDone = await T(() => { window.__game.finish('ss-bon-c1', true, 0); return window.__game.solvedIds().filter((id) => id.startsWith('ss-')); });
// switch solid state off on the Profile page
await T(() => window.__game.overlay('profile')); await p.waitForSelector('[data-shelf="solid-state"]', { timeout: 5000 });
await Promise.all([p.waitForEvent('load', { timeout: 20000 }), p.uncheck('[data-shelf="solid-state"]')]); await ready();
const tw = await towers(); ck('off: hub shows only QM and astro towers', tw.join() === 'qm,astrophysics', tw.join());
const stops = await T(() => window.__game.runStops().map((s) => s.id)); ck('off: today\'s run (planned before) has no solid-state stop', stops.length > 0 && !stops.some((id) => id.startsWith('ss-')), stops.join());
await T(() => window.__game.tower.open()); await p.waitForTimeout(400);
const tabs = await T(() => [...document.querySelectorAll('.tw-tab')].map((x) => [...x.classList].find((c) => c.startsWith('c-'))).join()); ck('off: tower tabs QM and astro only', tabs === 'c-qm,c-astrophysics', tabs);
const kept = await T(() => window.__game.solvedIds().filter((id) => id.startsWith('ss-'))); ck('off: solid-state progress is kept', ssDone.length > 0 && ssDone.every((id) => kept.includes(id)), `${ssDone} / ${kept}`);
// the same choice is in the profile (synced), so another device follows
ck('off: saved in the profile', JSON.stringify((await T(() => window.__game.val('settings', {}))).shelved) === '["solid-state"]');
// switch it on again
await T(() => window.__game.overlay('profile')); await p.waitForSelector('[data-shelf="solid-state"]', { timeout: 5000 });
ck('profile: solid state shows as off', !(await p.isChecked('[data-shelf="solid-state"]')));
await Promise.all([p.waitForEvent('load', { timeout: 20000 }), p.check('[data-shelf="solid-state"]')]); await ready();
ck('on again: three towers', (await towers()).length === 3);
ck('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); server.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
