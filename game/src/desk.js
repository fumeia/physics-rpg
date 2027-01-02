// The exam desk: the start screen while an exam is near (sprint.js). Four pages: today (next problem, the run), old and expected
// papers, problem types by how often they are asked (the forecast), exercise sheets. Everything opens in the card panel.
import { M } from './math.js';
import { ic } from './icons.js';
import { store } from './store.js';
import { isShelved } from './shelf.js';
import { examDateOf, examDateKnown, todayStr } from './missions.js';
import { logOf, solvedAt, examTime, liveExam, mountPaper, mountPlans, levelChip } from './problem.js';
import { SPRINT_DAYS, LEVELS, buildProblems, buildSprintRun, rankProblems, pickProblems, reservedIds, mockPlan, mockDue, planRecall, tally, typeFluency, levelOf } from './sprint.js';

const PAGES = [['today', 'Today'], ['papers', 'Papers'], ['types', 'What comes up'], ['sheets', 'Sheets']];
const esc = (s) => String(s ?? '').replace(/"/g, '&quot;');

export function createDesk(ctx) {
  // ctx: { catalog, packs: {cid: {papers, types}}, campaign(), encIndex, sheetsByCourse, courseName(id), open(id), openKind(kind), estMin, isLocked(id), refresh() }
  let page = 'today', cid = null, skipped = new Set(), cache = new Map();
  const daysLeft = (c) => Math.ceil((Date.parse(examDateOf(c) + 'T00:00:00') - Date.parse(todayStr() + 'T00:00:00')) / 86400000);
  const courses = () => Object.keys(ctx.packs).filter((c) => !isShelved(c) && ctx.packs[c].papers.length && daysLeft(c) >= 0 && daysLeft(c) <= SPRINT_DAYS).sort((a, b) => daysLeft(a) - daysLeft(b));
  const on = () => (store.val('settings', {}) || {}).sprint !== false && courses().length > 0;
  const problems = (c) => { if (!cache.has(c)) cache.set(c, buildProblems(ctx.catalog.find((x) => x.id === c), ctx.packs[c].papers, (id) => ctx.campaign()?.topicOf(id), ctx.packs[c].types)); return cache.get(c); };
  const st = (c) => ({ log: logOf, solvedAt, examT: examTime(c), now: Date.now() });
  const lv = (id) => levelOf(logOf(id), !!solvedAt(id));
  const hist = () => store.val('exam-hist', []) || [];
  const encOf = (id) => ctx.encIndex.get(id)?.enc;
  const mcIds = (c) => { const held = new Set(ctx.packs[c].papers.map((p) => p.mc)); return ctx.catalog.find((x) => x.id === c).rooms.flatMap((r) => r.encounters).filter((e) => e.type === 'quiz' && !held.has(e.id)).map((e) => e.id); };
  function run(minutes, { skip = () => false } = {}) {
    if (!on()) return null; const topics = ctx.campaign().topics().courses, due = store.dueReviews();
    const r = buildSprintRun({ minutes, encOf, estMin: ctx.estMin, isPassed: (id) => store.isPassed(id), isLocked: (id) => encOf(id)?.type !== 'boss' && ctx.isLocked(id), skip, noMock: store.val('mock-skip', '') === todayStr(),
      courses: courses().map((c) => ({ cid: c, daysLeft: daysLeft(c), problems: problems(c), papers: ctx.packs[c].papers, types: ctx.packs[c].types, hist: hist(), topics: topics[c] || [], mcIds: c === 'qm' ? [] : mcIds(c), dueSheets: due.filter((id) => ctx.encIndex.get(id)?.course === c && encOf(id)?.sheet), log: logOf, solvedAt, examT: examTime(c) })) });
    const rec = courses().flatMap((c) => planRecall(problems(c), st(c), 2)).slice(0, 2);
    if (rec.length && !r.stops.some((s) => s.kind === 'paper')) r.stops.unshift({ id: '@plan', kind: 'plan', action: 'plan', arg: rec.map((p) => p.id), min: 5, why: 'Say the plan of problems you have met: route only, no algebra' });
    return r.stops.length ? r : null;
  }
  const ranked = (c) => rankProblems(problems(c), st(c), { reserved: reservedIds(mockPlan(c, ctx.packs[c].papers, hist()), ctx.packs[c].papers), skip: (id) => skipped.has(id) });
  const nextProblem = (c) => pickProblems(ranked(c), 1)[0] || null;

  // ---- pages
  const cell = (id, label) => { const e = encOf(id); return e ? `<button class="dk-cell l${lv(id)}" data-open="${id}" title="${esc(String(e.title).replace(/\$/g, ''))}: ${LEVELS[lv(id)].label}">${label}</button>` : ''; };
  const legend = `<p class="dk-legend">${LEVELS.map((l, i) => `<span><i class="dk-cell l${i}"></i>${l.label}</span>`).join('')}</p>`;
  function todayPage(c) {
    const n = nextProblem(c), cam = ctx.campaign(), list = cam ? cam.runList() : [], t = tally(problems(c), st(c)), mk = mockPlan(c, ctx.packs[c].papers, hist()).find((m) => !m.done), l = liveExam(), left = list.filter((s) => s.state === 'open' && !s.bonus).length;
    return `${l ? `<button class="go big" data-live>Your clock is still running: go back to it</button>` : ''}
      <div class="dk-two"><section class="dk-next">${n ? `<small>Next problem</small><h2>${n.p.enc.title}</h2><p>${n.p.type ? `${n.p.type.title}. Chance this year: <b>${n.p.type.chance}</b>` : n.p.topic?.label || ''}</p><p class="src">${n.p.paper || (n.p.kind === 'variant' ? 'Variant of an old problem' : n.p.kind === 'expected' ? 'Expected problem' : 'Old exam or sheet')} · ${n.p.pts} points · ${n.p.min} minutes on the clock</p>${levelChip(n.level)}<div class="row"><button class="go big" data-open="${n.p.id}">Open it</button><button class="link" data-other="${n.p.id}">Another one</button></div>` : '<h2>No problem is waiting</h2><p>Sit a whole paper, or pick one under Papers.</p>'}</section>
      <section class="dk-run"><small>Today${left ? `: ${left} to go` : list.length ? ': done' : ''}</small><div class="row">${left ? '<button class="go" data-run>Go on with the run</button>' : ''}${[['short', 'Light'], ['normal', 'Normal'], ['long', 'Heavy']].map(([k, t2]) => `<button class="chip btn${(cam?.runLen() || 'normal') === k ? ' cur' : ''}" data-len="${k}">${t2}</button>`).join('')}</div>
      <ol>${list.map((s) => `<li class="${s.state}${s.bonus ? ' bonus' : ''}"><button data-stop="${s.i}" title="${esc(s.why)}"><span>${s.state === 'done' ? ic('check') : s.state === 'failed' ? ic('x') : ''}</span><em>${s.kind}</em><b>${s.title}</b></button>${s.state === 'open' && !s.bonus ? `<button class="link" data-nt="${s.i}" title="Move it to tomorrow">not today</button>` : ''}</li>`).join('')}</ol></section></div>
      <p class="dk-sum">Old exam problems you can do: <b>${t.origOk} of ${t.orig}</b>. In your sleep: <b>${t.by[4]}</b>, solid: <b>${t.by[3]}</b>, solved: <b>${t.by[2]}</b>.${mk ? ` Next whole paper: <b>${ctx.packs[c].papers.find((p) => p.id === mk.paper).label}</b>, ${daysLeft(c) > mk.at ? `in ${daysLeft(c) - mk.at} days` : 'now'}.` : ''}</p>`;
  }
  function papersPage(c) {
    const plan = mockPlan(c, ctx.packs[c].papers, hist()), held = new Map(plan.filter((m) => !m.done).map((m) => [m.paper, m.at])), all = problems(c), inP = new Set(ctx.packs[c].papers.flatMap((p) => p.problems)), rest = all.filter((p) => !inP.has(p.id));
    const last = (p) => [...hist()].reverse().find((h) => h.course === c && h.mode === 'paper' && h.paper === p.id);
    return `${legend}<table class="dk-papers">${[...ctx.packs[c].papers].sort((a, b) => (b.style === 'expected') - (a.style === 'expected')).map((p) => `<tr><th>${p.label}${held.has(p.id) ? `<span class="src">kept for a mock, ${held.get(p.id)} days before the exam</span>` : last(p) ? `<span class="src">grade ${last(p).grade} on ${last(p).date}</span>` : ''}</th><td>${p.problems.map((id, i) => cell(id, `Q${i + 1}`)).join('')}</td><td><button class="chip btn" data-paper="${p.id}">Whole paper, ${p.minutes} min</button></td></tr>`).join('')}</table>
      ${rest.length ? `<h3>More problems</h3><div class="dk-more">${rest.map((p) => `<button data-open="${p.id}"><i class="dk-cell l${lv(p.id)}"></i>${p.enc.title}</button>`).join('')}</div>` : ''}
      <p><button class="link" data-kind="exam">Random mock from all problems (the old exam hall)</button></p>`;
  }
  function typesPage(c) {
    const ty = ctx.packs[c].types, s = st(c); if (!ty.length) return '<p>No forecast for this course.</p>';
    return `<p>Ranked by how likely each type is this year. Drill the top ones until they come by themselves; that buys you time for the unusual part. This is a forecast from the old papers, not a promise.</p>${ty.map((t, i) => { const f = typeFluency(problems(c), s, t.id);
      return `<details class="dk-type"><summary><b>${i + 1}</b><span>${t.title}</span><em>${t.chance}</em><i class="dk-bar"><i style="width:${Math.round(100 * f)}%"></i></i></summary><p><b>Always the same:</b> ${t.pattern}</p><p><b>What may change:</b> ${t.twist}</p>${Object.keys(t.asked).length ? `<ul>${Object.entries(t.asked).map(([p, v]) => `<li><b>${p}</b> ${v}</li>`).join('')}</ul>` : ''}<div class="dk-more">${t.problems.filter((id) => encOf(id)).map((id) => `<button data-open="${id}"><i class="dk-cell l${encOf(id).type === 'boss' ? lv(id) : store.isPassed(id) ? 2 : store.isSolved(id) ? 1 : 0}"></i>${encOf(id).title}</button>`).join('')}</div></details>`; }).join('')}`;
  }
  function sheetsPage(c) { const sh = ctx.sheetsByCourse[c]?.sheets || []; return `<p>The exam is built from these. Open one, press <b>On the clock</b>, then compare.</p><table class="dk-papers">${sh.map((s) => `<tr><th>${c === 'qm' ? `Sheet ${s.n}` : ''}<span class="src">${s.title || ''}</span></th><td>${s.questions.map((q) => `<button class="dk-cell l${store.isPassed(q.enc.id) ? 3 : store.isSolved(q.enc.id) ? 1 : 0}" data-open="${q.enc.id}" title="${esc(String(q.title || q.enc.title).replace(/\$/g, ''))}">${q.q}</button>`).join('')}</td></tr>`).join('')}</table>`; }

  let stop = null; const halt = () => { stop?.(); stop = null; };
  function render(host) {
    halt(); const cs = courses(); if (!cs.length) { host.innerHTML = '<p>No exam within the next weeks.</p>'; return; } if (!cs.includes(cid)) cid = cs[0];
    const again = () => render(host), y = host.scrollTop;
    host.innerHTML = M(`<div class="dk"><div class="dk-courses">${cs.map((c) => `<button data-c="${c}" class="${c === cid ? 'on' : ''}"><b>${ctx.courseName(c)}</b><span>${daysLeft(c)} days${examDateKnown(c) ? '' : ' (about)'}</span></button>`).join('')}${cs.every(examDateKnown) ? '' : '<button class="link" data-kind="profile">set the exact dates</button>'}</div>
      <nav class="dk-tabs">${PAGES.map(([k, t]) => `<button data-page="${k}" class="${k === page ? 'on' : ''}">${t}</button>`).join('')}</nav>${{ today: todayPage, papers: papersPage, types: typesPage, sheets: sheetsPage }[page](cid)}</div>`);
    host.scrollTop = y; const q = (s, f) => host.querySelectorAll(s).forEach((b) => (b.onclick = () => f(b)));
    q('[data-c]', (b) => { cid = b.dataset.c; again(); }); q('[data-page]', (b) => { page = b.dataset.page; again(); }); q('[data-open]', (b) => ctx.open(b.dataset.open)); q('[data-kind]', (b) => ctx.openKind(b.dataset.kind));
    q('[data-other]', (b) => { skipped.add(b.dataset.other); if (!nextProblem(cid)) skipped.clear(); again(); }); q('[data-paper]', (b) => ctx.openKind('paper', { cid, id: b.dataset.paper }));
    q('[data-live]', () => { const l = liveExam(); if (l.kind === 'paper') ctx.openKind('paper', { cid: l.course, id: l.id }); else ctx.open(l.id); });
    const cam = ctx.campaign(); q('[data-run]', () => cam.startRun()); q('[data-stop]', (b) => cam.openStop(+b.dataset.stop)); q('[data-nt]', (b) => { cam.notToday(+b.dataset.nt); again(); }); q('[data-len]', (b) => { cam.setLen(b.dataset.len); again(); });
  }
  function paper(host, { cid: c, id }, exit) { halt(); const p = ctx.packs[c].papers.find((x) => x.id === id); stop = mountPaper(host, p, { course: c, encOf, onExit: exit, onDone: () => { ctx.campaign()?.markStop(`@paper-${c}-${id}`); ctx.refresh(); } }); return halt; }
  function plans(host, ids, exit) { halt(); mountPlans(host, ids.map((id) => ({ enc: encOf(id) })).filter((x) => x.enc?.sol), { next: exit, onDone: () => ctx.campaign()?.markStop('@plan') }); return halt; }
  return { on, run, render, paper, plans, halt, courses, daysLeft, problems, nextProblem, mockDue: (c) => mockDue(mockPlan(c, ctx.packs[c].papers, hist()), daysLeft(c)) };
}
