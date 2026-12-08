// Quests (Phase 5): the practice modes are steps of what you actually do, not menu items.
//   - Floor quests: a floor run is a chain of stops for that floor's topic, mixing card doors with mode stops
//     (signboards -> drill dummy -> swarm doors -> units trap -> wardens and contraptions -> shrine -> runes / anvil -> altar
//      -> graveyard -> well -> oracle -> duels). Every mode is filtered to the floor's topic; a mode with nothing for the topic is skipped.
//   - Bounties: each combines 2-3 modes across topics (and often across courses), e.g. graveyard + anvil, oracle + duels.
//   - Today's run and the ambushes use the same pools (campaignui.js, towerui.js).
// Pure logic, no DOM: what each topic offers per mode (buildPools), the chain of a floor (floorChain) and the bounties (buildBounties).
// The stops are played in towerui.js (runStop). Tested by test/quest-mix-check.mjs on the real content.
import { assignTopic } from './topics.js';
import { sortOf } from './tower.js';

// Every practice mode, with its courtyard place. card: the mode is played as a card of that attack sort (a door), not as a modal.
// Colours are the flat tarot palette (felt, gold, crimson, ink blue, copper, sage).
export const MODES = {
  drills: { name: 'Drill dummy', place: 'Drill yard', icon: 'dummy', color: '#b5651d', verb: 'spot the error and limiting cases on this topic' },
  units: { name: 'Units trap', place: 'Trap', icon: 'trap', color: '#8a7a1f', verb: 'which expression has the right units?' },
  runes: { name: 'Rune stones', place: 'Rune shrine', icon: 'rune', color: '#c9a227', verb: 'say the formula, then turn the stone' },
  forge: { name: 'Anvil', place: 'Anvil', icon: 'anvil', color: '#6b6b6b', verb: 'forge a formula from memory' },
  feynman: { name: 'Shrine', place: 'Shrine', icon: 'shrine', color: '#3f6f8f', verb: 'explain the concept in plain words' },
  calib: { name: 'Oracle', place: 'Oracle', icon: 'oracle', color: '#6a4c93', verb: 'say how sure you are before the duels' },
  mistakes: { name: 'Graveyard', place: 'Graveyard', icon: 'grave', color: '#4b5d4f', verb: 're-defeat a card that beat you' },
  pile: { name: 'Well', place: 'Well', icon: 'well', color: '#2f6d7a', verb: 'a respawn drawn from the well' },
  quick: { name: 'Hourglass', place: 'Hourglass', icon: 'hourglass', color: '#a0522d', verb: 'one quick card that is due' },
  weak: { name: 'Infirmary', place: 'Infirmary', icon: 'cross', color: '#9b2335', verb: 'a card from your weakest room' },
  mix: { name: 'Cauldron', place: 'Cauldron', icon: 'cauldron', color: '#2e7d5b', verb: 'three questions from three topics, shuffled' },
  derivs: { name: 'Altar', place: 'Altar', icon: 'ritual', color: '#5b3f8c', verb: 'walk through a derivation' },
  missions: { name: 'Notice board', place: 'Notice board', icon: 'board', color: '#7a5524', verb: 'finish one daily mission' },
  exam: { name: 'Crown', place: 'Crown', icon: 'crown', color: '#9b2335', verb: 'a full old exam on the clock' },
  fermi: { name: 'Gamble', place: 'Gamble table', icon: 'dice', color: '#d4692a', verb: 'a Fermi estimate', card: 'gamble' },
  sheets: { name: 'Warden', place: 'Sheet warden', icon: 'shield', color: '#2f7fb8', verb: 'an exercise-sheet question', card: 'warden' },
  labs: { name: 'Contraption', place: 'Workshop', icon: 'gear', color: '#2e9a7e', verb: 'a lab or a simulation', card: 'contraption' },
};
export const MODE_KEYS = Object.keys(MODES);
// the attack sort of a card door -> the mode it stands for (a Fermi card is the gamble, a sheet question the warden, a lab the contraption)
export const SORT_MODE = { gamble: 'fermi', warden: 'sheets', contraption: 'labs' };
export const STOP_XP = { drills: 8, units: 6, runes: 6, forge: 8, feynman: 12, calib: 6, mistakes: 12, pile: 10, quick: 8, weak: 10, mix: 10, derivs: 12, missions: 10, exam: 40, fermi: 8, sheets: 10, labs: 8 };
// how many items one stop asks for
export const STOP_N = { drills: 2, units: 2, runes: 3, forge: 2, feynman: 1, calib: 3, mistakes: 1, pile: 1, quick: 1, weak: 1, mix: 3, derivs: 1, missions: 1, exam: 1, fermi: 1, sheets: 1, labs: 1 };

const strip = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const empty = () => ({ drills: [], units: [], runes: [], forge: [], feynman: [], derivs: [], blitz: [], fermi: [], sheets: [], labs: [], duels: [], cards: [] });

// ---- pools: what every topic offers per mode. All items are real content; the assignment uses the topics API (assignTopic with the
// item's room and text), so an item lands in the topic its keywords and room say. Items no rule places are left out (never guessed).
//   topics: {cid: [topic]} (topics.js), topicOf: Map(encId -> 'cid/topic'), encOf(id), drills: [{id, kind, course, room, title, ...}],
//   units: [{course, q, ref, meaning, ...}], forge: [{id, name, meaning, ...}] (QM), formulas: [{key, course, room, label, tex}] (cards.deck),
//   blitz: {cid: [{id, room, q}]}, derivs: [{id, room, topic, title}] (QM)
// Returns { byTopic: Map(topicKey -> pool), items: {drills, units, forge, runes, blitz, derivs: Map(id -> item)} }.
export function buildPools({ topics, topicOf, encOf, drills = [], units = [], forge = [], formulas = [], blitz = {}, derivs = [] }) {
  const byTopic = new Map(), items = { drills: new Map(), units: new Map(), forge: new Map(), runes: new Map(), blitz: new Map(), derivs: new Map() };
  for (const list of Object.values(topics)) for (const t of list) byTopic.set(t.key, empty());
  const place = (cid, room, pseudo) => { const list = topics[cid]; if (!list) return null; const a = assignTopic(cid, room, pseudo, list); if (!a.topic || a.via === 'none' || (!room && a.via !== 'keyword')) return null; return `${cid}/${a.topic}`; };
  const put = (key, mode, id) => { const p = byTopic.get(key); if (p && !p[mode].includes(id)) p[mode].push(id); };
  for (const it of drills) { const id = `drill:${it.id}`, k = place(it.course, it.room || null, { id, title: it.title, problem: strip(it.intro || it.prompt || it.task), source: { where: it.source } }); items.drills.set(id, it); if (k) put(k, 'drills', id); }
  units.forEach((it) => { const id = `units:${it.q}`, k = place(it.course, null, { id, title: `${it.q} ${it.meaning || ''}`, source: { where: it.ref } }); items.units.set(id, it); if (k) put(k, 'units', id); });
  for (const it of forge) { const id = `forge:${it.id}`, k = place('qm', null, { id, title: it.name, problem: strip(`${it.meaning || ''} ${it.where || ''}`) }); items.forge.set(id, it); if (k) put(k, 'forge', id); }
  // formula runes: the displayed equations of a lesson belong to the lesson's topic
  for (const c of formulas) { const id = `rune:${c.key}`, k = topicOf.get(String(c.key).split('#')[0]); items.runes.set(id, c); if (k) put(k, 'runes', id); }
  for (const [cid, qs] of Object.entries(blitz)) for (const q of qs || []) { const id = q.id, k = place(cid, q.room || null, { id, title: strip(q.q) }); items.blitz.set(id, { ...q, course: cid }); if (k) put(k, 'blitz', id); }
  for (const d of derivs) { const id = `deriv:${d.id}`, k = topics.qm?.some((t) => t.id === d.topic) ? `qm/${d.topic}` : place('qm', d.room, { id, title: strip(d.title) }); items.derivs.set(id, d); if (k) put(k, 'derivs', id); }
  // card modes: the topic's own cards
  for (const list of Object.values(topics)) for (const t of list) {
    const p = byTopic.get(t.key);
    for (const id of t.ids) { const e = encOf(id); if (!e) continue; const so = sortOf(e);
      if (so === 'gamble') p.fermi.push(id); else if (so === 'warden') p.sheets.push(id); else if (so === 'contraption' && !e.book) p.labs.push(id);
      if (e.type === 'derive' && e.goal && e.keyPoints?.length) p.feynman.push(id);
      if (so === 'duel' || so === 'boss') p.duels.push(id);
      if (t.counted.includes(id)) p.cards.push(id); }
  }
  return { byTopic, items };
}
// a pool over several topics (a boss floor guards three, the mixed hall all of them)
export function mergePools(pools, keys) { const out = empty(); for (const k of keys) { const p = pools.byTopic.get(k); if (!p) continue; for (const m of Object.keys(out)) for (const id of p[m]) if (!out[m].includes(id)) out[m].push(id); } return out; }
// which modes a pool can serve (a mode stop needs at least one item)
export function modesOf(pool, cid) {
  const out = [];
  if (pool.drills.length) out.push('drills');
  if (pool.units.length) out.push('units');
  if (pool.forge.length && cid === 'qm') out.push('forge'); else if (pool.runes.length) out.push('runes');
  if (pool.feynman.length) out.push('feynman');
  if (pool.derivs.length) out.push('derivs');
  return out;
}

// ---- the chain of a floor run: card doors and mode stops in the order they are met in the corridor.
//   f: a tower floor (tower.js), ids: the card doors of this session (signboards included), pool: mergePools(...) for the floor,
//   st: { fallen: [ids failed and not passed yet], due: [ids due] }, sortOfId(id) -> attack sort
// Returns [{kind: 'card', id} | {kind: 'stop', key, mode, topic, n}]. Stops are keyed '@m:<floorKey>:<mode>'.
export function floorChain(f, ids, pool, st = {}, sortOfId = () => 'duel', { mode = 'full' } = {}) {
  const stop = (m, n = STOP_N[m]) => ({ kind: 'stop', key: `@m:${f.key}:${m}`, mode: m, floor: f.key, cid: f.cid, n });
  const card = (id) => ({ kind: 'card', id });
  if (mode === 'one' || mode === 'lazy') return ids.map(card); // one door, a lazy day: no mode stops
  const fallen = (st.fallen || []).filter((id) => pool.cards.includes(id) || pool.duels.includes(id)), due = (st.due || []).filter((id) => pool.cards.includes(id) && !ids.includes(id));
  if (f.kind === 'crown') return [stop('exam'), ...ids.map(card)];
  if (f.kind === 'mixed') return [stop('mix'), ...ids.slice(0, 4).map(card), ...(due.length || (st.due || []).length ? [stop('pile')] : []), ...ids.slice(4).map(card), stop('quick')];
  if (f.kind === 'boss') return [stop('calib', Math.min(3, ids.length)), ...ids.map(card), ...(pool.feynman.length ? [stop('feynman')] : [])];
  const by = (pred) => ids.filter((id) => pred(sortOfId(id)));
  const signs = by((s) => s === 'fog'), swarm = by((s) => s === 'swarm' || s === 'trap' || s === 'rune'), mid = by((s) => ['warden', 'contraption', 'gamble', 'ritual'].includes(s)), duels = by((s) => s === 'duel' || s === 'boss');
  const rest = ids.filter((id) => ![signs, swarm, mid, duels].some((l) => l.includes(id)));
  const has = modesOf(pool, f.cid), out = [...signs.map(card)];
  if (has.includes('drills')) out.push(stop('drills'));
  out.push(...swarm.map(card), ...rest.map(card));
  if (has.includes('units')) out.push(stop('units'));
  out.push(...mid.map(card));
  if (has.includes('feynman')) out.push(stop('feynman'));
  if (has.includes('forge')) out.push(stop('forge')); else if (has.includes('runes')) out.push(stop('runes'));
  if (has.includes('derivs')) out.push(stop('derivs'));
  if (fallen.length) out.push(stop('mistakes', Math.min(2, fallen.length)));
  if (due.length) out.push(stop('pile'));
  if (duels.length) out.push(stop('calib', Math.min(3, duels.length)));
  out.push(...duels.map(card));
  return out;
}
// the modes a chain uses (a card door of a gamble / warden / contraption counts as that mode)
export function chainModes(chain, sortOfId) { const s = new Set(); for (const c of chain) { if (c.kind === 'stop') s.add(c.mode); else { const m = SORT_MODE[sortOfId(c.id)]; if (m) s.add(m); } } return [...s]; }

// ---- bounties: 2-3 modes across topics. Each template picks real content from the pools and the player's state, or returns null.
//   ctx: { pools, topics: {cid: [topic]}, state: { fallen: [ids], due: [ids], passed(id), sheetBoard: [{id, xp}] }, seed }
// A bounty: { id, title, line, xp, steps: [{mode, n, topic?, cid?, ids?}] }. A step with ids plays exactly those cards.
const COURSE_SHORT = { qm: 'QM', 'solid-state': 'Solid State', astrophysics: 'Astro' };
const label = (t) => strip(t?.label || '').replace(/\s*\(.*?\)\s*/g, ' ').split(/[,;:]/)[0].trim();
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
export const BOUNTIES = [
  { id: 'grave-forge', modes: ['mistakes', 'forge'], build({ pools, topics, state, pick }) {
    // re-defeat 2 fallen cards of a course, then forge the formulas of their topic (anvil in QM, rune stones elsewhere)
    for (const cid of pick(Object.keys(topics))) {
      const fallen = state.fallen.filter((id) => topicKeyOf(topics, id)?.startsWith(cid + '/')); if (!fallen.length) continue;
      const tk = topicKeyOf(topics, fallen[0]), p = pools.byTopic.get(tk) || empty(), fm = cid === 'qm' && p.forge.length ? 'forge' : p.runes.length ? 'runes' : null; if (!fm) continue;
      return { title: `Graveyard + ${fm === 'forge' ? 'Anvil' : 'Rune stones'}`, line: `Re-defeat ${Math.min(2, fallen.length)} fallen ${COURSE_SHORT[cid]} card${fallen.length > 1 ? 's' : ''}, then ${fm === 'forge' ? 'forge' : 'recall'} the formulas of ${label(findTopic(topics, tk))}.`,
        steps: [{ mode: 'mistakes', n: Math.min(2, fallen.length), ids: fallen.slice(0, 2), cid }, { mode: fm, n: 2, topic: tk, cid }] };
    } return null; } },
  { id: 'oracle-duels', modes: ['calib', 'feynman'], build({ pools, topics, state, pick }) {
    for (const t of pick(allTopics(topics))) { const p = pools.byTopic.get(t.key); const duels = (p?.duels || []).filter((id) => !state.passed(id)); if (duels.length < 2 || !p.feynman.length) continue;
      return { title: 'Oracle + Shrine', line: `Rate your confidence before ${Math.min(3, duels.length)} duels of ${label(t)}, then explain the idea at the shrine.`,
        steps: [{ mode: 'calib', n: Math.min(3, duels.length), ids: duels.slice(0, 3), topic: t.key, cid: t.course }, { mode: 'feynman', n: 1, topic: t.key, cid: t.course }] }; } return null; } },
  { id: 'warden-shrine', modes: ['sheets', 'feynman', 'units'], build({ pools, topics, state, pick }) {
    for (const t of pick(allTopics(topics))) { const p = pools.byTopic.get(t.key); const sh = (p?.sheets || []).filter((id) => !state.passed(id)); if (!sh.length || !p.feynman.length) continue;
      const other = pick(allTopics(topics)).find((x) => x.course !== t.course && pools.byTopic.get(x.key)?.units.length);
      return { title: `Warden + Shrine${other ? ' + Trap' : ''}`, line: `Defeat a sheet question of ${label(t)}, explain its idea${other ? `, then spring a units trap from ${COURSE_SHORT[other.course]}` : ''}.`,
        steps: [{ mode: 'sheets', n: 1, ids: [sh[0]], topic: t.key, cid: t.course }, { mode: 'feynman', n: 1, topic: t.key, cid: t.course }, ...(other ? [{ mode: 'units', n: 2, topic: other.key, cid: other.course }] : [])] }; } return null; } },
  { id: 'drills-units', modes: ['drills', 'units'], build({ pools, topics, pick }) {
    const ts = pick(allTopics(topics)), a = ts.find((t) => pools.byTopic.get(t.key)?.drills.length), b = a && ts.find((t) => t.course !== a.course && pools.byTopic.get(t.key)?.units.length);
    if (!a || !b) return null;
    return { title: 'Drill yard + Trap', line: `Two drills on ${label(a)} (${COURSE_SHORT[a.course]}), then a units trap on ${label(b)} (${COURSE_SHORT[b.course]}).`,
      steps: [{ mode: 'drills', n: 2, topic: a.key, cid: a.course }, { mode: 'units', n: 2, topic: b.key, cid: b.course }] }; } },
  { id: 'cauldron-well', modes: ['mix', 'pile'], build({ state, topics }) {
    const due = state.due.filter((id) => topicKeyOf(topics, id)); if (!due.length) return null;
    return { title: 'Cauldron + Well', line: 'Three shuffled questions from three courses, then draw one respawn from the well.',
      steps: [{ mode: 'mix', n: 3 }, { mode: 'pile', n: 1, ids: [due[0]], topic: topicKeyOf(topics, due[0]) }] }; } },
  { id: 'hourglass-infirmary', modes: ['quick', 'weak'], build({ state }) {
    if (!state.due.length && !state.fallen.length) return null;
    return { title: 'Hourglass + Infirmary', line: 'One quick card that is due, then one card from the room where you lose most.', steps: [{ mode: 'quick', n: 1 }, { mode: 'weak', n: 1 }] }; } },
  { id: 'gamble-workshop', modes: ['fermi', 'labs'], build({ pools, topics, state, pick }) {
    for (const cid of pick(Object.keys(topics))) {
      const ts = topics[cid], f = pick(ts).find((t) => (pools.byTopic.get(t.key)?.fermi || []).length), l = pick(ts).find((t) => t !== f && (pools.byTopic.get(t.key)?.labs || []).length); if (!f || !l) continue;
      const fid = pools.byTopic.get(f.key).fermi.find((id) => !state.passed(id)) || pools.byTopic.get(f.key).fermi[0], lid = pools.byTopic.get(l.key).labs.find((id) => !state.passed(id)) || pools.byTopic.get(l.key).labs[0];
      return { title: 'Gamble + Workshop', line: `A Fermi estimate on ${label(f)}, then a lab on ${label(l)} (${COURSE_SHORT[cid]}).`,
        steps: [{ mode: 'fermi', n: 1, ids: [fid], topic: f.key, cid }, { mode: 'labs', n: 1, ids: [lid], topic: l.key, cid }] };
    } return null; } },
  { id: 'altar-anvil', modes: ['derivs', 'forge'], build({ pools, topics, pick }) {
    const t = pick(topics.qm || []).find((x) => pools.byTopic.get(x.key)?.derivs.length), f = pick(topics.qm || []).find((x) => pools.byTopic.get(x.key)?.forge.length); if (!t || !f) return null;
    return { title: 'Altar + Anvil', line: `Walk through a derivation of ${label(t)}, then forge two QM formulas of ${label(f)} from memory.`,
      steps: [{ mode: 'derivs', n: 1, topic: t.key, cid: 'qm' }, { mode: 'forge', n: 2, topic: f.key, cid: 'qm' }] }; } },
  { id: 'crown-board', modes: ['exam', 'missions', 'runes'], build({ pools, topics, pick }) {
    const cid = pick(Object.keys(topics))[0], t = pick(topics[cid] || []).find((x) => pools.byTopic.get(x.key)?.runes.length);
    return { title: `Crown + Notice board${t ? ' + Runes' : ''}`, line: `A timed mock exam in ${COURSE_SHORT[cid]}, then a daily mission${t ? `, then three rune stones of ${label(t)}` : ''}.`,
      steps: [{ mode: 'exam', n: 1, cid }, { mode: 'missions', n: 1 }, ...(t ? [{ mode: 'runes', n: 3, topic: t.key, cid }] : [])] }; } },
];
const allTopics = (topics) => Object.values(topics).flat().filter((t) => !t.crown);
const findTopic = (topics, key) => allTopics(topics).find((t) => t.key === key);
const topicKeyOf = (topics, id) => allTopics(topics).find((t) => t.ids.includes(id))?.key || null;
const XP_OF = (steps) => 20 + steps.reduce((a, s) => a + (STOP_XP[s.mode] || 8) * Math.max(1, s.n || 1), 0);
// every bounty that the content and state allow (all templates), seeded so a day keeps its bounties. Use .slice(0, 3) for the board.
export function buildBounties({ pools, topics, state, seed = 1 }) {
  const r = rng(seed), pick = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const st = { fallen: [], due: [], passed: () => false, ...state };
  const out = [];
  for (const b of pick(BOUNTIES)) { const x = b.build({ pools, topics, state: st, pick }); if (!x) continue; out.push({ id: `${b.id}:${seed}`, kind: b.id, xp: XP_OF(x.steps), ...x }); }
  return out;
}
// the modes of a bounty, distinct, in order
export const bountyModes = (b) => [...new Set(b.steps.map((s) => s.mode))];
