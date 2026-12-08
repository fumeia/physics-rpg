// Daily run (pure logic, no DOM): what today's run should contain, chosen by topic (topics.js): the topics with the lowest
// mastery and the highest exam frequency first, plus the reviews that are due. Tested by test/campaign-check.mjs.
import { topicStatus, weightOf, courseMastery, lowLast, isLowRelevance, RELEVANCE_WEIGHT } from './topics.js';
// Your own pace: a factor per kind of card (measured active time / planned time, main.js keeps it in flags.pace), so the runs plan
// with the minutes you really need. estMin(e) is the planned length of one card everywhere (runs, finish plan, run lengths).
let PACE = {};
export const setPace = (p) => { PACE = p && typeof p === 'object' ? p : {}; };
export const paceKind = (e) => (!e ? 'other' : e.reading ? 'read' : e.sheet || e.book ? 'sheet' : e.type === 'boss' ? 'exam' : e.type || 'other');
export const baseMin = (e) => (e?.reading ? Math.min(40, e.minutes || 20) : EST_MIN[e?.type] || 10);
// guided readings come in parts of about 4-5 script pages (a long reading in one go drains the motivation): a run asks for one part
export const readPagesOf = (e) => { const m = String(e?.pages || '').match(/^\s*(\d+)\s*[\u2013\-]\s*(\d+)\s*$/); return m && +m[2] >= +m[1] ? [+m[1], +m[2]] : null; };
export const readPartCount = (e) => { if (!e?.reading) return 1; const pg = readPagesOf(e); if (!pg) return 1; const np = pg[1] - pg[0] + 1; return np <= 5 ? 1 : Math.min(4, Math.ceil(np / 5)); };
let PARTS = {}; // { encId: parts done }
export const setReadParts = (p) => { PARTS = p && typeof p === 'object' ? p : {}; };
export const readPartsDone = (e) => Math.min(readPartCount(e) - 1, PARTS[e?.id] || 0);
const fullMin = (e) => Math.max(3, Math.round(baseMin(e) * Math.min(4, Math.max(0.6, PACE[paceKind(e)]?.f || 1))));
// planned minutes of what is left of a card (a reading: its parts not done yet); partMin: one part, what a run asks for
export const estMin = (e) => { const k = readPartCount(e); return k > 1 ? Math.max(3, Math.round(fullMin(e) * (k - readPartsDone(e)) / k)) : fullMin(e); };
export const partMin = (e) => { const k = readPartCount(e); return k > 1 ? Math.max(3, Math.round(fullMin(e) / k)) : fullMin(e); };
// Core work: the script (guided readings) and the exercise sheets (astro: the Choudhuri book exercises). Runs count only these;
// everything else (theory cards, room exercises, old-exam problems, reviews) is offered as optional bonus stops.
// core = the script, the exercise sheets / book exercises and the old-exam problems (bosses); the rest of the game is a bonus
export const isCoreEnc = (e) => !!(e && (e.reading || e.sheet || e.book || e.type === 'boss'));
export const EST_MIN = { lesson: 10, quiz: 8, derive: 15, calc: 15, lab: 12, 'predict-observe': 10, boss: 30, sandbox: 5 };

// Today's run: an ordered list of stops {id, kind, why, course, min}. Deterministic for a given state (reopening shows the same run).
//   topics    {course: [topic]} from buildTopics (topics.js), in script order
//   read      the next script reading of the topic being worked on (before its theory and exercises)
//   theory    its next lesson / quiz (full mode; in core mode an optional bonus stop)
//   sheet     its next exercise: a sheet question first (the thing you owe), else a book exercise or (full mode) a calculation
//   exam      an old-exam problem of a topic whose reading and theory you have done (core mode: counted, like a sheet)
//   warmup    due respawns (spaced repetition); defend: something you passed that is fading from memory (memory.js)
//   reread    the optional second pass through the script
// Which topic: priority = (1 - mastery) x exam weight (topics.js weightOf) + due reviews, times the urgency of the course's exam
// (examDays: the course whose exam comes first is favoured). focus: today's chosen courses in order; they go first and take the
// new material, the other courses only keep their deadlines (dueSoon: one question of a sheet due within 3 days).
export function buildRun({ topics, isPassed, due = [], minutes = 45, encOf, isLocked = () => false, dueSoon = null, defend = [], examDays = null, reread = [], day = Math.floor(Date.now() / 86400000), focus = [], core = true }) {
  const fo = (focus || []).filter((c) => topics[c]), inFocus = (cid) => !fo.length || fo.includes(cid);
  const stops = [], seen = new Set(); let used = 0;
  const est = (id) => partMin(encOf(id)); // a reading in parts: one part per run
  const add = (id, kind, why, course) => { if (!id || seen.has(id) || !encOf(id)) return false; seen.add(id); stops.push({ id, kind, why, course, min: est(id) }); used += est(id); return true; };
  const open = (id) => !isPassed(id) && !isLocked(id) && !seen.has(id);
  const dueSet = new Set(due), st = { isPassed, isDue: (id) => dueSet.has(id) };
  const firstDays = examDays ? Math.min(...Object.values(examDays)) : 0, urgency = (cid) => (examDays && Number.isFinite(examDays[cid]) ? (firstDays + 7) / (examDays[cid] + 7) : 1);
  // per course: its topics by priority (skipping finished ones), and the course's own priority (what is left, weighted, x urgency)
  const order = Object.keys(topics).map((cid) => {
    const ranked = topics[cid].map((t) => ({ t, s: topicStatus(t, st) })).filter((x) => !x.s.empty && (x.s.done < x.s.n || x.s.due))
      .map((x) => ({ ...x, prio: ((1 - x.s.mastery) * weightOf(x.t) + 0.12 * Math.min(3, x.s.due)) * (!x.s.due && x.t.counted.every((id) => st.isPassed(id) || isLowRelevance(id)) ? RELEVANCE_WEIGHT.low : 1) })).sort((a, b) => b.prio - a.prio || a.t.n - b.t.n);
    return { cid, ranked, prio: (1.05 - courseMastery(topics[cid], st).weighted) * urgency(cid) };
  }).sort((a, b) => b.prio - a.prio).sort((a, b) => (fo.includes(a.cid) ? fo.indexOf(a.cid) : 99) - (fo.includes(b.cid) ? fo.indexOf(b.cid) : 99));
  const label = (t, cid) => `${t.label} (in ${t.count} of ${t.of} old exams${examDays && Number.isFinite(examDays[cid]) ? `, exam in ${examDays[cid]} days` : ''})`;
  // ---- the shares: minutes of work left per kind
  const left = (ids) => ids.filter((id) => !isPassed(id) && !isLocked(id)).reduce((a, id) => a + estMin(encOf(id)), 0);
  let catchMin = 0, examMin = 0, extraMin = 0;
  for (const list of Object.values(topics)) for (const t of list) { examMin += left(t.exam); catchMin += left([...t.reading, ...t.theory, ...t.sheet]); extraMin += left(t.practice); }
  const reviewMin = due.length * 6 + Math.min(defend.length, 3) * 6, all = Math.max(1, catchMin + examMin + extraMin + reviewMin);
  // core mode: old-exam problems of topics whose reading and theory are done get up to 40% of the run (same weight as the sheets)
  const ready = (t) => { const th = [...t.reading, ...t.theory]; return th.length ? th.every((id) => isPassed(id) || isLocked(id)) : topicStatus(t, st).mastery >= 0.5; };
  const reachEx = [];
  if (core) for (const { cid, ranked } of order) { if (!inFocus(cid)) continue; for (const { t } of ranked) if (ready(t)) for (const id of t.exam) if (open(id)) reachEx.push({ id, cid, t }); }
  const share = core ? { catch: reachEx.length ? minutes * 0.6 : minutes, exam: reachEx.length ? minutes * 0.4 : 0, extra: 0, review: 0 } : { catch: minutes * catchMin / all, exam: minutes * examMin / all, extra: minutes * extraMin / all, review: minutes * reviewMin / all };
  const quota = (mins, typical) => Math.floor(day * mins / typical) - Math.floor((day - 1) * mins / typical);
  // ---- new material: second pass, sheets due soon, then per course (by priority) the next reading and exercise of its top topic
  let cu = 0; const cAdd = (id, kind, why, course) => { const ok = add(id, kind, why, course); if (ok) cu += est(id); return ok; };
  const fits = (id) => cu === 0 || cu + est(id) / 2 <= share.catch;
  for (const r of reread.filter((x) => inFocus(x.course)).slice(0, 2)) if (fits(r.id)) cAdd(r.id, 'reread', `Second pass through the script, ${r.label}`, r.course);
  let planMin = 0; // a self-made plan (astro) keeps its pace, but with at most a third of the new-material time (at least one card)
  for (const ds of dueSoon ? [].concat(dueSoon) : []) for (const id of ds.ids.filter((x) => !isPassed(x)).slice(0, inFocus(ds.course) ? (ds.take || 1) : 1)) { if (ds.take && planMin > 0 && planMin + est(id) > share.catch / 3 && !(fo.length && fo[0] === ds.course)) break; if (ds.take) planMin += est(id); cAdd(id, 'sheet', ds.take ? 'Your Choudhuri plan: due in the next days' : 'Due soon: the sheet you have to hand in', ds.course); }
  const cursor = Object.fromEntries(order.map((o) => [o.cid, 0])); // the topic each course is working on in this run
  const pk = (id) => !core || encOf(id)?.sheet || encOf(id)?.book; // core mode: only sheet / book exercises are counted practice
  for (let round = 0; round < 12; round++) {
    let any = false;
    for (const { cid, ranked } of order) {
      if (!inFocus(cid)) continue;
      let r = ranked[cursor[cid]];
      // a topic with nothing left to add in this run hands over to the next one of the course
      while (r && ![...r.t.reading, ...r.t.theory, ...r.t.sheet, ...r.t.practice].some((id) => open(id) && (r.t.reading.includes(id) || r.t.theory.includes(id) || pk(id)))) r = ranked[++cursor[cid]];
      if (!r) continue; const t = r.t, why = label(t, cid);
      const rd = t.reading.find(open);
      if (rd) { if (!fits(rd)) continue; const k = readPartCount(encOf(rd)); any = cAdd(rd, 'read', `${why}: ${k > 1 ? `part ${readPartsDone(encOf(rd)) + 1} of ${k} of this reading (about 5 pages)` : 'read this part of the script first'}`, cid) || any; }
      const th = t.theory.find(open), pr = lowLast([...t.sheet, ...t.practice]).find((id) => open(id) && pk(id)); // low-relevance cards last
      if (th && !core && fits(th)) any = cAdd(th, 'theory', `${why}: read this first`, cid) || any;
      if (pr && fits(pr)) any = cAdd(pr, 'sheet', `${why}: ${th || rd ? 'then the exercise that uses it' : 'next open exercise'}`, cid) || any;
      if (!rd && !(th && !core) && !pr) cursor[cid]++;
    }
    if (!any || cu >= share.catch) break;
  }
  // ---- mixed in: old-exam problems and the other cards of the topics you are working on
  const pool = (bucket) => { const out = []; for (const { cid, ranked } of order) { if (!inFocus(cid)) continue; for (const { t } of ranked) for (const id of t[bucket]) if (open(id)) out.push({ id, cid, t }); } return out; };
  if (core) { let em = 0; for (const x of reachEx) { if (seen.has(x.id)) continue; const m = est(x.id); if (em > 0 && em + m / 2 > share.exam) break; if (m > minutes && em === 0) continue;
    if (add(x.id, 'exam', `Old-exam problem on ${x.t.label}: you have read its theory, so it counts like a sheet`, x.cid)) em += m; } }
  else { const exams = pool('exam'); for (const x of exams.slice(0, est(exams[0]?.id) <= minutes ? quota(share.exam, EST_MIN.boss) : 0)) add(x.id, 'exam', `Old-exam problem on ${x.t.label}: exam practice from the start`, x.cid); }
  if (!core) { const extras = pool('practice'), nx = quota(share.extra, 12); let k = 0;
    for (const x of extras) { if (k >= nx) break; if (stops.some((s) => s.kind === 'extra' && s.course === x.cid) && extras.some((y) => y.cid !== x.cid && !seen.has(y.id))) continue; if (add(x.id, 'extra', `More on ${x.t.label}: a card no sheet links to, so you do not miss it`, x.cid)) k++; } }
  // ---- reviews at the end: due respawns (spaced 3, 7, 16, 35 days), then something fading; at least the oldest due respawn
  let rv = 0;
  if (!core) for (const id of due) { if (rv > 0 && rv + 3 > share.review) break; if (add(id, 'warmup', 'Review: a respawn that is due (spaced repetition)')) rv += est(id); }
  if (!core) for (const id of defend) { if (rv + 3 > share.review) break; if (add(id, 'defend', 'You passed this a while ago and it is fading: defend it')) rv += est(id); }
  // core mode: a few optional bonus stops after the counted ones (not counted, not needed for a finished run): the theory card of
  // the top topic, one old-exam problem, one due review
  if (core) {
    const opt = (id, kind, why, course) => { const n0 = stops.length; if (add(id, kind, why, course) && stops.length > n0) { const x = stops[stops.length - 1]; x.optional = true; used -= x.min; } };
    const o0 = order.find((o) => inFocus(o.cid) && o.ranked.length); if (o0) { const t = o0.ranked[Math.min(cursor[o0.cid], o0.ranked.length - 1)].t, th = t.theory.find(open); if (th) opt(th, 'theory', `Optional: the theory card of ${t.label}`, o0.cid); }
    if (!stops.some((x) => x.kind === 'exam')) { const ex = pool('exam')[0]; if (ex) opt(ex.id, 'exam', `Optional: an old-exam problem on ${ex.t.label} (it may need theory you have not read yet)`, ex.cid); }
    if (due[0]) opt(due[0], 'warmup', 'Optional: a review that is due');
  }
  return { stops, minutes: used, share: Object.fromEntries(Object.entries(share).map(([kk, v]) => [kk, Math.round(v)])) };
}
