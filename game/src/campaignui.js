// Campaign and daily run: the screen that answers "what do I do now?". Progress by topic (topics.js: every course's topics in
// script order, with exam frequency and mastery), a daily run laid out as a path of stops, and the run summary.
// Logic lives in campaign.js and topics.js; this file only renders and stores (flags: run, runLog, runsPrev, reread, handIn).
import { buildRun } from './campaign.js';
import { isShelved } from './shelf.js';
import { buildTopics, topicStatus, courseMastery, rankTopics, suggestNext, lowLast, isOutOfScope, SCOPE_NOTE } from './topics.js';
import { ic } from './icons.js';
import { todayStr, daysToExam, examDateOf, examDateKnown } from './missions.js';
import { fightsToday, enemyOf, spriteSvg, gradeBook } from './battle.js';
import { EST_MIN, estMin, setPace, isCoreEnc, setReadParts } from './campaign.js';
import { meanRetention, fading, forecast } from './memory.js';

const ACT_ICON = { hunt: ic('search'), explain: ic('speech'), blitz: ic('zap') };
const ICON = { deriv: ic('therefore'), forge: ic('hammer'), hunt: ic('search'), explain: ic('speech'), blitz: ic('zap'), warmup: ic('review'), theory: ic('list'), sheet: ic('pencil'), boss: ic('swords'), defend: ic('shield'), read: ic('book'), reread: ic('again'), pre: ic('bricks'), exam: ic('scale'), extra: ic('sparkle'), paper: ic('timer'), plan: ic('speech'), mc: ic('list'), summary: ic('pen'), mix: ic('shuffle'), mock: ic('timer'), quest: ic('swords') };
const KIND = { deriv: 'Derivation', forge: 'Forge', hunt: 'Mistake hunt', explain: 'Explain it', blitz: 'Blitz', warmup: 'Review', theory: 'Theory', sheet: 'Exercise', boss: 'Finisher', defend: 'Defend', read: 'Script reading', reread: 'Second pass', pre: 'Groundwork', exam: 'Old exam', extra: 'More', paper: 'Whole paper', plan: 'Plan from memory', mc: 'Multiple choice', summary: 'My summary', mix: 'Mixed practice', mock: 'Mock exam', quest: 'Quest stop' };
// Run lengths follow the finish plan: the minutes a day still needed to be done by the target date (perDay). Short is half of it,
// Normal all of it, Long one and a half times it, Auto what is left of it today. Older profiles stored minutes: mapped below.
const LENGTHS = [['auto', 'Auto'], ['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']];
const LEN_OF_MINUTES = (v) => (typeof v === 'number' ? (v <= 25 ? 'short' : v <= 60 ? 'normal' : 'long') : v);
const GHOST = '<svg viewBox="0 0 20 22" width="16" height="18" aria-hidden="true"><path d="M2 21V9a8 8 0 0 1 16 0v12l-3-2.5-2.5 2.5-2.5-2.5L7.5 21 5 18.5Z" fill="currentColor"/><circle cx="7.5" cy="9" r="1.6" fill="#0b0d12"/><circle cx="12.5" cy="9" r="1.6" fill="#0b0d12"/></svg>';
const esc = (s) => String(s).replace(/</g, '&lt;');

export function createCampaign(ctx) {
  // ctx: { cfg, store, catalog, sheetsByCourse, encIndex, isLockedId, openQueue(ids, label, startId), toast, courseName(id),
  //        sheetDue(sheet) -> Date|null, M(html) -> html, onChange() }
  const { cfg, store } = ctx;
  let topicsCache = null, openTopic = null; // openTopic: 'course/topic' whose cards are unfolded
  // the campaign window is split into tabs instead of one long page; the tab is remembered per browser
  // Phase 3: no tabs any more. The campaign is a ledger opened from the hub's Today and Stats cards; its sections are suits (as in the
  // tarot mockup): the run, progress by topic, trophies and stats (the Log suit was folded into Stats: today and the last 7 days
  // sit at its top). The tower and the extras moved to the hub (towers, courtyard, codex).
  const TABS = [['today', 'Run', 'sun'], ['progress', 'Progress', 'list'], ['trophies', 'Trophies', 'starFull'], ['stats', 'Stats', 'scale']];
  const tabKey = (t) => (t === 'log' ? 'stats' : t); // an old stored or linked 'log' opens Stats
  let tab = (() => { try { const t = tabKey(localStorage.getItem('cp-tab')); return TABS.some(([k]) => k === t) ? t : 'today'; } catch { return 'today'; } })();
  const setTab = (t) => { t = tabKey(t); tab = TABS.some(([k]) => k === t) ? t : 'today'; try { localStorage.setItem('cp-tab', tab); } catch { /* private mode */ } };
  // the topics of every course (topics.js): built once from the exam radar and the loaded cards
  const T = () => (topicsCache ||= buildTopics(ctx.radar(), ctx.catalog, ctx.sheetsByCourse));
  const TC = () => T().courses;
  const topicOf = (id) => T().byKey.get(T().topicOf.get(id)) || null;
  const passed = (id) => store.isPassed(id);
  // progress (mastery, what the run gives you next) counts a question you tried and missed as dealt with: it is in the
  // spaced-repetition schedule (back after 3, 7, 16, 35 days, at the end of a run) instead of blocking the next questions
  const cleared = (id) => store.isPassed(id) || store.hasReview(id);
  const mem = () => store.val('mem', {}) || {};
  // per-topic state: done = passed, seen = passed or tried at least once, due = a review is due now
  const tState = () => { const tried = new Set(((store.snapshot.flags || {}).activity || []).map((x) => x.id)), due = new Set(store.dueReviews());
    return { isPassed: passed, isSeen: (id) => tried.has(id) || store.hasReview(id), isDue: (id) => due.has(id) }; };
  const topicMemory = (t) => meanRetention(t.counted.filter(passed), mem(), store.snapshot.solved);
  // rematch ladder: fights you won with help (grade B or C) come back after a week to be won clean
  const rematchIds = () => Object.entries(gradeBook()).filter(([id, v]) => ['B', 'C'].includes(v.g) && Date.now() - v.t > 7 * 86400000 && ctx.encIndex.has(id) && passed(id)).sort((a, b) => a[1].t - b[1].t).map(([id]) => id);
  function fadingIds() { const ids = [...rematchIds()]; if (ids.length) return ids.concat(fadingOnly()).filter((x, i, a) => a.indexOf(x) === i); return fadingOnly(); }
  function fadingOnly() { const ids = []; for (const cid of courses()) for (const t of TC()[cid]) ids.push(...t.counted); return fading(ids.filter((id) => passed(id) && !ctx.isLockedId(id)), mem(), store.snapshot.solved).map((x) => x.id); }
  function grades() {
    return courses().map((cid) => { const c = ctx.catalog.find((x) => x.id === cid), bossIds = c.rooms.flatMap((r) => r.encounters.filter((e) => e.type === 'boss').map((e) => e.id));
      const f = forecast({ groups: TC()[cid].map((t) => ({ ids: t.counted, weight: 0.4 + t.freq })), isPassed: passed, mem: mem(), solved: store.snapshot.solved, bossIds }); return { cid, ...f }; });
  }
  const courses = () => Object.keys(TC());
  // mastery per course, weighted by exam frequency (topics.js courseMastery), and over all three courses (mean of the courses)
  const clearedState = () => ({ ...tState(), isPassed: cleared });
  const courseM = (cid) => courseMastery(TC()[cid], tState());
  const masteryAll = () => { const cs = courses(); return cs.length ? +(100 * cs.reduce((a, c) => a + courseM(c).weighted, 0) / cs.length).toFixed(1) : 0; };
  const isSetup = () => true; // nothing to set up any more: progress is by topic, not by lecture week
  const runMode = () => LEN_OF_MINUTES(store.val('runMinutes', 'auto')) || 'auto';
  const runCap = () => { const v = +store.val('runCap', 90); return Number.isFinite(v) && v >= 20 ? v : 90; }; // a daily run never asks for more than this (Normal); missed days do not pile up into the next run
  const SPRINT_MIN = { short: 90, auto: 150, normal: 150, long: 240 };
  const minutesOf = (mode) => { if (ctx.sprint?.()?.on()) return SPRINT_MIN[mode] || 150; const fp = finishPlan(), d = Math.max(15, Math.min(runCap(), fp.perDay)); return Math.max(15, mode === 'auto' ? fp.todayLeft || 20 : Math.round(d * ({ short: 0.5, normal: 1, long: 1.5 }[mode] || 1))); };
  const runMinutes = () => minutesOf(runMode());
  // ---- finish plan: everything (every topic's cards, sheets and the astro Choudhuri plan) done by a target date (default 15 Jan 2027).
  // Remaining work = the estimated minutes of every card not yet passed or in the review schedule, plus a few minutes per open review. Divided by the days left it gives the
  // daily target; today's measured study time counts against it. Auto run length = what is left of today's target (20-90 min).
  const FINISH_DEFAULT = '2027-01-15';
  // mock exams in the final phase: the last 14 days before the target, one full mock per course (exam-hist, written by exam.js)
  const MOCK_MIN = 120, PHASE_DAYS = 14;
  // per course: the mock window opens a week before the course's deadline (exam date minus buffer), or 14 days before the target
  const phaseStart = (cid) => (examDateKnown(cid) ? Date.parse(deadlineOf(cid) + 'T00:00:00') - 7 * 86400000 : Date.parse(finishBy() + 'T00:00:00') - PHASE_DAYS * 86400000);
  const mocksOwed = () => courses().filter((cid) => !(store.val('exam-hist', []) || []).some((x) => x.course === cid && x.mode === 'full' && x.t >= phaseStart(cid)));
  const mockDue = () => { const owed = mocksOwed().filter((cid) => Date.now() >= phaseStart(cid)); if (!owed.length) return null; const last = (cid) => Math.max(0, ...(store.val('exam-hist', []) || []).filter((x) => x.course === cid).map((x) => x.t)); return owed.sort((a, b) => last(a) - last(b))[0]; };
  // topics of a course you have mastered (70% of their cards passed): the formula summary grows with them
  const masteredTopics = (cid) => TC()[cid].filter((t) => { const s = topicStatus(t, tState()); return !s.empty && s.mastery >= 0.7; }).length;
  const finishBy = () => store.val('finishBy', FINISH_DEFAULT) || FINISH_DEFAULT;
  const daysLeft = () => Math.max(1, Math.ceil((Date.parse(finishBy() + 'T23:59:00') - Date.now()) / 86400000));
  setPace(store.val('pace', {})); setReadParts(store.val('readParts', {})); // your measured pace per kind of card (main.js updates it after every finished card)
  const estOf = (id) => estMin(ctx.encIndex.get(id)?.enc);
  function remaining() {
    const by = {}; let total = 0, examMin = 0, extraMin = 0;
    for (const cid of courses()) {
      let min = 0, items = 0, coreMin = 0, coreItems = 0;
      for (const t of TC()[cid]) {
        const open = (ids) => ids.filter((id) => !cleared(id) && !ctx.isLockedId(id)), ids = open([...t.reading, ...t.theory, ...t.sheet]), exam = open(t.exam), extra = open(t.practice);
        items += ids.length + exam.length + extra.length;
        const cids = [...ids, ...exam, ...extra].filter((id) => isCoreEnc(ctx.encIndex.get(id)?.enc)); coreMin += cids.reduce((a, id) => a + estOf(id), 0); coreItems += cids.length;
        examMin += exam.reduce((a, id) => a + estOf(id), 0); extraMin += extra.reduce((a, id) => a + estOf(id), 0);
        min += [...ids, ...exam, ...extra].reduce((a, id) => a + estOf(id), 0);
      }
      by[cid] = { min, items, coreMin, coreItems }; total += min;
    }
    const reviews = Object.keys(store.snapshot.reviews || {}).filter((id) => ctx.encIndex.has(id)).length;
    total += reviews * 6;
    const mockMin = mocksOwed().length * MOCK_MIN; total += mockMin;
    return { total, by, reviews, examMin, extraMin, mockMin };
  }
  const studiedToday = () => Math.round((store.activeSecondsOn(todayStr()) || 0) / 60); // clock time: shown for information only
  // today's progress counts cards, not the clock: every card finished today counts its planned minutes (a reading that took an hour
  // still counts as one reading), so one slow card does not make the rest of the day look done
  const plannedDoneToday = () => { const seen = new Set(); let m = 0; for (const x of store.activityOn(todayStr())) { if (!x.id || seen.has(x.id) || !ctx.encIndex.has(x.id)) continue; seen.add(x.id); m += estOf(x.id); } return m; };
  // per course: done by its exam date minus a buffer (store 'examBuffer', default 14 days) when the exam date is set (Settings ->
  // Profile), otherwise by the global target. The daily need is the sum of each course's work over the days to its own deadline,
  // so a course whose exam is far away gets a calmer pace instead of being finished first.
  const buffer = () => { const v = +store.val('examBuffer', 14); return Number.isFinite(v) && v >= 0 ? v : 14; };
  const deadlineOf = (cid) => (examDateKnown(cid) ? new Date(Date.parse(examDateOf(cid) + 'T12:00:00') - buffer() * 86400000).toISOString().slice(0, 10) : finishBy());
  const daysTo = (iso) => Math.max(1, Math.ceil((Date.parse(iso + 'T23:59:00') - Date.now()) / 86400000));
  function finishPlan() {
    const rem = remaining(), done = plannedDoneToday(), clock = studiedToday();
    // the daily need counts only the core (script readings + sheet / book exercises); everything else is optional on top
    const per = courses().map((cid) => ({ cid, deadline: deadlineOf(cid), days: daysTo(deadlineOf(cid)), min: rem.by[cid].coreMin, all: rem.by[cid].min }));
    const perDay = Math.ceil(per.reduce((a, x) => a + x.min / x.days, 0)), coreTotal = per.reduce((a, x) => a + x.min, 0);
    const cap = runCap(), atCap = Math.ceil(coreTotal / Math.max(15, cap)); // at a capped daily run: when the core is done
    return { rem, days: Math.max(...per.map((x) => x.days)), perDay, done, clock, todayLeft: Math.max(0, Math.min(cap, perDay) - done), per, coreTotal, cap, atCap, coreDate: new Date(Date.now() + atCap * 86400000) };
  }
  function overdueQuestions() {
    const out = [], now = Date.now();
    for (const [cid, s] of Object.entries(ctx.sheetsByCourse)) for (const sh of s.sheets) { const d = ctx.sheetDue(sh); if (!d || d > now) continue; for (const q of sh.questions) if (!cleared(q.enc.id)) out.push({ cid, sh: sh.n, q: q.q, id: q.enc.id, due: d }); }
    return out.sort((a, b) => a.due - b.due);
  }
  const hm = (m) => (m >= 90 ? `${Math.round(m / 6) / 10} h` : `${m} min`);
  // ---- extras around the runs: simulations and the sandbox of the topics you are working on (free play, no pass or fail), mock
  // exams and mixed practice; everything else of the game is in the runs themselves
  // Extras: every practice mode as a portal, in four wings (fight, learn, repair, explore), plus the simulations as a small gallery.
  // A badge shows what is waiting there (formulas due, open mistakes, respawns). Each portal opens its mode directly.
  const PORTALS = [
    ['fight', 'Arena', 'Practise under pressure', [
      ['exam', 'timer', 'Mock exam', 'A full old exam, timed and graded'], ['mix', 'shuffle', 'Mixed practice', 'Shuffled questions from all your rooms'],
      ['drills', 'zap', 'Drills', 'Spot the error, limiting cases, quick recall'], ['units', 'scale', 'Units duel', 'Dimensions against the clock'],
      ['quick', 'play', 'Quick session', 'Ten minutes of whatever is due'], ['missions', 'target', 'Daily missions', 'Three small goals for today']]],
    ['learn', 'Library', 'Learn it and keep it', [
      ['script', 'book', 'Script', 'Read the lecture notes section by section'], ['sheets', 'pencil', 'Exercise sheets', 'Every sheet, question by question'],
      ['derivs', 'therefore', 'Derivations', 'Walk through, then write from memory'], ['forge', 'hammer', 'Formula forge', 'QM formulas by heart, spaced'],
      ['feynman', 'speech', 'Feynman', 'Explain it in plain words'], ['summary', 'pen', 'My summary', 'Your own formula pages per course'],
      ['codex', 'search', 'Formula codex', 'Look anything up (key B)']]],
    ['repair', 'Infirmary', 'Fix the weak spots', [
      ['mistakes', 'x', 'Mistakes', 'What went wrong, and why'], ['weak', 'shield', 'Weak spots', 'Rooms where you fail most'],
      ['pile', 'review', 'Respawns', 'Failed questions coming back'], ['calib', 'target', 'Calibration', 'How sure were you, and were you right?'],
      ['radar', 'compass', 'Exam radar', 'What the old exams ask most']]],
    ['explore', 'Observatory', 'Look around', [
      ['nexus', 'sparkle', 'Nexus', 'The 3D map of all three courses'], ['connections', 'steps', 'Connections', 'How topics link across courses'],
      ['map', 'list', 'Room map', 'Every room of every region']]],
  ];
  function portalBadge(k) {
    try {
      if (k === 'forge') { const n = ctx.forgeDue?.() || 0; return n ? `${n} due` : ''; }
      if (k === 'mistakes') { const n = (ctx.mistakes?.() || []).filter((x) => x.open).length; return n ? `${n} open` : ''; }
      if (k === 'pile') { const n = store.dueReviews?.().length || 0; return n ? `${n} due` : ''; }
      if (k === 'missions') { const m = ctx.missions?.() || []; return m.length ? `${m.filter((x) => x.done).length}/${m.length}` : ''; }
    } catch { /* a badge is optional */ }
    return '';
  }
  // the simulation gallery (Codex > Simulations): free play, the ones of the topics you are working on first
  function simsHtml() {
    const short = (c) => cfg.courses[c]?.short || c, now = [], rest = [];
    for (const cid of courses()) {
      const c = ctx.catalog.find((x) => x.id === cid); if (!c) continue;
      const top = rankTopics({ [cid]: TC()[cid] }, clearedState()).slice(0, 2), cur = new Set(top.flatMap((x) => x.t.ids.map((id) => ctx.encIndex.get(id)?.roomId)));
      for (const r of c.rooms) for (const e of r.encounters) if (e.sim || e.type === 'sandbox') (cur.has(r.slug) ? now : rest).push({ cid, e, room: r.title });
    }
    const sim = (x) => `<button class="pt-sim ${x.cid}" data-wopen="${x.e.id}"><span class="pt-simk">${short(x.cid)}</span><b>${esc(String(x.e.title || x.e.id).replace(/<[^>]+>/g, '').replace(/^PhET:\s*/, ''))}</b><span class="src">${esc(x.room)}</span></button>`;
    return `<div class="pt-wings cp-extras"><section class="pt-wing sims"><h3><span>Simulation gallery</span><small>free play, no pass or fail: try what the formulas say</small></h3>
        ${now.length ? `<p class="src">For the topics you are working on:</p><div class="pt-sims">${now.map(sim).join('')}</div>` : ''}
        ${rest.length ? `<details><summary class="src">All other simulations and the sandbox (${rest.length})</summary><div class="pt-sims">${rest.map(sim).join('')}</div></details>` : ''}</section></div>`;
  }
  // what used to be the finish plan: only the settings and the overdue sheet questions; no minutes-a-day or hours-left arithmetic
  function planHtml() {
    const od = overdueQuestions(), short = (c) => cfg.courses[c]?.short || c;
    return `<div class="cp-plan"><h3>${ic('target')} Run settings</h3>
      <p class="src">Courses without an exam date are planned towards <input type="date" id="cp-finish-date" value="${finishBy()}">; courses with one are planned to be done <input type="number" id="cp-buffer" min="0" max="60" value="${buffer()}" style="width:3.5em"> days before it. A daily run never gets longer than <input type="number" id="cp-cap" min="20" max="240" step="10" value="${runCap()}" style="width:4em"> min. ${runMode() === 'auto' ? 'Run length is on Auto.' : `Run length: ${runMode()}. <button class="link" id="cp-auto">Auto instead</button>`}</p>
      ${od.length ? `<p class="src">Overdue sheet questions (${od.length}), oldest first:</p><div class="row wrap">${od.slice(0, 8).map((x) => `<button class="chip btn" data-wopen="${x.id}">${short(x.cid)} sheet ${x.sh} Q${x.q}</button>`).join('')}</div>` : ''}</div>`;
  }
  // done share per course and per kind of card (script reading, theory, sheet / book exercises, other exercises, old exams)
  const TYPES = [['reading', 'Script'], ['theory', 'Theory'], ['sheet', 'Sheets'], ['practice', 'Exercises'], ['exam', 'Old exams']];
  function typeProgress(cid) {
    const by = {};
    for (const [b] of TYPES) by[b] = { n: 0, d: 0 };
    for (const t of TC()[cid]) for (const [b] of TYPES) for (const id of t[b]) { by[b].n++; if (cleared(id)) by[b].d++; }
    const n = Object.values(by).reduce((a, x) => a + x.n, 0), d = Object.values(by).reduce((a, x) => a + x.d, 0);
    return { by, n, d, pct: n ? Math.round(100 * d / n) : 0 };
  }
  function progressTableHtml() {
    const cell = (x) => !x.n ? '<td class="na">\u2013</td>' : `<td title="${x.d} of ${x.n}"><span class="cp-pc">${Math.round(100 * x.d / x.n)}%</span><span class="cp-pbar"><i style="width:${Math.round(100 * x.d / x.n)}%"></i></span><span class="src">${x.d}/${x.n}</span></td>`;
    return `<table class="cp-ptab"><thead><tr><th></th>${TYPES.map(([, l]) => `<th>${l}</th>`).join('')}<th>All</th></tr></thead><tbody>${courses().map((cid) => { const p = typeProgress(cid);
      return `<tr><th>${cfg.courses[cid]?.short || ctx.courseName(cid)}</th>${TYPES.map(([t]) => cell(p.by[t])).join('')}${cell(p)}</tr>`; }).join('')}</tbody></table>`;
  }
  const title = (id) => { const e = ctx.encIndex.get(id)?.enc; return e ? String(e.title || id).replace(/<[^>]+>/g, '') : id; };

  // ---- the run of today (kept for the day so that reopening shows the same path and its progress)
  // Hand-ins first, per course: on means the sheet that is due within three days jumps the queue of the run (default on).
  // Second pass through the script (flag reread: {course: {from, since, done: [ids]}}): one guided-reading card per run from
  // topic number ‘from’ on, in script order. A card counts once it is passed after the pass started.
  const rereadState = () => store.val('reread', {}) || {};
  const readingIds = (cid, from = 1) => (TC()[cid] || []).filter((t) => t.n >= from).flatMap((t) => t.reading);
  function syncReread() {
    const rs = rereadState(); let changed = false;
    for (const [cid, st] of Object.entries(rs)) { if (!st?.since) continue; const ids = new Set(readingIds(cid, st.from)), done = new Set(st.done || []);
      for (const x of store.activityOn(todayStr())) if (x.ok && x.t >= st.since && ids.has(x.id) && !done.has(x.id)) { done.add(x.id); changed = true; }
      st.done = [...done]; }
    if (changed) store.setVal('reread', rs);
    return rs;
  }
  function rereadNext(cid) { const st = rereadState()[cid]; if (!st?.since) return null; const done = new Set(st.done || []); return readingIds(cid, st.from).find((id) => !done.has(id)) || null; }
  function rereadStops() {
    syncReread();
    return courses().filter((c) => rereadNext(c)).sort((a, b) => daysToExam(new Date(), a) - daysToExam(new Date(), b)).map((c) => { const id = rereadNext(c); return { id, course: c, label: `${ctx.courseName(c)}: ${topicOf(id)?.label || ''}` }; });
  }
  const handIn = (cid) => { const v = (store.val('handIn', {}) || {})[cid]; return v === undefined ? true : !!v; };
  function dueSoon() { // per course, the sheet with the nearest due date within 3 days that still has open questions (nearest first)
    const best = {}; const now = Date.now();
    for (const [cid, s] of Object.entries(ctx.sheetsByCourse)) for (const sh of (handIn(cid) ? s.sheets : [])) { const d = ctx.sheetDue(sh); if (!d || d < now - 43200000 || d - now > 3 * 86400000) continue; const ids = sh.questions.map((q) => q.enc.id).filter((id) => !cleared(id)); if (ids.length && (!best[cid] || d < best[cid].d)) best[cid] = { d, course: cid, ids }; }
    // a self-made plan (astro) keeps its pace: every open question of its overdue sheets and of the sheets due within 3 days, spread
    // over the days until those are due (at least one a day, at most four per run)
    for (const [cid, s] of Object.entries(ctx.sheetsByCourse)) {
      if (!s.plan || !handIn(cid)) continue;
      const open = s.sheets.filter((sh) => { const d = ctx.sheetDue(sh); return d && d - now <= 3 * 86400000; }).flatMap((sh) => sh.questions.map((q) => q.enc.id)).filter((id) => !cleared(id));
      if (!open.length) continue;
      const last = Math.max(...s.sheets.filter((sh) => { const d = ctx.sheetDue(sh); return d && d - now <= 3 * 86400000; }).map((sh) => +ctx.sheetDue(sh)));
      const days = Math.max(1, Math.ceil((last - now) / 86400000));
      best[cid] = { d: best[cid]?.d ?? last, course: cid, ids: open, take: Math.min(4, Math.max(1, Math.ceil(open.length / days))) };
    }
    const list = Object.values(best).sort((a, b) => a.d - b.d);
    return list.length ? list : null;
  }
  // the runs of the next days as they would be built from today's state (no progress assumed): which kinds of stops come when
  function previewRuns(n = 14, minutes = runMinutes()) {
    const rv = store.snapshot.reviews || {}, due = store.dueReviews().filter((id) => ctx.encIndex.has(id) && !isOutOfScope(id)), today = Math.floor(Date.now() / 86400000), out = [];
    for (let d = 0; d < n; d++) out.push(buildRun({ topics: TC(), isPassed: cleared, due, minutes, encOf: (id) => ctx.encIndex.get(id)?.enc, isLocked: (id) => ctx.isLockedId(id) || snoozedNow(id), dueSoon: dueSoon(), defend: fadingIds(), reread: rereadStops(), examDays: Object.fromEntries(courses().map((c) => [c, daysToExam(new Date(), c)])), day: today + d, focus: focusToday() }).stops.filter((x) => x.kind === 'exam').map((x) => x.id));
    return out;
  }
  // Today's focus: the courses chosen for today, in order (tap order). Only for the day it was set; tomorrow is automatic again.
  const focusToday = () => { const f = store.val('runFocus', null); return f && f.date === todayStr() ? f.order || [] : []; };
  function setFocus(order) { store.setVal('runFocus', { date: todayStr(), order }); replan(runMinutes()); }
  function freshRun(minutes = runMinutes()) {
    const rv = store.snapshot.reviews || {}, due = store.dueReviews().filter((id) => ctx.encIndex.has(id) && !isOutOfScope(id)).sort((a, b) => (rv[a].due || 0) - (rv[b].due || 0));
    const sp = ctx.sprint?.()?.run(minutes, { skip: snoozedNow }); if (sp) return { v: 2, sprint: true, date: todayStr(), minutes, stops: sp.stops, est: sp.minutes, startedAt: 0, xp0: store.xp, m0: masteryAll(), n: 1 };
    const r = buildRun({ topics: TC(), isPassed: cleared, due, minutes, encOf: (id) => ctx.encIndex.get(id)?.enc, isLocked: (id) => ctx.isLockedId(id) || snoozedNow(id), dueSoon: dueSoon(), defend: fadingIds(), reread: rereadStops(), examDays: Object.fromEntries(courses().map((c) => [c, daysToExam(new Date(), c)])), focus: focusToday() });
    // parked cards ("I need more groundwork first"): until their groundwork is passed, the groundwork stands in their place
    { const pk = parked(); let changed = false;
      for (const [pid, p] of Object.entries(pk)) { if (passed(pid) || (p.pre || []).every((x) => passed(x))) { delete pk[pid]; changed = true; } }
      if (changed) store.setVal('parked', pk);
      for (let i = r.stops.length - 1; i >= 0; i--) { const p = pk[r.stops[i].id]; if (!p) continue;
        const todo = p.pre.filter((x) => !passed(x) && !r.stops.some((y) => y.id === x) && ctx.encIndex.has(x));
        r.stops.splice(i, 1, ...todo.map((x) => preStop(x, p.title))); } }
    // forks: up to two stops offer a riskier alternative from the same room (a calculation fight or an exam problem) for bonus XP
    let forks = 0;
    for (const s of r.stops) {
      if (forks >= 2 || s.kind === 'warmup' || s.why.startsWith('Due')) continue; // never swap away a respawn or the sheet that is due
      const ref = ctx.encIndex.get(s.id); if (!ref) continue;
      const room = ctx.catalog.find((c) => c.id === ref.course)?.rooms.find((x) => x.slug === ref.roomId); if (!room) continue;
      const want = s.kind === 'boss' ? ['boss'] : ['calc', 'boss'];
      const alt = room.encounters.find((e) => want.includes(e.type) && !e.sim && !e.book && !e.sheet && !passed(e.id) && !ctx.isLockedId(e.id) && !r.stops.some((x) => x.id === e.id || x.alt?.id === e.id));
      if (alt) { s.alt = { id: alt.id, min: EST_MIN[alt.type] || 15, kind: alt.type === 'boss' ? 'boss' : 'sheet', bonus: Math.round((alt.xp || 30) * 0.5) }; forks++; }
    }
    // guided practice (the study hub inside the run): a blitz to warm up when nothing is due, a mistake hunt, an explain-it round
    // Phase 5: these practice acts are quest stops (towerui runStop), played in place and counted like the cards (interleaving)
    const MODE_OF = { blitz: null, hunt: 'mistakes', deriv: 'derivs', forge: 'forge', explain: 'feynman', mix: 'mix' };
    const act = (id, kind, action, why, at, arg) => r.stops.splice(at, 0, { id, kind, action, min: kind === 'deriv' ? 10 : 5, why, ...(arg ? { arg } : {}), ...(ctx.runMode && (MODE_OF[kind] || (kind === 'blitz' && action)) ? { mode: MODE_OF[kind] || action } : {}) });
    if (!r.stops.some((s) => s.kind === 'warmup' || s.kind === 'defend') && r.stops.length) act('@blitz', 'blitz', new Date().getDate() % 2 ? 'units' : 'drills', new Date().getDate() % 2 ? 'Warm up with the units duel: which expression can be right by its units?' : 'Nothing is due: one minute of quick recall to warm up', 0);
    const openM = ctx.mistakes().filter((m) => m.open).length; if (openM && minutes >= 40) act('@hunt', 'hunt', 'mistakes', `${openM} open mistake${openM === 1 ? '' : 's'} in your log: look at one and say what went wrong`, Math.min(1, r.stops.length));
    const nd = minutes >= 40 && ctx.nextDeriv(); if (nd) { act('@deriv', 'deriv', 'derivs', `QM derivation, ${nd.label}: \u201c${String(nd.title).replace(/<[^>]+>|\$|\\[a-zA-Z]+/g, '')}\u201d`, Math.min(2, r.stops.length), { id: nd.id, mode: nd.mode }); }
    const fd = ctx.forgeDue(); if (fd) act('@forge', 'forge', 'forge', `QM by heart: ${fd} formula${fd === 1 ? '' : 's'} due in the Forge (write from memory, two minutes)`, Math.min(1, r.stops.length));
    const ti = r.stops.findIndex((s) => s.kind === 'read' || s.kind === 'theory'); if (ti >= 0 && minutes >= 40) act('@explain', 'explain', 'feynman', 'Explain what you just read in your own words, without looking', ti + 1);
    // the formula summary grows with the course: after a newly mastered topic (solid state, astro), a short stop to pin its formulas
    for (const cid of ['solid-state', 'astrophysics']) { if (!TC()[cid]) continue; const n = masteredTopics(cid), seen0 = (store.val('summaryTopics', {}) || {})[cid] || 0;
      if (n > seen0) { act(`@summary-${cid}`, 'summary', 'summary', `${cfg.courses[cid]?.short || cid}: ${n} topic${n === 1 ? '' : 's'} mastered; pin their formulas on your summary pages (what you may bring to the exam)`, r.stops.length, { course: cid, topics: n }); break; } }
    // interleaving: every fourth day on runs from 40 min, the mixed practice (questions from your rooms, shuffled)
    if (minutes >= 40 && Math.floor(Date.now() / 86400000) % 4 === 0) act('@mix', 'mix', 'mix', 'Mixed practice: questions from rooms you worked in, shuffled (interleaving makes it stick)', r.stops.length);
    // final phase (the last 14 days before the target): one timed mock exam per course, the course whose last mock is oldest first
    const mk = mockDue(); if (mk) r.stops.push({ id: `@mock-${mk}`, kind: 'mock', action: 'exam', arg: mk, ...(ctx.runMode ? { mode: 'exam', cid: mk } : {}), min: MOCK_MIN, why: `Final phase: a timed mock exam in ${ctx.courseName(mk)} (exam hall, ${MOCK_MIN} min, graded like the real one)` });
    // interleaving (Phase 5): after every second card a quest stop on the topic of that card: a drill dummy, a units trap, rune
    // stones, the anvil or the shrine, rotating so a run mixes modes, not just cards (quests.js; a topic without items is skipped)
    if (ctx.modesFor) { let cardsSeen = 0, added = 0; const used = new Set(r.stops.map((x) => x.mode).filter(Boolean)), day = Math.floor(Date.now() / 86400000);
      const ROT = ['drills', 'units', 'runes', 'forge', 'feynman'].map((m, i, a) => a[(i + day) % a.length]);
      for (let i = 0; i < r.stops.length && added < 3; i++) { const x = r.stops[i]; if (x.action || !ctx.encIndex.has(x.id)) continue; if (++cardsSeen % 2) continue;
        const t = topicOf(x.id); if (!t) continue; const have = ctx.modesFor(t.key) || [], m = ROT.find((k) => have.includes(k) && !used.has(k)) || ROT.find((k) => have.includes(k)); if (!m) continue;
        used.add(m); added++; r.stops.splice(i + 1, 0, { id: `@q-${m}-${i}`, kind: 'quest', action: 'quest', mode: m, topic: t.key, cid: t.course, min: 4, why: `${ctx.modeName?.(m) || m} on ${String(t.label).replace(/<[^>]+>/g, '').split(/[,;(]/)[0].trim()}: ${ctx.modeVerb?.(m) || ''}` }); i++; } }
    // no trimming: the run is composed from the shares of the work left (campaign.js buildRun), whole cards only
    const total = () => r.stops.reduce((a, s) => a + s.min, 0);
    r.minutes = total();
    return { v: 2, date: todayStr(), minutes, stops: r.stops, est: r.minutes, startedAt: 0, xp0: store.xp, m0: masteryAll(), n: (() => { const pr = store.val('run', null); return pr?.date === todayStr() ? (pr.n || 1) + (pr.summarized ? 1 : 0) : 1; })() };
  }
  // ---- groundwork: a card that needs earlier material first is parked; its groundwork takes its place in the run
  // "Not today": a stop you do not have the energy (or time) for is swapped for a lighter card; the card is moved to tomorrow:
  // left out of any further run today, and tomorrow's run starts with it (never failed, never removed, no XP lost)
  const SNOOZE_DAYS = 1, today0 = () => Math.floor(Date.now() / 86400000);
  const snoozed = () => ({ ...(store.val('snoozed', {}) || {}) });
  const snoozedNow = (id) => { const d = snoozed()[id]; return Number.isFinite(d) && today0() - d < SNOOZE_DAYS; };
  function notToday(i) {
    const r = run(), s = r.stops[i]; if (!s) return null;
    if (s.action === 'paper') { store.setVal('mock-skip', todayStr()); replan(); return null; } // a whole paper: normal stops today, offered again tomorrow
    const sz = snoozed(); sz[s.id] = today0(); carryAdd(s); for (const [k, d] of Object.entries(sz)) if (today0() - d >= SNOOZE_DAYS) delete sz[k]; store.setVal('snoozed', sz);
    const inRun = new Set(r.stops.map((x) => x.id)), ok = (id) => id && !inRun.has(id) && !cleared(id) && !ctx.isLockedId(id) && !snoozedNow(id) && ctx.encIndex.has(id);
    const t = topicOf(s.id), light = (tt) => tt ? [...tt.theory, ...lowLast(tt.practice.filter((id) => !ctx.encIndex.get(id)?.enc?.sheet)), ...tt.reading] : [];
    // lighter first: a theory card or a short practice card of the same topic, then the same from the nearest topics of the course
    let alt = light(t).find(ok);
    if (!alt && t) for (const tt of (TC()[t.course] || []).filter((x) => x.key !== t.key).sort((a, b) => Math.abs(a.n - t.n) - Math.abs(b.n - t.n))) { alt = light(tt).find(ok); if (alt) break; }
    if (alt) { const at = topicOf(alt); r.stops[i] = { id: alt, kind: ctx.encIndex.get(alt).enc.type === 'lesson' ? 'theory' : 'extra', course: at?.course || s.course, min: s.min, why: `Not today for the other one: a lighter card${at ? ` on ${at.label}` : ''} instead (the other one moves to tomorrow)` }; }
    else r.stops.splice(i, 1);
    r.est = r.stops.reduce((a, y) => a + (y.min || 0), 0); store.setVal('run', r);
    return alt;
  }
  // carry-over: cards moved with "Not today", and cards of an earlier day's run that you opened or failed but did not pass, open
  // the next run (first stops), so an exam problem you did not finish is there again tomorrow
  const carried = () => ({ ...(store.val('carry', {}) || {}) });
  function carryAdd(s, why = 'moved', day = today0()) { if (!s || s.action || s.mode) return; const c = carried(); c[s.id] = { kind: s.kind, course: s.course, min: s.min, why, day }; store.setVal('carry', c); }
  function touch(id) { const r = store.val('run', null); if (!r || !r.stops?.some((x) => x.id === id)) return; r.touched = { ...(r.touched || {}), [id]: Date.now() }; store.setVal('run', r); }
  function withCarry(fresh, old) {
    // an earlier day's run: its stops you opened or failed but did not pass count as unfinished
    if (old && old.date !== todayStr() && old.stops) for (const x of old.stops) { if (x.action || x.mode || cleared(x.id)) continue;
      const failed = store.activityOn(old.date).some((a) => a.id === x.id && !a.ok); if (failed && ctx.encIndex.get(x.id)?.enc.sol) continue; /* exam problems come back by their own schedule (sprint.js) */ if (old.touched?.[x.id] || failed) carryAdd(x, failed ? 'failed' : 'started', today0() - 1); }
    const c = carried(), keep = {}, lead = [];
    for (const [id, v] of Object.entries(c)) {
      if (cleared(id)) continue; // passed in the meantime: done with it
      if (!ctx.encIndex.has(id)) { keep[id] = v; continue; } // its course is switched off: kept for when it comes back
      if (v.day >= today0()) { keep[id] = v; continue; } // moved today: it opens tomorrow's run, not a second run today
      if (fresh.stops.some((x) => x.id === id)) fresh.stops = fresh.stops.filter((x) => x.id !== id);
      lead.push({ id, kind: v.kind || 'sheet', course: v.course, min: v.min || 20, why: v.why === 'moved' ? 'You moved it here yesterday ("Not today"): it opens today\u2019s run' : v.why === 'failed' ? 'Carried over: you tried it yesterday and it did not work out yet' : 'Carried over: you started it yesterday and did not finish it' });
    }
    store.setVal('carry', keep);
    if (lead.length) { fresh.stops = [...lead, ...fresh.stops]; fresh.est = fresh.stops.reduce((a, y) => a + (y.min || 0), 0); }
    return fresh;
  }
  const parked = () => ({ ...(store.val('parked', {}) || {}) });
  const preStop = (id, title) => { const e = ctx.encIndex.get(id)?.enc; return { id, kind: 'pre', min: estMin(e), why: `Groundwork for \u201c${title}\u201d: the earlier part it builds on` }; };
  function groundwork(id, pre, title, why) {
    const pk = parked(); pk[id] = { at: Date.now(), pre, title, why }; store.setVal('parked', pk);
    if (why === 'unclear') store.setVal('unclear', [...(store.val('unclear', []) || []).filter((x) => x.id !== id), { id, title, at: Date.now() }].slice(-60));
    const r = run(), st = r.stops.map((x) => stopState(r, x)), i = r.stops.findIndex((x) => x.id === id && !x.action);
    const fresh = pre.filter((x) => !r.stops.some((y, k) => y.id === x && st[k] !== 'open'));
    const stops = r.stops.filter((y, k) => !(fresh.includes(y.id) && st[k] === 'open')); // groundwork that was already planned later moves up
    const at = i >= 0 ? stops.findIndex((x) => x.id === id) : stops.findIndex((x, k) => stopState(r, x) === 'open');
    const add = fresh.map((x) => preStop(x, title));
    if (at >= 0) stops.splice(at, i >= 0 ? 1 : 0, ...add); else stops.push(...add);
    if (!r.startedAt) { r.startedAt = Date.now(); r.xp0 = store.xp; r.m0 = masteryAll(); }
    store.setVal('run', { ...r, stops, est: stops.reduce((a, x) => a + x.min, 0) });
    return add.length;
  }
  function unpark(id) { const pk = parked(); delete pk[id]; store.setVal('parked', pk); }
  function parkedHtml() {
    const pk = Object.entries(parked()).filter(([id]) => ctx.encIndex.has(id)); if (!pk.length) return '';
    return `<div class="cp-parked"><h3>${ic('bricks')} Parked until the groundwork is done</h3>${pk.map(([id, p]) => { const done = p.pre.filter((x) => passed(x)).length;
      return `<div class="cp-pk"><span><b>${p.title}</b> \u00b7 groundwork ${done}/${p.pre.length}${p.why === 'unclear' ? ' \u00b7 marked as badly explained' : ''}</span><button class="chip btn" data-unpark="${id}">Try it again now</button></div>`; }).join('')}
      <p class="src">A parked card comes back into a run by itself once its groundwork is passed.${(store.val('unclear', []) || []).length ? ' Cards you marked as badly explained are kept in a list (flag <code>unclear</code>); tell Claude in a session, and they get rewritten.' : ''}</p></div>`;
  }
  function run() {
    let r = store.val('run', null); if (!r || r.date !== todayStr()) { const old = r; r = withCarry(freshRun(), old); r.n = 1; store.setVal('run', r); return r; }
    // stops of a course switched off since the run was planned (Profile: courses this semester): not planned before it started,
    // dropped from it after (their cards are not loaded)
    const gone = (x) => (x.course && isShelved(x.course)) || (!x.action && !x.mode && !ctx.encIndex.has(x.id));
    if (r.stops?.some(gone)) { r = r.startedAt ? { ...r, stops: r.stops.filter((x) => !gone(x)) } : { ...withCarry(freshRun(r.minutes > 0 ? runMinutes() : undefined), null), n: r.n || 1 }; r.est = r.stops.reduce((a, y) => a + (y.min || 0), 0); store.setVal('run', r); }
    if (!r.sprint && !r.startedAt && !r.summarized && ctx.sprint?.()?.on()) { r = { ...withCarry(freshRun(), null), n: r.n || 1 }; store.setVal('run', r); }
    // a run not started yet whose new material is already dealt with (e.g. missed and now scheduled for review): plan it again
    if (!r.sprint && !r.startedAt && !r.summarized && r.stops.some((s) => ['read', 'theory', 'sheet'].includes(s.kind) && cleared(s.id))) { r = { ...freshRun(r.minutes > 0 ? runMinutes() : undefined), n: r.n || 1 }; store.setVal('run', r); }
    // a run planned before core mode (version 2: script, sheets, old exams; reading parts) with nothing done yet: plan it again
    if (!r.summarized && (r.v || 1) < 2 && !r.stops.some((s) => stopState(r, s) === 'done')) { r = { ...freshRun(), n: r.n || 1 }; store.setVal('run', r); }
    return r;
  }
  function stopState(r, s) { // done / failed today since the run started, else open
    if (s.mode) return r.bonusDone?.[s.id] ? 'done' : 'open'; // a quest stop is done when it was played through (towerui runStop)
    if (s.action) return r.bonusDone?.[s.id] ? 'done' : r.acted?.[s.id] ? 'started' : 'open'; // opened is not done: you confirm it on the node
    if (!r.startedAt) return 'open';
    const hit = store.activityOn(todayStr()).filter((x) => x.id === s.id && x.t >= r.startedAt - 1000).pop();
    return hit ? (hit.ok ? 'done' : 'failed') : 'open';
  }
  // bonus stops: the short practice acts (blitz, Forge, derivation drill, explain-it, mistake hunt, summary, mixed practice). Bonus is
  // bonus: they are not counted in the run's minutes and stops, and a run is complete without them. A mock exam is a real stop.
  const isBonus = (s) => (!!s.action && s.kind !== 'mock' && s.kind !== 'paper') || !!s.optional; // quest stops (s.mode: drill dummy, anvil, altar, runes...) are optional bonus stops between the real ones, as before Phase 5 // optional: core mode's theory / exam / review extras
  const runInfo = () => { const r = run(), st = r.stops.map((s) => stopState(r, s)), core = r.stops.map((s, i) => [s, st[i]]).filter(([s]) => !isBonus(s));
    return { r, st, done: core.filter(([, x]) => x !== 'open').length, total: core.length, complete: (core.length > 0 && core.every(([, x]) => x !== 'open')) || !!r.ticked,
      coreMin: core.reduce((a, [s2]) => a + s2.min, 0), openMin: core.filter(([, x]) => x === 'open').reduce((a, [s2]) => a + s2.min, 0), bonusMin: r.stops.filter(isBonus).reduce((a, s2) => a + s2.min, 0), bonusN: r.stops.filter(isBonus).length }; };
  // the quest stop that follows a card in the run, if it is still open ("Next" in the card plays it: the run interleaves modes and cards)
  function questAfter(id) { const r = run(), i = r.stops.findIndex((x) => x.id === id); const nx = i >= 0 ? r.stops[i + 1] : null; return nx && nx.mode && stopState(r, nx) === 'open' ? nx : null; }
  function playAfter(id) { const nx = questAfter(id); if (!nx) return false; doAction(nx, true); return true; }
  function markStop(id) { const r2 = run(); r2.bonusDone = { ...(r2.bonusDone || {}), [id]: Date.now() }; store.setVal('run', r2); onProgress(); ctx.onChange(); }
  function startRun(skipId) {
    if (!isSetup()) { ctx.openCampaign(); return; }
    const { r, st, complete } = runInfo();
    if (!r.stops.length) { ctx.toast('Nothing open for today: every topic is done and no respawn is due. Try the exam hall.'); return; }
    if (complete) { ctx.openCampaign(); return; }
    if (!r.startedAt) { r.startedAt = Date.now(); r.xp0 = store.xp; r.m0 = masteryAll(); store.setVal('run', r); }
    // skipId: the stop on screen when "Next" was pressed without finishing it: go on to the next open stop after it
    // the next open real stop (bonus stops are optional: they are clicked, not walked through)
    const nextOpen = (from) => st.findIndex((x, k) => k >= from && x === 'open' && !isBonus(r.stops[k]));
    let i = nextOpen(0); if (i < 0) { ctx.openCampaign(); return; } if (skipId && r.stops[i]?.id === skipId) { const j = nextOpen(i + 1); if (j >= 0) i = j; }
    const nx = r.stops[i]; if (nx.action) { doAction(nx, true); return; }
    touch(nx.id); ctx.openQueue(r.stops.filter((s) => !s.action && !s.optional).map((s) => s.id), `Today\u2019s run`, nx.id);
  }
  // for the exam desk: the run as a plain list, one stop opened, the length
  const runList = () => { const { r, st } = runInfo(); return r.stops.map((s, i) => ({ i, id: s.id, kind: KIND[s.kind] || s.kind, title: s.action ? s.why : title(s.id), why: s.why, state: st[i] === 'started' ? 'open' : st[i], bonus: isBonus(s) })); };
  function openStop(i) { const r = run(), s = r.stops[i]; if (!s) return; if (s.action) { doAction(s); return; } if (!r.startedAt) { r.startedAt = Date.now(); r.xp0 = store.xp; r.m0 = masteryAll(); store.setVal('run', r); } touch(s.id); ctx.openQueue(r.stops.filter((x) => !x.action && !x.optional).map((x) => x.id), 'Today\u2019s run', s.id); }
  const setLen = (k) => { store.setVal('runMinutes', k); replan(runMinutes()); };
  function doAction(s, flow = false) { const r = run(); if (!r.startedAt) { r.startedAt = Date.now(); r.xp0 = store.xp; r.m0 = masteryAll(); } r.acted = { ...(r.acted || {}), [s.id]: Date.now() }; store.setVal('run', r);
    if (s.action === 'paper' || s.action === 'plan') { ctx.openDesk(s.action, s.action === 'paper' ? { cid: s.course, id: s.arg } : s.arg); return; }
    if (s.mode && ctx.runMode) { // a quest stop: played in place; done when played through, then the run goes on (when walked with R / Start)
      ctx.runMode({ mode: s.mode, n: s.n, topic: s.topic || null, cid: s.cid || (s.kind === 'mock' ? s.arg : null), label: 'Today\u2019s run' }, () => { markStop(s.id); if (flow) setTimeout(() => { if (!ctx.blocking?.()) startRun(); }, 900); });
      return; }
    if (s.kind === 'summary' && s.arg?.course) store.setVal('summaryTopics', { ...(store.val('summaryTopics', {}) || {}), [s.arg.course]: s.arg.topics });
    if (s.action === 'exam') ctx.openExam(s.arg); else ctx.openTab(s.action, s.kind === 'summary' ? s.arg?.course : s.arg); ctx.toast(`${KIND[s.kind]}: ${s.why}. Press R to go on with the run.`); onProgress(); ctx.onChange(); }
  // Settings changed (hand-ins, focus, length): plan again. A run that is under way keeps its finished stops and
  // its start, and only the open stops are replaced.
  function replan(minutes = runMinutes()) {
    const old = store.val('run', null), fresh = freshRun(minutes);
    if (!old || old.date !== todayStr() || !old.startedAt || old.summarized) { archive(old); store.setVal('run', fresh); return; }
    const kept = old.stops.filter((s) => stopState(old, s) !== 'open'), ids = new Set(kept.map((s) => s.id));
    store.setVal('run', { ...old, minutes, stops: [...kept, ...fresh.stops.filter((s) => !ids.has(s.id))], est: kept.reduce((a, s) => a + s.min, 0) + fresh.stops.filter((s) => !ids.has(s.id)).reduce((a, s) => a + s.min, 0) });
  }
  // Finished runs of today stay visible (flag runsPrev) when another run is planned, and the newest can be restored (undo)
  // as long as the new run has no finished stop. The notifier counts all of them (stat().today).
  const prevRuns = () => { const p = store.val('runsPrev', null); return p?.date === todayStr() ? p.runs || [] : []; };
  function archive(old) { if (old && old.date === todayStr() && old.summarized) store.setVal('runsPrev', { date: todayStr(), runs: [...prevRuns().filter((x) => x.n !== old.n), old] }); }
  function newRun(minutes) { const old = store.val('run', null), r = freshRun(minutes); archive(old); store.setVal('run', r); }
  function canUndo() { const pr = prevRuns(); if (!pr.length) return false; const { r, st } = runInfo(); return !r.summarized && st.every((x) => x === 'open'); }
  function undoNewRun() { if (!canUndo()) return false; const pr = prevRuns(), last = pr[pr.length - 1]; store.setVal('runsPrev', { date: todayStr(), runs: pr.slice(0, -1) }); store.setVal('run', last); return true; }
  // called after every finished exercise: when the last stop of the run is finished, log it and show the summary once
  // A started run that no longer fits the day: shorten what is left to a time budget (the open stops in order that fit; the others
  // are dropped and come back in tomorrow's run, they are not done), or stop here (budget 0). The run then counts as finished for
  // today (streak, chest) as soon as every kept stop is done; at least one finished stop is needed.
  function shortenRest(budget) {
    const r = run(), st = r.stops.map((x) => stopState(r, x)); if (!r.startedAt || !st.some((x, i) => x !== 'open' && !isBonus(r.stops[i]))) return false;
    let used = 0; const kept = [], dropped = [];
    r.stops.forEach((x, i) => { if (st[i] !== 'open' || isBonus(x)) { kept.push(x); return; } const m = estOf(x.id) || x.min; if (budget > 0 && used + m / 2 <= budget) { kept.push({ ...x, min: m }); used += m; } else dropped.push(x.id); });
    store.setVal('run', { ...r, stops: kept, dropped: [...(r.dropped || []), ...dropped], shortened: budget, est: kept.reduce((a, x) => a + x.min, 0) });
    onProgress(); return true;
  }
  // 2 hours or more of study today: today's run can be ticked as done whatever its stops say. Finished cards stay done (they never
  // repeat), open stops are not marked done: they come back in the next runs, and the finish plan recomputes from what is left.
  const TICK_MIN = 120;
  function tickRun() {
    if (studiedToday() < TICK_MIN) return false;
    const r = run(); if (!r.startedAt) { r.startedAt = Date.now(); r.xp0 = store.xp; r.m0 = masteryAll(); }
    const st = r.stops.map((x) => stopState(r, x)), dropped = r.stops.filter((x, i) => st[i] === 'open' && !isBonus(x)).map((x) => x.id);
    store.setVal('run', { ...r, stops: r.stops.filter((x, i) => !(st[i] === 'open' && !isBonus(x))), dropped: [...(r.dropped || []), ...dropped], ticked: Date.now() });
    onProgress(); return true;
  }
  function onProgress() {
    syncReread();
    const r = store.val('run', null); if (!r || r.date !== todayStr() || !r.startedAt || r.summarized) return false;
    const st = r.stops.map((s) => stopState(r, s)); if (!r.ticked && (!r.stops.some((s) => !isBonus(s)) || !st.every((x, i) => x !== 'open' || isBonus(r.stops[i])))) return false;
    let bonus = 0; r.stops.forEach((s, i) => { if (s.risk && st[i] === 'done') bonus += s.bonus || 0; }); if (bonus) store.addXp(bonus); r.bonus = bonus;
    // resonance: two stops of this run sit in rooms that a cross-course connection links
    const roomsDone = new Set(r.stops.filter((s, i) => !s.action && st[i] === 'done').map((s) => { const ref = ctx.encIndex.get(s.id); return ref ? `${ref.course}/${ref.roomId}` : ''; }));
    const res = ctx.links().find((l) => roomsDone.has(l.a) && roomsDone.has(l.b)); if (res) { r.resonance = { title: res.title, a: res.a, b: res.b }; store.addXp(15); }
    r.final = st; r.summarized = true; r.xp1 = store.xp; r.m1 = masteryAll(); r.finishedAt = Date.now(); store.setVal('run', r);
    // a fully finished run (every real stop done or tried, not ticked off early): the phone's study lock (study-lock app, via
    // serve.py /api/run-status) grants a 30-minute pass for each one
    if (!r.ticked) store.setVal('fullRuns', [...(store.val('fullRuns', []) || []).filter((x) => x.date !== r.date || x.n !== r.n), { date: r.date, n: r.n, at: r.finishedAt }].slice(-60));
    const log = (store.val('runLog', []) || []).filter((x) => !(x.date === r.date && x.n === r.n)); log.push({ date: r.date, n: r.n, stops: r.stops.length, ok: st.filter((x) => x === 'done').length, xp: r.xp1 - r.xp0, mgain: +((r.m1 ?? 0) - (r.m0 ?? 0)).toFixed(2), ...(bonus ? { risk: 1 } : {}), ...(res ? { reso: 1 } : {}) }); store.setVal('runLog', log.slice(-120));
    return true;
  }
  // Your measured pace: mastery points (weighted %, all courses) gained per day with a run, from the last runs (needs three).
  function pace() {
    const log = (store.val('runLog', []) || []).filter((x) => typeof x.mgain === 'number'); if (log.length < 3) return null;
    const byDay = {}; for (const x of log) byDay[x.date] = (byDay[x.date] || 0) + x.mgain;
    const days = Object.keys(byDay).sort().slice(-7); return { perDay: days.reduce((a, d) => a + byDay[d], 0) / days.length, runs: log.length };
  }
  const runsOn = (date) => (store.val('runLog', []) || []).filter((x) => x.date === date).length;
  // Honest streak: only a finished run counts. One missed day per calendar week is bridged by a freeze (nothing to buy or set).
  const weekKey = (d) => { const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return todayStr(m); };
  function runStreak() {
    if (ctx.dayStreak) return ctx.dayStreak(); // the one streak of the game (runs and missions), from main.js
    let n = 0; const d = new Date(), frozen = new Set(); if (!runsOn(todayStr(d))) d.setDate(d.getDate() - 1);
    for (let guard = 0; guard < 400; guard++) {
      if (runsOn(todayStr(d))) n++;
      else if (n > 0 && !frozen.has(weekKey(d))) { const prev = new Date(d); prev.setDate(prev.getDate() - 1); if (!runsOn(todayStr(prev))) break; frozen.add(weekKey(d)); }
      else break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  // The week (Monday to Sunday): a pip per day with a finished run, and a chest that grows with the number of run days.
  const CHEST = [[3, 'Bronze', 30], [5, 'Silver', 60], [7, 'Gold', 100]];
  function weekInfo() {
    const mon = new Date(weekKey(new Date()) + 'T12:00:00'), days = Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return todayStr(x); });
    const done = days.map((x) => runsOn(x) > 0), n = done.filter(Boolean).length, key = days[0], claimed = (store.val('chests', {}) || {})[key] || 0;
    const tier = CHEST.filter(([need]) => n >= need).length; // 0..3
    return { days, done, n, key, claimed, tier, next: CHEST[tier] || null, today: todayStr() };
  }
  function claimChest() { const w = weekInfo(); if (w.tier <= w.claimed) return 0; let xp = 0; for (let i = w.claimed; i < w.tier; i++) xp += CHEST[i][2]; store.addXp(xp); store.setVal('chests', { ...(store.val('chests', {}) || {}), [w.key]: w.tier }); return xp; }
  function weekHtmlRow() {
    const w = weekInfo(), names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const pips = w.days.map((d, i) => `<span class="cp-pip${w.done[i] ? ' on' : ''}${d === w.today ? ' today' : ''}" title="${d}">${names[i]}</span>`).join('');
    const can = w.tier > w.claimed;
    const ms = ctx.missions(), msDone = ms.filter((m) => m.done).length;
    const goals = ms.length ? `<div class="cp-goals"><span class="src">Bonus goals today (${msDone}/${ms.length}):</span>${ms.map((m) => `<button class="chip btn${m.done ? ' ok' : ''}" data-goal>${m.done ? ic('check') + ' ' : ''}${esc(m.title)}</button>`).join('')}</div>` : '';
    return `${goals}<div class="cp-weekrow"><div class="cp-pips">${pips}</div><span class="src">${w.n} run day${w.n === 1 ? '' : 's'} this week · streak ${runStreak()} (one missed day a week is forgiven)</span>
      <button class="cp-chest${can ? ' ready' : ''}" id="cp-chest" ${can ? '' : 'disabled'} title="Weekly chest: 3 run days bronze, 5 silver, 7 gold">${can ? `Open the ${CHEST[w.tier - 1][1].toLowerCase()} chest` : w.next ? `${CHEST[Math.min(2, w.tier)][1]} chest at ${w.next[0]} run days` : 'Gold chest opened'}</button></div>`;
  }
  // The weekly boss: the sheet that is due next in each course. Its theory is its armour; its open questions are its HP.
  function bosses() {
    const out = [], now = Date.now();
    for (const [cid, sdata] of Object.entries(ctx.sheetsByCourse)) {
      const sh = sdata.sheets.find((x) => { const d = ctx.sheetDue(x); return d && d >= now - 43200000; }); if (!sh) continue;
      const due = ctx.sheetDue(sh), days = Math.ceil((due - now) / 86400000); if (days > 9) continue;
      const theory = (TC()[cid] || []).filter((t) => t.sheets.some((g) => g.n === sh.n)).flatMap((t) => t.theory), qs = sh.questions.map((q) => q.enc.id);
      const paid = (store.val('bossPaid', {}) || {})[`${cid}/${sh.n}`];
      out.push({ cid, sh, due, days, theory, qs, armour: theory.filter((id) => !passed(id)).length, hp: qs.filter((id) => !passed(id)).length, paid, reward: 20 * qs.length });
    }
    return out.sort((a, b) => a.due - b.due);
  }
  function payBosses() { let xp = 0; const paid = { ...(store.val('bossPaid', {}) || {}) }; for (const b of bosses()) if (!b.hp && !b.paid && Date.now() <= +b.due) { paid[`${b.cid}/${b.sh.n}`] = true; xp += b.reward; } if (xp) { store.setVal('bossPaid', paid); store.addXp(xp); } return xp; }

  // ---- text for the HUD chips and the start screen
  function chipText() { const { done, total, complete } = runInfo(); return complete ? `${ic('check')} Run done · again?` : total ? `${ic('play')} Today’s run ${done}/${total}` : '✓ Nothing due'; }
  // progress of a course: mastery of its topics, weighted by how often each topic came up in old exams
  const coursePct = () => Object.fromEntries(courses().map((c) => [c, courseM(c).pct]));
  const overallPct = () => Math.round(masteryAll());
  // the bonus stops of today's run that are still open (offered next to "Next" inside a run), and opening one
  function bonusOpen() { if (!isSetup()) return []; const { r, st } = runInfo(); return r.stops.map((x, i) => [x, st[i]]).filter(([x, k]) => isBonus(x) && k !== 'done').map(([x]) => ({ id: x.id, label: KIND[x.kind] || x.kind, min: x.min, why: x.why })); }
  function doBonus(id) { const x = run().stops.find((y) => y.id === id && (y.action || y.optional)); if (!x) return; if (x.action) doAction(x); else ctx.openQueue([x.id], 'Bonus', x.id); }
  function behindText() { return `${overallPct()}% mastered`; }
  function startLine() {
    const { done, total, complete } = runInfo();
    return `${complete ? 'Today’s run is done.' : total ? `Today’s run: ${total - done} stop${total - done === 1 ? '' : 's'} left.` : 'Nothing due today.'} ${overallPct()}% mastered (weighted by the old exams).`;
  }
  // "What should I do next?": the topic with the lowest mastery and the highest exam frequency (plus due reviews), and its next card
  const next = (only = null) => suggestNext(TC(), clearedState(), { only, skip: (id) => ctx.isLockedId(id) });

  // ---- rendering
  function secondRunHtml() {
    const fp = finishPlan(), m = Math.max(20, Math.min(60, Math.round((fp.todayLeft || 30) / 5) * 5));
    return `<div class="cp-second"><p>Feel like more today? Another short run after a break is a head start (and a second run on one day earns the <i>Encore</i> trophy).</p><button class="go" id="cp-second" data-min="${m}">Plan another run</button></div>`;
  }
  function runHtml() {
    const ri = runInfo(), { r, st, done, total, complete } = ri, mins = runMinutes();
    const grades = Object.fromEntries(fightsToday().map((f) => [f.id, f.grade]));
    const foe = (id) => { const ref = ctx.encIndex.get(id); return ref ? spriteSvg(enemyOf(ref.enc, ref.course), 30) : ''; };
    const nodes = r.stops.map((s, i) => { const open = st[i] === 'open';
      const skip = open && s.kind !== 'warmup' && !s.action && !/^(Due|Review|Respawn)/i.test(s.why || '') ? `<button class="cp-skip" data-nt="${i}" title="Not in the mood for this one: move it to tomorrow (it opens tomorrow\u2019s run) and do a lighter card now. It is not failed.">Not today \u21b7</button>` : '';
      const fork = open && s.alt && ctx.encIndex.has(s.alt.id) ? `<button class="cp-alt" data-alt="${i}" title="Swap this stop for ${s.alt.back ? 'the safe one' : 'a harder one from the same room'}"><span class="cp-altk">${s.alt.back ? 'or go back to the safe stop' : `or take the risk · +${s.alt.bonus} XP`}</span><span class="cp-altt">${foe(s.alt.id)} ${esc(title(s.alt.id))}</span></button>` : '';
      return `<div class="cp-stop"><button class="cp-node ${s.kind} ${st[i]}${isBonus(s) ? ' bonus' : ''}${open && st.indexOf('open') === i ? ' next' : ''}${s.risk ? ' risk' : ''}" data-stop="${s.id}" title="${esc(s.why)}"><span class="cp-dot">${st[i] === 'done' ? (grades[s.id] || ic('check')) : st[i] === 'failed' ? ic('x') : open && !s.action ? foe(s.id) || ICON[s.kind] : ICON[s.kind]}</span><span class="cp-nk">${s.risk ? 'Risk · ' : ''}${isBonus(s) ? 'Bonus · ' : ''}${s.mode ? esc(ctx.modeName?.(s.mode) || KIND[s.kind]) : KIND[s.kind]}${s.course ? ` · ${cfg.courses[s.course]?.short || ''}` : ''}</span><span class="cp-nt">${s.action ? esc(s.why) : esc(title(s.id))}</span></button>${isBonus(s) && st[i] === 'started' ? `<button class="chip btn cp-bdone" data-bdone="${s.id}" title="Only when you really did it: opening it is not enough">${ic('check')} I did it</button>` : ''}${fork}${skip}</div>`; }).join('<span class="cp-link"></span>');
    const sum = complete && r.summarized ? `<p class="msg good">Run complete: ${st.filter((x) => x === 'done').length} of ${total} passed, ${r.xp1 - r.xp0 >= 0 ? '+' : '−'}${Math.abs(r.xp1 - r.xp0)} XP${r.bonus ? ` (risk bonus +${r.bonus})` : ''}${(r.m1 ?? 0) - (r.m0 ?? 0) > 0.05 ? `, mastery +${((r.m1 ?? 0) - (r.m0 ?? 0)).toFixed(1)} points` : ''}. ${st.includes('failed') ? 'The missed ones come back as respawns.' : ''}</p>${r.resonance ? `<p class="msg good">Resonance (+15 XP): <b>${esc(r.resonance.title)}</b> \u2014 two stops of this run are the same physics in two courses. <button class="link" data-reso="${r.resonance.a}">show the connection</button></p>` : ''}` : '';
    return `<div class="cp-run"><div class="cp-runhead"><div><h3>Today’s run${r.n > 1 ? ` #${r.n}` : ''}</h3><span class="src">${total ? `${done} of ${total} stops${ri.bonusN ? ` (+ ${ri.bonusN} optional bonus stop${ri.bonusN === 1 ? '' : 's'})` : ''} · run streak ${runStreak()} day${runStreak() === 1 ? '' : 's'}` : 'nothing open'}</span></div>${total && !complete ? `<button class="go cp-go cp-go-top" data-cpstart>${r.startedAt ? 'Continue' : 'Start the run'} ${ic('play')}</button>` : ''}
      <div class="row cp-focus"><span class="src">Today's focus:</span><button class="chip btn${focusToday().length ? '' : ' cur'}" data-focus="" title="Automatic: the course with the most to gain (low mastery of frequent exam topics) comes first">Auto</button>${courses().map((c) => { const i = focusToday().indexOf(c); return `<button class="chip btn${i >= 0 ? ' cur' : ''}" data-focus="${c}" title="Tap the courses in the order you want them today; tap again to remove">${i >= 0 ? `<b>${i + 1}</b> ` : ''}${ctx.courseName(c)}</button>`; }).join('')}${focusToday().length ? '<span class="src">other courses: only sheets due within 3 days</span>' : ''}</div>
      ${r.startedAt && !complete && total ? (() => { const left = r.stops.reduce((a, x, i) => a + (st[i] === 'open' && !isBonus(x) ? estOf(x.id) || x.min : 0), 0), any = st.some((x, i) => x !== 'open' && !isBonus(r.stops[i])); return `<div class="row cp-left">${any ? `<span class="src">Not enough time today? Take as long as a stop needs; whatever stays open comes back tomorrow.</span>${[15, 30, 45].filter((m) => m < left).map((m) => `<button class="chip btn" data-shorten="${m}" title="Keep only the next stops that fit in ${m} min; the others come back tomorrow">Shorten to ${m}\u2032</button>`).join('')}<button class="chip btn" data-shorten="0" title="Close today\u2019s run with what you did; the open stops come back tomorrow">Stop here for today</button>` : ''}</div>`; })() : `<div class="row">${LENGTHS.map(([m, l]) => `<button class="chip btn${m === runMode() ? ' cur' : ''}" data-len="${m}" title="${{ auto: 'Picked for you from what is left', short: 'A short run', normal: 'A normal run', long: 'A long run' }[m]}">${l}</button>`).join('')}</div>`}</div>
      ${!complete && studiedToday() >= TICK_MIN ? `<div class="row cp-tick"><button class="chip btn ok" data-tick>${ic('check')} Tick today\u2019s run: ${Math.floor(studiedToday() / 60)} h ${studiedToday() % 60} min studied today</button><span class="src">what you finished stays done; the open stops come back in the next runs</span></div>` : ''}
      ${weekHtmlRow()}
      ${earlierHtml()}
      ${parkedHtml()}
      ${total ? `<div class="cp-path">${nodes}</div>` : '<p>Every topic is done and no respawn is due. Use the exam hall for a timed mock exam.</p>'}${sum}${complete ? secondRunHtml() : ''}
      <div class="row">${total && !complete ? `<button class="go cp-go" id="cp-start">${r.startedAt ? 'Continue the run' : 'Start the run'} ${ic('play')}</button>` : ''}${complete ? '<button class="go cp-go" id="cp-again">Plan another run</button>' : ''}${canUndo() ? `<button class="chip btn" id="cp-undo" title="Throw this new run away and show the finished run #${prevRuns().slice(-1)[0].n} again">\u21b6 Undo: back to run #${prevRuns().slice(-1)[0].n}</button>` : ''}</div></div>`;
  }
  function earlierHtml() {
    const pr = prevRuns(); if (!pr.length) return '';
    return `<div class="cp-earlier"><h4>Earlier runs today</h4>${pr.map((x) => { const fs = x.final || x.stops.map((s) => stopState(x, s)), ok = fs.filter((v) => v === 'done').length;
      return `<div class="cp-erow"><b>Run #${x.n}</b> <span class="src">${ok} of ${x.stops.length} passed${typeof x.xp1 === 'number' ? `, ${x.xp1 - x.xp0 >= 0 ? '+' : '\u2212'}${Math.abs(x.xp1 - x.xp0)} XP` : ''}</span><span class="cp-echips">${x.stops.map((s, i) => `<span class="cp-echip ${fs[i]}" title="${esc(s.action ? KIND[s.kind] || s.kind : title(s.id))}">${fs[i] === 'done' ? ic('check') : fs[i] === 'failed' ? ic('x') : '\u00b7'} ${esc((s.action ? KIND[s.kind] || s.kind : title(s.id)).replace(/\$[^$]*\$/g, '\u2026').slice(0, 28))}</span>`).join('')}</span></div>`; }).join('')}</div>`;
  }
  // one course: its total (weighted by exam frequency) and one row per topic in script order, with a mastery bar
  function topicTrackHtml(cid) {
    const st = tState(), cm = courseMastery(TC()[cid], st);
    const rows = TC()[cid].map((t) => { const s = topicStatus(t, st), m = topicMemory(t), fade = s.done && m !== null && m < 0.6, hot = t.freq >= 0.6;
      const cls = (s.empty ? 'empty' : s.done === s.n ? 'done' : s.done ? 'part' : 'open') + (fade ? ' fade' : '') + (hot ? ' hot' : '') + (s.due ? ' due' : '') + (openTopic === t.key ? ' sel' : '');
      return `<button class="cp-trow ${cls}" data-topic="${t.key}" title="${esc(t.label)}: in ${t.count} of ${t.of} old exams${fade ? ` · fading: about ${Math.round(100 * m)}% remembered` : ''}"><span class="cp-tn">${t.n}</span><span class="cp-tl">${esc(t.label)}${t.scope === 'confirmed' ? ' <b title="' + SCOPE_NOTE + '">✦</b>' : ''}</span><span class="cp-tf" title="old exams with this topic">${t.count}/${t.of}</span><span class="cp-tbar"><i style="width:${Math.round(100 * s.mastery)}%"></i><s style="width:${s.n ? Math.round(100 * (s.seen - s.done) / s.n) : 0}%"></s></span><span class="cp-tc">${s.empty ? '–' : `${s.done}/${s.n}`}${s.due ? ` · <b>${s.due} due</b>` : ''}</span></button>${openTopic === t.key ? topicHtml(t) : ''}`; }).join('');
    return `<div class="cp-course"><div class="cp-chead"><h3>${ctx.courseName(cid)}</h3><span><b class="cp-ok">${cm.pct}% mastered</b> (weighted by the old exams) · ${cm.done} of ${cm.n} cards done, ${cm.seen - cm.done} tried${cm.due ? `, ${cm.due} due` : ''} · exam ${examDateKnown(cid) ? new Date(examDateOf(cid) + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '(date not set)'}, ${daysToExam(new Date(), cid)} days</span>${ctx.sheetsByCourse[cid] ? `<button class="chip btn cp-hand${handIn(cid) ? ' cur' : ''}" data-hand="${cid}" title="On: the sheet due within three days comes first in the run. Off: the run follows the topics only.">Hand-ins first: ${handIn(cid) ? 'on' : 'off'}</button>` : ''}${rereadHtml(cid)}</div><div class="cp-topics">${rows}</div></div>`;
  }
  function rereadHtml(cid) {
    const all = readingIds(cid); if (!all.length) return '';
    const st = rereadState()[cid];
    if (!st?.since) { const ts = (TC()[cid] || []).filter((t) => t.reading.length);
      return `<span class="cp-reread"><select data-rrfrom="${cid}" title="Topic to start the second pass at">${ts.map((t) => `<option value="${t.n}">from ${t.n}. ${esc(t.label.slice(0, 40))}</option>`).join('')}</select><button class="chip btn" data-rrstart="${cid}" title="Go through the script again, one guided-reading card per run">${ic('again')} Second pass through the script</button></span>`; }
    const left = readingIds(cid, st.from).filter((id) => !(st.done || []).includes(id)), nx = left[0] ? topicOf(left[0]) : null;
    return `<span class="cp-reread cur">${ic('again')} Second pass from topic ${st.from}: ${readingIds(cid, st.from).length - left.length} of ${readingIds(cid, st.from).length} read${nx ? ` · next: ${esc(nx.label)}` : ' · done'}<button class="chip btn" data-rrstop="${cid}">stop</button></span>`;
  }
  // one topic unfolded: its cards by kind, and its exercise sheets (questions grouped by sheet)
  function topicHtml(t) {
    const s = topicStatus(t, tState()), m = topicMemory(t);
    const exam = t.freq >= 0.6 ? 'often in old exams: do it properly' : t.freq < 0.25 ? 'rare in old exams' : 'sometimes in old exams';
    const row = (id) => { const e = ctx.encIndex.get(id)?.enc; return `<div class="maprow"><button class="link" data-wopen="${id}"><span class="mt">${passed(id) ? ic('check') : store.hasReview(id) ? ic('review') : '○'} ${esc(title(id))}</span></button><span class="src">${e?.sheet ? 'sheet question' : e?.book ? 'book exercise' : e?.type || ''}</span></div>`; };
    const sheets = t.sheets.map((g) => `<div class="src">Sheet ${g.n}${g.title ? `: ${esc(String(g.title).replace(/<[^>]+>/g, ''))}` : ''}</div>${g.q.map((x) => row(x.id)).join('')}`).join('');
    return `<div class="cp-tdetail"><div class="cp-whead"><b>${t.n}. ${esc(t.label)}</b><span class="src">in ${t.count} of ${t.of} old exams: ${exam}${m !== null ? ` · about ${Math.round(100 * m)}% remembered` : ''} · ${s.done} of ${s.n} done, ${s.seen} seen${s.due ? `, ${s.due} due` : ''}</span>${t.scope === 'confirmed' ? `<span class="src">✦ ${SCOPE_NOTE}</span>` : ''}${t.out.length ? `<span class="src">${t.out.length} card${t.out.length === 1 ? '' : 's'} here not in this year’s exam (left out of runs)</span>` : ''}</div>
      ${t.reading.length ? `<div class="src">Script reading (guided)</div>${t.reading.map(row).join('')}` : ''}${t.theory.length ? `<div class="src">Read and check</div>${t.theory.map(row).join('')}` : ''}${sheets}${t.practice.length ? `<div class="src">Exercises</div>${t.practice.map(row).join('')}` : ''}${t.exam.length ? `<div class="src">Old-exam problems</div>${t.exam.map(row).join('')}` : ''}${t.extra.length ? `<details><summary class="src">Simulations and book exercises (not counted, ${t.extra.length})</summary>${t.extra.map(row).join('')}</details>` : ''}${s.empty && !t.extra.length ? '<p class="src">Nothing in the game for this topic yet.</p>' : ''}</div>`;
  }
  // the bounty board: open sheet / book questions as fights you pick yourself, each with its bounty
  function bountyHtml(list) {
    if (!list.length) return '';
    const card = (x) => { const ref = ctx.encIndex.get(x.enc.id), foe = ref ? spriteSvg({ ...enemyOf(x.enc, x.cid), elite: true }, 44) : '', days = Number.isFinite(x.due) ? Math.ceil((x.due - Date.now()) / 86400000) : null;
      const when = days === null ? '' : days < 0 ? `<span class="bt-late">overdue</span>` : days === 0 ? '<span class="bt-late">due today</span>' : days <= 3 ? `<span class="bt-soon">due in ${days} d</span>` : `due in ${days} d`;
      const lvl = { core: `<span class="bt-core">${ic('flame')} core exam topic</span>`, some: '<span class="bt-some">sometimes in exams</span>', rare: '<span class="bt-rare">rare in exams</span>' }[x.b.level] || '';
      return `<button class="bt-card ${x.b.level}" data-wopen="${x.enc.id}" title="${esc(title(x.enc.id))}">${foe}<span class="bt-body"><span class="bt-k">${cfg.courses[x.cid]?.short || x.cid} · ${x.enc.book ? 'book' : 'sheet ' + x.sh} Q${x.q} ${when}</span><b>${esc(title(x.enc.id)).replace(/^Sheet \d+ Q\d+:\s*/, '')}</b><span class="bt-tags">${lvl}<span class="bt-xp">${ic('swords')} +${x.b.xp}${x.b.clean ? ` <i>(+${x.b.clean} clean)</i>` : ''}</span></span></span></button>`; };
    return `<div class="cp-bounty"><div class="bt-head"><h3>${ic('swords')} Bounty board</h3><span class="src">Pick your fight. A sheet question pays its bounty once; no hints = clean kill bonus. Stuck inside one? Use <i>Losing focus? Side quest</i>.</span></div><div class="bt-grid">${list.map(card).join('')}</div></div>`;
  }
  // opts (from main.js): stats() and trophies() html, next() -> the trophies closest to done
  function html(opts = {}) {
    const d = daysToExam(), gr = grades(), short = (c) => cfg.courses[c]?.short || c;
    // progress, not distance: share of every card of each course you have passed, and what the last 7 days added
    const prog = courses().map((cid) => ({ cid, ...courseM(cid) }));
    const all = new Set(courses().flatMap((cid) => TC()[cid].flatMap((t) => t.counted))), since = Date.now() - 7 * 86400000, acts = ((store.snapshot.flags || {}).activity || []).filter((x) => x.ok && all.has(x.id));
    const wk = new Set(acts.filter((x) => x.t >= since).map((x) => x.id)), td = new Set(acts.filter((x) => new Date(x.t).toDateString() === new Date().toDateString()).map((x) => x.id));
    const head = `<div class="cp-head cp-head3"><div><b>${d}</b><span>days to the first exam${courses().every((c) => examDateKnown(c)) ? '' : ' (dates: Settings → Profile)'}</span></div><div title="Mastery of each course: its topics' cards passed, weighted by how often each topic came up in old exams (details: Progress tab)"><b class="cp-grades">${prog.map((x) => `<span>${x.pct}%</span>`).join(' ')}</b><span>mastered: ${prog.map((x) => short(x.cid)).join(' · ')}</span></div><div title="Cards passed in the last 7 days and today"><b>+${wk.size}</b><span>cards this week${td.size ? ` (${td.size} today)` : ''}</span></div></div>`;
    const tabs = `<nav class="cp-suits" role="tablist">${TABS.map(([k, l, i]) => `<button class="cp-suit${k === tab ? ' cur' : ''}" data-tab="${k}" role="tab">${ic(i)}<span>${l}</span></button>`).join('')}</nav>`;
    const nx = opts.next ? opts.next() : [];
    const teaser = nx.length ? `<div class="cp-next"><span class="src">${ic('sparkle')} Trophies within reach:</span>${nx.map((x) => `<button class="cp-nexta" data-tab="trophies" title="${esc(x.a.desc)}"><b>${esc(x.a.title)}</b><span class="achbar"><i style="width:${Math.round(100 * x.f)}%"></i></span><span class="src">${x.h}/${x.need} · +${x.a.xp} XP</span></button>`).join('')}</div>` : '';
    const body = {
      today: () => runHtml() + bountyHtml(opts.board ? opts.board() : []) + teaser, // the run first (Phase 3: the Today card opens this)
      progress: () => `<h3>${ic('list')} Done by course and kind of exercise</h3>${progressTableHtml()}<p class="src">Grade forecast (1–6, 4 passes; from exam-weighted material passed and still remembered): ${gr.map((g) => `${short(g.cid)} <b class="${g.grade >= 4 ? 'cp-ok' : ''}">${g.grade.toFixed(1)}</b>`).join(' · ')}</p>
        ${nextHtml()}<h3>${ic('book')} Topics</h3>${courses().map(topicTrackHtml).join('')}<p class="src">Topics in script order. The bar fills with the cards you passed (lighter: tried, not passed yet); the number is how many old exams asked the topic. The course total weighs every topic by that number. Tap a topic to see its cards and sheet questions.</p>`,
      trophies: () => (opts.trophies ? opts.trophies() : ''),
      stats: () => (opts.log ? opts.log() : '') + (opts.stats ? opts.stats() : ''), // today and the last 7 days first, then the stats
    }[tab] || (() => runHtml());
    return `${tabs}${tab === 'progress' ? head : ''}<div class="cp-pane">${body()}${tab === 'today' ? `<details class="cp-settings"><summary>${ic('gear')} Run settings</summary>${planHtml()}<p class="src">Mock exams come into the runs by themselves in the last 14 days before your target; mixed practice every fourth day.</p></details>` : ''}</div>`;
  }
  function nextHtml() {
    const nx = next(); if (!nx) return '';
    return `<div class="cp-nexttopic"><b>${ic('target')} Next: ${esc(nx.topic.label)}</b> <span class="src">${ctx.courseName(nx.topic.course)} · ${nx.why}</span> <button class="chip btn" data-wopen="${nx.id}">${esc(title(nx.id))}</button></div>`;
  }
  function openPortal(k) {
    if (k === 'exam') { const c = courses().map((cid) => ({ cid, d: examDateKnown(cid) ? Date.parse(examDateOf(cid)) : Infinity })).sort((a, b) => a.d - b.d)[0]?.cid; ctx.openExam(c); return; }
    if (k === 'missions') return ctx.openMissions();
    if (k === 'connections') return ctx.openConnection(null);
    if (['quick', 'codex', 'nexus', 'map'].includes(k)) return ctx.go?.(k);
    ctx.openTab(k);
  }
  function wire(host, rerender) {
    const re = () => { rerender(); ctx.onChange(); };
    host.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { setTab(b.dataset.tab); host.scrollTop = 0; rerender(); host.scrollTop = 0; }));
    host.querySelectorAll('[data-cpstart]').forEach((b) => (b.onclick = () => host.querySelector('#cp-start')?.click()));
    host.querySelectorAll('[data-focus]').forEach((b) => (b.onclick = () => { const c = b.dataset.focus, cur = focusToday(); setFocus(!c ? [] : cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]); re(); }));
    host.querySelector('[data-tick]')?.addEventListener('click', () => { if (tickRun()) { ctx.toast(`Today\u2019s run is ticked: ${Math.floor(studiedToday() / 60)} h ${studiedToday() % 60} min of study. Well done. The open stops come back tomorrow.`); re(); } });
    const capIn = host.querySelector('#cp-cap'); if (capIn) capIn.onchange = () => { const v = Math.round(+capIn.value); if (v >= 20 && v <= 240) { store.setVal('runCap', v); replan(runMinutes()); re(); } };
    host.querySelectorAll('[data-shorten]').forEach((b) => (b.onclick = () => { if (shortenRest(+b.dataset.shorten)) { ctx.toast(+b.dataset.shorten ? `Shortened: the rest of today\u2019s run fits in ${b.dataset.shorten} min. The other stops come back tomorrow.` : 'Today\u2019s run is closed with what you did. Well done for today; the open stops come back tomorrow.'); re(); } }));
    host.querySelectorAll('[data-len]').forEach((b) => (b.onclick = () => { store.setVal('runMinutes', b.dataset.len); replan(runMinutes()); re(); }));
    host.querySelectorAll('[data-portal]').forEach((b) => (b.onclick = () => openPortal(b.dataset.portal)));
    const bf = host.querySelector('#cp-buffer'); if (bf) bf.onchange = () => { const v = Math.round(+bf.value); if (Number.isFinite(v) && v >= 0 && v <= 60) { store.setVal('examBuffer', v); replan(runMinutes()); re(); } };
    const fd = host.querySelector('#cp-finish-date'); if (fd) fd.onchange = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(fd.value)) { store.setVal('finishBy', fd.value); replan(runMinutes()); re(); } };
    const au = host.querySelector('#cp-auto'); if (au) au.onclick = () => { store.setVal('runMinutes', 'auto'); replan(runMinutes()); re(); };
    const sr = host.querySelector('#cp-second'); if (sr) sr.onclick = () => { const keep = store.val('runMinutes', 'auto'); newRun(+sr.dataset.min); store.setVal('runMinutes', keep); re(); };
    host.querySelectorAll('[data-goal]').forEach((b) => (b.onclick = () => ctx.openMissions()));
    const ch = host.querySelector('#cp-chest'); if (ch) ch.onclick = () => { const xp = claimChest(); if (xp) ctx.toast(`Weekly chest: +${xp} XP`); re(); };
    const st = host.querySelector('#cp-start'); if (st) st.onclick = () => startRun();
    const ag = host.querySelector('#cp-again'); if (ag) ag.onclick = () => { newRun(runMinutes()); re(); };
    const un = host.querySelector('#cp-undo'); if (un) un.onclick = () => { if (undoNewRun()) { ctx.toast('Back to your finished run.'); ctx.onChange(); } re(); };
    host.querySelectorAll('[data-reso]').forEach((b) => (b.onclick = () => ctx.openConnection(b.dataset.reso)));
    host.querySelectorAll('[data-stop]').forEach((b) => (b.onclick = () => { const r = run(); const as = r.stops.find((s) => s.id === b.dataset.stop && s.action); if (as) { doAction(as); return; } if (!r.startedAt) { r.startedAt = Date.now(); r.xp0 = store.xp; r.m0 = masteryAll(); store.setVal('run', r); } touch(b.dataset.stop); ctx.openQueue(r.stops.filter((s) => !s.action).map((s) => s.id), 'Today\u2019s run', b.dataset.stop); }));
    host.querySelectorAll('[data-unpark]').forEach((b) => (b.onclick = () => { unpark(b.dataset.unpark); ctx.openQueue([b.dataset.unpark], 'pile', b.dataset.unpark); }));
    host.querySelectorAll('[data-bdone]').forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); const r = run(); r.bonusDone = { ...(r.bonusDone || {}), [b.dataset.bdone]: Date.now() }; store.setVal('run', r); re(); }));
    host.querySelectorAll('[data-nt]').forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); const alt = notToday(+b.dataset.nt); ctx.toast?.(alt ? `${ic('coffee')} Swapped for a lighter card. The other one moves to tomorrow and opens tomorrow\u2019s run, nothing lost.` : `${ic('coffee')} Moved to tomorrow: it opens tomorrow\u2019s run, nothing lost.`, 3600); re(); }));
    host.querySelectorAll('[data-alt]').forEach((b) => (b.onclick = () => { const r = run(), i = +b.dataset.alt, s = r.stops[i], a = s.alt; r.stops[i] = a.back ? { ...a.orig } : { ...s, id: a.id, kind: a.kind, min: a.min, bonus: a.bonus, risk: true, alt: { id: s.id, back: true, orig: { ...s } }, why: 'You took the risk: a harder problem from the same room, for bonus XP' }; r.est = r.stops.reduce((x, y) => x + y.min, 0); store.setVal('run', r); re(); }));
    host.querySelectorAll('[data-tower]').forEach((b) => (b.onclick = () => ctx.openTower?.(b.dataset.tower)));
    host.querySelectorAll('[data-rrstart]').forEach((b) => (b.onclick = () => { const c = b.dataset.rrstart, from = +(host.querySelector(`[data-rrfrom="${c}"]`)?.value || 1); store.setVal('reread', { ...rereadState(), [c]: { from, since: Date.now(), done: [] } }); replan(); re(); }));
    host.querySelectorAll('[data-rrstop]').forEach((b) => (b.onclick = () => { const rs = { ...rereadState() }; delete rs[b.dataset.rrstop]; store.setVal('reread', rs); replan(); re(); }));
    host.querySelectorAll('[data-hand]').forEach((b) => (b.onclick = () => { const c = b.dataset.hand; store.setVal('handIn', { ...(store.val('handIn', {}) || {}), [c]: !handIn(c) }); replan(); re(); }));
    host.querySelectorAll('[data-topic]').forEach((b) => (b.onclick = () => { openTopic = openTopic === b.dataset.topic ? null : b.dataset.topic; rerender(); }));
    host.querySelectorAll('[data-wopen]').forEach((b) => (b.onclick = () => ctx.openQueue([b.dataset.wopen], '', b.dataset.wopen)));
  }
  // What the notifier on the server needs (deploy/notify.py reads flags.campaignStat): no logic is duplicated there.
  function stat() {
    const { r, st, done, total, complete } = runInfo(), w = weekInfo();
    const pct = coursePct();
    return { setup: true, date: todayStr(), pct, pctAll: overallPct(), fading: fadingOnly().length,
      run: { stops: total, done, min: r.stops.filter((s, i) => st[i] === 'open' && !isBonus(s)).reduce((a, s) => a + s.min, 0), complete, started: !!r.startedAt, n: r.n || 1 },
      today: (() => { const pr = prevRuns(); return { runsDone: pr.length + (complete ? 1 : 0), stopsDone: pr.reduce((a, x) => a + (x.final || []).filter((v) => v !== 'open').length, 0) + done }; })(),
      runDays: w.n, runStreak: runStreak(), chestAt: w.next ? w.next[0] : null,
      boss: null,
      grades: Object.fromEntries(grades().map((g) => [g.cid, g.grade])), examDays: Object.fromEntries(courses().map((c) => [c, daysToExam(new Date(), c)])) };
  }
  // Does this room hold cards whose review is due? (drives the room's "overrun" look)
  function roomOverdue(cid, slug) {
    const st = tState(); return (TC()[cid] || []).some((t) => t.ids.some((id) => st.isDue(id) && ctx.encIndex.get(id)?.roomId === slug));
  }
  // for the Script tab of the study hub: second-pass state per course, and starting/stopping it from there
  function rereadInfo(cid) { const st = rereadState()[cid]; return st?.since ? { from: st.from, done: new Set(syncReread()[cid]?.done || []) } : null; }
  function setReread(cid, from) { const rs = { ...rereadState() }; if (from) rs[cid] = { from, since: Date.now(), done: [] }; else delete rs[cid]; store.setVal('reread', rs); replan(); }
  return { runList, openStop, setLen, runLen: () => (runMode() === 'auto' ? 'normal' : runMode()), notToday, markStop, questAfter, playAfter, setTab, tab: () => tab, openPortal, portalBadge, PORTALS, simsHtml, coursePct, bonusOpen, doBonus, previewRuns, focusToday, setFocus, groundwork, unpark, parked, rereadInfo, setReread, html, wire, startRun, onProgress, roomOverdue, stat, pace, handIn, grades, fadingIds, weekInfo, runStreak, bosses, payBosses, chipText, behindText, startLine, runInfo, isSetup,
    topics: T, topicOf, topicStatus: (t) => topicStatus(t, tState()), courseMastery: courseM, masteryAll, next, roomsOfTopicOf: (id) => { const t = topicOf(id); return t ? [...new Set(t.ids.map((x) => ctx.encIndex.get(x)?.roomId).filter(Boolean))] : []; }, reset: () => { topicsCache = null; } };
}
