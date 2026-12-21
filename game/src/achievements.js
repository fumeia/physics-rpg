import { activeCourses } from './shelf.js';
// Achievements: small goals that make progress visible, each with an XP reward and (where it is a count) a progress bar.
// Pure functions over the catalog and the store. An achievement: { id, title, desc, cat, xp, test(c) } plus, for counts,
// prog(c) -> [have, need] (test is then have >= need). Unlocked ones are stored in the flag 'ach' as { id: 'YYYY-MM-DD' }.
const count = (id, cat, title, desc, get, need, xp = 25) => ({ id, cat, title, desc, xp, prog: (c) => [Math.min(need, get(c) || 0), need], test: (c) => (get(c) || 0) >= need });
const flag = (id, cat, title, desc, test, xp = 25) => ({ id, cat, title, desc, xp, test });
const SHORT = { qm: 'QM', 'solid-state': 'Solid state', astrophysics: 'Astro' };

export const CATS = [['first', 'First steps'], ['work', 'Exercises'], ['course', 'Courses'], ['runs', 'Runs and habits'], ['skill', 'Skill'], ['fun', 'Odd hours and quirks']];

export const ACH = [
  // first steps
  flag('first-lesson', 'first', 'First page', 'Finish a lesson.', (c) => c.n.lesson >= 1, 10),
  flag('first-quiz', 'first', 'Quick fingers', 'Pass a quiz.', (c) => c.n.quiz >= 1, 10),
  flag('first-derive', 'first', 'Pen and paper', 'Finish a derivation.', (c) => c.n.derive >= 1, 10),
  flag('first-fight', 'first', 'First calculation', 'Win a calculation fight.', (c) => c.n.calc >= 1, 10),
  flag('first-lab', 'first', 'Hands on', 'Complete an experiment.', (c) => c.n.lab >= 1, 10),
  flag('first-boss', 'first', 'Boss slayer', 'Defeat an old-exam boss.', (c) => c.n.boss >= 1, 30),
  flag('first-sheet', 'first', 'Hand-in ready', 'Pass a question from an exercise sheet.', (c) => c.sheet >= 1, 10),
  flag('first-run', 'first', 'On the road', 'Finish your first daily run.', (c) => c.runs >= 1, 20),
  flag('first-guide', 'first', 'Socratic', 'Answer a question of a "Guide me" path.', (c) => c.guided >= 1, 10),
  flag('first-mock', 'first', 'Exam hall', 'Sit a mock exam in the exam hall.', (c) => c.mocks >= 1, 30),
  // amount of work
  count('ten', 'work', 'Ten down', 'Pass 10 exercises.', (c) => c.total, 10),
  count('fifty', 'work', 'Half a hundred', 'Pass 50 exercises.', (c) => c.total, 50, 40),
  count('hundred', 'work', 'Centurion', 'Pass 100 exercises.', (c) => c.total, 100, 60),
  count('two-fifty', 'work', 'Quarter thousand', 'Pass 250 exercises.', (c) => c.total, 250, 100),
  count('five-hundred', 'work', 'The long haul', 'Pass 500 exercises.', (c) => c.total, 500, 150),
  count('sheets10', 'work', 'Sheet worker', 'Pass 10 exercise-sheet questions.', (c) => c.sheet, 10, 30),
  count('sheets40', 'work', 'Every hand-in', 'Pass 40 exercise-sheet questions.', (c) => c.sheet, 40, 80),
  count('book25', 'work', 'By the book', 'Pass 25 textbook exercises (Choudhuri).', (c) => c.book, 25, 50),
  count('bosses5', 'work', 'Old hand', 'Defeat 5 old-exam problems.', (c) => c.n.boss, 5, 50),
  count('bosses20', 'work', 'Examiner’s nightmare', 'Defeat 20 old-exam problems.', (c) => c.n.boss, 20, 120),
  count('derive10', 'work', 'Derivation machine', 'Finish 10 derivations.', (c) => c.n.derive, 10, 40),
  count('calc25', 'work', 'Number cruncher', 'Win 25 calculation fights.', (c) => c.n.calc, 25, 50),
  count('labs5', 'work', 'Experimentalist', 'Complete 5 experiments.', (c) => c.n.lab, 5, 30),
  count('quiz25', 'work', 'Quiz master', 'Pass 25 quizzes.', (c) => c.n.quiz, 25, 40),
  count('links5', 'work', 'Connector', 'Read 5 connection cards.', (c) => c.stats.links, 5),
  count('guided25', 'work', 'Good questions', 'Answer 25 "Guide me" questions.', (c) => c.guided, 25, 30),
  // courses
  flag('three-fields', 'course', 'Three fields', 'Pass something in QM, solid state and astrophysics.', (c) => c.courses >= 3, 20),
  flag('room-cleared', 'course', 'Room cleared', 'Clear every lesson, quiz, derivation and fight of one room.', (c) => c.clearedRooms >= 1, 30),
  count('rooms5', 'course', 'Cartographer', 'Clear 5 rooms.', (c) => c.clearedRooms, 5, 60),
  ...['qm', 'solid-state', 'astrophysics'].flatMap((cid) => [[25, 30], [50, 60], [75, 90], [100, 200]].map(([p, xp]) =>
    count(`pct-${cid}-${p}`, 'course', `${SHORT[cid]}: ${p === 100 ? 'complete' : `${p}%`}`, `Get ${SHORT[cid]} to ${p}% done (campaign).`, (c) => c.pct[cid], p, xp))),
  flag('balanced', 'course', 'Balanced diet', 'Have every course at least 30% done.', (c) => activeCourses().every((k) => (c.pct[k] || 0) >= 30), 60),
  // runs and habits
  count('runs10', 'runs', 'Regular', 'Finish 10 daily runs.', (c) => c.runs, 10, 40),
  count('runs30', 'runs', 'Marathon', 'Finish 30 daily runs.', (c) => c.runs, 30, 100),
  count('perfect3', 'runs', 'Clean sweep', 'Finish 3 runs with every stop passed.', (c) => c.perfect, 3, 40),
  flag('double', 'runs', 'Encore', 'Finish two runs on the same day.', (c) => c.maxRunsDay >= 2, 30),
  count('chest-gold', 'runs', 'Gold chest', 'Open a gold weekly chest (7 run days in a week).', (c) => c.gold, 1, 60),
  count('streak3', 'runs', 'Three days running', 'A 3-day streak.', (c) => c.streak, 3, 15),
  count('streak7', 'runs', 'A whole week', 'A 7-day streak.', (c) => c.streak, 7, 40),
  count('streak14', 'runs', 'Fortnight', 'A 14-day streak.', (c) => c.streak, 14, 70),
  count('streak21', 'runs', 'Habit', 'A 21-day streak.', (c) => c.streak, 21, 100),
  count('streak50', 'runs', 'Unstoppable', 'A 50-day streak.', (c) => c.streak, 50, 200),
  count('missions10', 'runs', 'Mission regular', 'Complete 10 daily missions.', (c) => c.stats.missions, 10, 30),
  count('missions50', 'runs', 'Mission veteran', 'Complete 50 daily missions.', (c) => c.stats.missions, 50, 80),
  count('hour', 'runs', 'One focused hour', 'Study for an hour in total.', (c) => Math.floor(c.studySeconds / 3600), 1, 15),
  count('tenhours', 'runs', 'Ten hours', 'Study for ten hours in total.', (c) => Math.floor(c.studySeconds / 3600), 10, 50),
  count('fiftyhours', 'runs', 'Fifty hours', 'Study for fifty hours in total.', (c) => Math.floor(c.studySeconds / 3600), 50, 120),
  count('big-day', 'runs', 'Big day', 'Pass 15 exercises in one day.', (c) => c.maxDay, 15, 50),
  // skill
  count('clean5', 'skill', 'Clean hands', 'Win 5 fights with grade A (no hints, no mistakes).', (c) => c.gradeA, 5, 30),
  count('clean25', 'skill', 'Flawless', 'Win 25 fights with grade A.', (c) => c.gradeA, 25, 80),
  count('risk3', 'skill', 'Risk taker', 'Take the risky fork and finish the run, 3 times.', (c) => c.risky, 3, 40),
  flag('resonance', 'skill', 'Resonance', 'Two stops of one run turn out to be the same physics in two courses.', (c) => c.reso >= 1, 30),
  flag('dungeon', 'skill', 'Dungeon crawler', 'Attempt a boss floor in the tower.', (c) => c.stats.dungeons >= 1, 40),
  flag('dungeon-clear', 'skill', 'Dungeon master', 'Defeat a boss floor in the tower (70 % of its exam problems).', (c) => c.stats.dungeonClears >= 1, 100),
  count('mocks3', 'skill', 'Dress rehearsal', 'Sit 3 mock exams.', (c) => c.mocks, 3, 60),
  count('xp1000', 'skill', 'Thousand XP', 'Earn 1000 XP.', (c) => c.xp, 1000, 20),
  count('xp5000', 'skill', 'Five thousand XP', 'Earn 5000 XP.', (c) => c.xp, 5000, 50),
  count('xp15000', 'skill', 'Fifteen thousand XP', 'Earn 15 000 XP.', (c) => c.xp, 15000, 100),
  count('rank5', 'skill', 'Researcher', 'Reach rank level 5.', (c) => c.level, 5, 30),
  count('rank10', 'skill', 'Professor', 'Reach rank level 10.', (c) => c.level, 10, 80),
  flag('second-wind', 'skill', 'Second wind', 'Stuck on a sheet question? Finish a side quest and go back to it.', (c) => c.stats.sidequests >= 1, 20),
  count('pathfinder', 'skill', 'Pathfinder', 'Finish 10 side quests.', (c) => c.stats.sidequests, 10, 50),
  count('bounty1', 'skill', 'Bounty hunter', 'Claim 5 sheet bounties.', (c) => c.stats.bounties, 5, 40),
  count('bounty20', 'skill', 'Head hunter', 'Claim 20 sheet bounties.', (c) => c.stats.bounties, 20, 100),
  count('cleankill', 'skill', 'Clean kill', 'Pass 5 sheet questions without a single hint.', (c) => c.stats.clean, 5, 60),
  // odd hours and quirks
  flag('early', 'fun', 'Early bird', 'Pass an exercise before 8 in the morning.', (c) => c.early, 20),
  flag('owl', 'fun', 'Night owl', 'Pass an exercise after 11 at night.', (c) => c.owl, 20),
  flag('weekend', 'fun', 'Weekend warrior', 'Pass exercises on both Saturday and Sunday of one weekend.', (c) => c.weekend, 30),
  flag('comeback', 'fun', 'Comeback', 'Come back after three or more days off and pass an exercise.', (c) => c.comeback, 30),
  flag('all-kinds', 'fun', 'Jack of all trades', 'Pass a lesson, quiz, derivation, fight, experiment and old-exam boss on one day.', (c) => c.allKindsDay, 50),
];

// extra: { pct: {course: percent done}, guides: number of guide questions answered }
export function context({ catalog, isPassed, store, level, streak, extra = {} }) {
  const n = {}; let total = 0, clearedRooms = 0, sheet = 0, book = 0; const courses = new Set(), typeOf = {};
  for (const course of catalog) for (const room of course.rooms) {
    const core = room.encounters.filter((e) => !['sandbox', 'boss', 'lab'].includes(e.type)); let coreDone = 0;
    for (const e of room.encounters) {
      typeOf[e.id] = e.type;
      if (e.type !== 'sandbox' && isPassed(e)) { n[e.type] = (n[e.type] || 0) + 1; total++; courses.add(course.id); if (core.includes(e)) coreDone++; if (e.sheet) sheet++; if (e.book) book++; }
    }
    if (core.length && coreDone === core.length) clearedRooms++;
  }
  // when things were passed (store.solved keeps the time of the first pass)
  const solved = store.snapshot?.solved || {}, times = Object.entries(solved).filter(([, v]) => v && !v.failed && v.at).map(([id, v]) => [id, new Date(v.at)]);
  const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const perDay = {}, kindsDay = {};
  for (const [id, d] of times) { const k = day(d); perDay[k] = (perDay[k] || 0) + 1; (kindsDay[k] ||= new Set()).add(typeOf[id]); }
  const days = Object.keys(perDay).sort();
  const weekend = days.some((k) => { const d = new Date(k + 'T12:00:00'); if (d.getDay() !== 6) return false; d.setDate(d.getDate() + 1); return !!perDay[day(d)]; });
  const comeback = days.some((k, i) => i > 0 && (Date.parse(k) - Date.parse(days[i - 1])) / 86400000 >= 4);
  const allKindsDay = Object.values(kindsDay).some((s) => ['lesson', 'quiz', 'derive', 'calc', 'lab', 'boss'].every((t) => s.has(t)));
  const runLog = store.val('runLog', []) || [], runsByDay = {};
  for (const r of runLog) runsByDay[r.date] = (runsByDay[r.date] || 0) + 1;
  const grades = Object.values(store.val('grades', {}) || {}), chests = Object.values(store.val('chests', {}) || {});
  const mocks = (store.val('exam-hist', []) || []).filter((x) => x.mode === 'full').length;
  const guided = Object.values(store.val('guidePos', {}) || {}).reduce((a, v) => a + (+v || 0), 0);
  return {
    n: new Proxy(n, { get: (t, k) => t[k] || 0 }), total, sheet, book, courses: courses.size, clearedRooms, streak, xp: store.xp, level,
    stats: { links: 0, missions: 0, dungeons: 0, dungeonClears: 0, sidequests: 0, bounties: 0, clean: 0, ...(store.val('stats', {}) || {}) }, studySeconds: store.activeTotal(),
    pct: extra.pct || {}, guided, mocks, runs: runLog.length, perfect: runLog.filter((r) => r.stops && r.ok === r.stops).length,
    risky: runLog.filter((r) => r.risk).length, reso: runLog.filter((r) => r.reso).length, maxRunsDay: Math.max(0, ...Object.values(runsByDay)),
    gold: chests.filter((t) => t >= 3).length, gradeA: grades.filter((g) => g?.g === 'A').length, maxDay: Math.max(0, ...Object.values(perDay)),
    early: times.some(([, d]) => d.getHours() >= 4 && d.getHours() < 8), owl: times.some(([, d]) => d.getHours() >= 23 || d.getHours() < 4), weekend, comeback, allKindsDay,
  };
}
export const unlockedNow = (ctx, have) => ACH.filter((a) => !have[a.id] && a.test(ctx));
// the locked achievements closest to done (by share of progress), for a "next up" teaser
export function nextUp(ctx, have, k = 3) {
  return ACH.filter((a) => !have[a.id] && a.prog).map((a) => { const [h, need] = a.prog(ctx); return { a, h, need, f: h / need }; }).filter((x) => x.f < 1).sort((x, y) => y.f - x.f).slice(0, k);
}
// the trophy grid, grouped by category, with progress bars for counts
export function achHtml(ctx, have) {
  const got = ACH.filter((a) => have[a.id]).length, xpGot = ACH.filter((a) => have[a.id]).reduce((s, a) => s + a.xp, 0);
  const card = (a) => { const p = a.prog ? a.prog(ctx) : null, on = !!have[a.id];
    return `<div class="ach${on ? ' got' : ''}"><b>${a.title}</b><span class="src">${a.desc}</span>${!on && p ? `<span class="achbar"><i style="width:${Math.round(100 * p[0] / p[1])}%"></i></span><span class="src">${p[0]} / ${p[1]}</span>` : ''}<span class="achxp">${on ? `✓ ${have[a.id]}` : `+${a.xp} XP`}</span></div>`; };
  return `<p class="src">${got} of ${ACH.length} unlocked · ${xpGot} XP earned from trophies</p>` + CATS.map(([cat, name]) => { const list = ACH.filter((a) => a.cat === cat);
    return `<h4>${name} <span class="src">(${list.filter((a) => have[a.id]).length}/${list.length})</span></h4><div class="achgrid">${list.map(card).join('')}</div>`; }).join('');
}
