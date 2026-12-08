// The Tower (Phase 2), screens and rules: the pixel-tower overview (one tower per course, floors = topics, boss floors, the crown),
// the floor HUD inside the 3D crypt (rooms/crypt.js), and the game rules around the existing cards: hearts, floor keys, relics, XP and
// level-ups, the boss timer, the assist level, the weakness rune pick, ambushes, echoes, side portals, the mixed floor and the
// sessions (one door, full floor, boss attempt, lazy day). The cards themselves open in the existing card / battle panel (main.js).
// Logic and data live in tower.js; main.js passes the hooks (ctx) and builds the 3D floor.
import { ic } from './icons.js';
import { levelOf } from './missions.js';
import { enemyOf, spriteSvg } from './battle.js';
import * as TW from './tower.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const plain = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&#8217;/g, '’').replace(/&amp;/g, '&');
const COURSE = {
  qm: { name: 'Quantum Mechanics', short: 'QM', glyph: 'portal', accent: '#4f63d8', tower: 'Tower of Superposition' },
  'solid-state': { name: 'Solid State', short: 'SS', glyph: 'bricks', accent: '#c07a3e', tower: 'Tower of the Lattice' },
  astrophysics: { name: 'Astrophysics', short: 'Astro', glyph: 'sparkle', accent: '#8a5cd0', tower: 'Tower of the Night Sky' },
};
const ORDER = ['qm', 'solid-state', 'astrophysics'];

export function createTower(ctx) {
  const { store } = ctx;
  let towers = null, root = null, hud = null, modal = null, raf = 0, crypt = null, floorNow = null, focusIt = null, lastResult = null, ambDist = 0, lastPos = null, timerIv = 0;
  const S = () => TW.readState(store.val('tower', null));
  const save = (s) => store.setVal('tower', s);
  const patch = (fn) => { const s = S(); fn(s); save(s); return s; };
  const encOf = (id) => ctx.encIndex.get(id)?.enc;
  const passed = (id) => store.isPassed(id);
  const dueSet = () => new Set(store.dueReviews());
  const T = () => (towers ||= TW.buildTowers(ctx.campaign.topics().courses, encOf));
  const floorOf = (key) => { if (key === 'mixed') return mixedFloor(); for (const t of Object.values(T())) if (t.byKey.has(key)) return t.byKey.get(key); return null; };
  const level = () => levelOf(store.xp);
  const rnd = () => Math.random();

  // ---- keys, bosses, relics, levels: settled after every card and whenever the overview opens
  function settle(quiet = false) {
    const s = S(); let changed = false; const gains = [];
    if (!s.init) { s.init = Date.now(); s.lv = level().lv; changed = true; quiet = true; } // the first visit: floors you already cleared get their keys, without XP
    for (const t of Object.values(T())) for (const f of t.floors) {
      if (f.kind === 'crown' || !f.doors.length) continue;
      const st = TW.floorStatus(f, passed);
      if (f.kind === 'floor' && st.clear && !s.keys[f.key]) { s.keys[f.key] = Date.now(); changed = true; if (!quiet) { store.addXp(TW.XP.key); gains.push(`${ic('key')} Floor key: <b>${esc(f.short)}</b> (+${TW.XP.key} XP)`); } }
      if (f.kind === 'boss' && st.clear && !s.bossWins[f.key]) {
        s.bossWins[f.key] = Date.now(); changed = true; const r = TW.nextRelic(s.relics); if (r) s.relics[r.id] = Date.now();
        if (!quiet) { store.addXp(TW.XP.boss); gains.push(`${ic('crown')} Boss defeated (+${TW.XP.boss} XP)${r ? `. Relic: <b>${r.name}</b>, ${r.desc}` : ''}`); const sv = store.val('stats', {}) || {}; store.setVal('stats', { ...sv, dungeonClears: (sv.dungeonClears || 0) + 1 }); }
      }
    }
    const lv = level().lv, prev = s.lv || 0; if (lv > prev) { s.lv = lv; changed = true; if (!quiet && prev) { gains.push(`${ic('starFull')} <b>Level up: ${lv}</b> · ${level().rank}`); levelBanner(lv); } }
    if (changed) save({ ...S(), keys: s.keys, bossWins: s.bossWins, relics: s.relics, lv: s.lv, init: s.init });
    for (const g of gains) ctx.toast(g, 6000);
    if (changed && root && isOpen()) render();
    return gains;
  }
  function levelBanner(lv) { const b = document.createElement('div'); b.className = 'tw-lvup'; b.innerHTML = `<b>LEVEL ${lv}</b><span>${esc(level().rank)}</span>`; document.body.appendChild(b); ctx.sfx?.goal?.(); setTimeout(() => b.remove(), 2600); }

  // ================================================================ overview: the pixel tower
  function ensureRoot() {
    if (root) return root;
    root = document.createElement('div'); root.id = 'tower'; root.style.display = 'none'; document.body.appendChild(root);
    root.addEventListener('click', onClick);
    return root;
  }
  const curCid = () => { const c = S().cur; return ORDER.includes(c) && T()[c] ? c : 'qm'; };
  function selected(cid) { const s = S(), t = T()[cid]; return t.byKey.get(s.sel[cid]) || TW.currentFloor(t, passed, s.keys); }
  function show(cid) {
    ensureRoot(); settle(); if (cid && T()[cid]) patch((s) => { s.cur = cid; });
    render(); root.style.display = ''; document.body.classList.add('tw-open'); startSky();
    requestAnimationFrame(() => { const el = root.querySelector('.tw-fl.sel') || root.querySelector('.tw-fl.cur'); el?.scrollIntoView({ block: 'center' }); });
  }
  function hide() { if (!root) return; root.style.display = 'none'; document.body.classList.remove('tw-open'); cancelAnimationFrame(raf); raf = 0; }
  const isOpen = () => !!root && root.style.display !== 'none';
  function heartsHtml(n, max) { return `<span class="tw-hearts" title="${n} of ${max} hearts">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'lost'}"></i>`).join('')}</span>`; }
  function topHtml(cid) {
    const s = S(), lv = level(), max = TW.maxHearts(s.relics), run = s.run && !s.run.done ? s.run : null;
    const tabs = ORDER.filter((c) => T()[c]).map((c) => { const m = ctx.campaign.courseMastery(c); return `<button class="tw-tab c-${c}${c === cid ? ' cur' : ''}" data-twc="${c}" title="${COURSE[c].tower}">${ic(COURSE[c].glyph)}<b>${COURSE[c].short}</b><small>${m.pct}%</small></button>`; }).join('');
    const relics = TW.RELICS.filter((r) => s.relics[r.id]);
    return `<header class="tw-top"><div class="tw-tabs">${tabs}</div>
      <div class="tw-lv" title="${lv.into} of ${lv.need} XP to level ${lv.lv + 1}"><b class="tw-lvn">${lv.lv}</b><span><i>${esc(lv.rank)}</i><span class="tw-xpbar"><s style="width:${Math.round(100 * lv.into / Math.max(1, lv.need))}%"></s></span></span></div>
      ${heartsHtml(run ? run.hearts : max, max)}
      <div class="tw-relics">${relics.length ? relics.map((r) => `<span class="tw-relic" title="${esc(r.name)}: ${esc(r.desc)}">${ic(r.icon)}</span>`).join('') : '<span class="tw-norelic" title="Relics come from bosses">no relics yet</span>'}</div>
      <div class="tw-assist" role="radiogroup" title="Assist level">${Object.entries(TW.ASSIST).map(([k, a]) => `<button data-assist="${k}" class="${s.assist === k ? 'cur' : ''}" title="${esc(a.desc)}">${ic(a.icon)}${a.name}</button>`).join('')}</div>
      <button class="tw-x" data-twx title="Back to the hub (H)">${ic('spread')}</button></header>`;
  }
  function windowsHtml(f, due) {
    const ids = f.doors.slice(0, 30); return ids.map((id) => `<i class="${passed(id) ? 'lit' : due.has(id) ? 'due' : store.isSolved(id) ? 'tried' : ''}"></i>`).join('');
  }
  function towerHtml(cid) {
    const t = T()[cid], s = S(), due = dueSet(), cur = TW.currentFloor(t, passed, s.keys), sel = selected(cid);
    const rows = [...t.floors].reverse().map((f) => {
      const st = TW.floorStatus(f, passed, (id) => due.has(id)), open = f.kind !== 'boss' || TW.bossOpen(f, s.keys);
      const cls = [f.kind, st.clear ? 'clear' : '', f === cur ? 'cur' : '', f === sel ? 'sel' : '', open ? '' : 'locked', st.due ? 'hasdue' : ''].join(' ');
      if (f.kind === 'crown') return `<button class="tw-roof${f === sel ? ' sel' : ''}" data-fl="${f.key}" title="${esc(f.label)}"><span class="tw-flag"></span><span class="tw-roofwin">${ic('crown')}</span><span class="tw-rooflab">CROWN</span></button>`;
      const tag = f.kind === 'boss' ? (s.bossWins[f.key] ? ic('crown') : open ? ic('skull') : ic('key')) : s.keys[f.key] ? ic('key') : st.due ? `<em>${st.due}</em>` : '';
      return `<button class="tw-fl ${cls}" data-fl="${f.key}" title="${esc(f.label)}"><span class="tw-num">${f.kind === 'boss' ? ic('crown') : f.n}</span><span class="tw-win">${windowsHtml(f, due)}</span><span class="tw-tag">${tag}</span>${f === cur || f === sel ? `<span class="tw-door pt-ring">${ic(f.kind === 'boss' ? 'skull' : 'door')}</span>` : ''}${f === cur ? '<span class="tw-hero"></span>' : ''}</button>`;
    }).join('');
    return `<div class="tw-scroll"><div class="tw-build"><div class="tw-torches"></div>${rows}<div class="tw-gate">${ic('door')}</div></div><div class="tw-ground"></div></div>`;
  }
  function sortTiles(f) {
    const by = {}; for (const id of [...f.doors, ...f.optional]) { const k = TW.sortOf(encOf(id)); (by[k] ||= { n: 0, d: 0 }); by[k].n++; if (passed(id)) by[k].d++; }
    return `<div class="tw-sorts">${TW.SORT_ORDER.filter((k) => by[k]).map((k) => { const so = TW.SORTS[k]; return `<span class="tw-sort" style="--sc:${so.color}" title="${so.name}: ${so.verb}">${ic(so.icon)}<b>${so.name}</b><small>${by[k].d}/${by[k].n}</small></span>`; }).join('')}</div>`;
  }
  function segBar(pct) { const n = 10, on = Math.round(pct * n); return `<span class="tw-seg">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}${i === 6 ? ' mark' : ''}"></i>`).join('')}</span>`; }
  function cardHtml(cid) {
    const t = T()[cid], f = selected(cid), s = S(), due = dueSet(), st = TW.floorStatus(f, passed, (id) => due.has(id));
    const res = lastResult && (lastResult.key === f.key || !String(lastResult.key).includes("/") || String(lastResult.key).startsWith(f.cid + "/")) ? `<div class="tw-result ${lastResult.cls}">${lastResult.html}</div>` : '';
    let body = '';
    if (f.kind === 'crown') {
      body = `<h2><span class="tw-badge crown">${ic('crown')} CROWN</span>The full old exam</h2><p class="tw-lead">At the top of the ${COURSE[cid].tower}: a whole old exam under the real timer, graded 1 to 6 like the exam itself.</p>
        <div class="tw-go"><button class="tw-btn big gold" data-twexam="${cid}">${ic('timer')}<b>Exam hall</b><small>full mock exam, timed</small></button>${f.doors.length ? `<button class="tw-btn big" data-twgo="full" data-twf="${f.key}">${ic('crown')}<b>Crown hall</b><small>${f.doors.length} exam sets as doors</small></button>` : ''}</div>`;
    } else {
      const open = f.kind !== 'boss' || TW.bossOpen(f, s.keys), boss = f.kind === 'boss';
      const pick = boss ? TW.sessionDoors(f, 'boss', passed).map(encOf) : [], mins = boss ? TW.bossMinutes(pick) : 0;
      const portals = boss ? [] : TW.portalsFor(T(), f, ctx.links(), (id) => ctx.encIndex.get(id)?.roomId);
      const guards = boss ? f.floors.map((k) => floorOf(k)).filter(Boolean) : [];
      const head = boss ? `<h2><span class="tw-badge boss">${ic('crown')} BOSS</span>${esc(f.label)}</h2><p class="tw-lead">Old-exam problems of ${guards.map((g) => `<b>${esc(g.short)}</b>`).join(', ')}. Paper and pen, final answers only, ${TW.MIN_PER_POINT} min per point.</p>`
        : `<h2><span class="tw-badge">FLOOR ${f.n}</span>${esc(f.label)}</h2><p class="tw-freq">${ic('flame')} in <b>${f.count}</b> of ${f.of} old exams${f.freq >= 0.6 ? ' · <b class="hot">core topic</b>' : ''}</p>`;
      const state = `<div class="tw-state">${segBar(st.pct)}<span><b>${st.done}</b>/${st.n} doors${st.due ? ` · <b class="due">${st.due} due</b>` : ''}</span><span class="tw-keyst ${(boss ? s.bossWins[f.key] : s.keys[f.key]) ? 'got' : ''}">${ic(boss ? 'crown' : 'key')}${(boss ? s.bossWins[f.key] : s.keys[f.key]) ? (boss ? 'defeated' : 'key won') : '70 % clears'}</span></div>`;
      const links = portals.length ? `<div class="tw-links">${portals.map((p) => `<button class="tw-portal" data-twf="${p.floor}" data-twsel="1" title="${esc(p.title)}"><span class="pt-ring">${ic('portal')}</span><span><small>${COURSE[p.cid].short} · ${esc(p.title)}</small><b>${esc(p.label)}</b></span></button>`).join('')}</div>` : '';
      const go = !open ? `<p class="tw-lock">${ic('key')} Sealed: clear ${Math.ceil(f.floors.length * 2 / 3)} of the ${f.floors.length} floors below it to open the gate.</p><div class="tw-go"><button class="tw-btn" data-twgo="boss" data-twf="${f.key}" data-twforce="1">${ic('skull')}<b>Challenge it anyway</b><small>${pick.length} problem${pick.length === 1 ? '' : 's'} · ${mins} min</small></button></div>`
        : boss ? `<div class="tw-go"><button class="tw-btn big crimson" data-twgo="boss" data-twf="${f.key}">${ic('skull')}<b>Boss attempt</b><small>${pick.length} problem${pick.length === 1 ? '' : 's'} · ${mins} min</small></button><button class="tw-btn" data-twgo="one" data-twf="${f.key}">${ic('timer')}<b>One problem</b><small>${TW.bossMinutes(pick.slice(0, 1))} min</small></button></div>`
        : `<div class="tw-go"><button class="tw-btn big gold" data-twgo="full" data-twf="${f.key}">${ic('play')}<b>Full floor</b><small>${f.doors.length + f.optional.length} doors</small></button><button class="tw-btn" data-twgo="one" data-twf="${f.key}">${ic('door')}<b>One door</b><small>the best next one</small></button><button class="tw-btn" data-twgo="lazy" data-twf="${f.key}" ${f.signs.size ? '' : 'disabled'}>${ic('cloud')}<b>Lazy day</b><small>signboards and runes</small></button></div>`;
      body = head + state + sortTiles(f) + links + go;
    }
    // interleaving around the tower: the mixed floor, echoes due, bounties
    const dueN = store.dueReviews().filter((id) => ctx.encIndex.has(id)).length, nKeys = Object.keys(s.keys).length;
    const board = (ctx.board?.() || []).filter((x) => x.cid === cid).slice(0, 3);
    // side doors of the courtyard, where they fit this floor: the drill yard always, the anvil on QM floors (the forge is QM), the
    // graveyard when cards of this floor failed or are due again (Phase 3: the practice modes as places, not a menu)
    const failedHere = f.kind === 'crown' ? 0 : [...f.doors, ...(f.optional || [])].filter((id) => store.isSolved(id) && !passed(id)).length;
    const side = [['drills', 'dummy', 'Drill yard', 'spot the error'], cid === 'qm' ? ['forge', 'anvil', 'Anvil', 'formulas by heart'] : null, failedHere || st.due ? ['mistakes', 'grave', 'Graveyard', `${failedHere + st.due} fallen here`] : null, f.kind === 'boss' ? ['feynman', 'shrine', 'Shrine', 'explain it first'] : null].filter(Boolean);
    const sideHtml = side.length ? `<div class="tw-side">${side.map(([k, i, n, d]) => `<button class="tw-sidedoor" data-twportal="${k}" title="${n}: ${d}"><span class="pt-ring">${ic(i)}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>` : '';
    const extras = sideHtml + `<div class="tw-extra"><button class="tw-mini" data-twgo="full" data-twf="mixed" ${nKeys || dueN ? '' : 'disabled'} title="Due cards of all courses and cards of your cleared floors, shuffled"><span class="pt-ring mix">${ic('shuffle')}</span><b>Mixed hall</b><small>${nKeys ? `${nKeys} cleared floor${nKeys === 1 ? '' : 's'}` : 'clear a floor first'}${dueN ? ` · ${dueN} due` : ''}</small></button>
      ${board.length ? `<div class="tw-bounty"><b>${ic('swords')} Bounties</b>${board.map((x) => { const fl = T()[cid].floors.find((g) => g.doors.includes(x.enc.id)); return fl ? `<button data-twbounty="${x.enc.id}" data-twf="${fl.key}" title="${esc(plain(x.enc.title))}">${ic('shield')}<span>${esc(plain(x.enc.title)).replace(/^Sheet \d+ Q\d+:\s*/, '').slice(0, 46)}</span><em>+${x.b.xp}</em></button>` : ''; }).join('')}</div>` : ''}</div>`;
    return `<aside class="tw-card c-${cid}">${res}${body}${extras}</aside>`;
  }
  function render() {
    const cid = curCid(); root.className = `tw c-${cid}`;
    root.innerHTML = `<canvas class="tw-sky"></canvas><div class="tw-moon"></div>${topHtml(cid)}<div class="tw-stage"><div class="tw-col"><div class="tw-name">${ic(COURSE[cid].glyph)} ${COURSE[cid].tower}</div>${towerHtml(cid)}</div>${cardHtml(cid)}</div>`;
    ctx.M && root.querySelectorAll('.tw-card h2, .tw-card .tw-lead').forEach((el) => { el.innerHTML = ctx.M(el.innerHTML); });
  }
  function onClick(ev) {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.twx !== undefined) { ctx.close(); return; }
    if (b.dataset.twc) { patch((s) => { s.cur = b.dataset.twc; }); lastResult = null; render(); requestAnimationFrame(() => root.querySelector('.tw-fl.sel, .tw-fl.cur')?.scrollIntoView({ block: 'center' })); return; }
    if (b.dataset.assist) { patch((s) => { s.assist = b.dataset.assist; }); render(); return; }
    if (b.dataset.twexam) { ctx.openExam(b.dataset.twexam); return; }
    if (b.dataset.twportal) { ctx.openPortal?.(b.dataset.twportal); return; }
    if (b.dataset.twbounty) { enter(b.dataset.twf, 'full', { open: b.dataset.twbounty }); return; }
    if (b.dataset.twgo) { enter(b.dataset.twf, b.dataset.twgo, { force: !!b.dataset.twforce }); return; }
    if (b.dataset.twsel) { const f = floorOf(b.dataset.twf); if (f) { patch((s) => { s.cur = f.cid; s.sel[f.cid] = f.key; }); render(); } return; }
    if (b.dataset.fl) { const k = b.dataset.fl; patch((s) => { s.sel[curCid()] = k; }); lastResult = null; render(); return; }
  }
  // the sky behind the tower: twinkling stars and drifting embers (dark), drifting dust and pixel clouds (light)
  function startSky() {
    cancelAnimationFrame(raf); const cv = root.querySelector('.tw-sky'); if (!cv) return;
    const light = document.documentElement.dataset.theme === 'light', g = cv.getContext('2d');
    const raw = (prop, v) => { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, prop === 'fill' ? '__fill' : '__stroke'); if (d) d.set.call(g, v); else g[prop === 'fill' ? 'fillStyle' : 'strokeStyle'] = v; };
    let W = 0, H = 0; const stars = [], motes = [], clouds = [];
    const size = () => { W = cv.width = Math.round(cv.clientWidth / 2); H = cv.height = Math.round(cv.clientHeight / 2); stars.length = 0; motes.length = 0; clouds.length = 0;
      for (let i = 0; i < 140; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * 0.85, s: Math.random() < 0.15 ? 2 : 1, p: Math.random() * 6, c: ['#ffffff', '#ffe08a', '#9fd0ff'][i % 3] });
      for (let i = 0; i < 46; i++) motes.push({ x: Math.random() * W, y: Math.random() * H, v: 4 + Math.random() * 10, w: Math.random() * 6 });
      for (let i = 0; i < 6; i++) clouds.push({ x: Math.random() * W, y: 20 + Math.random() * H * 0.4, w: 40 + Math.random() * 60, v: 2 + Math.random() * 4 }); };
    size(); let t0 = performance.now();
    const frame = (now) => {
      if (!isOpen()) return; raf = requestAnimationFrame(frame); const t = now / 1000, dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      if (cv.clientWidth / 2 !== W && Math.abs(cv.clientWidth / 2 - W) > 2) size();
      g.clearRect(0, 0, W, H);
      if (!light) for (const s of stars) { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + s.p)); g.globalAlpha = a; raw('fill', s.c); g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s); }
      else for (const c of clouds) { c.x += c.v * dt; if (c.x > W + c.w) c.x = -c.w; raw('fill', '#ffffff'); g.globalAlpha = 0.85; g.fillRect(Math.round(c.x), Math.round(c.y), Math.round(c.w), 8); g.fillRect(Math.round(c.x + c.w * 0.2), Math.round(c.y - 6), Math.round(c.w * 0.5), 6); }
      for (const m of motes) { m.y -= m.v * dt; m.x += Math.sin(t + m.w) * 0.15; if (m.y < -2) { m.y = H + 2; m.x = Math.random() * W; } g.globalAlpha = light ? 0.45 : 0.75; raw('fill', light ? '#b08a3a' : '#ffb347'); g.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); }
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
  }

  // ================================================================ entering a floor: the 3D crypt and its HUD
  function mixedFloor() {
    const s = S(), seed = Math.floor(Date.now() / 86400000) * 7919;
    const ids = TW.mixedDoors(T(), s.keys, passed, store.dueReviews().filter((id) => ctx.encIndex.has(id)), seed, 8);
    return { key: 'mixed', kind: 'mixed', cid: 'mixed', n: 0, label: 'The Mixed Hall', short: 'Mixed hall', doors: ids, optional: [], signs: new Set(), freq: 1 };
  }
  function doorSpec(id, extra = {}) {
    const e = encOf(id), so = TW.SORTS[TW.sortOf(e)], due = store.hasReview(id) && store.dueReviews().includes(id);
    return { id, sort: TW.sortOf(e), icon: so.icon, color: so.color, name: so.name, title: plain(e?.title || id), state: passed(id) && !due ? 'open' : due ? 'due' : 'sealed', ...extra };
  }
  async function enter(key, mode = 'full', { open = null, force = false } = {}) {
    const f = floorOf(key); if (!f) return;
    if (f.kind === 'boss' && !force && !TW.bossOpen(f, S().keys) && mode !== 'boss') mode = 'boss';
    let ids = TW.sessionDoors(f, f.kind === 'boss' && mode === 'full' ? 'boss' : mode, passed, (id) => store.dueReviews().includes(id));
    if (open && !ids.includes(open)) ids = [...ids, open];
    if (!ids.length && mode !== 'lazy') { ctx.toast(f.kind === 'mixed' ? 'The mixed hall is empty: clear a floor first (70 % of its doors), or wait for a review to come due.' : 'This floor has no doors yet.'); return; }
    const s = S(), max = TW.maxHearts(s.relics), boss = f.kind === 'boss';
    const encs = ids.map(encOf), mins = boss ? TW.bossMinutes(encs) : 0;
    const echoes = boss || mode === 'lazy' || mode === 'one' || f.kind !== 'floor' ? [] : TW.echoesFor(T()[f.cid], f, store.dueReviews(), 2);
    const lit = f.doors.concat(f.optional).filter((id) => f.signs.has(id) && passed(id)).length;
    const run = { floor: f.key, cid: f.cid, mode, at: Date.now(), hearts: max, max, ids, echo: echoes, lost: {}, free: (s.relics.quill ? 1 : 0) + lit, xp0: store.xp, cleared: [], deadline: boss ? Date.now() + mins * 60000 : 0, minutes: mins, done: null };
    save({ ...s, run, cur: f.cid === 'mixed' ? s.cur : f.cid, sel: f.cid === 'mixed' ? s.sel : { ...s.sel, [f.cid]: f.key } });
    lastResult = null; hide(); ctx.closeOverlay?.();
    if (boss) { const sv = store.val('stats', {}) || {}; store.setVal('stats', { ...sv, dungeons: (sv.dungeons || 0) + 1 }); }
    const bounties = new Map((ctx.board?.() || []).map((x) => [x.enc.id, x.b.xp]));
    const signs = mode === 'one' ? [] : ids.filter((id) => f.signs.has(id)).map((id) => ({ id, title: plain(encOf(id)?.title), lit: passed(id) }));
    const doors = ids.filter((id) => mode === 'one' || !f.signs.has(id)).map((id) => doorSpec(id, { bounty: bounties.get(id) || 0, optional: f.optional.includes(id) }));
    const portals = mode === 'full' ? TW.portalsFor(T(), f, ctx.links(), (id) => ctx.encIndex.get(id)?.roomId).map((p) => ({ ...p, color: COURSE[p.cid].accent })) : [];
    const cid = f.cid === 'mixed' ? (ctx.encIndex.get(ids[0])?.course || 'qm') : f.cid;
    const spec = { key: f.key, cid, title: f.label, light: document.documentElement.dataset.theme === 'light', accent: COURSE[cid]?.accent, boss, seed: [...f.key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0,
      doors, signs, portals, shrine: mode === 'lazy', exitLabel: mode === 'one' ? 'BACK TO THE TOWER' : 'UP THE STAIRS',
      echoes: echoes.map((id) => { const ref = ctx.encIndex.get(id); return { id, title: plain(ref?.enc.title), sprite: spriteSvg(enemyOf(ref.enc, ref.course), 64) }; }), ids: [...ids, ...echoes] };
    try { await document.fonts?.load?.('700 40px Cinzel'); await document.fonts?.load?.('28px "Libre Caslon Text"'); } catch { /* fallback fonts */ }
    floorNow = f; crypt = await ctx.enterFloor(spec);
    showHud(); ambDist = 0; lastPos = null;
    if (s.assist === 'exam') ctx.closeCodex?.();
    clearInterval(timerIv); timerIv = setInterval(tickTimer, 500);
    if (open) setTimeout(() => openDoor(open), 350);
    else if (mode === 'one' && ids[0]) setTimeout(() => openDoor(ids[0]), 450);
    else ctx.toast(`${ic(boss ? 'skull' : 'door')} <b>${esc(f.label)}</b>: ${boss ? `${ids.length} exam problem${ids.length === 1 ? '' : 's'}, ${mins} min on the clock.` : mode === 'lazy' ? 'a lazy day. Read the signboards; the rune shrine at the end has formula flashcards.' : `${doors.length} sealed door${doors.length === 1 ? '' : 's'}${signs.length ? ` and ${signs.length} signboard${signs.length === 1 ? '' : 's'}` : ''}. Walk up to a door and press E, or click it.`}`, 5200);
  }
  const run = () => { const r = S().run; return r && !r.done ? r : null; };
  const patchRun = (fn) => patch((s) => { if (s.run) fn(s.run); });
  function showHud() {
    if (!hud) { hud = document.createElement('div'); hud.id = 'tw-hud'; document.body.appendChild(hud); hud.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.twh === 'tower') toOverview(); else if (b.dataset.twh === 'leave') endRun('left'); else if (b.dataset.twh === 'open' && focusIt) interact(focusIt); }); }
    hud.style.display = ''; document.body.classList.add('in-tower'); paintHud();
  }
  function hideHud() { if (hud) hud.style.display = 'none'; document.body.classList.remove('in-tower', 'dungeon', 'tw-exam'); }
  function paintHud() {
    const r = run(), f = floorNow; if (!hud || !f) return;
    const s = S(), cid = f.cid === 'mixed' ? 'mixed' : f.cid, done = r ? r.ids.filter((id) => passed(id)).length : 0;
    const relics = TW.RELICS.filter((x) => s.relics[x.id]);
    hud.className = `c-${cid}${f.kind === 'boss' ? ' boss' : ''}`;
    document.body.classList.toggle('dungeon', f.kind === 'boss'); document.body.classList.toggle('tw-exam', s.assist === 'exam');
    hud.innerHTML = `<div class="tw-htl"><small>${f.kind === 'mixed' ? 'All three towers' : `${COURSE[cid]?.name} · ${f.kind === 'boss' ? 'boss floor' : `floor ${f.n}`}`}${r?.mode && r.mode !== 'full' ? ` · ${{ one: 'one door', boss: 'boss attempt', lazy: 'lazy day' }[r.mode] || ''}` : ''}</small><b>${esc(f.short || f.label)}</b><span>${done} of ${r ? r.ids.length : 0} doors cleared</span></div>
      <div class="tw-htr"><div class="tw-time" ${r?.deadline ? '' : 'hidden'}></div>${heartsHtml(r ? r.hearts : 0, r ? r.max : 3)}<span class="tw-hassist">${ic(TW.ASSIST[s.assist].icon)} ${TW.ASSIST[s.assist].name}${r?.free ? ` · ${r.free} free hint${r.free === 1 ? '' : 's'}` : ''}</span><span class="tw-hbtns"><button data-twh="tower" title="The tower overview (U)">${ic('stairs')} Tower</button><button data-twh="leave" title="End this floor run (Q)">${ic('x')} Leave</button></span></div>
      ${relics.length ? `<div class="tw-hrel">${relics.map((x) => `<span title="${esc(x.desc)}">${ic(x.icon)} ${esc(x.name)}</span>`).join('')}</div>` : ''}
      <div class="tw-scrollbar" hidden></div>`;
    tickTimer(); paintFocus();
  }
  function tickTimer() {
    const r = run(); const el = hud?.querySelector('.tw-time'); if (!r || !el || !r.deadline) return;
    const left = Math.max(0, r.deadline - Date.now()), m = Math.floor(left / 60000), sec = Math.floor(left / 1000) % 60;
    el.innerHTML = `<b>${m}:${String(sec).padStart(2, '0')}</b><small>of ${r.minutes} min · ${TW.MIN_PER_POINT} min per point</small>`; el.classList.toggle('low', left < 5 * 60000);
    if (!left && !r.timeUp) { patchRun((x) => { x.timeUp = true; }); ctx.closeCard?.(); ctx.toast(`${ic('timer')} Time is up. The exam would be collected now; what you finished counts.`, 7000); setTimeout(() => endRun('time'), 1200); }
  }
  // the scroll at the bottom: what the door in front of you is
  function setFocus(it) { if (it === focusIt) return; focusIt = it; paintFocus(); }
  function paintFocus() {
    const el = hud?.querySelector('.tw-scrollbar'); if (!el) return; const it = focusIt;
    if (!it || ctx.blocking()) { el.hidden = true; return; } el.hidden = false;
    let h4 = '', p = '', key = 'open the door';
    if (it.type === 'tw-door') { const d = it.ref, so = TW.SORTS[d.sort], e = encOf(d.id); h4 = `${ic(so.icon)} ${so.name} · ${so.verb}${e?.type === 'boss' ? ` · ${TW.pointsOf(e)} points, ${TW.MIN_PER_POINT * TW.pointsOf(e)} min` : ''}${d.state === 'open' ? ' · cleared' : d.state === 'due' ? ' · due again' : ''}`; p = esc(d.title); key = d.state === 'open' ? 'fight it again' : TW.WEAK_SORTS.includes(d.sort) ? 'pick a rune, then fight' : 'break the seal'; }
    else if (it.type === 'tw-sign') { h4 = `${ic('scroll')} Signboard${it.ref.lit ? ' · read, torch lit' : ''}`; p = esc(it.ref.title); key = 'read it (a lit torch gives a free hint on this floor)'; }
    else if (it.type === 'tw-echo') { h4 = `${ic('ghost')} Echo of a card that is due again`; p = esc(it.ref.title); key = 'face it'; }
    else if (it.type === 'tw-portal') { h4 = `${ic('portal')} Side portal · ${esc(it.ref.title)}`; p = `to ${COURSE[it.ref.cid]?.short} floor: <b>${esc(it.ref.label)}</b>`; key = 'step through'; }
    else if (it.type === 'tw-exit') { h4 = `${ic('stairs')} The stairs`; p = 'Back up to the tower; your progress on this floor is kept.'; key = 'climb'; }
    else if (it.type === 'tw-shrine') { h4 = `${ic('rune')} Rune shrine`; p = 'Formula flashcards: say the formula, then turn the card.'; key = 'touch the rune'; }
    el.innerHTML = ctx.M(`<h4>${h4}</h4><p>${p}</p><div class="keys"><span><b>E</b> or click: ${key}</span><span><b>Q</b> leave</span><span><b>U</b> tower</span></div>`);
  }
  function interact(it) {
    if (!it || modal) return;
    if (it.type === 'tw-door' || it.type === 'tw-sign') openDoor(it.ref.id);
    else if (it.type === 'tw-echo') { if (!it.gone) openDoor(it.ref.id, { echo: true }); }
    else if (it.type === 'tw-portal') { ctx.toast(`${ic('portal')} Through the portal: ${esc(it.ref.title)}`); endRun('portal', true); enter(it.ref.floor, 'full'); }
    else if (it.type === 'tw-exit') endRun('stairs');
    else if (it.type === 'tw-shrine') runeFlashcards();
  }
  // ---- opening a door: Training opens the formula sheet, Exam keeps it shut; Duels and Bosses start with the weakness pick
  function openDoor(id, { echo = false } = {}) {
    const r = run(), e = encOf(id); if (!r || !e) return;
    if (ctx.isLocked?.(id)) { ctx.toast('This door is locked: it needs an earlier card of its room first.'); return; }
    const go = () => { ctx.openCard(id); const a = S().assist; if (a === 'training') ctx.openCodex?.(); else if (a === 'exam') ctx.closeCodex?.(); paintFocus(); };
    if (TW.WEAK_SORTS.includes(TW.sortOf(e)) && r.mode !== 'lazy' && !(r.weak || {})[id]) { runePick(e, go); return; }
    go();
  }
  function runePick(e, go) {
    const ref = ctx.encIndex.get(e.id), reading = ctx.readingFor?.(e), s = S();
    const topic = ctx.campaign.topicOf(e.id), multi = floorNow && (floorNow.kind !== 'floor');
    const labels = Object.values(ctx.campaign.topics().courses).flat().filter((t) => t.course === ref?.course && t.counted.length).map((t) => t.label);
    const opt = TW.runeOptions({ reading, readings: reading ? ctx.readingsOf(ref.course) : [], topicLabel: topic?.label || null, topicLabels: labels, many: s.relics.lens ? 2 : 3, seed: [...e.id].reduce((a, c) => a * 33 + c.charCodeAt(0), 5) });
    if (!opt) { go(); return; }
    const so = TW.SORTS[TW.sortOf(e)];
    openModal(`<div class="tw-mhead" style="--sc:${so.color}">${spriteSvg(enemyOf(e, ref?.course), 72)}<div><small>${ic(so.icon)} ${so.name} · weakness</small><b>${reading ? 'Which part of the script breaks it?' : 'Which topic is this?'}</b><span>${esc(plain(e.title))}</span></div></div>
      <div class="tw-runes">${opt.options.map((o, i) => `<button class="tw-rune" data-rune="${i}"><span class="tw-rglyph">${'ᚠᚱᛇᛟ'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div><button class="tw-skip" data-rune="skip">fight without a rune</button>`, 'tw-weak');
    modal.querySelectorAll('[data-rune]').forEach((b) => (b.onclick = () => {
      if (b.dataset.rune === 'skip') { closeModal(); go(); return; }
      const pick = opt.options[+b.dataset.rune], hit = pick === opt.right;
      modal.querySelectorAll('.tw-rune').forEach((x, i) => { x.disabled = true; if (opt.options[i] === opt.right) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      patchRun((x) => { x.weak = { ...(x.weak || {}), [e.id]: hit ? 1 : 0 }; });
      if (hit) { store.addXp(TW.XP.weak); ctx.sfx?.right?.(); }
      const msg = document.createElement('p'); msg.className = `tw-rmsg ${hit ? 'good' : 'bad'}`; msg.innerHTML = hit ? `<b>Weakness hit!</b> +${TW.XP.weak} XP. ${reading ? 'This is the section the exercise builds on.' : ''}` : `Not this one: the rune that breaks it is <b>${esc(opt.right)}</b>.`; modal.querySelector('.tw-runes').after(msg);
      setTimeout(() => { closeModal(); go(); }, hit ? 900 : 1900);
    }));
  }
  function openModal(html, cls = '') { closeModal(); modal = document.createElement('div'); modal.className = `tw-modal ${cls}`; modal.innerHTML = `<div class="tw-mcard">${ctx.M(html)}</div>`; document.body.appendChild(modal); ctx.onModal?.(true); return modal; }
  function closeModal() { if (modal) { modal.remove(); modal = null; ctx.onModal?.(false); } }

  // ---- results of the cards: unseal doors, hearts, XP, keys
  window.addEventListener('encounter-done', (ev) => {
    const r = run(); const id = ev.detail?.id, ok = !!ev.detail?.ok; if (!r || !id || !floorNow) return;
    const inRun = r.ids.includes(id), echo = (r.echo || []).includes(id); if (!inRun && !echo) return;
    if (ok) {
      const e = encOf(id), s = S(); let bonus = 0;
      if (s.assist === 'exam') bonus += +e?.xp || 0; // Exam assist: double XP
      if (s.relics.laurel) bonus += Math.round((+e?.xp || 0) * 0.1);
      if (echo) bonus += TW.XP.echo * (s.relics.lantern ? 2 : 1);
      if (bonus) store.addXp(bonus);
      patchRun((x) => { x.cleared = [...new Set([...(x.cleared || []), id])]; });
      if (echo) crypt?.setEcho(id, true); else if (floorNow.signs?.has(id) && r.mode !== 'one') { crypt?.setSign(id, true); patchRun((x) => { x.free = (x.free || 0) + 1; }); ctx.toast(`${ic('torch')} The torch by the signboard lights up: one free hint on this floor.`); }
      else crypt?.setDoor(id, 'open');
      setTimeout(() => { settle(); paintHud(); }, 400);
      if (r.mode === 'one') setTimeout(() => { if (!ctx.blocking()) endRun('one'); else pendingEnd = 'one'; }, 1500);
    } else loseHeart(id, 'failed');
    paintHud();
  });
  let pendingEnd = null;
  function onPanelClosed() { if (pendingEnd) { const k = pendingEnd; pendingEnd = null; endRun(k); } paintFocus(); }
  function loseHeart(key, why) {
    const r = run(); if (!r || r.lost[key]) return;
    const s = S();
    if (s.relics.aegis && !r.aegis) { patchRun((x) => { x.aegis = 1; x.lost = { ...x.lost, [key]: 1 }; }); ctx.toast(`${ic('shield')} The Aegis takes the blow: no heart lost.`); return; }
    const hearts = Math.max(0, r.hearts - 1);
    patchRun((x) => { x.hearts = hearts; x.lost = { ...x.lost, [key]: 1 }; });
    ctx.flash?.(false); paintHud();
    hud?.querySelector('.tw-hearts')?.classList.add('hit');
    if (!hearts) { ctx.toast(`${ic('heart')} Out of hearts: you retreat to the tower. The doors you cleared stay open.`, 7000); setTimeout(() => { ctx.closeCard?.(); endRun('retreat'); }, 1400); }
    else ctx.toast(`${ic('heart')} ${why === 'hint' ? 'A hint in Exam mode costs a heart' : 'A wrong answer costs a heart'}: ${hearts} left.`, 3200);
  }
  // called by battle.js through main.js: a wrong answer, a hint taken in the open card
  function onWrong(id) { const r = run(); if (!r || !(r.ids.includes(id) || (r.echo || []).includes(id))) return; loseHeart(id, 'wrong'); }
  function onHint(id, spent) {
    const r = run(); if (!r || !(r.ids.includes(id) || (r.echo || []).includes(id))) return;
    const a = S().assist;
    if (r.free > 0) { patchRun((x) => { x.free--; }); if (spent > 0) store.addXp(spent); ctx.toast(`${ic('torch')} Free hint (a lit signboard or the Quill): no cost. ${r.free - 1} left.`, 3000); paintHud(); return; }
    if (a === 'exam') { patchRun((x) => { x.hintN = (x.hintN || 0) + 1; }); loseHeart(`hint:${id}:${(r.hintN || 0) + 1}`, 'hint'); return; }
    if (a === 'training' && spent > 1) store.addXp(spent - 1);
  }
  function endRun(why, silent = false) {
    const r = run(); clearInterval(timerIv);
    if (r) {
      const gained = store.xp - r.xp0, cleared = (r.cleared || []).length;
      patchRun((x) => { x.done = why; x.end = Date.now(); });
      const f = floorOf(r.floor), st = f && f.doors.length ? TW.floorStatus(f, passed) : null;
      const cls = why === 'retreat' || why === 'time' ? 'bad' : 'good';
      lastResult = { key: r.floor, cls, html: `<b>${{ retreat: `${ic('heart')} Retreat`, time: `${ic('timer')} Time is up`, stairs: `${ic('stairs')} Back from the floor`, one: `${ic('door')} One door done`, left: `${ic('stairs')} You left the floor`, portal: `${ic('portal')} Through the portal` }[why] || 'Floor run over'}</b><span>${cleared} door${cleared === 1 ? '' : 's'} cleared · ${gained >= 0 ? '+' : '−'}${Math.abs(gained)} XP · ${r.hearts} of ${r.max} hearts left${st ? ` · floor ${Math.round(100 * st.pct)} %${st.clear ? ' · cleared' : ''}` : ''}</span>` };
    }
    closeModal(); settle();
    if (silent) return;
    leaveFloor(); ctx.open();
  }
  function leaveFloor(skip3D = false) { clearInterval(timerIv); hideHud(); closeModal(); if (floorNow) { floorNow = null; crypt = null; if (!skip3D) ctx.leaveFloor?.(); } }
  function toOverview() { ctx.open(); }

  // ---- walking: ambushes (LRNJ): every few steps a quick enemy may jump out: a units trap, a quiz swarm, a formula rune, or an echo
  // of a card that is due. Items you got wrong come back more often; a fast right answer is a critical hit.
  function tick(dt, pos, target) {
    if (!floorNow || !crypt) return;
    setFocus(target && String(target.type).startsWith('tw-') ? target : null);
    const r = run(); if (!r || r.mode !== 'full' || floorNow.kind === 'boss' || ctx.blocking() || modal) { lastPos = pos.clone?.() || null; return; }
    if (lastPos) { ambDist += Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z); }
    lastPos = pos.clone();
    if (ambDist > 15) { ambDist = 0; if (rnd() < 0.5) ambush(); }
  }
  const ambLog = () => store.val('towerAmb', {}) || {};
  function noteAmb(id, ok) { const l = { ...ambLog() }, x = l[id] || { w: 0 }; l[id] = { w: Math.max(0, (x.w || 0) + (ok ? -1 : 1)), t: Date.now() }; const keys = Object.keys(l); if (keys.length > 300) for (const k of keys.sort((a, b) => l[a].t - l[b].t).slice(0, keys.length - 300)) delete l[k]; store.setVal('towerAmb', l); }
  function ambushItems(cid) {
    const out = [];
    for (const it of (ctx.units?.() || []).filter((x) => x.course === cid)) out.push({ id: `units:${it.q}`, sort: 'trap', q: `Which expression has the units of <b>${esc(it.q)}</b> (${esc(it.unit)})?`, options: it.options.map((o) => `$${o}$`), correct: it.correct, why: it.why || '', src: it.ref || '' });
    for (const q of (ctx.blitz?.(cid) || [])) out.push({ id: q.id, sort: 'swarm', q: q.q, options: q.options, correct: q.correct, why: q.explain || '', src: q.source || '' });
    for (const c of (ctx.formulas?.(cid) || []).slice(0, 120)) out.push({ id: `rune:${c.key}`, sort: 'rune', label: c.label, tex: c.tex, src: c.roomTitle || '', room: c.room });
    return out;
  }
  function weightedPick(items) {
    const log = ambLog(), w = items.map((it) => 1 + 3 * ((log[it.id]?.w) || 0) + (log[it.id] ? 0 : 0.5)); let x = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < items.length; i++) { x -= w[i]; if (x <= 0) return items[i]; } return items[items.length - 1];
  }
  function ambush(force) {
    const r = run(); if (!r) return null; const cid = floorNow.cid === 'mixed' ? ORDER[Math.floor(rnd() * 3)] : floorNow.cid;
    const due = store.dueReviews().filter((id) => ctx.encIndex.has(id) && !r.ids.includes(id) && !(r.echo || []).includes(id));
    if (!force && due.length && rnd() < 0.35) { const id = due[Math.floor(rnd() * due.length)]; patchRun((x) => { x.echo = [...(x.echo || []), id]; }); ctx.toast(`${ic('ghost')} <b>Ambush!</b> An echo of a card that is due again jumps out.`, 3500); openDoor(id, { echo: true }); return id; }
    const items = ambushItems(cid).filter((it) => !force || it.sort === force); if (!items.length) return null;
    const it = weightedPick(items); it.sort === 'rune' ? runeCard(it, true) : quickFight(it); return it.id;
  }
  function quickFight(it) {
    const so = TW.SORTS[it.sort], t0 = Date.now(), fake = { id: it.id, type: it.sort === 'trap' ? 'calc' : 'quiz' };
    openModal(`<div class="tw-mhead" style="--sc:${so.color}">${spriteSvg(enemyOf(fake, floorNow?.cid), 72)}<div><small>${ic(so.icon)} Ambush · ${so.name} · ${so.verb}</small><b>${it.sort === 'trap' ? 'A trap springs!' : 'A swarm attacks!'}</b><span>Fast and right is a critical hit.</span></div></div>
      <div class="tw-q">${it.q}</div><div class="tw-opts">${it.options.map((o, i) => `<button class="tw-opt" data-o="${i}"><b>${'ABCD'[i]}</b><span>${o}</span></button>`).join('')}</div><div class="tw-after" hidden></div>`, 'tw-amb');
    modal.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
      const ok = +b.dataset.o === it.correct, secs = (Date.now() - t0) / 1000, crit = ok && secs < 10;
      modal.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (+x.dataset.o === it.correct) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      noteAmb(it.id, ok); const xp = ok ? (crit ? TW.XP.crit : TW.XP.ambush) : 0; if (xp) store.addXp(xp); ok ? ctx.sfx?.right?.() : ctx.sfx?.wrong?.();
      const a = modal.querySelector('.tw-after'); a.hidden = false;
      a.innerHTML = ctx.M(`<p class="${ok ? 'good' : 'bad'}"><b>${ok ? (crit ? `Critical hit! ${Math.round(secs)} s · +${xp} XP` : `Hit · +${xp} XP`) : 'It got you: it comes back more often.'}</b></p>${it.why ? `<p>${it.why}</p>` : ''}${it.src ? `<p class="src">${esc(it.src)}</p>` : ''}<button class="tw-btn" data-close>${ic('play')} Walk on</button>`);
      a.querySelector('[data-close]').onclick = () => { closeModal(); settle(); paintHud(); };
    }));
  }
  function runeCard(it, ambushed, next) {
    const so = TW.SORTS.rune;
    openModal(`<div class="tw-mhead" style="--sc:${so.color}"><span class="tw-bigrune">ᚱ</span><div><small>${ic(so.icon)} ${ambushed ? 'Ambush · ' : ''}Rune · formula recall</small><b>${esc(it.label)}</b><span>Say it or write it down, then turn the card.</span></div></div>
      <div class="tw-flip"><button class="tw-btn big gold" data-flip>${ic('again')}<b>Turn the card</b></button></div><div class="tw-after" hidden><div class="tw-tex">$$${it.tex}$$</div>${it.src ? `<p class="src">${esc(it.src)}</p>` : ''}<div class="tw-go"><button class="tw-btn" data-had="1">${ic('check')}<b>I had it</b></button><button class="tw-btn" data-had="0">${ic('x')}<b>Not quite</b></button></div></div>`, 'tw-runecard');
    modal.querySelector('[data-flip]').onclick = () => { modal.querySelector('.tw-flip').hidden = true; modal.querySelector('.tw-after').hidden = false; };
    modal.querySelectorAll('[data-had]').forEach((b) => (b.onclick = () => { const ok = b.dataset.had === '1'; noteAmb(it.id, ok); if (ok) store.addXp(TW.XP.ambush); closeModal(); settle(); paintHud(); if (next) next(); }));
  }
  function runeFlashcards() {
    const cid = floorNow.cid === 'mixed' ? 'qm' : floorNow.cid, rooms = new Set([...floorNow.doors, ...floorNow.optional].map((id) => ctx.encIndex.get(id)?.roomId));
    let items = ambushItems(cid).filter((x) => x.sort === 'rune'); const near = items.filter((x) => rooms.has(x.room)); if (near.length >= 3) items = near;
    if (!items.length) { ctx.toast('No formula runes for this course yet.'); return; }
    let n = 0; const step = () => { if (n++ >= 5) { ctx.toast(`${ic('rune')} Five runes read. A good lazy day.`); return; } runeCard(weightedPick(items), false, step); }; step();
  }
  // a run interrupted by a reload: the HUD comes back when its floor is entered again; an unfinished run older than 12 h is closed
  { const r = S().run; if (r && !r.done && Date.now() - r.at > 12 * 3600e3) patch((s) => { s.run.done = 'stale'; }); }

  return {
    detach: () => { if (!floorNow) return; endRun('left', true); leaveFloor(true); },
    show, hide, isOpen, enter, interact, tick, onWrong, onHint, onPanelClosed, endRun, leaveFloor, settle,
    // for the hub's tower cards: the floor you are on, keys and bosses won
    summary: (cid) => { const t = T()[cid]; if (!t) return null; const s = S(), cur = TW.currentFloor(t, passed, s.keys), fl = t.floors.filter((f) => f.kind === 'floor');
      return { name: COURSE[cid].tower, cur: cur ? { n: cur.n, kind: cur.kind, label: cur.short || cur.label } : null, keys: fl.filter((f) => s.keys[f.key]).length, floors: fl.length, bosses: t.floors.filter((f) => f.kind === 'boss' && s.bossWins[f.key]).length }; },
    inFloor: () => !!floorNow, floor: () => floorNow, codexBlocked: () => !!floorNow && S().assist === 'exam', reset: () => { towers = null; },
    modalOpen: () => !!modal, closeModal,
    test: { towers: () => Object.fromEntries(Object.entries(T()).map(([c, t]) => [c, t.floors.map((f) => ({ key: f.key, kind: f.kind, n: f.n, doors: f.doors.length, label: f.label }))])), state: () => S(), run, ambush: (sort) => ambush(sort || 'swarm'), crypt: () => crypt, focus: () => focusIt && { id: focusIt.id, type: focusIt.type } },
  };
}
