// Daily run logic on the real content, by topic: the run picks the topics with low mastery and high exam frequency first,
// reads before it practises, mixes in old-exam problems, keeps deadlines, reacts to exam dates and focus, and is deterministic.
// Usage: node test/campaign-check.mjs
import { readFileSync } from 'node:fs';
import { buildRun } from '../src/campaign.js';
import { buildTopics } from '../src/topics.js';
let fails = 0, n = 0; const ok = (name, c, x = '') => { n++; if (!c) { fails++; console.log(`FAIL ${name} ${x}`); } };
const J = (p) => JSON.parse(readFileSync(new URL('../content/' + p, import.meta.url)));
const catalog = [], sheets = {}, encOfMap = new Map();
for (const id of ['qm', 'solid-state', 'astrophysics']) {
  const idx = J(`${id}/index.json`), rooms = idx.rooms.map((slug) => ({ slug, ...J(`${id}/${slug}.json`) }));
  for (const f of idx.extras || []) { const x = J(`${id}/${f}`); for (const it of x.items || []) rooms.find((r) => r.slug === it.room).encounters.push(it.enc); if (x.sheets) { sheets[id] = x; for (const sh of x.sheets) for (const q of sh.questions.filter((q) => q.enc)) rooms.find((r) => r.slug === q.room).encounters.push(q.enc); } }
  catalog.push({ id, rooms }); for (const r of rooms) for (const e of r.encounters) encOfMap.set(e.id, e);
  for (const sh of sheets[id]?.sheets || []) for (const q of sh.questions) if (!q.enc) { q.enc = encOfMap.get(q.ref); q.enc.sheet = true; } // ref: an existing exercise (astro plan)
}
const T = buildTopics(J('radar.json').topics, catalog, sheets), topics = T.courses, encOf = (id) => encOfMap.get(id), topicOf = (id) => T.byKey.get(T.topicOf.get(id));
const none = () => false;
// run
const run = buildRun({ topics, isPassed: none, due: ['qm-wm-c1', 'ss-lat-c1', 'astro-light-c1'].filter((x) => encOfMap.has(x)), minutes: 45, encOf });
console.log(run.stops.map((s) => s.kind + ':' + s.id + ':' + s.min).join(' '));
ok('run has 2-8 stops', run.stops.length >= 2 && run.stops.length <= 8, run.stops.length);
const firstNew = run.stops.find((s) => !['warmup', 'defend'].includes(s.kind));
ok('first new stop is from a topic asked in most old exams', topicOf(firstNew.id).freq >= 0.75, `${firstNew.id} ${topicOf(firstNew.id).key}`);
ok('progress first: reviews never come first', run.stops[0].kind !== 'warmup');
{ const iR = run.stops.findIndex((s) => s.kind === 'read'), iS = run.stops.findIndex((s) => s.kind === 'sheet' && topicOf(s.id) === topicOf(run.stops[iR]?.id));
  ok('the script reading of a topic comes before its exercise (if the run has one)', iR >= 0 && (iS < 0 || iR < iS), run.stops.map((s) => s.kind).join()); }
ok('run is deterministic', JSON.stringify(buildRun({ topics, isPassed: none, due: [], minutes: 45, encOf })) === JSON.stringify(buildRun({ topics, isPassed: none, due: [], minutes: 45, encOf })));
const short = buildRun({ topics, isPassed: none, due: [], minutes: 20, encOf }); ok('short run is short', short.stops.length >= 1 && short.minutes <= 35, short.minutes + ' ' + short.stops.map((s) => s.kind + ':' + s.min).join());
const long = buildRun({ topics, isPassed: none, due: [], minutes: 90, encOf }); ok('a long run covers a second course', new Set(long.stops.map((s) => s.course).filter(Boolean)).size >= 2, long.stops.map((s) => s.course).join());
ok('a long run is longer', long.minutes > short.minutes);
{ const rr = buildRun({ topics, isPassed: none, minutes: 45, encOf, reread: [{ id: 'ss-read-01', course: 'solid-state', label: 'Solid state: lattices' }] });
  ok('second pass: the chosen reading is in the run', rr.stops.some((s) => s.kind === 'reread' && s.id === 'ss-read-01'), rr.stops.map((s) => s.kind + ':' + s.id).join(' ')); }
{ // a topic whose reading and theory are done: its old-exam problems become counted stops in core mode
  const lat = T.byKey.get('solid-state/lattice-bz'), done = new Set([...lat.reading, ...lat.theory]);
  const cr = buildRun({ topics, isPassed: (id) => done.has(id), minutes: 60, encOf, focus: ['solid-state'] }), counted = cr.stops.filter((x) => !x.optional);
  ok('core run: a counted old-exam problem of a topic whose theory is read', counted.some((x) => x.kind === 'exam' && topicOf(x.id) === lat), counted.map((x) => x.kind + ':' + x.id).join(' '));
  ok('core run: nothing outside the core is counted', counted.every((x) => ['read', 'sheet', 'exam', 'reread'].includes(x.kind)), counted.map((x) => x.kind).join()); }
{ // mastery moves the run on: with a topic fully passed, the run leaves it
  const top = topicOf(firstNew.id), passedSet = new Set(top.ids), nx = buildRun({ topics, isPassed: (id) => passedSet.has(id), minutes: 45, encOf });
  ok('a mastered topic leaves the run', !nx.stops.some((s) => topicOf(s.id) === top && !s.optional), nx.stops.map((s) => s.id).join()); }
{ // full mode mixes in old exams and other cards over two weeks
  const d0 = Math.floor(Date.now() / 86400000), r45 = Array.from({ length: 14 }, (_, d) => buildRun({ topics, isPassed: none, minutes: 45, encOf, day: d0 + d, core: false }).stops.map((s) => s.kind));
  ok('full mode: over two weeks some runs bring an old-exam problem, others an extra card', r45.some((k) => k.includes('exam')) && r45.some((k) => k.includes('extra')), JSON.stringify(r45));
  const rv = buildRun({ topics, isPassed: none, due: ['qm-wm-c1', 'ss-lat-c1'], minutes: 90, encOf, core: false }), iR = rv.stops.findIndex((x) => x.kind === 'warmup');
  ok('full mode: reviews come at the end', iR > 0 && rv.stops.slice(iR).every((x) => ['warmup', 'defend'].includes(x.kind)), rv.stops.map((x) => x.kind).join()); }
const allDone = buildRun({ topics, isPassed: () => true, due: [], minutes: 45, encOf }); ok('everything passed: empty run', allDone.stops.length === 0);
const soon = buildRun({ topics, isPassed: none, due: [], minutes: 45, encOf, dueSoon: { course: 'qm', ids: ['qm-sheet-s9q1'] } }); ok('a sheet due soon comes first', soon.stops[0].id === 'qm-sheet-s9q1');
const ex1 = buildRun({ topics, isPassed: none, due: [], minutes: 45, encOf, examDays: { qm: 60, 'solid-state': 10, astrophysics: 60 } });
ok('the course with the first exam comes first', ex1.stops.find((s) => s.course)?.course === 'solid-state', ex1.stops.map((s) => s.course).join());
const ex2 = buildRun({ topics, isPassed: none, due: [], minutes: 45, encOf, examDays: { qm: 10, 'solid-state': 60, astrophysics: 60 } });
ok('and it flips with the dates', ex2.stops.find((s) => s.course)?.course === 'qm', ex2.stops.map((s) => s.course).join());
const foc = buildRun({ topics, isPassed: none, due: [], minutes: 45, encOf, focus: ['astrophysics'] });
ok('focus: only the chosen course gets new material', foc.stops.filter((s) => s.course && !s.optional).every((s) => s.course === 'astrophysics'), foc.stops.map((s) => s.course).join());
console.log(`${n} checks`); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
