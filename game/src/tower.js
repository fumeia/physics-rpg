// The Tower (Phase 2): one tower per course. Its floors are the course's topics in script order (topics.js); after every three floors
// a boss floor holds the old-exam problems of those topics; the crown on top is the full old exam (the exam hall).
// This file is pure logic (no DOM, no three.js): which cards a floor has, what attack sort each card is, the rules (hearts, keys,
// relics, the 70 % clear, the boss timer of 2 min per exam point) and the persisted tower state (store flag 'tower').
// The overview, the HUD and the encounters live in towerui.js, the 3D corridor in rooms/crypt.js.
//
// Saved state (flags.tower), merge-safe (merge.js): no summed counters, only maps keyed by id with a time, and plain values where
// the last save wins.
//   { assist: 'training'|'standard'|'exam', keys: {floorKey: t}, relics: {relicId: t}, bossWins: {floorKey: t}, lv: last level shown,
//     cur: course of the last tower, sel: {cid: floorKey}, init: t, run: {floor, mode, hearts, max, at, deadline, ids, lost, …} | null }

// ---- attack sorts: every kind of card fights differently and has its own icon and colour (flat colours, tarot palette)
export const SORTS = {
  fog: { name: 'Fog', verb: 'Read and reveal', icon: 'cloud', color: '#7f93a8', ink: '#2b3a4a' },
  swarm: { name: 'Swarm', verb: 'Quiz', icon: 'swarm', color: '#d99a2b', ink: '#5a3a00' },
  duel: { name: 'Duel', verb: 'Calculation', icon: 'swords', color: '#c0392b', ink: '#5a120c' },
  ritual: { name: 'Ritual', verb: 'Derivation', icon: 'ritual', color: '#7d4fc4', ink: '#2e1752' },
  warden: { name: 'Warden', verb: 'Exercise sheet', icon: 'shield', color: '#2f7fb8', ink: '#0d2f4a' },
  contraption: { name: 'Contraption', verb: 'Lab and simulation', icon: 'gear', color: '#2e9a7e', ink: '#0b3a2e' },
  gamble: { name: 'Gamble', verb: 'Fermi estimate', icon: 'dice', color: '#d4692a', ink: '#4f2306' },
  trap: { name: 'Trap', verb: 'Units', icon: 'scale', color: '#a89a2a', ink: '#3d3806' },
  rune: { name: 'Rune', verb: 'Formula recall', icon: 'rune', color: '#c9a227', ink: '#4a3b05' },
  boss: { name: 'Examiner', verb: 'Old-exam problem', icon: 'crown', color: '#9b2335', ink: '#3d0a13' },
};
export const SORT_ORDER = ['fog', 'swarm', 'duel', 'ritual', 'warden', 'contraption', 'gamble', 'trap', 'rune', 'boss'];
export function sortOf(e) {
  if (!e) return 'contraption';
  if (e.type === 'boss') return 'boss';
  if (e.reading || e.type === 'lesson') return 'fog';
  if (e.sheet || e.book) return 'warden';
  if (e.type === 'quiz') return 'swarm';
  if (e.type === 'derive') return 'ritual';
  if (e.type === 'calc') return e.fight === 'fermi' ? 'gamble' : 'duel';
  return 'contraption'; // lab, predict-observe, sandbox, simulations
}
// Duels and Bosses start with the weakness pick (Shujinkou: pick the rune that breaks the enemy)
export const WEAK_SORTS = ['duel', 'boss'];

// ---- rules
export const CLEAR = 0.7, BOSS_EVERY = 3, BASE_HEARTS = 3, MIN_PER_POINT = 2;
export const XP = { key: 50, boss: 120, weak: 10, crit: 8, ambush: 4, echo: 12 };
// relics: permanent passives, one for every boss floor cleared for the first time (in this order)
export const RELICS = [
  { id: 'vial', name: 'Second Heart', desc: '+1 heart on every floor', icon: 'heart' },
  { id: 'quill', name: 'Scholar’s Quill', desc: 'one free hint on every floor', icon: 'pen' },
  { id: 'aegis', name: 'Aegis', desc: 'the first wrong answer on a floor costs no heart', icon: 'shield' },
  { id: 'lens', name: 'Rune Lens', desc: 'weakness picks offer two runes instead of three', icon: 'search' },
  { id: 'lantern', name: 'Echo Lantern', desc: 'echoes give double XP', icon: 'torch' },
  { id: 'laurel', name: 'Laurel', desc: '+10 % XP in the tower', icon: 'crown' },
];
export const ASSIST = {
  training: { name: 'Training', desc: 'formula sheet open, hints cost 1 XP', icon: 'book' },
  standard: { name: 'Standard', desc: 'the normal game', icon: 'swords' },
  exam: { name: 'Exam', desc: 'no formula sheet, a hint costs a heart, double XP', icon: 'timer' },
};
// exam points of an old-exam problem: its own points, else its exam minutes / 2 (the content gives the exam time, 2 min per point)
export const pointsOf = (e) => (Number.isFinite(+e?.points) && +e.points > 0 ? +e.points : Math.max(1, Math.round((+e?.minutes || 30) / MIN_PER_POINT)));
export const bossMinutes = (encs) => encs.reduce((a, e) => a + MIN_PER_POINT * pointsOf(e), 0);
export const maxHearts = (relics) => BASE_HEARTS + (relics?.vial ? 1 : 0);
export const nextRelic = (relics) => RELICS.find((r) => !relics?.[r.id]) || null;
const clean = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&#8217;/g, '’').replace(/&amp;/g, '&');

// ---- building the towers from the topics
// topics: {cid: [topic]} (topics.js); encOf(id) -> encounter. Floors in climbing order:
//   { key, kind: 'floor'|'boss'|'crown', cid, n (1-based, climbing order), topic?, label, short, doors: [ids counted], optional: [ids],
//     exam?: [ids] (boss), floors?: [floor keys a boss guards], freq }
export function buildTowers(topics, encOf) {
  const out = {};
  for (const [cid, list] of Object.entries(topics)) {
    const floors = []; let group = [];
    const ordered = [...list].sort((a, b) => a.n - b.n), crown = ordered.filter((t) => t.crown);
    const pushBoss = () => {
      const exam = group.flatMap((f) => f.examIds); if (!exam.length) return false;
      const nums = group.map((f) => f.n);
      floors.push({ key: `${cid}/boss-${group[0].topic.id}`, kind: 'boss', cid, n: floors.length + 1, label: `The Examiner of floors ${nums[0]}–${nums[nums.length - 1]}`, short: 'Boss',
        topics: group.map((f) => f.topic.key), floors: group.map((f) => f.key), doors: exam, optional: [], freq: Math.max(...group.map((f) => f.freq)) });
      group = []; return true;
    };
    for (const t of ordered.filter((x) => !x.crown)) {
      const doors = [...t.reading, ...t.theory, ...t.sheet, ...t.practice].filter((id) => encOf(id)), optional = t.extra.filter((id) => encOf(id));
      const examIds = t.exam.filter((id) => encOf(id));
      if (!doors.length && !optional.length) { if (examIds.length && group.length) group[group.length - 1].examIds.push(...examIds); continue; } // a topic without cards: no floor (its exam problems join the boss above the floor before)
      const f = { key: t.key, kind: 'floor', cid, n: floors.length + 1, topic: t, label: clean(t.label), short: clean(t.label).split(/[,;:(]/)[0].trim(), doors, optional, examIds, freq: t.freq, count: t.count, of: t.of };
      floors.push(f); group.push(f);
      if (group.length >= BOSS_EVERY) pushBoss();
    }
    if (group.length) pushBoss();
    const crownIds = crown.flatMap((t) => [...t.theory, ...t.practice, ...t.reading, ...t.exam]).filter((id) => encOf(id));
    floors.push({ key: `${cid}/crown`, kind: 'crown', cid, n: floors.length + 1, label: 'The Crown: a full old exam', short: 'Crown', doors: crownIds, optional: [], freq: 1 });
    for (const f of floors) { delete f.examIds; f.signs = new Set([...f.doors, ...f.optional].filter((id) => sortOf(encOf(id)) === 'fog')); }
    out[cid] = { cid, floors, byKey: new Map(floors.map((f) => [f.key, f])) };
  }
  return out;
}

// ---- progress of a floor: done = passed cards / counted cards; a floor is cleared at 70 %
// extra(f) -> {n, done}: the floor's mode stops (Phase 5, quests.js): a drill dummy, a units trap, a shrine... count like doors.
export function floorStatus(f, isPassed, isDue = () => false, extra = null) {
  const x = (extra && extra(f)) || { n: 0, done: 0 }, cards = f.doors.filter(isPassed).length;
  const n = f.doors.length + x.n, done = cards + x.done, due = f.doors.filter(isDue).length;
  return { n, done, due, pct: n ? done / n : 0, clear: f.doors.length > 0 && done / n >= CLEAR - 1e-9, opt: f.optional.filter(isPassed).length, cards, stops: x.n, stopsDone: x.done };
}
// A boss floor opens once two thirds of the floors it guards are cleared (keys collected); a floor and the crown are always open.
export function bossOpen(boss, keys) { const need = Math.ceil(boss.floors.length * 2 / 3); return boss.floors.filter((k) => keys?.[k]).length >= need; }
// the floor to climb next: the lowest floor that is not cleared (boss floors only when open)
export function currentFloor(tower, isPassed, keys, extra = null) {
  return tower.floors.find((f) => f.kind === 'floor' && !keys?.[f.key] && !floorStatus(f, isPassed, undefined, extra).clear)
    || tower.floors.find((f) => f.kind === 'boss' && bossOpen(f, keys) && !keys?.[f.key] && !floorStatus(f, isPassed, undefined, extra).clear)
    || tower.floors[tower.floors.length - 1];
}

// ---- sessions: which doors a session opens on a floor
//   full: every door (signboards first); one: the single best door; lazy: signboards only (and the rune shrine); boss: up to two
//   open exam problems under the boss timer
export function sessionDoors(f, mode, isPassed, isDue = () => false) {
  const all = [...f.doors, ...f.optional];
  if (mode === 'lazy') return all.filter((id) => f.signs?.has?.(id));
  if (mode === 'one') { const pick = f.doors.find(isDue) || f.doors.find((id) => !isPassed(id)) || f.doors[0]; return pick ? [pick] : []; }
  if (mode === 'boss') { const open = f.doors.filter((id) => !isPassed(id)); return (open.length ? open : f.doors).slice(0, 2); }
  return all;
}

// ---- interleaving: echoes (due or failed cards of the floors below), side portals (links.json), the mixed floor
// echoes: due reviews of the floors below this one in the same tower, oldest due first (at most n)
export function echoesFor(tower, floor, dueIds, n = 2) {
  const below = new Set(tower.floors.filter((f) => f.n < floor.n).flatMap((f) => f.doors)), due = dueIds.filter((id) => below.has(id) && !floor.doors.includes(id));
  return due.slice(0, n);
}
// side portals: links whose one end is a room of this floor's cards; the other end is the floor of another tower that has the most
// cards from the linked room. roomOf(id) -> room slug.
export function portalsFor(towers, floor, links, roomOf, n = 2) {
  if (floor.kind !== 'floor') return [];
  const mine = new Set(floor.doors.concat(floor.optional).map((id) => `${floor.cid}/${roomOf(id)}`)), out = [], seen = new Set();
  for (const l of links) {
    const other = mine.has(l.a) ? l.b : mine.has(l.b) ? l.a : null; if (!other) continue;
    const [oc, orm] = other.split('/'); const t = towers[oc]; if (!t) continue;
    let best = null, bn = 0;
    for (const f of t.floors) { if (f.kind !== 'floor' || f.key === floor.key) continue; const k = f.doors.filter((id) => roomOf(id) === orm).length; if (k > bn) { bn = k; best = f; } }
    if (best && !seen.has(best.key)) { seen.add(best.key); out.push({ floor: best.key, cid: oc, title: clean(l.title), label: best.short, link: l.id }); }
    if (out.length >= n) break;
  }
  return out;
}
// the mixed floor: due cards of every course first, then open and passed cards of cleared floors of all towers, shuffled (seeded per day)
export function mixedDoors(towers, keys, isPassed, dueIds, seed, n = 8) {
  let s = seed >>> 0 || 1; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cleared = Object.values(towers).flatMap((t) => t.floors.filter((f) => f.kind === 'floor' && keys?.[f.key]));
  const pool = new Set(cleared.flatMap((f) => f.doors)), due = shuffle(dueIds.filter((id) => pool.has(id) || Object.values(towers).some((t) => t.floors.some((f) => f.doors.includes(id)))));
  const open = shuffle([...pool].filter((id) => !isPassed(id) && !due.includes(id))), again = shuffle([...pool].filter((id) => isPassed(id) && !due.includes(id)));
  const out = []; for (const id of [...due.slice(0, Math.ceil(n / 2)), ...open, ...again, ...due.slice(Math.ceil(n / 2))]) { if (!out.includes(id)) out.push(id); if (out.length >= n) break; }
  return shuffle(out);
}

// ---- weakness runes: before a Duel or a Boss, pick what breaks it. The right rune is the script section the exercise cites (its
// guided-reading card); the others are nearby sections of the same course. Without a cited section, the topics are the runes (on
// boss and mixed floors, where cards of several topics meet). Returns {right, options: [label]} or null (no pick).
export function runeOptions({ reading, readings, topicLabel, topicLabels, many = 3, seed = 1 }) {
  let s = seed >>> 0 || 1; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const strip = (t) => clean(t).replace(/^Read\s+[\d.–-]+(?:\s*[–-]\s*[\d.]+)?\s*:\s*/i, '').replace(/\$[^$]*\$/g, '…').trim();
  let right = null, pool = [];
  if (reading) { right = strip(reading.title); const i = readings.findIndex((r) => r.id === reading.id); pool = readings.filter((r, k) => k !== i && Math.abs(k - i) <= 4).map((r) => strip(r.title)); }
  else if (topicLabel && topicLabels?.length > 2) { right = clean(topicLabel); pool = topicLabels.map(clean).filter((x) => x !== right); }
  if (!right) return null;
  pool = [...new Set(pool.filter((x) => x && x !== right))];
  const wrong = []; while (wrong.length < many - 1 && pool.length) wrong.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  if (!wrong.length) return null;
  const options = [right, ...wrong]; for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
  return { right, options };
}

// ---- state
export const blankState = () => ({ assist: 'standard', keys: {}, relics: {}, bossWins: {}, lv: 0, cur: 'qm', sel: {}, run: null });
export function readState(v) { const b = blankState(); return { ...b, ...(v || {}), keys: { ...(v?.keys || {}) }, relics: { ...(v?.relics || {}) }, bossWins: { ...(v?.bossWins || {}) }, sel: { ...(v?.sel || {}) } }; }
