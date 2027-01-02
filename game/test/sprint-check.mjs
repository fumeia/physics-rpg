// Logic of the exam sprint (src/sprint.js): levels, comeback dates, mock plan, what comes first, a whole day.
import { DAY, levelOf, dueAt, lostParts, typeFluency, rankProblems, pickProblems, mockPlan, mockDue, reservedIds, buildSprintRun } from '../src/sprint.js';
let f = 0; const ok = (n, c, x = '') => { if (!c) { f++; console.log('FAIL', n, x); } };
const T = Date.parse('2027-01-02T08:00:00'), exam = T + 22 * DAY, A = (d, p, o = {}) => ({ t: T - d * DAY, m: 'timed', p, s: 100, lim: 200, lost: p < 0.7 ? ['(a)'] : [], ...o });
ok('new', levelOf([]) === 0); ok('failed = not yet', levelOf([A(1, 0.3)]) === 1); ok('solved', levelOf([A(1, 0.75)]) >= 2);
ok('fluent after two good runs', levelOf([A(9, 0.95), A(1, 0.95)]) >= 3); ok('lost parts', lostParts([A(1, 0.3)]).length === 1);
ok('a failed one comes back soon', dueAt([A(0, 0.3)], { examT: exam }) <= T + 1.1 * DAY); ok('a good one later', dueAt([A(0, 0.95)], { examT: exam }) > T + 1.5 * DAY);
const P = (id, key, w, kind = 'original') => ({ id, key, w, kind, min: 40, pts: 20, enc: { id, title: id }, topic: null, type: { id: key, title: key } });
const ps = [P('a1', 'hot', 0.95), P('a2', 'hot', 0.95), P('a3', 'hot', 0.95), P('b1', 'rare', 0.4), P('c1', 'mid', 0.7)], logs = {}; const st = { log: (id) => logs[id] || [], solvedAt: () => 0, examT: exam, now: T };
ok('frequent type first', rankProblems(ps, st)[0].p.key === 'hot'); ok('not two of one type', new Set(pickProblems(rankProblems(ps, st), 3).map((r) => r.p.key)).size === 3);
logs.a1 = [A(9, 1), A(1, 1)]; logs.a2 = [A(9, 1), A(1, 1)]; logs.a3 = [A(9, 1), A(1, 1)]; ok('a fluent type gives way', typeFluency(ps, st, 'hot') > 0.7 && rankProblems(ps, st)[0].p.key !== 'hot');
const papers = ['HS23', 'FS24', 'HS25', 'FS26', 'E1', 'E2'].map((id) => ({ id, label: id, minutes: 180, problems: [id + 'q'] })), plan = mockPlan('qm', papers, []);
ok('mock plan', plan.length >= 4 && plan.every((m) => papers.some((p) => p.id === m.paper))); ok('kept papers', reservedIds(plan, papers).size >= 4); ok('no mock today at 22 days', !mockDue(plan, 22)); ok('mock due on its day', !!mockDue(plan, plan[0].at));
const day = (left) => buildSprintRun({ minutes: 150, now: T, encOf: (id) => ({ id, title: id }), isPassed: () => false, isLocked: () => false, skip: () => false, estMin: () => 15, courses: [{ cid: 'qm', daysLeft: left, problems: ps, papers, types: [], hist: [], topics: [], mcIds: [], dueSheets: [], log: st.log, solvedAt: () => 0, examT: exam }] });
ok('a day has problems', day(22).stops.some((s) => s.kind !== 'paper')); ok('a mock day has the paper', day(plan[0].at).stops.some((s) => s.kind === 'paper'));
console.log(f ? `${f} FAILED` : 'ALL OK'); process.exit(f ? 1 : 0);
