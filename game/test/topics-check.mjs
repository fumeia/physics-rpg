// Topics on the real content: every course has its topics in script order with exam frequencies, and every card (lessons,
// quizzes, derivations, calculations, labs, old-exam problems, script readings, sheet and book exercises) sits in exactly one topic.
// Usage: node test/topics-check.mjs [--list]   (--list prints every topic with its cards)
import { readFileSync } from 'node:fs';
import { buildTopics, topicStatus, courseMastery, rankTopics, suggestNext, TOPIC_ORDER, isCounted, weightOf, nextInTopic, RELEVANCE, relevanceOf } from '../src/topics.js';
let fails = 0, n = 0; const ok = (name, c, x = '') => { n++; if (!c) { fails++; console.log(`FAIL ${name} ${x}`); } };
const J = (p) => JSON.parse(readFileSync(new URL('../content/' + p, import.meta.url)));
// load the catalog the way main.js does: rooms, labs placed into rooms, extras (items, sheets), sheet questions that reuse a card
const catalog = [], sheets = {}, encOf = new Map(), labs = ['labs', 'labs-qm', 'labs-solid-state', 'labs-astrophysics'].flatMap((f) => { try { return J(`${f}.json`).labs || []; } catch { return []; } });
for (const id of ['qm', 'solid-state', 'astrophysics']) {
  const idx = J(`${id}/index.json`), rooms = idx.rooms.map((slug) => ({ slug, ...J(`${id}/${slug}.json`) }));
  for (const l of labs) { const [lc, ls] = l.room.split('/'); if (lc === id) rooms.find((r) => r.slug === ls)?.encounters.push(l.enc); }
  for (const f of idx.extras || []) { const x = J(`${id}/${f}`); for (const it of x.items || []) rooms.find((r) => r.slug === it.room)?.encounters.push(it.enc); if (x.sheets) { sheets[id] = x; for (const sh of x.sheets) for (const q of sh.questions.filter((q) => q.enc)) rooms.find((r) => r.slug === q.room).encounters.push(q.enc); } }
  catalog.push({ id, rooms }); for (const r of rooms) for (const e of r.encounters) encOf.set(e.id, e);
  for (const sh of sheets[id]?.sheets || []) for (const q of sh.questions) if (!q.enc && encOf.has(q.ref)) { q.enc = encOf.get(q.ref); q.enc.sheet = true; }
}
const radar = J('radar.json').topics, T = buildTopics(radar, catalog, sheets);
const allIds = new Set(catalog.flatMap((c) => c.rooms.flatMap((r) => r.encounters.map((e) => e.id))));
console.log(`${allIds.size} cards; assigned by rule: ${JSON.stringify(T.via)}; unassigned: ${T.unassigned.length}`);
ok('0 unassigned cards', T.unassigned.length === 0, T.unassigned.slice(0, 10).join());
ok('every card has a topic', [...allIds].every((id) => T.topicOf.has(id)), [...allIds].filter((id) => !T.topicOf.has(id)).slice(0, 10).join());
for (const [cid, list] of Object.entries(T.courses)) {
  const ids = list.flatMap((t) => t.ids); ok(`${cid}: every card in exactly one topic`, new Set(ids).size === ids.length);
  ok(`${cid}: topics follow the script order`, list.map((t) => t.id).join() === TOPIC_ORDER[cid].filter((x) => list.some((t) => t.id === x)).join());
  ok(`${cid}: every radar topic is there`, radar.filter((t) => t.course === cid).every((r) => list.some((t) => t.id === r.topic)));
  ok(`${cid}: exam frequency 0..1 on every topic`, list.every((t) => t.freq >= 0 && t.freq <= 1 && t.of > 0));
  ok(`${cid}: buckets partition the cards`, list.every((t) => ['reading', 'theory', 'practice', 'sheet', 'exam', 'extra', 'out'].reduce((a, b) => a + t[b].length, 0) === t.ids.length));
  const empty = list.filter((t) => !t.counted.length).map((t) => t.id); if (empty.length) console.log(`  ${cid}: topics without counted cards: ${empty.join(', ')}`);
  ok(`${cid}: at most 3 topics without cards`, empty.length <= 3, empty.join());
  const sq = (sheets[cid]?.sheets || []).flatMap((s) => s.questions.map((q) => q.enc?.id)).filter(Boolean), inT = list.flatMap((t) => t.sheets.flatMap((g) => g.q.map((x) => x.id)));
  ok(`${cid}: every sheet question sits under one topic`, sq.length === inT.length && sq.every((id) => inT.includes(id)), `${sq.length} vs ${inT.length}`);
}
// spot checks: a few cards whose topic is unambiguous
const at = (id) => T.topicOf.get(id);
for (const [id, want] of [['astro-book-1-3', 'astrophysics/angular-size'], ['astro-book-1-2', 'astrophysics/magnitudes']]) if (encOf.has(id)) ok(`${id} -> ${want}`, at(id) === want, at(id));
// mastery, course totals, suggestion
const none = { isPassed: () => false, isSeen: () => false, isDue: () => false };
const ss = T.courses['solid-state'], lat = ss[0];
ok('nothing done: mastery 0', topicStatus(lat, none).mastery === 0 && courseMastery(ss, none).pct === 0);
const latDone = { ...none, isPassed: (id) => lat.counted.includes(id) };
ok('a topic fully done: mastery 1', topicStatus(lat, latDone).mastery === 1);
const cm = courseMastery(ss, latDone), live = ss.filter((t) => t.counted.length); ok('course total is weighted by exam frequency (lattice, in 3 of 3 exams, counts more than an average topic)', cm.weighted > 1 / live.length && Math.abs(cm.weighted - weightOf(lat) / live.reduce((a, t) => a + weightOf(t), 0)) < 1e-9, `${cm.weighted} vs ${1 / live.length}`);
const r0 = rankTopics(T.courses, none); ok('suggestion with nothing done: a topic asked in every exam', r0[0].t.freq >= 0.85, r0[0].t.key);
const sg = suggestNext(T.courses, none, { only: ['qm'] }); ok('suggested QM card: from a frequent topic, reading or theory first', sg && sg.topic.freq >= 0.8 && ['reading', 'theory'].includes(sg.kind), JSON.stringify(sg && { k: sg.topic.key, id: sg.id, kind: sg.kind }));
const dueOne = lat.counted[0], withDue = { ...latDone, isDue: (id) => id === dueOne };
ok('a done topic with a due review comes back into the ranking', rankTopics({ 'solid-state': ss }, withDue).some((r) => r.t === lat) && !rankTopics({ 'solid-state': ss }, latDone).some((r) => r.t === lat));
ok('due reviews are picked first inside a topic', suggestNext({ 'solid-state': [lat] }, withDue)?.id === dueOne);
ok('counted cards exclude simulations and the sandbox', [...encOf.values()].filter((e) => e.type === 'sandbox' || e.sim).every((e) => !isCounted(e)));
// exam relevance: a 'low' card (mostly maths) weighs less in mastery and comes after the other open cards of its topic
{ const lowId = 'qm-sheet-s7q3', t = T.courses.qm.find((x) => x.ids.includes(lowId));
  { const qmPr = T.courses.qm.map((t) => t.practice.map((id) => encOf.get(id)?.type === 'derive')); // QM: calculations before derivations
    ok('QM practice: calculation cards come before derivation cards in every topic', qmPr.every((a) => a.every((d, i) => !i || d >= a[i - 1])) && qmPr.some((a) => a.includes(true) && a.includes(false)));
    ok('teleportation cards are out of scope: in no bucket, not counted', T.courses.qm.every((t) => t.out.every((id) => !t.counted.includes(id) && !t.practice.includes(id) && !t.theory.includes(id))) && T.courses.qm.some((t) => t.out.length)); }
  ok('RELEVANCE marks qm-sheet-s7q3 low and every listed id is a real card', relevanceOf(lowId) === 'low' && Object.keys(RELEVANCE).every((id) => allIds.has(id)) && Object.values(RELEVANCE).every((v) => ['low', 'normal', 'high', 'out'].includes(v)));
  if (t) { const onlyLow = { isPassed: (id) => id === lowId }, allButLow = { isPassed: (id) => id !== lowId };
    ok('a low card weighs less in mastery', t.counted.includes(lowId) && topicStatus(t, onlyLow).mastery < 1 / t.counted.length && topicStatus(t, allButLow).mastery > 1 - 1 / t.counted.length, t.key);
    const nx = nextInTopic(t, { isPassed: () => false }); ok('the low card is never the first suggestion of its topic', nx && nx.id !== lowId, nx?.id);
    const rest = { isPassed: (id) => id !== lowId }; ok('the low card still comes when nothing else is open', nextInTopic(t, rest)?.id === lowId);
  } else ok('qm-sheet-s7q3 has a topic', false); }
if (process.argv.includes('--list')) for (const [cid, list] of Object.entries(T.courses)) { console.log(`\n== ${cid}`); for (const t of list) { console.log(`${t.n}. ${t.id} (${t.count}/${t.of}) ${t.counted.length}/${t.ids.length}`); for (const id of t.ids) console.log(`     ${id} ${String(encOf.get(id).title || '').replace(/<[^>]+>/g, '').slice(0, 90)}`); } }
console.log(`${n} checks`); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
