// The Camp (Phase 3 hub, renamed in Phase 5): the place you return to between tower floors. One screen instead of the top-bar
// buttons and menus. A tarot spread on felt: the three course towers (each with a mastery ring, one segment per topic), Today (the
// run and the due reviews), the Codex (formulas, glossary, notes, the map) and the Logbook (level, streak, today's time, hearts and
// relics). Below: the bounty board (Phase 5: each bounty combines 2-3 practice modes across topics) and a small free-practice row:
// every practice mode is a place (anvil, trap, shrine, drill yard, graveyard, oracle...) that names the quest or bounty using it now.
// The Codex card turns the table to a second spread: the library cards. Every place opens its mode through the same portal keys
// the campaign used (campaign.openPortal), so all 21 former practice portals live here as places or codex cards.
// main.js owns the overlays; this file only draws the hub and calls ctx hooks.
import { ic } from './icons.js';
import { isShelved } from './shelf.js';

const COURSES = [
  { id: 'qm', num: 'I', name: 'Quantum', full: 'Quantum Mechanics', glyph: 'portal' },
  { id: 'solid-state', num: 'II', name: 'Solid State', full: 'Solid State Physics', glyph: 'bricks' },
  { id: 'astrophysics', num: 'III', name: 'Astro', full: 'Astrophysics', glyph: 'sparkle' },
].filter((c) => !isShelved(c.id)); // shelved courses get no tower card
// the courtyard: [portal key, icon, name, what it is]. Order: the timed and quick places first, then learning, then repair.
export const PLACES = [
  ['exam', 'crown', 'Crown', 'Mock exam: a full old exam, timed and graded'],
  ['quick', 'hourglass', 'Hourglass', 'Quick session: whatever is due, a few cards'],
  ['missions', 'board', 'Notice board', 'Daily missions (J)'],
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
  ['codex', 'sigma', 'Formulas', 'the formula drawer'],
  ['glossary', 'alpha', 'Glossary', 'every symbol explained'],
  ['script', 'scroll', 'Script', 'read the lecture notes'],
  ['sheets', 'quill', 'Sheets', 'question by question'],
  ['summary', 'journal', 'My summary', 'your formula pages'],
  ['radar', 'compass', 'Exam radar', 'what old exams ask'],
  ['map', 'map', 'Map', 'every room'],
  ['nexus', 'stars', 'Nexus', 'the 3D star map'],
  ['connections', 'bridge', 'Connections', 'across courses'],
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
  // ctx: { campaign, store, tower (summary, bounties, startBounty, usedBy), level(), streak(), days(), trophies(), dueCount(), badge(k),
  //        open(k), openTower(cid), openLedger(tab), walk(), gear(), close(), M, todayMin(), hearts() -> {max, relics: [{name, icon}]} }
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
    return card(`tower:${c.id}`, `c-${c.id}`, c.num, ringSvg(c.id), c.name, `${pct}<small>%</small>`, [floor, due ? `<b class="hb-due">${due} due</b>` : ''].filter(Boolean).join(' · '), [-6, -2, 2][i], [16, 4, 0][i], `${c.full}: climb its tower (T)`);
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
  // the Logbook (Phase 5: it replaced the Stats card named after the rank): level, streak, today's study time, hearts and relics.
  // The rank is a flavour line inside it; the card opens the ledger's Stats suit.
  function logbookCard() {
    const lv = ctx.level(), sk = ctx.streak(), mins = ctx.todayMin?.() || 0, h = ctx.hearts?.() || { max: 3, relics: [] };
    const art = `<span class="hb-log"><span class="hb-lvl"><small>level</small><b>${lv.lv}</b></span><span class="hb-glyphbig">${ic('book')}</span></span>`;
    const time = mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60}` : `${mins} min`;
    const sub = `<span class="hb-logrow"><span title="streak">${ic('flame')} ${sk}</span><span title="studied today">${ic('timer')} ${time}</span><span title="hearts per floor">${ic('heart')} ${h.max}</span>${h.relics.map((r) => `<span class="hb-relic" title="${esc(r.name)}">${ic(r.icon)}</span>`).join('')}</span><i class="hb-rank">${esc(lv.rank)}</i>`;
    return card('stats', 'c-stats c-log', '✎', art, 'Logbook', '', sub, 6, 16, 'Logbook: level, streak, study time, hearts and relics (progress, trophies)');
  }
  // the bounty board (Phase 5): three bounties a day, each 2-3 practice modes across topics
  function bountyBoard() {
    let list = []; try { list = ctx.tower?.bounties?.() || []; } catch { /* no tower */ }
    if (!list.length) return '';
    const M = ctx.tower.modes || {};
    const one = (b, i) => { const steps = b.steps.map((st, k) => { const m = M[st.mode] || {}; return `<span class="hb-bstep${k < b.step || b.done ? ' done' : k === b.step ? ' cur' : ''}" style="--pc:${m.color || '#c9a227'}" title="${esc(m.name)}: ${esc(m.verb)}">${ic(m.icon || 'swords')}</span>`; }).join('<i class="hb-barrow"></i>');
      return `<button class="hb-bounty${b.done ? ' done' : ''}" data-bounty="${esc(b.id)}" style="--r:${[-1, 0.6, -0.4][i % 3]}deg" title="${esc(b.line)}"><span class="hb-bsteps">${steps}</span><span class="hb-btxt"><b>${esc(b.title)}</b><span>${esc(b.line)}</span></span><em class="hb-bxp">${b.done ? `${ic('check')} claimed` : `+${b.xp} XP`}</em></button>`; };
    return `<section class="hb-board" aria-label="Bounty board"><h4><span>${ic('swords')} Bounties</span></h4><div class="hb-bounties">${list.map(one).join('')}</div></section>`;
  }
  // ---- the courtyard: each practice mode is a place; a place with something waiting spins its portal ring and carries a seal
  // Phase 5: each place says which floor quest or bounty uses it right now (free practice is still one click away)
  function place([k, icon, name, desc]) {
    const b = ctx.badge(k); let used = []; try { used = ctx.tower?.usedBy?.(k) || []; } catch { /* none */ }
    const u = used[0], cap = u ? (u.kind === 'bounty' ? 'bounty' : u.label) : 'free';
    return `<button class="hb-place p-${k}${b ? ' live' : ''}${u ? ' used' : ''}" data-portal="${k}" title="${esc(desc)}${used.length ? ` · used by ${esc(used.map((x) => x.kind === 'bounty' ? `the bounty ${x.label}` : x.long || x.label).join(', '))}` : ''}"><span class="hb-plinth">${ic(icon)}</span><span class="hb-pname">${name}</span><span class="hb-used">${esc(cap)}${used.length > 1 ? ` +${used.length - 1}` : ''}</span>${b ? `<em class="hb-seal">${esc(b)}</em>` : ''}</button>`;
  }
  function spreadHtml() {
    const d = ctx.days(), nx = (() => { try { return ctx.campaign.next(); } catch { return null; } })();
    return `<header class="hb-top"><div class="hb-title"><b>${ic('flame')} The Camp</b>${d > 0 && d < 500 ? `<span>${d} days to the exam</span>` : ''}</div>
      ${nx ? `<button class="hb-next" data-hbopen="${esc(nx.id)}" title="The suggested next card: ${esc(nx.why || '')}">${ic('target')}<span><small>Next</small>${esc(plain(nx.topic.label))}</span></button>` : '<span></span>'}
      <div class="hb-tools"><button class="hb-tool" data-hb="desk" title="Exam desk: problems, papers, sheets (X)">${ic('scale')}<span>Exams</span></button><button class="hb-tool" data-hb="walk" title="Walk the halls (Esc)">${ic('door')}<span>Walk</span></button><button class="hb-tool" data-hb="gear" title="Settings, theme, sync, help">${ic('gear')}</button></div></header>
      <main class="hb-spread">${todayCard()}${COURSES.map(towerCard).join('')}${codexCard()}${logbookCard()}</main>
      ${bountyBoard()}
      <section class="hb-yard" aria-label="Free practice"><h4><span>Free practice</span></h4><div class="hb-places">${PLACES.map(place).join('')}</div></section>`;
  }
  function codexHtml() {
    const cardsHtml = CODEX.map(([k, icon, name, line], i) => { const portal = !['glossary', 'sims'].includes(k);
      return `<button class="hb-card hb-mini" ${portal ? `data-portal="${k}"` : `data-hb="${k}"`} style="--r:${[-3, -1, 1, 3, -2][i % 5]}deg;--y:0px" title="${esc(name)}: ${esc(line)}"><span class="hb-in"><span class="hb-num">${ROMAN[i]}</span><span class="hb-glyphbig">${ic(icon)}</span><span class="hb-arc">${name}</span><span class="hb-sub">${line}</span></span></button>`; }).join('');
    return `<header class="hb-top"><div class="hb-title"><b>The Codex</b><span>formulas, glossary, notes and the map</span></div><span></span>
      <div class="hb-tools"><button class="hb-tool" data-hb="spread" title="Back to the Camp (H)">${ic('spread')}<span>Camp</span></button></div></header>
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
    if (b.dataset.bounty) { ctx.startBounty?.(b.dataset.bounty); return; }
    if (b.dataset.hbopen) { ctx.openCard(b.dataset.hbopen); return; }
    const k = b.dataset.hb; if (!k) return;
    if (k === 'desk') ctx.open(k);
    else if (k.startsWith('tower:')) ctx.openTower(k.slice(6));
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
