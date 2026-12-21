import { activeCourses } from './shelf.js';
// The Tower (Phase 2), screens and rules: the pixel-tower overview (one tower per course, floors = topics, boss floors, the crown),
// the floor HUD inside the 3D crypt (rooms/crypt.js), and the game rules around the existing cards: hearts, floor keys, relics, XP and
// level-ups, the boss timer, the assist level, the weakness rune pick, ambushes, echoes, side portals, the mixed floor and the
// sessions (one door, full floor, boss attempt, lazy day). The cards themselves open in the existing card / battle panel (main.js).
// Logic and data live in tower.js; main.js passes the hooks (ctx) and builds the 3D floor.
import { ic } from './icons.js';
import { levelOf } from './missions.js';
import { enemyOf, spriteSvg } from './battle.js';
import * as TW from './tower.js';
import * as QS from './quests.js';
import { mountCard } from './drills.js';
import { LEVELS, recordConf } from './confidence.js';
import { readPartCount, readPartsDone } from './campaign.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const plain = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&#8217;/g, '’').replace(/&amp;/g, '&');
const COURSE = {
  qm: { name: 'Quantum Mechanics', short: 'QM', glyph: 'portal', accent: '#4f63d8', tower: 'Tower of Superposition' },
  'solid-state': { name: 'Solid State', short: 'SS', glyph: 'bricks', accent: '#c07a3e', tower: 'Tower of the Lattice' },
  astrophysics: { name: 'Astrophysics', short: 'Astro', glyph: 'sparkle', accent: '#8a5cd0', tower: 'Tower of the Night Sky' },
};
const ORDER = activeCourses();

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
      const st = TW.floorStatus(f, passed, undefined, xtra);
      if (f.kind === 'floor' && st.clear && !s.keys[f.key]) { s.keys[f.key] = Date.now(); changed = true; if (!quiet) { store.addXp(TW.XP.key); gains.push(`${ic('key')} Floor key: <b>${esc(f.short)}</b> (+${TW.XP.key} XP)`); } }
      if (f.kind === 'boss' && st.clear && !s.bossWins[f.key]) {
        s.bossWins[f.key] = Date.now(); changed = true; const r = TW.nextRelic(s.relics); if (r) s.relics[r.id] = Date.now();
        if (!quiet) { store.addXp(TW.XP.boss); gains.push(`${ic('horns')} Boss defeated (+${TW.XP.boss} XP)${r ? `. Relic: <b>${r.name}</b>, ${r.desc}` : ''}`); const sv = store.val('stats', {}) || {}; store.setVal('stats', { ...sv, dungeonClears: (sv.dungeonClears || 0) + 1 }); }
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
  function selected(cid) { const s = S(), t = T()[cid]; return t.byKey.get(s.sel[cid]) || TW.currentFloor(t, passed, s.keys, xtra); }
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
      <button class="tw-x" data-twx title="Back to the Camp (H)">${ic('spread')}</button></header>`;
  }
  function windowsHtml(f, due) {
    const ids = f.doors.slice(0, 30); return ids.map((id) => `<i class="${passed(id) ? 'lit' : due.has(id) ? 'due' : store.isSolved(id) ? 'tried' : ''}"></i>`).join('');
  }
  function towerHtml(cid) {
    const t = T()[cid], s = S(), due = dueSet(), cur = TW.currentFloor(t, passed, s.keys, xtra), sel = selected(cid);
    const rows = [...t.floors].reverse().map((f) => {
      const st = TW.floorStatus(f, passed, (id) => due.has(id), xtra), open = f.kind !== 'boss' || TW.bossOpen(f, s.keys);
      const cls = [f.kind, st.clear ? 'clear' : '', f === cur ? 'cur' : '', f === sel ? 'sel' : '', open ? '' : 'locked', st.due ? 'hasdue' : ''].join(' ');
      if (f.kind === 'crown') return `<button class="tw-roof${f === sel ? ' sel' : ''}" data-fl="${f.key}" title="${esc(f.label)}"><span class="tw-flag"></span><span class="tw-roofwin">${ic('crown')}</span><span class="tw-rooflab">CROWN</span></button>`;
      const tag = f.kind === 'boss' ? (s.bossWins[f.key] ? ic('medal') : open ? ic('skull') : ic('key')) : s.keys[f.key] ? ic('key') : st.due ? `<em>${st.due}</em>` : '';
      return `<button class="tw-fl ${cls}" data-fl="${f.key}" title="${esc(f.label)}"><span class="tw-num">${f.kind === 'boss' ? ic('horns') : f.n}</span><span class="tw-win">${windowsHtml(f, due)}</span><span class="tw-tag">${tag}</span>${f === cur || f === sel ? `<span class="tw-door pt-ring">${ic(f.kind === 'boss' ? 'skull' : 'door')}</span>` : ''}${f === cur ? '<span class="tw-hero"></span>' : ''}</button>`;
    }).join('');
    return `<div class="tw-scroll"><div class="tw-build"><div class="tw-torches"></div>${rows}<div class="tw-gate">${ic('door')}</div></div><div class="tw-ground"></div></div>`;
  }
  function sortTiles(f) {
    const by = {}; for (const id of [...f.doors, ...f.optional]) { const k = TW.sortOf(encOf(id)); (by[k] ||= { n: 0, d: 0 }); by[k].n++; if (passed(id)) by[k].d++; }
    return `<div class="tw-sorts">${TW.SORT_ORDER.filter((k) => by[k]).map((k) => { const so = TW.SORTS[k]; return `<span class="tw-sort" style="--sc:${so.color}" title="${so.name}: ${so.verb}">${ic(so.icon)}<b>${so.name}</b><small>${by[k].d}/${by[k].n}</small></span>`; }).join('')}</div>`;
  }
  // Phase 5: the floor quest as a chain: runs of card doors (by attack sort) and the mode stops of the floor's topic, in walking order
  function questChain(f) {
    if (f.kind === 'crown') return '';
    let chain; try { chain = chainOf(f, TW.sessionDoors(f, f.kind === 'boss' ? 'boss' : 'full', () => false), f.kind === 'boss' ? 'boss' : 'full'); } catch { return ''; }
    if (!chain.some((c) => c.kind === 'stop')) return '';
    const parts = [];
    for (const c of chain) {
      if (c.kind === 'stop') { const m = QS.MODES[c.mode]; if (m) parts.push({ stop: true, icon: m.icon, color: m.color, name: m.name, verb: m.verb, done: stopDone(c.key) }); continue; }
      const k = sortId(c.id), so = TW.SORTS[k] || TW.SORTS.swarm, last = parts[parts.length - 1];
      if (last && !last.stop && last.k === k) { last.n++; last.d += passed(c.id) ? 1 : 0; } else parts.push({ k, n: 1, d: passed(c.id) ? 1 : 0, icon: so.icon, color: so.color, name: so.name });
    }
    const nS = parts.filter((x) => x.stop).length, dS = parts.filter((x) => x.stop && x.done).length;
    return `<div class="tw-quest"><b class="tw-qh">${ic('scroll')} Floor quest <small>${dS}/${nS} stops</small></b><div class="tw-qchain">${parts.map((x) => x.stop
      ? `<span class="tw-qs stop${x.done ? ' done' : ''}" style="--pc:${x.color}" title="${esc(x.name)}: ${esc(x.verb || '')}${x.done ? ' (done)' : ''}">${ic(x.done ? 'check' : x.icon)}<small>${esc(x.name)}</small></span>`
      : `<span class="tw-qs" style="--pc:${x.color}" title="${x.n} ${esc(x.name)}${x.n === 1 ? '' : 's'}, ${x.d} cleared">${ic(x.icon)}<small>${esc(x.name)}${x.n > 1 ? ` ×${x.n}` : ''}</small></span>`).join('<i class="tw-qa"></i>')}</div></div>`;
  }
  function segBar(pct) { const n = 10, on = Math.round(pct * n); return `<span class="tw-seg">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}${i === 6 ? ' mark' : ''}"></i>`).join('')}</span>`; }
  function cardHtml(cid) {
    const t = T()[cid], f = selected(cid), s = S(), due = dueSet(), st = TW.floorStatus(f, passed, (id) => due.has(id), xtra);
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
      const head = boss ? `<h2><span class="tw-badge boss">${ic('horns')} BOSS</span>${esc(f.label)}</h2><p class="tw-lead">Old-exam problems of ${guards.map((g) => `<b>${esc(g.short)}</b>`).join(', ')}. Paper and pen, final answers only, ${TW.MIN_PER_POINT} min per point.</p>`
        : `<h2><span class="tw-badge">FLOOR ${f.n}</span>${esc(f.label)}</h2><p class="tw-freq">${ic('flame')} in <b>${f.count}</b> of ${f.of} old exams${f.freq >= 0.6 ? ' · <b class="hot">core topic</b>' : ''}</p>`;
      const state = `<div class="tw-state">${segBar(st.pct)}<span><b>${st.done}</b>/${st.n} doors${st.due ? ` · <b class="due">${st.due} due</b>` : ''}</span><span class="tw-keyst ${(boss ? s.bossWins[f.key] : s.keys[f.key]) ? 'got' : ''}">${ic(boss ? 'medal' : 'key')}${(boss ? s.bossWins[f.key] : s.keys[f.key]) ? (boss ? 'defeated' : 'key won') : '70 % clears'}</span></div>`;
      const links = portals.length ? `<div class="tw-links">${portals.map((p) => `<button class="tw-portal" data-twf="${p.floor}" data-twsel="1" title="${esc(p.title)}"><span class="pt-ring">${ic('portal')}</span><span><small>${COURSE[p.cid].short} · ${esc(p.title)}</small><b>${esc(p.label)}</b></span></button>`).join('')}</div>` : '';
      const go = !open ? `<p class="tw-lock">${ic('key')} Sealed: clear ${Math.ceil(f.floors.length * 2 / 3)} of the ${f.floors.length} floors below it to open the gate.</p><div class="tw-go"><button class="tw-btn" data-twgo="boss" data-twf="${f.key}" data-twforce="1">${ic('skull')}<b>Challenge it anyway</b><small>${pick.length} problem${pick.length === 1 ? '' : 's'} · ${mins} min</small></button></div>`
        : boss ? `<div class="tw-go"><button class="tw-btn big crimson" data-twgo="boss" data-twf="${f.key}">${ic('skull')}<b>Boss attempt</b><small>${pick.length} problem${pick.length === 1 ? '' : 's'} · ${mins} min</small></button><button class="tw-btn" data-twgo="one" data-twf="${f.key}">${ic('timer')}<b>One problem</b><small>${TW.bossMinutes(pick.slice(0, 1))} min</small></button></div>`
        : `<div class="tw-go"><button class="tw-btn big gold" data-twgo="full" data-twf="${f.key}">${ic('play')}<b>Full floor</b><small>${f.doors.length + f.optional.length} doors</small></button><button class="tw-btn" data-twgo="one" data-twf="${f.key}">${ic('door')}<b>One door</b><small>the best next one</small></button><button class="tw-btn" data-twgo="lazy" data-twf="${f.key}" ${f.signs.size ? '' : 'disabled'}>${ic('cloud')}<b>Lazy day</b><small>signboards and runes</small></button></div>`;
      const qc = questChain(f); // the quest chain names the door sorts in walking order; the sort tiles only where a floor has no stops
      body = head + state + (qc || sortTiles(f)) + links + go;
    }
    // interleaving around the tower: the mixed floor, echoes due, bounties
    const dueN = store.dueReviews().filter((id) => ctx.encIndex.has(id)).length, nKeys = Object.keys(s.keys).length;
    const board = (ctx.board?.() || []).filter((x) => x.cid === cid).slice(0, 3);
    // side doors of the courtyard, where they fit this floor: the drill yard always, the anvil on QM floors (the forge is QM), the
    // graveyard when cards of this floor failed or are due again (Phase 3: the practice modes as places, not a menu)
    const failedHere = f.kind === 'crown' ? 0 : [...f.doors, ...(f.optional || [])].filter((id) => store.isSolved(id) && !passed(id)).length;
    const side = [['drills', 'dummy', 'Drill yard', 'spot the error'], cid === 'qm' ? ['forge', 'anvil', 'Anvil', 'formulas by heart'] : null, failedHere || st.due ? ['mistakes', 'grave', 'Graveyard', `${failedHere + st.due} fallen here`] : null, f.kind === 'boss' ? ['feynman', 'shrine', 'Shrine', 'explain it first'] : null].filter(Boolean);
    const sideHtml = side.length ? `<div class="tw-side">${side.map(([k, i, n, d]) => `<button class="tw-sidedoor" data-twportal="${k}" title="${n}: ${d}"><span class="pt-ring">${ic(i)}</span><b>${n}</b></button>`).join('')}</div>` : '';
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
  // how far a card that is not finished yet has come: reading parts done, or rungs of a derivation climbed (null: not begun)
  function partial(id) {
    const e = encOf(id); if (!e) return null;
    const k = readPartCount(e), rd = k > 1 ? readPartsDone(e) : 0; if (rd > 0) return { frac: rd / k, part: `PART ${rd}/${k}` };
    const lv = (store.val('derivs', {}) || {})[id]?.lv || 0; if (lv > 0 && lv < 4) return { frac: lv / 4, part: `RUNG ${lv}/4` };
    return null;
  }
  function doorStateOf(id) {
    const due = store.hasReview(id) && store.dueReviews().includes(id);
    if (passed(id) && !due) return ['open', {}]; if (due) return ['due', {}];
    const p = partial(id); return p ? ['ajar', p] : ['sealed', {}];
  }
  function doorSpec(id, extra = {}) {
    const e = encOf(id), so = TW.SORTS[TW.sortOf(e)], [state, ex] = doorStateOf(id);
    return { id, sort: TW.sortOf(e), icon: so.icon, color: so.color, name: so.name, title: plain(e?.title || id), state, ...ex, ...extra };
  }
  // Bring every door of this floor in line with the store, whatever path finished the card (a reading marked done, a sheet
  // question marked solved, a derivation, a skip, "did it on paper", the review queue): called when the panel closes and after
  // every card. A door that just opened swings wide with a burst of sparks and a chime; the HUD counter follows.
  function syncDoors() {
    if (!crypt || !floorNow) return 0; const r = run(); const opened = [];
    for (const id of crypt.doorIds()) {
      if (!encOf(id) || floorNow.signs?.has(id)) continue; // quest stops and signboards keep their own state
      const [st, ex] = doorStateOf(id), cur = crypt.doorState(id);
      if (cur === 'echo') continue;
      if (st !== cur || (st === 'ajar')) { crypt.setDoor(id, st, ex, st === 'open' && cur !== 'open'); if (st === 'open' && cur !== 'open') opened.push(id); }
    }
    if (opened.length) {
      if (r) patchRun((x) => { x.cleared = [...new Set([...(x.cleared || []), ...opened.filter((id) => x.ids.includes(id))])]; });
      ctx.sfx?.right?.();
      ctx.toast(`${ic('check')} ${opened.length === 1 ? `Door unsealed: <b>${esc(plain(encOf(opened[0])?.title || opened[0]))}</b>` : `${opened.length} doors unsealed`}`);
      settle(); 
    }
    paintHud(); return opened.length;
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
    // Phase 5: the floor quest, a chain of card doors and mode stops (quests.js), each mode filtered to this floor's topic
    const chain = chainOf(f, ids, mode), stops = chain.filter((c) => c.kind === 'stop').map((c) => ({ key: c.key, mode: c.mode, n: c.n, floor: f.key, cid: f.cid === 'mixed' ? null : f.cid, topic: f.kind === 'floor' ? f.key : null }));
    const run = { floor: f.key, cid: f.cid, mode, at: Date.now(), hearts: max, max, ids, stops, stopsDone: [], echo: echoes, lost: {}, free: (s.relics.quill ? 1 : 0) + lit, xp0: store.xp, cleared: [], deadline: boss ? Date.now() + mins * 60000 : 0, minutes: mins, done: null };
    save({ ...s, run, cur: f.cid === 'mixed' ? s.cur : f.cid, sel: f.cid === 'mixed' ? s.sel : { ...s.sel, [f.cid]: f.key } });
    lastResult = null; hide(); ctx.closeOverlay?.();
    if (boss) { const sv = store.val('stats', {}) || {}; store.setVal('stats', { ...sv, dungeons: (sv.dungeons || 0) + 1 }); }
    const bounties = new Map((ctx.board?.() || []).map((x) => [x.enc.id, x.b.xp])); // sheet bounties: a price on the door
    const signs = mode === 'one' ? [] : ids.filter((id) => f.signs.has(id)).map((id) => ({ id, title: plain(encOf(id)?.title), lit: passed(id) }));
    const doors = chain.filter((c) => c.kind === 'stop' || mode === 'one' || !f.signs.has(c.id)).map((c) => (c.kind === 'stop' ? stopSpec(c) : doorSpec(c.id, { bounty: bounties.get(c.id) || 0, optional: f.optional.includes(c.id) })));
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
    else ctx.toast(`${ic(boss ? 'skull' : 'door')} <b>${esc(f.label)}</b>: ${boss ? `${ids.length} exam problem${ids.length === 1 ? '' : 's'}, ${mins} min on the clock.` : mode === 'lazy' ? 'a lazy day. Read the signboards; the rune shrine at the end has formula flashcards.' : `${doors.length - stops.length} sealed door${doors.length - stops.length === 1 ? '' : 's'}${stops.length ? `, ${stops.length} quest stop${stops.length === 1 ? '' : 's'} (${stops.map((x) => QS.MODES[x.mode].name).join(', ')})` : ''}${signs.length ? ` and ${signs.length} signboard${signs.length === 1 ? '' : 's'}` : ''}. Walk up to a door and press E, or click it.`}`, 5200);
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
    const s = S(), cid = f.cid === 'mixed' ? 'mixed' : f.cid, nst = r?.stops?.length || 0, done = r ? r.ids.filter((id) => passed(id)).length + (r.stops || []).filter((x) => (r.stopsDone || []).includes(x.key) || stopDone(x.key)).length : 0;
    const relics = TW.RELICS.filter((x) => s.relics[x.id]);
    hud.className = `c-${cid}${f.kind === 'boss' ? ' boss' : ''}`;
    document.body.classList.toggle('dungeon', f.kind === 'boss'); document.body.classList.toggle('tw-exam', s.assist === 'exam');
    hud.innerHTML = `<div class="tw-htl"><small>${f.kind === 'mixed' ? 'All three towers' : `${COURSE[cid]?.name} · ${f.kind === 'boss' ? 'boss floor' : `floor ${f.n}`}`}${r?.mode && r.mode !== 'full' ? ` · ${{ one: 'one door', boss: 'boss attempt', lazy: 'lazy day' }[r.mode] || ''}` : ''}</small><b>${esc(f.short || f.label)}</b><span>${done} of ${r ? r.ids.length + nst : 0} ${nst ? 'stops' : 'doors'} cleared</span></div>
      <div class="tw-htr"><div class="tw-time" ${r?.deadline ? '' : 'hidden'}></div>${heartsHtml(r ? r.hearts : 0, r ? r.max : 3)}<span class="tw-hassist">${ic(TW.ASSIST[s.assist].icon)} ${TW.ASSIST[s.assist].name}${r?.free ? ` · ${r.free} free hint${r.free === 1 ? '' : 's'}` : ''}</span><span class="tw-hbtns"><button data-twh="tower" title="The tower overview (T)">${ic('stairs')} Tower</button><button data-twh="leave" title="End this floor run (Q)">${ic('x')} Leave</button></span></div>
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
    else if (it.type === 'tw-stop') { const d = it.ref, m = QS.MODES[d.mode]; h4 = `${ic(m.icon)} Quest stop · ${esc(m.name)}${d.state === 'open' ? ' · cleared' : ''}`; p = esc(d.title); key = d.state === 'open' ? 'play it again' : 'play the stop'; }
    else if (it.type === 'tw-sign') { h4 = `${ic('scroll')} Signboard${it.ref.lit ? ' · read, torch lit' : ''}`; p = esc(it.ref.title); key = 'read it (a lit torch gives a free hint on this floor)'; }
    else if (it.type === 'tw-echo') { h4 = `${ic('ghost')} Echo of a card that is due again`; p = esc(it.ref.title); key = 'face it'; }
    else if (it.type === 'tw-portal') { h4 = `${ic('portal')} Side portal · ${esc(it.ref.title)}`; p = `to ${COURSE[it.ref.cid]?.short} floor: <b>${esc(it.ref.label)}</b>`; key = 'step through'; }
    else if (it.type === 'tw-exit') { h4 = `${ic('stairs')} The stairs`; p = 'Back up to the tower; your progress on this floor is kept.'; key = 'climb'; }
    else if (it.type === 'tw-shrine') { h4 = `${ic('rune')} Rune shrine`; p = 'Formula flashcards: say the formula, then turn the card.'; key = 'touch the rune'; }
    el.innerHTML = ctx.M(`<h4>${h4}</h4><p>${p}</p><div class="keys"><span><b>E</b> or click: ${key}</span><span><b>Q</b> leave</span><span><b>T</b> tower</span></div>`);
  }
  function interact(it) {
    if (!it || modal) return;
    if (it.type === 'tw-door' || it.type === 'tw-sign') openDoor(it.ref.id);
    else if (it.type === 'tw-stop') playStop(it.ref.id);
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
      const me = modal; setTimeout(() => { if (modal !== me) return; closeModal(); go(); }, hit ? 900 : 1900); // not when something else (the tutorial, a stop) replaced it
    }));
  }
  // every tower popup (bounty steps, mode stops, duels and their rune pick, ambushes, the oracle) has a × in its top-right corner
  // and closes with Esc (main.js). They are working windows: docked on the right like the card panel, with no backdrop, so the
  // formula drawer (B or the Formulas button in the window) opens beside them. Only a pure confirmation (cls 'confirm') keeps
  // the dimmed full-screen backdrop, and a click on it closes it.
  function openModal(html, cls = '') {
    closeModal(); modal = document.createElement('div'); modal.className = `tw-modal ${cls}`;
    const fx = /\bconfirm\b/.test(cls) ? '' : '<button class="tw-mfx" type="button" data-twfx title="Formula drawer (B)">Σ Formulas (B)</button>';
    modal.innerHTML = `<div class="tw-mcard"><div class="tw-mtools">${fx}<button class="tw-mx" type="button" title="Close (Esc)" aria-label="Close">×</button></div>${ctx.M(html)}</div>`;
    const me = modal; me.addEventListener('click', (ev) => { if (modal !== me) return; if (ev.target.closest('[data-twfx]')) { ctx.toggleFormulas?.(); return; } if (ev.target === me || ev.target.closest('.tw-mx')) closeModal(); });
    document.body.appendChild(modal); ctx.onModal?.(true); return modal;
  }
  function closeModal() { if (modal) { modal.remove(); modal = null; ctx.onModal?.(false); setTimeout(() => { if (!modal) syncDoors(); }, 0); } }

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
      else if (!ctx.blocking()) syncDoors(); // with the card panel open the door opens the moment it closes (onPanelClosed)
      setTimeout(() => { settle(); paintHud(); }, 400);
      if (r.mode === 'one') setTimeout(() => { if (!ctx.blocking()) endRun('one'); else pendingEnd = 'one'; }, 1500);
    } else loseHeart(id, 'failed');
    paintHud();
  });
  let pendingEnd = null;
  function onPanelClosed() { syncDoors(); if (pendingEnd) { const k = pendingEnd; pendingEnd = null; endRun(k); } paintFocus(); }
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
      const gained = store.xp - r.xp0, cleared = (r.cleared || []).length, stopsN = (r.stopsDone || []).length;
      patchRun((x) => { x.done = why; x.end = Date.now(); });
      const f = floorOf(r.floor), st = f && f.doors.length ? TW.floorStatus(f, passed, undefined, xtra) : null;
      const cls = why === 'retreat' || why === 'time' ? 'bad' : 'good';
      lastResult = { key: r.floor, cls, html: `<b>${{ retreat: `${ic('heart')} Retreat`, time: `${ic('timer')} Time is up`, stairs: `${ic('stairs')} Back from the floor`, one: `${ic('door')} One door done`, left: `${ic('stairs')} You left the floor`, portal: `${ic('portal')} Through the portal` }[why] || 'Floor run over'}</b><span>${cleared} door${cleared === 1 ? '' : 's'}${stopsN ? ` and ${stopsN} quest stop${stopsN === 1 ? '' : 's'}` : ''} cleared · ${gained >= 0 ? '+' : '−'}${Math.abs(gained)} XP · ${r.hearts} of ${r.max} hearts left${st ? ` · floor ${Math.round(100 * st.pct)} %${st.clear ? ' · cleared' : ''}` : ''}</span>` };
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
  // quick items as fight cards: a units trap, a swarm quiz, a drill (limiting case), a formula rune
  const unitsQ = (id, it) => ({ id, sort: 'trap', q: `Which expression has the units of <b>${esc(it.q)}</b> <span class="nw">($\\mathrm{${it.unit}}$)?</span>`, options: it.options.map((o) => `$${o}$`), correct: it.correct, why: it.why || '', src: it.ref || '' });
  const blitzQ = (q) => ({ id: q.id, sort: 'swarm', q: q.q, options: q.options, correct: q.correct, why: q.explain || '', src: q.source || '' });
  const drillQ = (id, d) => ({ id, sort: 'swarm', q: `${d.formula ? `<p>${d.formula}</p>` : ''}<b>${d.prompt || d.title}</b>`, options: d.options, correct: d.correct, why: d.explain || '', src: d.source || '' });
  const runeQ = (id, c) => ({ id, sort: 'rune', label: c.label, tex: c.tex, src: c.roomTitle || '', room: c.room });
  function ambushItems(cid) {
    // on a floor: the items of its topic(s) first (Phase 5: echoes and ambushes are quick drills, units or runes of the floor's topic)
    let pool = null; try { if (floorNow && floorNow.kind !== 'mixed') pool = poolOf(floorNow); } catch { /* no pools */ }
    const I = (() => { try { return P().items; } catch { return null; } })();
    if (pool && I) {
      const out = [...pool.units.map((id) => unitsQ(id, I.units.get(id))), ...pool.blitz.map((id) => blitzQ(I.blitz.get(id))), ...pool.runes.slice(0, 60).map((id) => runeQ(id, I.runes.get(id))),
        ...pool.drills.filter((id) => I.drills.get(id)?.kind === 'limits').map((id) => drillQ(id, I.drills.get(id)))];
      if (out.length >= 4) return out;
    }
    const out = [];
    for (const it of (ctx.units?.() || []).filter((x) => x.course === cid)) out.push(unitsQ(`units:${it.q}`, it));
    for (const q of (ctx.blitz?.(cid) || [])) out.push(blitzQ(q));
    for (const c of (ctx.formulas?.(cid) || []).slice(0, 120)) out.push(runeQ(`rune:${c.key}`, c));
    return out;
  }
  function weightedPick(items) {
    const log = ambLog(), w = items.map((it) => 1 + 3 * ((log[it.id]?.w) || 0) + (log[it.id] ? 0 : 0.5)); let x = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < items.length; i++) { x -= w[i]; if (x <= 0) return items[i]; } return items[items.length - 1];
  }
  function ambush(force) {
    const r = run(); if (!r) return null; const cid = floorNow.cid === 'mixed' ? ORDER[Math.floor(rnd() * ORDER.length)] : floorNow.cid;
    const due = store.dueReviews().filter((id) => ctx.encIndex.has(id) && !r.ids.includes(id) && !(r.echo || []).includes(id));
    if (!force && due.length && rnd() < 0.35) { const id = due[Math.floor(rnd() * due.length)]; patchRun((x) => { x.echo = [...(x.echo || []), id]; }); ctx.toast(`${ic('ghost')} <b>Ambush!</b> An echo of a card that is due again jumps out.`, 3500); openDoor(id, { echo: true }); return id; }
    const items = ambushItems(cid).filter((it) => !force || it.sort === force); if (!items.length) return null;
    const it = weightedPick(items); it.sort === 'rune' ? runeCard(it, true) : quickFight(it); return it.id;
  }
  // a quick fight (ambush, units trap, cauldron, the tutorial): o = { head, costly (a wrong answer costs a heart in a run), onEnd(ok) }
  function quickFight(it, o = {}) {
    const so = TW.SORTS[it.sort] || TW.SORTS.swarm, t0 = Date.now(), fake = { id: it.id, type: it.sort === 'trap' ? 'calc' : 'quiz' };
    openModal(`${o.head || `<div class="tw-mhead" style="--sc:${so.color}">${spriteSvg(enemyOf(fake, floorNow?.cid), 72)}<div><small>${ic(so.icon)} Ambush · ${so.name} · ${so.verb}</small><b>${it.sort === 'trap' ? 'A trap springs!' : 'A swarm attacks!'}</b><span>Fast and right is a critical hit.</span></div></div>`}
      <div class="tw-q">${it.q}</div><div class="tw-opts">${it.options.map((x, i) => `<button class="tw-opt" data-o="${i}"><b>${'ABCD'[i]}</b><span>${x}</span></button>`).join('')}</div><div class="tw-after" hidden></div>`, 'tw-amb');
    modal.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
      const ok = +b.dataset.o === it.correct, secs = (Date.now() - t0) / 1000, crit = ok && secs < 10;
      modal.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (+x.dataset.o === it.correct) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      noteAmb(it.id, ok); const xp = ok ? (crit ? TW.XP.crit : TW.XP.ambush) : 0; if (xp) store.addXp(xp); ok ? ctx.sfx?.right?.() : ctx.sfx?.wrong?.();
      if (!ok && o.costly && run()) loseHeart(`q:${it.id}`, 'wrong');
      const a = modal.querySelector('.tw-after'); a.hidden = false;
      a.innerHTML = ctx.M(`<p class="${ok ? 'good' : 'bad'}"><b>${ok ? (crit ? `Critical hit! ${Math.round(secs)} s · +${xp} XP` : `Hit · +${xp} XP`) : o.costly && run() ? 'Wrong: it cost a heart, and it comes back more often.' : 'It got you: it comes back more often.'}</b></p>${it.why ? `<p>${it.why}</p>` : ''}${it.src ? `<p class="src">${esc(it.src)}</p>` : ''}<button class="tw-btn" data-close>${ic('play')} ${o.onEnd ? o.next || 'Go on' : 'Walk on'}</button>`);
      a.querySelector('[data-close]').onclick = () => { if (o.onEnd) { o.onEnd(ok); return; } closeModal(); settle(); paintHud(); };
    }));
  }
  function runeCard(it, ambushed, next, head = null) {
    const so = TW.SORTS.rune;
    openModal(`${head || `<div class="tw-mhead" style="--sc:${so.color}"><span class="tw-bigrune">ᚱ</span><div><small>${ic(so.icon)} ${ambushed ? 'Ambush · ' : ''}Rune · formula recall</small><b>${esc(it.label)}</b><span>Say it or write it down, then turn the card.</span></div></div>`}${head ? `<p class="tw-rlabel"><b>${esc(it.label)}</b>: say it or write it down, then turn the stone.</p>` : ''}
      <div class="tw-flip"><button class="tw-btn big gold" data-flip>${ic('again')}<b>Turn the card</b></button></div><div class="tw-after" hidden><div class="tw-tex">$$${it.tex}$$</div>${it.src ? `<p class="src">${esc(it.src)}</p>` : ''}<div class="tw-go"><button class="tw-btn" data-had="1">${ic('check')}<b>I had it</b></button><button class="tw-btn" data-had="0">${ic('x')}<b>Not quite</b></button></div></div>`, 'tw-runecard');
    modal.querySelector('[data-flip]').onclick = () => { modal.querySelector('.tw-flip').hidden = true; modal.querySelector('.tw-after').hidden = false; };
    modal.querySelectorAll('[data-had]').forEach((b) => (b.onclick = () => { const ok = b.dataset.had === '1'; noteAmb(it.id, ok); if (ok) store.addXp(TW.XP.ambush); if (it.forge) ctx.forgeGrade?.(it.forge, ok); closeModal(); settle(); paintHud(); if (next) next(ok); }));
  }
  function runeFlashcards() {
    const cid = floorNow.cid === 'mixed' ? 'qm' : floorNow.cid, rooms = new Set([...floorNow.doors, ...floorNow.optional].map((id) => ctx.encIndex.get(id)?.roomId));
    let items = ambushItems(cid).filter((x) => x.sort === 'rune'); const near = items.filter((x) => rooms.has(x.room)); if (near.length >= 3) items = near;
    if (!items.length) { ctx.toast('No formula runes for this course yet.'); return; }
    let n = 0; const step = () => { if (n++ >= 5) { ctx.toast(`${ic('rune')} Five runes read. A good lazy day.`); return; } runeCard(weightedPick(items), false, step); }; step();
  }
  // ================================================================ Phase 5: mode stops (quests.js). The practice modes are steps of
  // what you do: stops in a floor quest (doors in the corridor), steps of a bounty, stops of today's run. One player for all of them:
  // runStop(step, done). step: { mode, n, topic?, cid?, ids?, floor?, key?, label? }; done(ok, note) is called once the step is played.
  let pools = null, pending = null, pollIv = 0;
  const P = () => (pools ||= ctx.pools ? ctx.pools() : QS.buildPools({ ...(ctx.questData?.() || {}), topics: ctx.campaign.topics().courses, topicOf: ctx.campaign.topics().topicOf, encOf }));
  const QST = () => { const q = store.val('quests', null) || {}; return { stops: { ...(q.stops || {}) }, done: { ...(q.done || {}) }, prog: { ...(q.prog || {}) }, oracle: { ...(q.oracle || {}) } }; };
  const saveQ = (fn) => { const q = QST(); fn(q); store.setVal('quests', q); return q; };
  const STOP_FRESH = 7 * 86400e3; // a mode stop stays cleared for a week, then it comes back (spaced, like the reviews)
  const stopDone = (key) => { const t = QST().stops[key]; return !!t && Date.now() - t < STOP_FRESH; };
  const allKeys = () => Object.values(ctx.campaign.topics().courses).flat().filter((t) => !t.crown).map((t) => t.key);
  const courseKeys = (cid) => (ctx.campaign.topics().courses[cid] || []).filter((t) => !t.crown).map((t) => t.key);
  const topicKeysOf = (f) => (!f ? allKeys() : f.kind === 'boss' ? f.topics : f.kind === 'floor' ? [f.key] : f.kind === 'crown' ? courseKeys(f.cid) : allKeys());
  const poolOf = (f) => QS.mergePools(P(), topicKeysOf(f));
  const sortId = (id) => TW.sortOf(encOf(id));
  const fallenIds = () => Object.keys(store.snapshot.solved || {}).filter((id) => store.isSolved(id) && !passed(id) && ctx.encIndex.has(id));
  const dueIds = () => store.dueReviews().filter((id) => ctx.encIndex.has(id));
  function chainOf(f, ids, mode) { try { return QS.floorChain(f, ids, poolOf(f), { fallen: fallenIds(), due: dueIds() }, sortId, { mode }); } catch (e) { console.warn('floor chain', e); return ids.map((id) => ({ kind: 'card', id })); } }
  // the stops that always belong to a floor (not the graveyard and the well, which come and go): they count toward the floor
  function staticStops(f) {
    if (!f || f.kind === 'mixed' || f.kind === 'crown') return [];
    if (!f._stops) { try { f._stops = QS.floorChain(f, TW.sessionDoors(f, f.kind === 'boss' ? 'boss' : 'full', () => false), poolOf(f), {}, sortId).filter((c) => c.kind === 'stop').map((c) => c.key); } catch { f._stops = []; } }
    return f._stops;
  }
  function xtra(f) { const s = staticStops(f); return { n: s.length, done: s.filter(stopDone).length }; }
  const cap = (x) => String(x).charAt(0).toUpperCase() + String(x).slice(1);
  const topicLabel = (key) => { const t = key && ctx.campaign.topics().byKey.get(key); return t ? plain(t.label).replace(/\s*\(.*?\)\s*/g, ' ').split(/[,;:]/)[0].trim() : ''; };
  function stopSpec(c) { const m = QS.MODES[c.mode]; return { id: c.key, stop: true, mode: c.mode, sort: 'stop', icon: m.icon, color: m.color, name: m.name, title: `${cap(m.verb)}${c.n > 1 ? ` (${c.n})` : ''}`, state: stopDone(c.key) ? 'open' : 'sealed' }; }
  function stopHead(step, sub = '') {
    const m = QS.MODES[step.mode], tl = topicLabel(step.topic) || (step.floor && floorOf(step.floor)?.short) || '';
    return `<div class="tw-mhead tw-stophead" style="--sc:${m.color}"><span class="tw-stopic">${ic(m.icon)}</span><div><small>${esc(step.label || 'Quest stop')} · ${esc(m.place)}</small><b>${esc(m.name)}${tl ? `: ${esc(tl)}` : ''}</b><span>${esc(cap(m.verb))}${sub ? ` · ${sub}` : ''}</span></div></div>`;
  }
  // items for a step: the step's topic first, then its floor, its course, then everything (never invented: all from the pools)
  function pickItems(step, kind, n) {
    const tries = [step.topic ? [step.topic] : null, step.floor ? topicKeysOf(floorOf(step.floor)) : null, step.cid ? courseKeys(step.cid) : null, allKeys()].filter(Boolean);
    const log = ambLog();
    for (const keys of tries) { const ids = QS.mergePools(P(), keys)[kind] || []; if (!ids.length) continue;
      // the ones you got wrong or never saw first
      return [...ids].sort((a, b) => ((log[b]?.w || 0) - (log[a]?.w || 0)) || ((log[a] ? 1 : 0) - (log[b] ? 1 : 0)) || (rnd() - 0.5)).slice(0, n); }
    return [];
  }
  function finishStop(step, done, ok, note = '') {
    closeModal();
    const m = QS.MODES[step.mode], xp = ok ? QS.STOP_XP[step.mode] || 8 : Math.round((QS.STOP_XP[step.mode] || 8) / 3);
    store.addXp(xp); if (step.key) saveQ((q) => { q.stops[step.key] = Date.now(); });
    const sv = store.val('stats', {}) || {}; store.setVal('stats', { ...sv, stops: (sv.stops || 0) + 1 });
    ctx.toast(`${ic(m.icon)} <b>${esc(m.name)} ${ok ? 'cleared' : 'done'}</b>: +${xp} XP${note ? ` · ${note}` : ''}`, 3600);
    window.dispatchEvent(new CustomEvent('stop-done', { detail: { mode: step.mode, key: step.key || null, ok } }));
    done?.(ok, note); settle(); paintHud(); ctx.onChange?.();
  }
  function noItems(step, done) { ctx.toast(`${ic(QS.MODES[step.mode].icon)} Nothing for ${QS.MODES[step.mode].name} here yet: the stop is skipped.`); if (step.key) saveQ((q) => { q.stops[step.key] = Date.now(); }); done?.(true, 'skipped'); paintHud(); }
  // the course of the task that is open (a stop or bounty step, else the floor): the formula drawer follows it
  let taskCid = null;
  function taskCourse() {
    if (!modal && !pending && !floorNow) return null;
    const c = (modal || pending) ? taskCid : null; if (c && c !== 'mixed') return c;
    return floorNow && floorNow.cid !== 'mixed' ? floorNow.cid : null;
  }
  function runStop(step, done) {
    const m = step.mode; step = { n: QS.STOP_N[m] || 1, ...step };
    taskCid = step.cid || (step.topic ? String(step.topic).split('/')[0] : null) || (step.ids?.[0] && ctx.encIndex.get(step.ids[0])?.course) || null;
    if (m === 'drills') return stopDrills(step, done);
    if (m === 'units' || m === 'mix') return stopQuick(step, done);
    if (m === 'runes' || m === 'forge') return stopRunes(step, done);
    if (m === 'feynman') return stopFeynman(step, done);
    if (m === 'calib') return stopOracle(step, done);
    if (['derivs', 'missions', 'exam'].includes(m)) return stopPage(step, done);
    return stopCards(step, done); // mistakes, pile, quick, weak, fermi, sheets, labs
  }
  function stopDrills(step, done) {
    const ids = pickItems(step, 'drills', step.n); if (!ids.length) return noItems(step, done);
    let i = 0, right = 0;
    const next = () => {
      if (i >= ids.length) { finishStop(step, done, right >= Math.ceil(ids.length / 2), `${right} of ${ids.length} right`); return; }
      const id = ids[i++], it = P().items.drills.get(id);
      openModal(`${stopHead(step, `${i} of ${ids.length}`)}<div class="tw-drill"></div><div class="tw-after" hidden></div>`, 'tw-stopm');
      mountCard(modal.querySelector('.tw-drill'), it, ({ ok }) => { if (ok) right++; noteAmb(id, ok); const a = modal.querySelector('.tw-after'); a.hidden = false; a.innerHTML = `<button class="tw-btn gold" data-next>${ic('play')}<b>${i < ids.length ? 'Next drill' : 'Done'}</b></button>`; a.querySelector('[data-next]').onclick = next; }, { required: false });
    };
    next();
  }
  function stopQuick(step, done) {
    let qs = [];
    if (step.mode === 'units') qs = pickItems(step, 'units', step.n).map((id) => unitsQ(id, P().items.units.get(id)));
    else { // the cauldron: one question from each of three different topics (three courses when it can)
      const keys = [...allKeys()].sort(() => rnd() - 0.5), used = new Set(), I = P().items;
      for (const k of keys) { const c = k.split('/')[0]; if (qs.length >= step.n) break; if (used.has(c) && used.size < 3) continue; const p = P().byTopic.get(k); const id = p?.blitz[Math.floor(rnd() * (p.blitz.length || 1))]; if (!id) continue; used.add(c); qs.push({ ...blitzQ(I.blitz.get(id)), topic: k }); }
    }
    if (!qs.length) return noItems(step, done);
    let i = 0, right = 0;
    const next = () => { if (i >= qs.length) { finishStop(step, done, right >= Math.ceil(qs.length / 2), `${right} of ${qs.length} right`); return; }
      const q = qs[i++]; quickFight(q, { head: stopHead(step.mode === 'mix' ? { ...step, topic: q.topic } : step, `${i} of ${qs.length}`), costly: !!step.floor, next: i < qs.length ? 'Next' : 'Done', onEnd: (ok) => { if (ok) right++; next(); } }); };
    next();
  }
  function stopRunes(step, done) {
    const I = P().items, items = step.mode === 'forge' ? pickItems(step, 'forge', step.n).map((id) => { const f = I.forge.get(id); return { id, label: f.name, tex: f.tex, src: f.where ? plain(f.where) : 'Formula forge', forge: f.id }; })
      : pickItems(step, 'runes', step.n).map((id) => runeQ(id, I.runes.get(id)));
    if (!items.length) return noItems(step, done);
    let i = 0, had = 0;
    const next = (ok) => { if (ok) had++; if (i >= items.length) { finishStop(step, done, had >= Math.ceil(items.length / 2), `${had} of ${items.length} from memory`); return; } const it = items[i++]; runeCard(it, false, next, stopHead(step, `${i} of ${items.length}`)); };
    next(false);
  }
  function stopFeynman(step, done) {
    const ids = pickItems(step, 'feynman', 1); if (!ids.length) return noItems(step, done);
    const e = encOf(ids[0]), ref = ctx.encIndex.get(ids[0]);
    openModal(`${stopHead(step)}<p><b>Explain:</b> ${e.goal}</p><p class="src">${esc(plain(e.title))} · ${esc(ref?.roomId || '')}. Three to six sentences, as if to a friend who missed the lecture: the idea, why it is true, where it is used.</p>
      <textarea class="tw-fy" rows="6" placeholder="Your explanation..."></textarea><div class="tw-go"><button class="tw-btn gold" data-cmp>${ic('check')}<b>Compare with the key points</b></button></div><div class="tw-after" hidden></div>`, 'tw-stopm');
    const ta = modal.querySelector('.tw-fy'); ta.addEventListener('keydown', (ev) => ev.stopPropagation()); ta.addEventListener('keyup', (ev) => ev.stopPropagation()); setTimeout(() => ta.focus(), 60);
    modal.querySelector('[data-cmp]').onclick = () => {
      const a = modal.querySelector('.tw-after'); a.hidden = false;
      if (ta.value.trim().length < 40) { a.innerHTML = '<p class="bad">Write a few sentences first: that is the exercise.</p>'; return; }
      a.innerHTML = ctx.M(`<p><b>Tick every key point your explanation really contains:</b></p><ul class="tw-keys">${e.keyPoints.map((k, i) => `<li><label><input type="checkbox" data-kp="${i}"> ${k}</label></li>`).join('')}</ul><button class="tw-btn gold" data-fysave>${ic('shrine')}<b>Offer it at the shrine</b></button>`);
      a.querySelector('[data-fysave]').onclick = () => {
        const got = a.querySelectorAll('[data-kp]:checked').length, n = e.keyPoints.length, hist = { ...(store.val('feynman', {}) || {}) }; hist[e.id] = Date.now(); store.setVal('feynman', hist);
        store.setVal('feynman-log', [...(store.val('feynman-log', []) || []), { t: Date.now(), id: e.id, got, n, text: ta.value.slice(0, 1200) }].slice(-100));
        finishStop(step, done, got >= n * 0.7, `${got} of ${n} key points`);
      };
    };
  }
  // the oracle: say how sure you are before the duels; when each duel is over, the prophecy is checked (calibration, confidence.js)
  function stopOracle(step, done) {
    let ids = (step.ids || []).filter((id) => encOf(id));
    if (!ids.length && floorNow && run()) ids = run().ids.filter((id) => ['duel', 'boss'].includes(sortId(id)) && !passed(id));
    if (!ids.length) ids = pickItems(step, 'duels', step.n).filter((id) => !passed(id));
    ids = ids.slice(0, step.n || 3); if (!ids.length) return noItems(step, done);
    const pick = {};
    openModal(`${stopHead(step)}<p class="tw-lead2">Before you fight: how sure are you that you will get each of these right?</p><div class="tw-oracle">${ids.map((id) => { const so = TW.SORTS[sortId(id)]; return `<div class="tw-orow"><span class="tw-oname" style="--sc:${so.color}">${ic(so.icon)}<b>${esc(plain(encOf(id).title))}</b></span><span class="tw-oconf">${LEVELS.map(([k, l]) => `<button data-oc="${k}" data-oid="${id}">${l}</button>`).join('')}</span></div>`; }).join('')}</div>
      <div class="tw-go"><button class="tw-btn gold" data-ook disabled>${ic('oracle')}<b>Seal the prophecy</b></button></div>`, 'tw-stopm');
    modal.querySelectorAll('[data-oc]').forEach((b) => (b.onclick = () => { pick[b.dataset.oid] = b.dataset.oc; modal.querySelectorAll(`[data-oid="${b.dataset.oid}"]`).forEach((x) => x.classList.toggle('cur', x === b)); modal.querySelector('[data-ook]').disabled = Object.keys(pick).length < ids.length; }));
    modal.querySelector('[data-ook]').onclick = () => { saveQ((q) => { for (const [id, lv] of Object.entries(pick)) q.oracle[id] = { lv, t: Date.now() }; }); finishStop(step, done, true, 'the oracle will check when the duels are over'); };
  }
  function oracleCheck(id, ok) {
    const q = QST(), p = q.oracle[id]; if (!p || Date.now() - p.t > 3 * 86400e3) return;
    saveQ((x) => { delete x.oracle[id]; });
    const e = encOf(id); recordConf(p.lv, ok, { encId: id, step: 'oracle', prompt: plain(e?.title || id), given: ok ? 'right' : 'wrong', expected: 'right' });
    const match = p.lv === 'sure' ? ok : p.lv === 'guess' ? !ok : true; if (match) store.addXp(3);
    ctx.toast(`${ic('oracle')} <b>The oracle:</b> you said <b>${LEVELS.find(([k]) => k === p.lv)?.[1] || p.lv}</b>, and it was ${ok ? 'right' : 'wrong'}${match ? ': well calibrated, +3 XP' : p.lv === 'sure' ? ': overconfident, it goes to the graveyard' : ''}.`, 5200);
  }
  // card steps: the graveyard, the well, the hourglass, the infirmary, the gamble table, the sheet warden, the workshop
  function cardsFor(step) {
    if (step.ids?.length) return step.ids.filter((id) => ctx.encIndex.has(id));
    const keys = step.topic ? [step.topic] : step.floor ? topicKeysOf(floorOf(step.floor)) : step.cid ? courseKeys(step.cid) : allKeys(), inK = (id) => keys.includes(ctx.campaign.topicOf(id)?.key);
    const pref = (list) => { const a = list.filter(inK); return a.length ? a : list; };
    if (step.mode === 'mistakes') return pref(fallenIds());
    if (step.mode === 'pile') return pref(dueIds().length ? dueIds() : Object.keys(store.val('pile', {}) || {}).filter((id) => ctx.encIndex.has(id)));
    if (step.mode === 'quick') { const d = pref(dueIds()); if (d.length) return d; const p = QS.mergePools(P(), keys).cards.filter((id) => !passed(id) && !ctx.isLocked?.(id)); return p; }
    if (step.mode === 'weak') { const w = ctx.weakCards?.() || []; return w.length ? w : fallenIds(); }
    const kind = step.mode; const p = QS.mergePools(P(), keys)[kind] || []; return [...p.filter((id) => !passed(id)), ...p.filter((id) => passed(id))];
  }
  function stopCards(step, done) {
    const ids = cardsFor(step).slice(0, Math.max(step.n || 1, 1) + 2); if (!ids.length) return noItems(step, done);
    const need = Math.min(step.n || 1, ids.length), m = QS.MODES[step.mode];
    setPending({ kind: 'cards', step, ids, need, got: [], done });
    if (floorNow && run()) patchRun((x) => { x.echo = [...new Set([...(x.echo || []), ...ids])]; }); // in a floor run the hearts count
    ctx.toast(`${ic(m.icon)} <b>${esc(m.name)}</b>: ${esc(m.verb)}${need > 1 ? ` (${need})` : ''}. Win ${need > 1 ? 'them' : 'it'} to clear the stop.`, 4200);
    closeModal(); ctx.openQueue(ids, m.name, ids[0]);
  }
  // page steps: the altar (a derivation), the notice board (a daily mission), the crown (a mock exam): cleared when the page records it
  function stopPage(step, done) {
    const m = step.mode;
    if (m === 'derivs') { const id = pickItems(step, 'derivs', 1)[0]; if (!id) return noItems(step, done); const d = P().items.derivs.get(id), t0 = (store.val('derivs', {}) || {})[d.id]?.t || 0;
      setPending({ kind: 'poll', step, done, test: () => ((store.val('derivs', {}) || {})[d.id]?.t || 0) > t0 }); closeModal(); ctx.openTab?.('derivs', { id: d.id, mode: 'ladder' }); ctx.dockOverlay?.(); ctx.toast(`${ic('ritual')} <b>Altar</b>: climb one rung of “${esc(plain(d.title))}”. The stop clears when you pass it.`, 5000); return; }
    if (m === 'missions') { const n0 = ctx.missionsDone?.() || 0; setPending({ kind: 'poll', step, done, test: () => (ctx.missionsDone?.() || 0) > n0 }); closeModal(); ctx.openMissions?.(); ctx.dockOverlay?.(); ctx.toast(`${ic('board')} <b>Notice board</b>: finish one of today's missions.`, 4500); return; }
    const n0 = (store.val('exam-hist', []) || []).length; setPending({ kind: 'poll', step, done, test: () => (store.val('exam-hist', []) || []).length > n0 }); closeModal(); ctx.openExam(step.cid || null); ctx.dockOverlay?.(); ctx.toast(`${ic('crown')} <b>The Crown</b>: a full old exam on the clock. Hand it in to clear the stop.`, 5000);
  }
  function setPending(p) { pending = { ...p, at: Date.now() }; clearInterval(pollIv); if (p.kind === 'poll') pollIv = setInterval(() => { if (!pending || pending.kind !== 'poll') { clearInterval(pollIv); return; } if (pending.test()) { const x = pending; pending = null; clearInterval(pollIv); finishStop(x.step, x.done, true); } }, 1000); }
  window.addEventListener('encounter-done', (ev) => {
    const id = ev.detail?.id, ok = !!ev.detail?.ok; if (!id) return;
    oracleCheck(id, ok);
    const x = pending; if (!x || x.kind !== 'cards' || !x.ids.includes(id)) return;
    if (ok && !x.got.includes(id)) x.got.push(id);
    if (x.got.length >= x.need) { pending = null; setTimeout(() => finishStop(x.step, x.done, true, `${x.got.length} won`), 500); }
  });
  // ---- a stop door in the corridor
  function playStop(key) {
    const r = run(); const c = (r?.stops || []).find((x) => x.key === key); if (!c) return;
    if (stopDone(key) && !confirm('This stop is cleared already. Play it again?')) return;
    runStop({ ...c, label: floorNow?.short || 'Floor quest' }, () => { patchRun((x) => { x.stopsDone = [...new Set([...(x.stopsDone || []), key])]; }); crypt?.setDoor(key, 'open'); paintHud(); });
  }

  // ---- bounties: 2-3 modes across topics (quests.js). Three on the board each day; progress is kept per bounty.
  const dayN = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  let bountyCache = null;
  function bounties(all = false) {
    const day = dayN();
    if (!bountyCache || bountyCache.day !== day) {
      let list = []; try { list = QS.buildBounties({ pools: P(), topics: ctx.campaign.topics().courses, state: { fallen: fallenIds(), due: dueIds(), passed }, seed: day * 7 + 3 }); } catch (e) { console.warn('bounties', e); }
      bountyCache = { day, list };
    }
    const q = QST(), list = bountyCache.list.map((b) => ({ ...b, step: q.prog[b.id] || 0, done: !!q.done[b.id] }));
    return all ? list : list.slice(0, 3);
  }
  function startBounty(id) {
    const b = bounties(true).find((x) => x.id === id); if (!b) return false;
    if (b.done) { ctx.toast(`${ic('medal')} This bounty is claimed already. New ones tomorrow.`); return false; }
    const i = b.step, st = b.steps[i]; if (!st) return false;
    runStop({ ...st, label: `Bounty ${i + 1}/${b.steps.length}`, bounty: b.id }, (ok) => {
      const n = i + 1; saveQ((q) => { q.prog[b.id] = n; });
      if (n >= b.steps.length) { saveQ((q) => { q.done[b.id] = Date.now(); }); store.addXp(b.xp); const sv = store.val('stats', {}) || {}; store.setVal('stats', { ...sv, bounties2: (sv.bounties2 || 0) + 1 }); setTimeout(() => ctx.toast(`${ic('medal')} <b>Bounty claimed: ${esc(b.title)}</b> · +${b.xp} XP`, 6000), 400); ctx.onChange?.(); return; }
      const nx = b.steps[n], m = QS.MODES[nx.mode];
      setTimeout(() => {
        if (ctx.blocking() && !modal) { ctx.toast(`${ic('swords')} Bounty step ${n} of ${b.steps.length} done. Next: <b>${esc(m.name)}</b> (from the Camp's bounty board).`, 6000); return; }
        openModal(`<div class="tw-mhead" style="--sc:${m.color}"><span class="tw-stopic">${ic('swords')}</span><div><small>Bounty · step ${n} of ${b.steps.length} done</small><b>${esc(b.title)}</b><span>Next: ${esc(m.name)}, ${esc(m.verb)}</span></div></div>
          <div class="tw-go"><button class="tw-btn big gold" data-bgo>${ic(m.icon)}<b>${esc(m.name)}</b><small>next step</small></button><button class="tw-btn" data-blater>${ic('spread')}<b>Later</b><small>it waits on the board</small></button></div>`, 'tw-stopm');
        modal.querySelector('[data-bgo]').onclick = () => { closeModal(); startBounty(b.id); };
        modal.querySelector('[data-blater]').onclick = () => closeModal();
      }, 700);
    });
    return true;
  }
  // which quest or bounty uses a courtyard place right now (the Camp shows it under the place)
  function usedBy(mode) {
    const out = [];
    for (const cid of ORDER) { const t = T()[cid]; if (!t) continue; const f = TW.currentFloor(t, passed, S().keys, xtra); if (!f) continue;
      const modes = f.kind === 'crown' ? ['exam'] : staticStops(f).map((k) => k.split(':').pop()).concat(f.doors.map((id) => QS.SORT_MODE[sortId(id)]).filter(Boolean));
      if (modes.includes(mode)) out.push({ kind: 'floor', label: `${COURSE[cid].short} ${f.kind === 'boss' ? 'boss' : f.kind === 'crown' ? 'crown' : f.n}`, long: `${COURSE[cid].name}, ${f.kind === 'boss' ? 'boss floor' : f.kind === 'crown' ? 'the crown' : `floor ${f.n}`}`, cid, floor: f.key }); }
    for (const b of bounties()) if (!b.done && b.steps.some((s) => s.mode === mode)) out.push({ kind: 'bounty', label: b.title, id: b.id });
    return out;
  }

  // a run interrupted by a reload: the HUD comes back when its floor is entered again; an unfinished run older than 12 h is closed
  { const r = S().run; if (r && !r.done && Date.now() - r.at > 12 * 3600e3) patch((s) => { s.run.done = 'stale'; }); }

  return {
    detach: () => { if (!floorNow) return; endRun('left', true); leaveFloor(true); },
    show, hide, isOpen, enter, interact, tick, onWrong, onHint, onPanelClosed, endRun, leaveFloor, settle, syncDoors,
    // Phase 5: quest stops, bounties and the courtyard's "used by"
    runStop, bounties, startBounty, usedBy, stopDone, heartsInfo: () => { const s = S(); return { max: TW.maxHearts(s.relics), relics: TW.RELICS.filter((r) => s.relics[r.id]) }; }, modes: QS.MODES, pending: () => pending && { kind: pending.kind, mode: pending.step.mode },
    select: (key) => { const f = floorOf(key); if (!f || f.kind === 'mixed') return; patch((s) => { s.cur = f.cid; s.sel[f.cid] = key; }); lastResult = null; if (isOpen()) render(); },
    floorStops: (key) => { const f = floorOf(key); return f ? staticStops(f) : []; }, poolFor: (topicKey) => { try { return P().byTopic.get(topicKey) || null; } catch { return null; } },
    loseHeartTest: (why) => loseHeart(`tut:${Date.now()}`, why || 'wrong'), quickFight: (it, o) => quickFight(it, o), lightSign: () => { const r = run(), f = floorNow; if (!r || !f) return false; const id = r.ids.find((x) => f.signs?.has(x)); if (id) crypt?.setSign(id, true); patchRun((x) => { x.free = (x.free || 0) + 1; }); paintHud(); return true; },
    runePick: () => { const r = run(); const id = r?.ids.find((x) => TW.WEAK_SORTS.includes(sortId(x))); if (!id) return false; openDoor(id); return true; }, sampleQuiz: (cid) => { const it = ambushItems(cid || floorNow?.cid || 'qm').find((x) => x.sort === 'swarm' || x.sort === 'trap'); return it || null; },
    // for the hub's tower cards: the floor you are on, keys and bosses won
    summary: (cid) => { const t = T()[cid]; if (!t) return null; const s = S(), cur = TW.currentFloor(t, passed, s.keys, xtra), fl = t.floors.filter((f) => f.kind === 'floor');
      return { name: COURSE[cid].tower, cur: cur ? { n: cur.n, kind: cur.kind, label: cur.short || cur.label } : null, keys: fl.filter((f) => s.keys[f.key]).length, floors: fl.length, bosses: t.floors.filter((f) => f.kind === 'boss' && s.bossWins[f.key]).length }; },
    inFloor: () => !!floorNow, floor: () => floorNow, codexBlocked: () => !!floorNow && S().assist === 'exam', reset: () => { towers = null; },
    modalOpen: () => !!modal, closeModal, taskCourse,
    test: { stops: () => (run()?.stops || []).map((x) => ({ key: x.key, mode: x.mode, done: stopDone(x.key) })), playStop: (key) => playStop(key), bounties: () => bounties(true).map((b) => ({ id: b.id, kind: b.kind, title: b.title, modes: QS.bountyModes(b), step: b.step, done: b.done, cid: b.steps[b.step]?.cid || (b.steps[b.step]?.topic ? String(b.steps[b.step].topic).split('/')[0] : null) })), startBounty: (id) => startBounty(id), towers: () => Object.fromEntries(Object.entries(T()).map(([c, t]) => [c, t.floors.map((f) => ({ key: f.key, kind: f.kind, n: f.n, doors: f.doors.length, label: f.label }))])), state: () => S(), run, ambush: (sort) => ambush(sort || 'swarm'), crypt: () => crypt, focus: () => focusIt && { id: focusIt.id, type: focusIt.type } },
  };
}
