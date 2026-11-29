// Designer walkthrough: plays the main flows on desktop and phone and screenshots every screen (not a pass/fail test).
// Usage: OUT=/some/dir PORT=8791 [THEME=dark] node test/walkthrough.mjs   (with python3 serve.py --port 8791 running)
import { chromium, devices } from 'playwright-core';
const OUT = process.env.OUT, PORT = process.env.PORT || 8791, theme = process.env.THEME || 'light';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
async function walk(name, opts) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errs.push(`${name} console: ${m.text().slice(0, 160)}`); });
  let n = 0; const shot = async (label) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${name}-${String(++n).padStart(2, '0')}-${label}.png` }); };
  await p.goto(`http://127.0.0.1:${PORT}/index.html?test=1&hud=compact&theme=${theme}`); await p.evaluate((th) => { localStorage.clear(); localStorage.setItem('physics-rpg-theme', th); }, theme); await p.reload();
  await p.waitForFunction(() => !!window.__game, null, { timeout: 40000 }); await p.waitForTimeout(1500);
  await shot('start');
  await p.click('#st-go').catch(() => {}); await p.waitForTimeout(1200); await shot('first-view');
  await p.evaluate(() => document.getElementById('tut-skip')?.click()); await p.keyboard.press('Escape');
  await p.keyboard.press('KeyC'); await shot('campaign-setup');
  await p.click('#cp-setup-ok').catch(() => {}); await p.waitForTimeout(600); await shot('campaign');
  await p.evaluate(() => document.querySelector('.cp-focus')?.scrollIntoView()); await shot('campaign-run');
  await p.keyboard.press('Escape'); await p.keyboard.press('KeyR'); await p.waitForTimeout(1200); await shot('run-first-stop');
  await p.evaluate(() => document.querySelector('#panel')?.scrollTo(0, 99999)); await shot('run-first-stop-bottom');
  await p.evaluate(() => window.__game.close()); await p.keyboard.press('KeyM'); await shot('menu');
  await p.keyboard.press('Escape'); await p.keyboard.press('KeyV'); await shot('study-hub');
  await p.keyboard.press('Escape'); await p.keyboard.press('KeyX'); await shot('exam-hall');
  await p.keyboard.press('Escape'); await p.keyboard.press('KeyN'); await p.waitForTimeout(1500); await shot('nexus');
  await p.evaluate(() => window.__game.open('ss-pho-c1')); await p.waitForTimeout(900); await shot('calc');
  await p.evaluate(() => window.__game.open('qm-wm-L1')); await p.waitForTimeout(900); await shot('lesson');
  await p.evaluate(() => window.__game.open('lab-qm-avoided')); await p.waitForTimeout(1500); await shot('lab');
  await p.evaluate(() => window.__game.open('ss-tx-b2')); await p.waitForTimeout(900); await shot('boss');
  await ctx.close();
}
await walk('desk', { viewport: { width: 1366, height: 820 } });
await walk('phone', { ...devices['Pixel 7'] });
console.log(errs.length ? errs.join('\n') : 'no errors'); await b.close();
