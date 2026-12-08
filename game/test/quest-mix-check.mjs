// Phase 5: the practice modes are quest steps. On the real content: every floor quest mixes card doors with mode stops filtered to
// its topic, every bounty combines 2-3 modes, and together the floor quests and bounties use every mode. Items are real content of
// the right topic (no invented physics), and a mode with nothing for a topic is skipped.
// Usage: node test/quest-mix-check.mjs [--list]
import { readFileSync, existsSync } from 'node:fs';
import { buildTopics } from '../src/topics.js';
import { buildTowers, sortOf, sessionDoors } from '../src/tower.js';
import { buildPools, mergePools, floorChain, chainModes, buildBounties, bountyModes, MODES, MODE_KEYS, BOUNTIES, SORT_MODE } from '../src/quests.js';
import { deck } from '../src/cards.js';
let fails = 0, n = 0; const ok = (name, c, x = '') => { n++; if (!c) { fails++; console.log(`FAIL ${name} ${x}`); } };
const J = (p) => JSON.parse(readFileSync(new URL('../content/' + p, import.meta.url)));
const has = (p) => existsSync(new URL('../content/' + p, import.meta.url));
// the catalog, as main.js loads it (same as topics-check)
const catalog = [], sheets = {}, encOf = new Map(), labs = ['labs', 'labs-qm', 'labs-solid-state', 'labs-astrophysics'].flatMap((f) => { try { return J(`${f}.json`).labs || []; } catch { return []; } });
for (const id of ['qm', 'solid-state', 'astrophysics']) {
  const idx = J(`${id}/index.json`), rooms = idx.rooms.map((slug) => ({ slug, ...J(`${id}/${slug}.json`) }));
  for (const l of labs) { const [lc, ls] = l.room.split('/'); if (lc === id) rooms.find((r) => r.slug === ls)?.encounters.push(l.enc); }
  for (const f of idx.extras || []) { const x = J(`${id}/${f}`); for (const it of x.items || []) rooms.find((r) => r.slug === it.room)?.encounters.push(it.enc); if (x.sheets) { sheets[id] = x; for (const sh of x.sheets) for (const q of sh.questions.filter((q) => q.enc)) rooms.find((r) => r.slug === (q.room || sh.room))?.encounters.push(q.enc); } }
  catalog.push({ id, rooms }); for (const r of rooms) for (const e of r.encounters) encOf.set(e.id, e);
  for (const sh of sheets[id]?.sheets || []) for (const q of sh.questions) if (!q.enc && encOf.has(q.ref)) { q.enc = encOf.get(q.ref); q.enc.sheet = true; }
}
const T = buildTopics(J('radar.json').topics, catalog, sheets);
const drills = []; for (const cid of J('manifest.json').drills || []) { const d = J(`${cid}/drills.json`); for (const kind of ['spot', 'limits', 'sketch']) for (const it of d[kind] || []) drills.push({ ...it, kind, course: cid }); }
const blitz = Object.fromEntries(['qm', 'solid-state', 'astrophysics'].filter((c) => has(`${c}/blitz.json`)).map((c) => [c, J(`${c}/blitz.json`).questions]));
const pools = buildPools({ topics: T.courses, topicOf: T.topicOf, encOf: (id) => encOf.get(id), drills, units: J('units-duel.json').items, forge: J('qm/forge.json').items, formulas: deck(catalog, () => true), blitz, derivs: J('qm/derivations.json').items });
const towers = buildTowers(T.courses, (id) => encOf.get(id)), S = (id) => sortOf(encOf.get(id));
const list = process.argv.includes('--list');

// pools: every item sits in a topic of its own course, and its id is real content
for (const [key, p] of pools.byTopic) {
  const cid = key.split('/')[0];
  ok(`${key}: drills are of its course`, p.drills.every((id) => pools.items.drills.get(id)?.course === cid));
  ok(`${key}: units are of its course`, p.units.every((id) => pools.items.units.get(id)?.course === cid));
  ok(`${key}: runes are equations of its lessons`, p.runes.every((id) => T.topicOf.get(pools.items.runes.get(id).key.split('#')[0]) === key));
  ok(`${key}: card modes are its own cards`, ['fermi', 'sheets', 'labs', 'feynman', 'duels'].every((m) => p[m].every((id) => T.topicOf.get(id) === key)));
  ok(`${key}: forge and altar only in QM`, cid === 'qm' || (!p.forge.length && !p.derivs.length));
}
const count = (m) => [...pools.byTopic.values()].reduce((a, p) => a + p[m].length, 0);
console.log(`pools: ${['drills', 'units', 'runes', 'forge', 'feynman', 'derivs', 'blitz', 'fermi', 'sheets', 'labs'].map((m) => `${m} ${count(m)}`).join(', ')}`);
ok('most drills are placed in a topic', count('drills') >= 0.8 * drills.length, `${count('drills')} of ${drills.length}`);

// floor quests: a full floor run mixes doors and mode stops; a state with some fallen and due cards (as after a few days of play)
const fallen = [], due = [];
for (const list of Object.values(T.courses)) for (const t of list) { const c = t.counted; if (c.length > 3) { fallen.push(c[1]); due.push(c[2]); } }
const st = { fallen, due };
const used = new Set(); let floors = 0, withStops = 0;
for (const [cid, tw] of Object.entries(towers)) for (const f of tw.floors) {
  const keys = f.kind === 'boss' ? f.topics : f.kind === 'floor' ? [f.key] : T.courses[cid].map((t) => t.key);
  const pool = mergePools(pools, keys), ids = sessionDoors(f, f.kind === 'boss' ? 'boss' : 'full', () => false);
  const chain = floorChain(f, ids, pool, st, S);
  const stops = chain.filter((c) => c.kind === 'stop'), modes = chainModes(chain, S);
  floors++; if (stops.length) withStops++;
  modes.forEach((m) => used.add(m));
  ok(`${f.key}: every card door is in the chain once`, ids.every((id) => chain.filter((c) => c.id === id).length === 1));
  ok(`${f.key}: stop keys are unique`, new Set(stops.map((s) => s.key)).size === stops.length);
  ok(`${f.key}: every stop is a known mode`, stops.every((s) => MODES[s.mode] && !MODES[s.mode].card));
  if (f.kind === 'floor') {
    ok(`${f.key}: a stop only where the topic has items`, stops.every((s) => ['mistakes', 'pile', 'calib'].includes(s.mode) || (pool[s.mode] || []).length > 0));
    ok(`${f.key}: signboards come first, duels last`, (() => { const i = chain.findIndex((c) => c.kind === 'card' && S(c.id) === 'duel'); return i < 0 || chain.slice(i).every((c) => c.kind === 'card' && ['duel', 'boss'].includes(S(c.id))); })());
    ok(`${f.key}: an oracle stop right before the duels`, !chain.some((c) => c.kind === 'card' && S(c.id) === 'duel') || chain.some((c) => c.mode === 'calib'));
  }
  if (f.kind === 'boss') ok(`${f.key}: a boss floor starts at the oracle`, chain[0]?.mode === 'calib');
  if (f.kind === 'crown') ok(`${f.key}: the crown is the mock exam`, chain[0]?.mode === 'exam');
  if (list) console.log(`  ${f.key.padEnd(40)} ${chain.map((c) => (c.kind === 'stop' ? `[${c.mode}]` : S(c.id))).join(' ')}`);
}
// the mixed hall
{ const f = { key: 'mixed', kind: 'mixed', cid: 'mixed' }, all = Object.values(T.courses).flat().map((t) => t.key), ids = due.slice(0, 8);
  const chain = floorChain(f, ids, mergePools(pools, all), st, S); chainModes(chain, S).forEach((m) => used.add(m)); ok('the mixed hall has the cauldron', chain.some((c) => c.mode === 'mix')); }
console.log(`floor quests: ${withStops} of ${floors} floors have mode stops; modes used: ${[...used].sort().join(', ')}`);
ok('almost every floor has a mode stop', withStops >= floors * 0.85, `${withStops}/${floors}`);
ok('one door and lazy day keep their plain doors', floorChain(towers.qm.floors[0], ['x'], mergePools(pools, [towers.qm.floors[0].key]), st, S, { mode: 'one' }).every((c) => c.kind === 'card'));

// bounties: every template builds on this state, each combines 2-3 distinct modes, real ids only
const passed = new Set(); const bstate = { ...st, passed: (id) => passed.has(id) };
const seen = new Set();
for (let seed = 1; seed <= 12; seed++) {
  const bs = buildBounties({ pools, topics: T.courses, state: bstate, seed });
  for (const b of bs) {
    seen.add(b.kind); const ms = bountyModes(b);
    ok(`bounty ${b.id}: 2-3 modes`, ms.length >= 2 && ms.length <= 3, ms.join());
    ok(`bounty ${b.id}: card steps name real cards`, b.steps.every((s) => !s.ids || s.ids.every((id) => encOf.has(id))));
    ok(`bounty ${b.id}: topic steps have items`, b.steps.every((s) => !s.topic || ['mistakes', 'pile', 'calib', 'sheets', 'fermi', 'labs'].includes(s.mode) || (pools.byTopic.get(s.topic)?.[s.mode] || []).length > 0));
    ok(`bounty ${b.id}: a reward`, b.xp > 0 && b.title && b.line);
    ms.forEach((m) => used.add(m));
    if (list && seed === 1) console.log(`  bounty ${b.title}: ${b.line} (+${b.xp} XP)`);
  }
  if (seed === 1) ok('several bounties at once', bs.length >= 6, bs.length);
}
ok('every bounty template builds', BOUNTIES.every((b) => seen.has(b.id)), BOUNTIES.filter((b) => !seen.has(b.id)).map((b) => b.id).join());
ok('bounties cross courses or topics', buildBounties({ pools, topics: T.courses, state: bstate, seed: 3 }).some((b) => new Set(b.steps.map((s) => s.topic || s.cid).filter(Boolean)).size >= 2));
// a fresh player (nothing failed or due): the bounties that need content still build
ok('a fresh player still gets bounties', buildBounties({ pools, topics: T.courses, state: { passed: () => false }, seed: 5 }).length >= 4);
// together: every mode appears in a floor quest or a bounty
const missing = MODE_KEYS.filter((m) => !used.has(m));
ok('every mode is used by a floor quest or a bounty', !missing.length, missing.join());
ok('card modes map from attack sorts', Object.values(SORT_MODE).every((m) => MODES[m]?.card));
console.log(`${n} checks, ${fails} failed`); process.exit(fails ? 1 : 0);
