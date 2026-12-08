// The hub (Phase 3): one screen instead of the top-bar buttons and menus. A tarot spread on felt: the three course towers (each
// with a mastery ring, one segment per topic), Today (the run and the due reviews), the Codex (formulas, glossary, notes, the map)
// and Stats. Around it the courtyard: every practice mode is a place (anvil, trap, shrine, training dummy, graveyard, oracle...).
// The Codex card turns the table to a second spread: the library cards. Every place opens its mode through the same portal keys
// the campaign used (campaign.openPortal), so all 21 former practice portals live here as places or codex cards.
// main.js owns the overlays; this file only draws the hub and calls ctx hooks.
import { ic } from './icons.js';

const COURSES = [
  { id: 'qm', num: 'I', name: 'Quantum', full: 'Quantum Mechanics', glyph: 'portal' },
  { id: 'solid-state', num: 'II', name: 'Solid State', full: 'Solid State Physics', glyph: 'bricks' },
  { id: 'astrophysics', num: 'III', name: 'Astro', full: 'Astrophysics', glyph: 'sparkle' },
];
// the courtyard: [portal key, icon, name, what it is]. Order: the timed and quick places first, then learning, then repair.
export const PLACES = [
  ['exam', 'crown', 'Crown', 'Mock exam: a full old exam, timed and graded'],
  ['quick', 'hourglass', 'Hourglass', 'Quick session: whatever is due, a few cards'],
  ['missions', 'board', 'Notice board', 'Daily missions'],
  ['mix', 'cauldron', 'Cauldron', 'Mixed practice: shuffled questions from all rooms'],
  ['drills', 'dummy', 'Drill yard', 'Drills: spot the error, limiting cases'],
  ['units', 'trap', 'Trap', 'Units duel: dimensions against the clock'],
  ['forge', 'anvil', 'Anvil', 'Formula forge: QM formulas by heart'],
  ['derivs', 'ritual', 'Altar', 'Derivations: walk through, then from memory'],
  ['feynman', 'shrine', 'Shrine', 'Feynman: explain it in plain words'],
  ['calib', 'oracle', 'Oracle', 'Calibration: how sure were you?'],
  ['mistakes', 'grave', 'Graveyard', 'Mistakes: what went wrong, and why'],
  ['weak', 'cross', 'Infirmary', 'Weak spots: rooms where you fail most'],
  ['pile', 'well', 'Well', 'Respawns and your pile'],
];
// the codex spread: [key, icon, name, line]. Keys that are portals open through the campaign; glossary and sims are hub pages.
export const CODEX = [
  ['codex', 'sigma', 'Formulas', 'the formula drawer · B'],
  ['glossary', 'alpha', 'Glossary', 'every symbol explained'],
  ['script', 'scroll', 'Script', 'read the lecture notes'],
  ['sheets', 'quill', 'Sheets', 'question by question'],
  ['summary', 'journal', 'My summary', 'your formula pages'],
  ['radar', 'compass', 'Exam radar', 'what old exams ask'],
  ['map', 'map', 'Map', 'every room · Shift M'],
  ['nexus', 'stars', 'Nexus', 'the 3D star map · N'],
  ['connections', 'bridge', 'Connections', 'links across courses · K'],
  ['sims', 'flask', 'Simulations', 'free play'],
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const plain = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-zA-Z]+/g, '').replace(/[{}^_]/g, '');

// an arc segment of a ring (degrees, 0 = top, clockwise)
function arc(cx, cy, r, a0, a1) {
  const p = (a) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function createHub(ctx) {
  // ctx: { campaign, store, tower (summary), level(), streak(), days(), trophies(), dueCount(), badge(k), open(k), openTower(cid),
  //        openLedger(tab), walk(), gear(), close(), M }
  let root = null, view = 'spread';
  function ensure() {
    if (root) return root;
    root = document.createElement('div'); root.id = 'hub'; root.style.display = 'none'; document.body.appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hb]')) { e.preventDefault(); e.target.click(); } });
    return root;
  }
  const isOpen = () => !!root && root.style.display !== 'none';
  function show(v = 'spread') { ensure(); view = v; render(); root.style.display = ''; document.body.classList.add('hub-open'); }
  function hide() { if (!root) return; root.style.display = 'none'; document.body.classList.remove('hub-open'); }

  // ---- the course cards: a ring with one segment per topic (script order), shaded by mastery
  function ringSvg(cid) {
    let list = []; try { list = (ctx.campaign.topics().courses[cid] || []).filter((t) => !t.crown); } catch { /* no topics */ }
    const n = Math.max(1, list.length), gap = n > 30 ? 1.6 : 3, step = 360 / n;
    const segs = list.map((t, i) => { let s = { mastery: 0, seen: 0, done: 0, due: 0, empty: true }; try { s = ctx.campaign.topicStatus(t); } catch { /* keep empty */ }
      const cls = s.empty ? 'e' : s.mastery >= 0.7 ? 'm3' : s.mastery >= 0.35 ? 'm2' : s.mastery > 0 || s.seen ? 'm1' : 'm0';
      return `<path class="${cls}${s.due ? ' due' : ''}" d="${arc(60, 60, 46, i * step + gap / 2, (i + 1) * step - gap / 2)}"><title>${esc(t.label)}: ${Math.round(100 * (s.mastery || 0))} %${s.due ? `, ${s.due} due` : ''}</title></path>`; }).join('');
    return `<svg class="hb-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="hb-spin" cx="60" cy="60" r="56"/>${segs}<g class="hb-glyph" transform="translate(42 42) scale(1.5)">${ic(COURSES.find((c) => c.id === cid).glyph).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
  }
  function towerCard(c, i) {
    let pct = 0, due = 0, sum = null; try { const m = ctx.campaign.courseMastery(c.id); pct = m.pct; due = m.due; } catch { /* none */ } try { sum = ctx.tower?.summary(c.id); } catch { /* no tower */ }
    const floor = sum?.cur ? (sum.cur.kind === 'crown' ? 'at the crown' : sum.cur.kind === 'boss' ? 'boss floor' : `floor ${sum.cur.n}`) : '';
    return card(`tower:${c.id}`, `c-${c.id}`, c.num, ringSvg(c.id), c.name, `${pct}<small>%</small>`, [floor, due ? `<b class="hb-due">${due} due</b>` : ''].filter(Boolean).join(' · '), [-6, -2, 2][i], [16, 4, 0][i], `${c.full}: climb its tower (U)`);
  }
  function card(key, cls, num, art, name, big, sub, r, y, title) {
    return `<button class="hb-card ${cls}" data-hb="${key}" style="--r:${r}deg;--y:${y}px" title="${esc(title)}"><span class="hb-in"><span class="hb-num">${num}</span><span class="hb-art">${art}</span><span class="hb-arc">${name}</span>${big ? `<span class="hb-big">${big}</span>` : ''}<span class="hb-sub">${sub || '&nbsp;'}</span></span></button>`;
  }
  function todayCard() {
    let done = 0, total = 0, complete = false; try { ({ done, total, complete } = ctx.campaign.runInfo()); } catch { /* no campaign */ }
    const due = ctx.dueCount(), n = Math.max(total, 1), pips = Array.from({ length: Math.min(n, 12) }, (_, i) => { const a = (i / Math.min(n, 12)) * 2 * Math.PI; return `<circle class="${i < done ? 'on' : ''}" cx="${(60 + 47 * Math.sin(a)).toFixed(1)}" cy="${(60 - 47 * Math.cos(a)).toFixed(1)}" r="6"/>`; }).join('');
    const art = `<svg class="hb-ring hb-sunring" viewBox="0 0 120 120" aria-hidden="true"><circle class="hb-spin" cx="60" cy="60" r="56"/>${total ? pips : ''}<g class="hb-glyph" transform="translate(42 42) scale(1.5)">${ic(complete ? 'check' : 'sun').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
    const big = total ? `${done}<small>/${total}</small>` : '✓';
    return card('today', 'c-today', '☉', art, 'Today', big, [complete ? 'run done' : total ? 'stops of the run' : 'nothing due', due ? `<b class="hb-due">${due} due</b>` : ''].filter(Boolean).join(' · '), 0, -8, 'Today: the run and what is due (C, R starts it)');
  }
  function codexCard() { return card('codex-spread', 'c-codex', '✦', `<span class="hb-glyphbig">${ic('shelf')}</span>`, 'Codex', '', 'formulas · glossary · map', 2, 0, 'The Codex: formulas, glossary, notes and the map'); }
  function statsCard() {
    const lv = ctx.level(), sk = ctx.streak();
    const art = `<span class="hb-medal"><b>${lv.lv}</b></span>`;
    return card('stats', 'c-stats', '⚖', art, esc(lv.rank), '', `${ic('flame')} ${sk} · ${ic('starFull')} ${ctx.trophies()}`, 6, 16, 'Stats, progress by topic, trophies');
  }
  // ---- the courtyard: each practice mode is a place; a place with something waiting spins its portal ring and carries a seal
  function place([k, icon, name, desc]) {
    const b = ctx.badge(k);
    return `<button class="hb-place p-${k}${b ? ' live' : ''}" data-portal="${k}" title="${esc(desc)}"><span class="hb-plinth">${ic(icon)}</span><span class="hb-pname">${name}</span>${b ? `<em class="hb-seal">${esc(b)}</em>` : ''}</button>`;
  }
  function spreadHtml() {
    const d = ctx.days(), nx = (() => { try { return ctx.campaign.next(); } catch { return null; } })();
    return `<header class="hb-top"><div class="hb-title"><b>Physics RPG</b>${d > 0 && d < 500 ? `<span>${d} days to the exam</span>` : ''}</div>
      ${nx ? `<button class="hb-next" data-hbopen="${esc(nx.id)}" title="The suggested next card: ${esc(nx.why || '')}">${ic('target')}<span><small>Next</small>${esc(plain(nx.topic.label))}</span></button>` : '<span></span>'}
      <div class="hb-tools"><button class="hb-tool" data-hb="walk" title="Walk the halls (Esc)">${ic('door')}<span>Walk</span></button><button class="hb-tool" data-hb="gear" title="Settings, theme, sync, help">${ic('gear')}</button></div></header>
      <main class="hb-spread">${todayCard()}${COURSES.map(towerCard).join('')}${codexCard()}${statsCard()}</main>
      <section class="hb-yard" aria-label="The courtyard"><h4><span>The courtyard</span></h4><div class="hb-places">${PLACES.map(place).join('')}</div></section>`;
  }
  function codexHtml() {
    const cardsHtml = CODEX.map(([k, icon, name, line], i) => { const portal = !['glossary', 'sims'].includes(k);
      return `<button class="hb-card hb-mini" ${portal ? `data-portal="${k}"` : `data-hb="${k}"`} style="--r:${[-3, -1, 1, 3, -2][i % 5]}deg;--y:0px" title="${esc(name)}: ${esc(line)}"><span class="hb-in"><span class="hb-num">${ROMAN[i]}</span><span class="hb-glyphbig">${ic(icon)}</span><span class="hb-arc">${name}</span><span class="hb-sub">${line}</span></span></button>`; }).join('');
    return `<header class="hb-top"><div class="hb-title"><b>The Codex</b><span>formulas, glossary, notes and the map</span></div><span></span>
      <div class="hb-tools"><button class="hb-tool" data-hb="spread" title="Back to the hub (H)">${ic('spread')}<span>Hub</span></button></div></header>
      <main class="hb-spread hb-codex">${cardsHtml}</main>`;
  }
  function render() {
    if (!root) return;
    root.className = `hub v-${view}`;
    root.innerHTML = view === 'codex' ? codexHtml() : spreadHtml();
  }
  function onClick(ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.portal) { ctx.open(b.dataset.portal); return; }
    if (b.dataset.hbopen) { ctx.openCard(b.dataset.hbopen); return; }
    const k = b.dataset.hb; if (!k) return;
    if (k.startsWith('tower:')) ctx.openTower(k.slice(6));
    else if (k === 'today') ctx.openLedger('today');
    else if (k === 'stats') ctx.openLedger('stats');
    else if (k === 'codex-spread') { view = 'codex'; render(); }
    else if (k === 'spread') { view = 'spread'; render(); }
    else if (k === 'walk') ctx.walk();
    else if (k === 'gear') ctx.gear();
    else ctx.open(k); // glossary, sims
  }
  return { show, hide, isOpen, render: () => isOpen() && render(), view: () => view, setView: (v) => { view = v; if (isOpen()) render(); } };
}
