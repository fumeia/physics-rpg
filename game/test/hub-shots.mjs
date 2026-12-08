// Screenshots of the hub for docs/shots/hub/ (deviceScaleFactor 2). Usage: node test/hub-shots.mjs [w h]
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
const root = new URL('..', import.meta.url).pathname, out = new URL('../../docs/shots/hub/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (q, res) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p === '/api/ping') { res.writeHead(200); return res.end('{"ok":false}'); } const f = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(f); } catch { res.writeHead(404); res.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const [W, H] = [+(process.argv[2] || 1440), +(process.argv[3] || 900)];
async function page(theme) {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?test=1&hub=1&theme=${theme}`); await p.waitForFunction(() => !!window.__game);
  // some progress so the rings are not empty: the first floors of QM and SS cleared, one card failed
  await p.evaluate(async () => { const g = window.__game, T = g.tower.towers();
    for (const [c, n] of [['qm', 3], ['solid-state', 2], ['astrophysics', 1]]) for (const f of T[c].filter((x) => x.kind === 'floor').slice(0, n)) { await g.tower.enter(f.key, 'full'); const ids = g.tower.run().ids; ids.forEach((id, i) => g.finish(id, i !== 4, 5)); g.tower.end('left'); }
  });
  await p.waitForTimeout(2500); await p.evaluate(() => window.__game.hub.open()); await p.waitForTimeout(400);
  return p;
}
const quiet = (p) => p.addStyleTag({ content: '#toast, .tw-lvup { display: none !important; }' });
const shot = async (p, name) => { await quiet(p); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: out + name }); console.log('wrote', name); };
const d = await page('dark'); console.log(await d.evaluate(() => [window.__game.state().overlay, document.getElementById('hub')?.style.display, document.getElementById('tower').style.display, getComputedStyle(document.getElementById('hub')).zIndex])); await shot(d, '1-hub-dark.png');
await d.hover('.hb-place.p-forge'); await shot(d, '3-courtyard-hover.png'); await d.mouse.move(5, 5);
await d.click('[data-hb="codex-spread"]'); await d.waitForTimeout(300); await shot(d, '4-codex.png');
await d.click('[data-hb="glossary"]'); await d.waitForTimeout(500); await shot(d, '5-glossary.png');
await d.evaluate(() => window.__game.hub.open()); await d.click('[data-hb="today"]'); await d.waitForTimeout(500); await shot(d, '6-today-ledger.png');
await d.evaluate(() => window.__game.hub.open()); await d.click('[data-portal="forge"]'); await d.waitForTimeout(500); await shot(d, '7-anvil-page.png');
await d.evaluate(() => window.__game.tower.open('qm')); await d.waitForTimeout(600); await shot(d, '8-tower-side-doors.png');
await d.evaluate(() => window.__game.close?.()); await d.keyboard.press('Escape'); await d.waitForTimeout(300); await shot(d, '9-minimal-hud.png');
const l = await page('light'); await shot(l, '2-hub-light.png');
await l.click('[data-hb="codex-spread"]'); await l.waitForTimeout(300); await shot(l, '4b-codex-light.png');
await b.close(); server.close();
