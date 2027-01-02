// Exam sprint (pure logic, no DOM): the last weeks before an exam belong to exam problems. This module knows
//   - every exam problem of a course (original, variant, expected, older), from the bosses and the papers in content/<course>/exams
//   - how well you can do each one (from the attempt log), and when it comes back
//   - which problem types come up most often (content/<course>/forecast.json): those are drilled first, until they are automatic
//   - which whole papers are kept for a timed mock, and on which day
//   - what a day of the sprint contains (buildSprintRun, used by the daily run)
// Tested by test/sprint-check.mjs.
import { weightOf, isOutOfScope, lowLast } from './topics.js';

export const DAY = 86400000;
export const SPRINT_DAYS = 60; // the sprint plan is used when the exam is at most this far away
// Whole papers kept for a mock under real conditions: [paper id, days before the exam]. The newest papers come last: they are the
// closest to what will be asked. Their problems are not given out one by one before the mock (unless you open them yourself).
// E1, E2 are the expected papers (our forecast for this year, exams/forecast.json).
export const MOCKS = { qm: [['FS24', 15], ['HS25', 11], ['E1', 8], ['FS26', 5], ['E2', 3]], astrophysics: [['HS24S', 14], ['HS24', 10], ['E1', 7], ['HS25', 3]] };
export const LEVELS = [
  { id: 'new', label: 'not tried', line: 'you have not tried it yet' },
  { id: 'seen', label: 'not yet', line: 'tried or read, not solved yet' },
  { id: 'solved', label: 'solved', line: 'at least 60 % of the points' },
  { id: 'solid', label: 'solid', line: 'at least 80 % of the points, in time' },
  { id: 'sleep', label: 'in your sleep', line: 'at least 80 % in time, on two different days' },
];
const GAP = [0, 1, 3, 7, 14]; // days until a problem comes back, by level
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

// ---- one problem's attempt log: [{t, m: 'timed'|'paper'|'repair'|'learn'|'plan', p: share of the points 0..1, s: seconds used, lim: seconds allowed, lost: [part ids]}]
const isFull = (a) => a.m === 'timed' || a.m === 'paper';
export const lastFull = (log = []) => [...log].reverse().find(isFull) || null;
const good = (a) => a.p >= 0.8 && (!a.lim || a.s <= a.lim * 1.05);
export function levelOf(log = [], solvedBefore = false) {
  const last = lastFull(log);
  if (last) {
    if (good(last) && new Set(log.filter((a) => isFull(a) && good(a)).map((a) => dayKey(a.t))).size >= 2) return 4;
    if (good(last)) return 3;
    if (last.p >= 0.6 || log.some((a) => a.m === 'repair' && a.t > last.t && a.p >= 0.8)) return 2;
    return 1;
  }
  return solvedBefore ? 2 : log.length ? 1 : 0;
}
// when it comes back (ms), or null: never tried, or not needed again before the exam
export function dueAt(log = [], { solvedAt = 0, examT = Infinity } = {}) {
  const lv = levelOf(log, !!solvedAt); if (!lv) return null;
  const touch = log.filter((a) => a.m !== 'plan'), last = Math.max(solvedAt || 0, ...touch.map((a) => a.t));
  let d = last + GAP[lv] * DAY;
  if (d >= examT - DAY) { if (lv >= 3) return null; d = Math.max(last + DAY, examT - 2 * DAY); if (d >= examT) return null; }
  return d;
}
// the parts lost in the last full attempt that were not repaired since: redo only those, instead of the whole problem
export function lostParts(log = []) { const last = lastFull(log); if (!last?.lost?.length) return []; return log.some((a) => a.m === 'repair' && a.t > last.t && a.p >= 0.8) ? [] : last.lost; }

// ---- the problems of a course
export function paperKindOf(enc, paperOf) { if (enc.variantOf) return 'variant'; if (enc.constructed) return 'expected'; const p = paperOf.get(enc.id); if (p) return p.style === 'older' ? 'older' : 'original'; return enc.paper ? 'older' : 'sheet'; }
// the type of a problem: named in the forecast, else the heaviest type that covers its topic
export function typeOf(types, enc, topic) { return types.find((t) => t.problems.includes(enc.id)) || types.find((t) => enc.variantOf && t.problems.includes(enc.variantOf)) || types.find((t) => topic && t.topics.includes(topic.id)) || null; }
export function buildProblems(course, papers = [], topicOf = () => null, types = []) {
  const paperOf = new Map(); for (const p of papers) p.problems.forEach((id, i) => { if (!paperOf.has(id)) paperOf.set(id, { id: p.id, style: p.style, q: i + 1 }); });
  const out = [];
  for (const r of course.rooms) for (const e of r.encounters) { if (e.type !== 'boss' || isOutOfScope(e.id) || out.some((x) => x.id === e.id)) continue;
    const p = paperOf.get(e.id), pts = e.points ?? Math.max(2, Math.round(e.minutes / 2)), topic = topicOf(e.id), type = typeOf(types, e, topic);
    out.push({ id: e.id, cid: course.id, enc: e, kind: paperKindOf(e, paperOf), paper: p?.id || null, q: p?.q || null, topic, type, key: type?.id || topic?.key || '?', w: type ? type.weight : topic ? 0.8 * weightOf(topic) : 0.3, pts, min: e.minutes, of: e.variantOf || null }); }
  return out;
}

// ---- the mocks: [{paper, at (days before the exam), done: entry|null}]
export function mockPlan(cid, papers, hist = []) {
  return (MOCKS[cid] || []).filter(([id]) => papers.some((p) => p.id === id)).map(([id, at]) => ({ paper: id, at, done: [...hist].reverse().find((h) => h.course === cid && h.mode === 'paper' && h.paper === id) || null }));
}
// the mock that should be sat now: the first one whose day has come and that was not sat (a missed one is dropped once two later ones are due)
export function mockDue(plan, daysLeft) { const due = plan.filter((m) => !m.done && daysLeft <= m.at); return due.length > 2 ? due[due.length - 2] : due[0] || null; }
export const reservedIds = (plan, papers) => new Set(plan.filter((m) => !m.done).flatMap((m) => papers.find((p) => p.id === m.paper)?.problems || []));

// ---- which problem next
const KIND_F = { original: 1, expected: 0.95, variant: 0.7, sheet: 0.7, older: 0.5 };
// How automatic a type is, 0..1: the mean level of its best three problems (a type with fewer problems is judged by what there is).
export function typeFluency(problems, st, key) { const a = problems.filter((p) => p.key === key).map((p) => levelOf(st.log(p.id), !!st.solvedAt(p.id))).sort((x, y) => y - x), n = Math.min(3, a.length); return n ? a.slice(0, n).reduce((x, y) => x + y, 0) / (4 * n) : 0; }
// st: { log(id) -> [], solvedAt(id) -> ms|0, examT, now }
// What comes most often goes first and is repeated until it is automatic; only then the rarer types get the time.
export function rankProblems(problems, st, { reserved = new Set(), skip = () => false } = {}) {
  const lv = new Map(problems.map((p) => [p.id, levelOf(st.log(p.id), !!st.solvedAt(p.id))])), flu = new Map();
  const fluency = (k) => { if (!flu.has(k)) flu.set(k, typeFluency(problems, st, k)); return flu.get(k); };
  const out = [];
  for (const p of problems) { if (skip(p.id)) continue; const l = lv.get(p.id);
    if (l > 0) { const d = dueAt(st.log(p.id), { solvedAt: st.solvedAt(p.id), examT: st.examT }); if (d === null || d > st.now) continue;
      out.push({ p, level: l, due: true, score: 2 + p.w + (l === 1 ? 0.4 : 0) + Math.min(0.5, (st.now - d) / DAY / 20) }); continue; }
    const held = reserved.has(p.id); let f = KIND_F[p.kind] ?? 0.5; if (p.kind === 'variant' && (lv.get(p.of) || 0) >= 1) f = 0.9; // the variant of a problem you know already: does the method come by itself?
    out.push({ p, level: 0, due: false, held, score: (held ? -5 : 0) + f * p.w ** 1.5 * (0.35 + 0.65 * (1 - fluency(p.key))) }); }
  return out.sort((a, b) => b.score - a.score || a.p.min - b.p.min || (a.p.id < b.p.id ? -1 : 1));
}
// up to n problems for a day: at most half of them repeats (rounded up), never two of one type while there is a choice
export function pickProblems(ranked, n) {
  const out = [], keys = new Set(), maxOld = Math.ceil(n / 2); let old = 0;
  for (const strict of [true, false]) for (const r of ranked) { if (out.length >= n) return out; if (out.includes(r) || (r.held && ranked.some((x) => !x.held && !out.includes(x) && !x.due))) continue;
    if (strict && (keys.has(r.p.key) || (r.due && old >= maxOld))) continue; out.push(r); keys.add(r.p.key); if (r.due) old++; }
  return out;
}

// ---- a day of the sprint. courses: [{cid, daysLeft, problems, papers, types (forecast), hist, topics (topics.js), mcIds: [], log, solvedAt, examT}]
// Shares of the time: old-exam problems first, then sheet questions, then the theory that supports them (80/20).
export const SHARES = { qm: { exam: 0.6, sheet: 0.28, read: 0.12 }, astrophysics: { exam: 0.5, mc: 0.25, sheet: 0.13, read: 0.12 } };
export function courseShare(list) { // minutes per course: the nearest exam gets most of the day
  const s = [...list].sort((a, b) => a.daysLeft - b.daysLeft); if (!s.length) return {};
  if (s.length === 1) return { [s[0].cid]: 1 };
  const first = s[0].daysLeft <= 3 ? 1 : s[0].daysLeft <= 10 ? 0.9 : 0.75;
  return Object.fromEntries(s.map((c, i) => [c.cid, i === 0 ? first : (1 - first) / (s.length - 1)]));
}
export function buildSprintRun({ courses, minutes = 150, encOf, isPassed, isLocked = () => false, skip = () => false, estMin, now = Date.now(), noMock = false }) {
  const stops = [], seen = new Set(); let used = 0;
  const active = courses.filter((c) => c.daysLeft >= 1 && c.daysLeft <= SPRINT_DAYS), share = courseShare(active);
  const add = (id, kind, why, course, extra = {}) => { if (seen.has(id)) return 0; seen.add(id); const min = extra.min ?? estMin(encOf(id)); stops.push({ id, kind, why, course, ...extra, min }); used += min; return min; };
  for (const c of [...active].sort((a, b) => a.daysLeft - b.daysLeft)) {
    const T = minutes * (share[c.cid] || 0); if (T < 8) continue;
    const ok = (id) => id && !seen.has(id) && !skip(id) && !isLocked(id) && encOf(id) && !isOutOfScope(id);
    const plan = mockPlan(c.cid, c.papers, c.hist), mk = noMock ? null : mockDue(plan, c.daysLeft);
    if (mk) { const p = c.papers.find((x) => x.id === mk.paper); stops.push({ id: `@paper-${c.cid}-${mk.paper}`, kind: 'paper', action: 'paper', arg: mk.paper, course: c.cid, min: p.minutes, why: `The whole paper ${p.label} under exam conditions: ${p.minutes} minutes, ${p.points} points, one clock` }); used += p.minutes; break; }
    const ranked = rankProblems(c.problems, { log: c.log, solvedAt: c.solvedAt, examT: c.examT, now }, { reserved: reservedIds(plan, c.papers), skip: (id) => !ok(id) });
    const exam = pickProblems(ranked, 8), minOf = (r) => { const lost = lostParts(c.log(r.p.id)); if (!lost.length || !r.p.enc.sol) return r.p.min; const all = r.p.enc.sol.parts, pt = all.filter((x) => lost.includes(x.id)).reduce((a, x) => a + x.pts, 0), P = all.reduce((a, x) => a + x.pts, 0); return Math.max(8, Math.round(r.p.min * pt / P)); };
    // sheet questions of the strongest exam topics first, the ones you missed before the new ones
    const hot = (t) => Math.max(0.5 * weightOf(t), ...(c.types || []).filter((x) => x.topics.includes(t.id)).map((x) => x.weight)), tops = [...c.topics].filter((t) => !t.crown).sort((a, b) => hot(b) - hot(a) || a.n - b.n);
    const redo = new Set(c.dueSheets || []), sheets = [...new Set([...(c.dueSheets || []), ...roundRobin(tops.map((t) => lowLast(t.sheet).filter((id) => !isPassed(id))))])].filter(ok);
    const mc = (c.mcIds || []).filter((id) => ok(id) && !isPassed(id));
    const reads = () => { const today = stops.filter((s) => s.kind === 'exam' && s.course === c.cid).map((s) => c.problems.find((p) => p.id === s.id)).filter(Boolean); // theory that today's problems use, then the strongest topics
      return [...new Set([...today.flatMap((p) => p.enc.sol?.read || []), ...today.flatMap((p) => [...(p.topic?.reading || []), ...(p.topic?.theory || [])]), ...tops.flatMap((t) => t.reading)])].filter((id) => ok(id) && !isPassed(id)); };
    const sh = SHARES[c.cid] || SHARES.qm, got = { exam: 0, sheet: 0, read: 0, mc: 0 }, order = []; let cu = 0;
    const nextOf = { exam: () => exam.find((r) => ok(r.p.id)), sheet: () => sheets.find(ok), mc: () => mc.find(ok), read: () => reads().find(ok) };
    for (let guard = 0; guard < 14; guard++) {
      const kinds = Object.keys(sh).map((k) => ({ k, lack: sh[k] * T - got[k] })).sort((a, b) => b.lack - a.lack); let done = false;
      for (const { k, lack } of kinds) { const x = nextOf[k](); if (!x) continue; const id = k === 'exam' ? x.p.id : x, min = k === 'exam' ? minOf(x) : estMin(encOf(id));
        if (cu > 0 && (cu + min * 0.6 > T || (lack < min * 0.35 && k !== 'exam'))) continue;
        let why, extra = { min }; const lab = (p) => p.type?.title || p.topic?.label || '';
        if (k === 'exam') { const lost = lostParts(c.log(id)); if (lost.length && x.p.enc.sol) extra.redo = 'repair'; if (x.due) extra.again = true;
          why = lost.length ? `Repair: only the part${lost.length === 1 ? '' : 's'} you lost last time (${lost.map((l) => `(${l})`).join(', ')})` : x.due ? 'Again, on the clock: does it come by itself now?' : x.p.kind === 'variant' ? `Same technique, new problem: ${lab(x.p)}` : x.p.kind === 'expected' ? `Expected this year: ${lab(x.p)}` : `Old exam, on the clock: ${lab(x.p)}`; }
        else if (k === 'sheet') why = redo.has(id) ? 'You missed this one before: try again' : 'Exercise sheet question: the exam is built from these';
        else if (k === 'mc') why = 'Multiple choice: 45 of the points in the real paper';
        else why = 'Theory for today\u2019s problems';
        add(id, k, why, c.cid, extra); got[k] += min; cu += min; order.push(k); done = true; break; }
      if (!done || cu >= T) break;
    }
  }
  return { stops: interleave(stops), minutes: used };
}
const roundRobin = (lists) => { const out = [], n = Math.max(0, ...lists.map((l) => l.length)); for (let i = 0; i < n; i++) for (const l of lists) if (l[i]) out.push(l[i]); return out; };
// exam, sheet, exam, read, ...: the kinds alternate inside a course, the course with the nearer exam first
function interleave(stops) {
  const out = [], by = new Map(); for (const s of stops) { if (!by.has(s.course)) by.set(s.course, []); by.get(s.course).push(s); }
  for (const list of by.values()) { const q = { paper: [], exam: [], sheet: [], read: [], mc: [] }; for (const s of list) (q[s.kind] ||= []).push(s);
    const seq = ['paper', 'exam', 'sheet', 'read', 'mc']; while (seq.some((k) => q[k].length)) for (const k of seq) if (q[k].length) out.push(q[k].shift()); }
  return out;
}
// "say the plan": up to n problems you have met before whose last contact is oldest (but at least a day ago)
export function planRecall(problems, st, n = 3) {
  return problems.filter((p) => p.enc.sol && levelOf(st.log(p.id), !!st.solvedAt(p.id)) >= 1)
    .map((p) => ({ p, last: Math.max(st.solvedAt(p.id) || 0, ...st.log(p.id).map((a) => a.t)) })).filter((x) => st.now - x.last > 0.6 * DAY).sort((a, b) => a.last - b.last).slice(0, n).map((x) => x.p);
}
// numbers for the desk: per level, and the share of the original problems you can do
export function tally(problems, st) { const by = [0, 0, 0, 0, 0]; let orig = 0, origOk = 0; for (const p of problems) { const l = levelOf(st.log(p.id), !!st.solvedAt(p.id)); by[l]++; if (p.kind === 'original') { orig++; if (l >= 2) origOk++; } } return { by, n: problems.length, orig, origOk }; }
