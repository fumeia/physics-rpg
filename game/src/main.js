import { controlsChoice, setControlsChoice, themeChoice, setThemeChoice, isLight, landscapePref, setLandscapePref } from './theme.js'; // first: applies the theme before anything is drawn
import { ic } from './icons.js';
import { World, SCALE } from './world.js';
import { Player } from './player.js';
import { TunnelSim } from './sim.js';
import { mount, finish as finishEncounter } from './encounters.js';
import { addGuides, addSheetText } from './guide.js';
import { updateNow } from './updater.js';
import { initBreaks, checkBreak, onBreak, breakSecondsOn, breaksOn, offerBreak } from './breaks.js';
import { store, setXpHook, localDate, weekKey } from './store.js';
import { M, prettyText } from './math.js';
import katex from '../vendor/katex/katex.mjs';
import { loadGlossary, setGlossaryCourse, whereHtml, glossaryEntries } from './glossary.js';
import { createHub } from './hub.js';
import { buildNexus, STYLE as NEXUS_STYLE } from './rooms/nexus.js';
import { mountExamHall } from './exam.js';
import { buildLabHolos } from './labholo.js';
import { mistakes, updateMistake, weakSpots } from './mistakes.js';
import { renderDrillTab, setDrillData, drillData } from './drills.js';
import { initTouch } from './touch.js';
import { createCampaign } from './campaignui.js';
import { paceKind, baseMin, setPace } from './campaign.js';
import * as battle from './battle.js';
import { createQuality } from './quality.js';
import { notePass, noteFail, meanRetention } from './memory.js';
import * as cards from './cards.js';
import { buildPools, modesOf, MODES as QMODES } from './quests.js';
import { createTutorial } from './tutorial.js';
import { renderForge, renderSummary, renderUnits, forgeDue, pinned, pin, summaryOf, grade as forgeGrade } from './forgeui.js';
import { renderDerivs, nextDeriv, runDeriv } from './derivui.js';
import { configureFeedback, floatXp, pulse, sfx, watchAnswers } from './feedback.js';
import { headers as apiHeaders, initSync, listProfiles, switchProfile, sync, onSyncStatus, push as pushNow } from './sync.js';
import { createSideQuests } from './sidequest.js';
import { createTower } from './towerui.js';
import { buildCrypt } from './rooms/crypt.js';
import { ACH, context as achContext, unlockedNow, achHtml, nextUp } from './achievements.js';
import { isShelved, setShelved, shelvedCourses } from './shelf.js';
import { createDesk } from './desk.js';
import { estMin } from './campaign.js';
import { buildMissions, examPlan, levelOf, todayStr, yesterdayStr, dayBeforeYesterdayStr, daysToExam, setExamDates, examDateOf, examDateKnown, EXAM_DATE } from './missions.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const params = new URLSearchParams(location.search);
// touch mode (phones, tablets): the full 3D game with an on-screen stick, drag-to-look and an action button (auto on touch screens, or ?touch=1 / ?touch=0)
const touch = params.has('touch') ? params.get('touch') !== '0' : controlsChoice() === 'touch' ? true : controlsChoice() === 'desktop' ? false : matchMedia('(pointer: coarse)').matches;
function reloadWithout(...names) { const u = new URL(location.href); for (const n of names) u.searchParams.delete(n); location.href = u.toString(); }
// lite mode: no 3D rendering, a menu instead of walking. Opt-in for slow phones (menu button, or ?lite=1 / ?lite=0)
const storedLite = () => { try { return localStorage.getItem('physics-rpg-lite') === '1'; } catch { return false; } };
const lite = params.has('lite') ? params.get('lite') !== '0' : storedLite();
function setLitePref(on) {
  try { localStorage.setItem('physics-rpg-lite', on ? '1' : '0'); } catch { /* ignore */ }
  reloadWithout('lite');
}
let touchUI = null;
// ---- start screen: a progress bar while the game loads, ONE tap to enter (a tap during loading is remembered and starts the game when it is ready)
const startEl = $('start'), nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
let startWanted = false, startReady = false, startEntered = false, startAction = null;
function progress(pct, text) {
  $('st-bar').classList.remove('indet'); const p = Math.max(4, Math.min(100, Math.round(pct))); $('st-fill').style.width = `${p}%`;
  if (startWanted || window.__want) $('st-status').textContent = `Starting... ${p} %`; else if (text) $('st-status').textContent = text;
}
function requestStart(action) { if (action) startAction = action; startWanted = true; if (startReady) enterGame(); else { const g = $('st-go'); g.disabled = true; g.textContent = 'Starting...'; } }
function enterGame() {
  if (startEntered || startEl.style.display === 'none') return; startEntered = true; startEl.classList.add('leaving'); setTimeout(() => { startEl.style.display = 'none'; }, 380);
  Promise.resolve((startAction || startPlay)()).catch((e) => console.warn('start failed', e));
}
function renderStartStats() {
  const lv = levelOf(store.xp), sn = streakNow(), d = daysToExam(), due = store.dueReviews().length, parts = [`Level ${lv.lv} ${lv.rank}`, `${store.xp} XP`];
  if (sn.count) parts.push(`${sn.count}-day streak`); if (due) parts.push(`${due} respawn${due === 1 ? '' : 's'} due`); if (d > 0 && d < 500) parts.push(`${d} days to the exam`);
  $('st-stats').innerHTML = parts.map((p) => `<span>${p}</span>`).join('');
}
const STEPS_PER_SECOND = 144; // QM simulation steps per second at speed 1x (one run takes about 10 s)

// Courses: content folder, optional 3D set piece module (null = the QM bridge exhibit of the world itself)
const ALL = [
  { id: 'qm', dir: 'qm', name: 'Quantum Mechanics', bridge: true, module: './rooms/qm.js' },
  { id: 'solid-state', dir: 'solid-state', name: 'Solid State Physics', bridge: false, module: './rooms/solid-state.js' },
  { id: 'astrophysics', dir: 'astrophysics', name: 'Astrophysics', bridge: false, module: './rooms/astrophysics.js' },
];
const COURSES = ALL.filter((c) => !isShelved(c.id)); // shelved courses (Profile: courses this semester) are not loaded at all
// Console groups in a room, in study order
const GROUPS = [
  { key: 'lesson', label: 'LIBRARY', types: ['lesson'], blurb: 'Theory and intuition cards with check questions' },
  { key: 'lab', label: 'EXPERIMENTS', types: ['lab'], blurb: 'Interactive simulations: change something, remove a term, see what happens' },
  { key: 'quiz', label: 'QUIZ HALL', types: ['quiz'], blurb: 'Exam-style multiple choice (quick fights)' },
  { key: 'sheet', label: 'EXERCISE SHEETS', types: ['derive'], sheet: true, blurb: 'Your weekly exercise sheets, question by question, with hints and the official solution' },
  { key: 'derive', label: 'DERIVATION DESK', types: ['derive'], blurb: 'Derivations on paper, step by step' },
  { key: 'book', label: 'BOOK EXERCISES', types: ['derive'], book: true, blurb: 'Every end-of-chapter exercise of the textbook, on paper, with a worked solution' },
  { key: 'station', label: 'STATIONS', types: ['predict-observe', 'sandbox'], blurb: 'Predict, watch the simulation, explain' },
  { key: 'fight', label: 'FIGHTS', types: ['calc'], blurb: 'Calculation fights: equations first, numbers last' },
  { key: 'sim', label: 'PHET SIMULATIONS', types: ['calc', 'derive', 'quiz'], sim: true, blurb: 'Exercises with an online PhET simulation (best on a PC)' },
  { key: 'boss', label: 'BOSS GATE', types: ['boss'], blurb: 'Old exam problems on paper under the timer' },
];

let bridgeOn = false; // is the QM bridge exhibit the 3D content of the current room?
let holos = null, world, player, course, room, set = null, current = null, unmountPanel = null, dueTarget = null, tut = null, overlay = null;
const sheetShift = new Map(); // sheet -> days added to its due date (see sheetDue)
let sheetsByCourse = {}; // course id -> {title, sheets: [{n, title, due, questions: [{q, title, room, related, enc}]}]}
const readingPacks = []; // {probe, base, label, links} from content extras
let catalog = [], encIndex = new Map(), codexByCourse = {}, groups = [], linksData = [], route = [], banks = {}, dayMissions = null, dayKey = '';
const examPacks = {}; let desk = null, deskArg = null, deskFlow = false; // the exam desk (desk.js): worked papers and the forecast per course; deskFlow: cards open full screen and close back to the desk
let inNexus = false, nexusFocusKey = null, summaryStart = null;
const modules = {};
const pb = { speed: 1, loop: false, paused: false };
let view = { variant: null, sim: null };
let runner = null;

// ================================================================ boot
async function boot() {
  setLandscapePref(false); // older versions stored a "lock sideways" choice and re-applied it on every visit: forget it
  if (params.get('orientation') === 'free') { try { screen.orientation.unlock(); } catch { /* ignore */ } }
  // Every file is requested at once (each url only once): on a phone each round trip costs 100-300 ms, so waiting for one file
  // before asking for the next made the start slow. The results are used in the same order as before.
  const cache = new Map(), fetchJson = (u) => { if (!cache.has(u)) cache.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); })); return cache.get(u); };
  const soft = (u) => fetchJson(u).catch(() => null); // optional files
  const syncP = initSync(), glossP = loadGlossary(); // the profile and the glossary load alongside the courses
  for (const u of ['content/manifest.json', 'content/radar.json', 'content/links.json', 'content/links-plain-1.json', 'content/links-plain-2.json', 'content/path.json', 'content/qm/forge.json', 'content/units-duel.json', 'content/qm/derivations.json', 'content/campaign.json']) soft(u);
  for (const c of COURSES) for (const f of ['hints', 'hints-2', 'blitz']) soft(`content/${c.dir}/${f}.json`);
  for (const c of COURSES) { soft(`content/${c.dir}/guides.json`).then((g) => addGuides(g)); soft(`content/${c.dir}/sheettext.json`).then((t) => addSheetText(t)); } // "Guide me" question paths (optional files)
  progress(3, 'Loading the courses...');
  const labsP = Promise.all(['labs', 'labs-qm', 'labs-solid-state', 'labs-astrophysics'].map((f) => soft(`content/${f}.json`)));
  const idxs = await Promise.all(COURSES.map((c) => fetchJson(`content/${c.dir}/index.json`))), roomTotal = idxs.reduce((n, i) => n + i.rooms.length, 0); let roomsGot = 0;
  // all rooms, extras and codices of all courses in parallel
  const roomsP = COURSES.map((c, ci) => Promise.all(idxs[ci].rooms.map(async (id) => { const r = await fetchJson(`content/${c.dir}/${id}.json`); progress(6 + 54 * (++roomsGot) / roomTotal); return r; })));
  const extrasP = COURSES.map((c, ci) => Promise.all((idxs[ci].extras || []).map((f) => fetchJson(`content/${c.dir}/${f}`).catch((err) => { console.warn('extra content failed', f, err.message); return null; }))));
  const examsP = COURSES.map((c, ci) => Promise.all([...(idxs[ci].exams || []).map((f) => soft(`content/${c.dir}/exams/${f}.json`)), idxs[ci].forecast ? soft(`content/${c.dir}/${idxs[ci].forecast}`) : null]));
  const workedP = COURSES.map((c, ci) => Promise.all((idxs[ci].worked || []).map((f) => soft(`content/${c.dir}/worked/${f}.json`))));
  const codexP = COURSES.map((c, ci) => (idxs[ci].codex ? fetchJson(`content/${c.dir}/${idxs[ci].codex}`) : Promise.resolve(null)));
  const labs = (await labsP).filter(Boolean).flatMap((x) => x.labs || []);
  progress(6, 'Loading the courses...');
  for (const [ci, c] of COURSES.entries()) {
    const idx = idxs[ci];
    const rooms = (await roomsP[ci]).map((r, i) => ({ ...r, slug: idx.rooms[i] }));
    for (const l of labs) { const [lc, ls] = l.room.split('/'); if (lc !== c.id) continue; const r = rooms.find((x) => x.slug === ls); if (!r) continue; let at = 0; r.encounters.forEach((e, i) => { if (e.type === 'lesson') at = i + 1; }); r.encounters.splice(at, 0, l.enc); }
    const extras = await extrasP[ci];
    for (const x of extras) {
      if (!x) continue;
      const place = (room, enc) => { const r = rooms.find((y) => y.slug === room); if (r) r.encounters.push(enc); };
      for (const it of x.items || []) place(it.room, it.enc);
      // exercise sheets: every question is an encounter in its room, the sheet list feeds the Sheets tab and the two-way links
      if (x.readings) readingPacks.push(x.readings);
      if (x.sheets) { sheetsByCourse[c.id] = { title: x.title, note: x.note, sheets: x.sheets, plan: !!x.plan }; for (const sh of x.sheets) if (Number.isFinite(x.dueShiftDays)) sheetShift.set(sh, x.dueShiftDays); for (const sh of x.sheets) for (const q of sh.questions) if (q.enc) place(q.room, q.enc); } // q.ref: the question is an existing encounter (resolved below)
    }
    { const wk = Object.assign({}, ...(await workedP[ci]).filter(Boolean).map((x) => x.worked || {})); for (const r of rooms) for (const e of r.encounters) if (wk[e.id]?.steps?.length === e.steps?.length) e.worked = wk[e.id]; }
    { const got = (await examsP[ci]).filter(Boolean), pack = { papers: got.flatMap((x) => (Array.isArray(x.types) ? [] : x.papers || [])), types: got.find((x) => x.types)?.types || [] };
      for (const x of got) for (const it of x.items || []) rooms.find((r) => r.slug === it.room)?.encounters.push(it.enc);
      const sols = Object.assign({}, ...got.map((x) => x.sol || {})); for (const r of rooms) for (const e of r.encounters) if (sols[e.id]) e.sol = sols[e.id];
      if (idx.exams) examPacks[c.id] = pack; }
    catalog.push({ ...c, region: idx.region, rooms });
    const bank = await soft(`content/${c.dir}/blitz.json`); if (bank) banks[c.id] = bank;
    const cx = await codexP[ci]; if (cx) codexByCourse[c.id] = cx;
    for (const r of rooms) for (const enc of r.encounters) encIndex.set(enc.id, { course: c.id, roomId: r.slug, enc });
    // sheets that reuse existing exercises (astro: the Choudhuri plan): point the question at the encounter, which now counts as a sheet question
    for (const sh of sheetsByCourse[c.id]?.sheets || []) { sh.questions = sh.questions.filter((q) => q.enc || encIndex.has(q.ref)); for (const q of sh.questions) if (!q.enc) { q.enc = encIndex.get(q.ref).enc; q.enc.sheet = true; } }
  }
  // reading packs: attach their links only if the pack is installed on this server (deploy/ch7pack.py); never blocks the boot
  for (const rp of readingPacks) fetch(rp.probe, { method: 'HEAD', cache: 'no-store' }).then((res) => {
    if (!res.ok) return;
    document.body.classList.add('has-' + rp.pack); // shows blocks that need the pack (the lecturer's questions in the reading cards)
    for (const [id, links] of Object.entries(rp.links)) { const e = encIndex.get(id)?.enc; if (e) e.read = { label: rp.label, links: links.map((l) => ({ label: l.label, href: rp.base + l.path })).concat(rp.chapter ? [{ label: 'the chapter with questions', href: rp.base + rp.chapter }] : []) }; }
  }).catch(() => {});
  progress(62, 'Loading the glossary...'); await glossP;
  progress(68, 'Loading your progress...'); await syncP; setExamDates(store.val('examDates', {})); renderStartStats();
  { const sh = (store.val('settings', {}) || {}).shelved; if (Array.isArray(sh) && setShelved(sh)) { location.reload(); return; } } // the profile (another device) shelved other courses: load those
  if (!shelvedCourses().length) store.pruneReviews(new Set(encIndex.keys())); // with a course shelved its cards are not loaded: keep their reviews
  progress(74, 'Loading drills and connections...');
  try { const mf = await fetchJson('content/manifest.json'); const ds = await Promise.all((mf.drills || []).map((cid) => { const c = catalog.find((x) => x.id === cid); return c ? fetchJson(`content/${c.dir}/drills.json`).then((d) => [cid, d]) : null; })); for (const x of ds) if (x) setDrillData(x[0], x[1]); if (mf.radar) drillData.radar = await fetchJson('content/radar.json'); } catch (e) { console.warn('drills not loaded', e.message); }
  try { linksData = (await fetchJson('content/links.json')).links; } catch { linksData = []; }
  try { cards.setNames((await fetchJson('content/formula-names.json')).names); } catch { /* optional: cards fall back to their labels */ }
  for (const f of ['links-plain-1', 'links-plain-2']) { try { const pl = await fetchJson(`content/${f}.json`); if (!pl) continue; for (const l of linksData) if (pl[l.id]) l.plain = pl[l.id]; } catch { /* optional */ } }
  for (const c of catalog) for (const f of ['hints', 'hints-2']) { try { const h = await fetchJson(`content/${c.dir}/${f}.json`); for (const r of c.rooms) for (const e of r.encounters) if (h[e.id]) e.hints = h[e.id]; } catch { /* optional */ } }
  try { route = (await fetchJson('content/path.json')).route; } catch { route = []; }
  try { forgeItems = (await fetchJson('content/qm/forge.json')).items; } catch { forgeItems = []; }
  try { unitsDuel = await fetchJson('content/units-duel.json'); } catch { /* optional */ }
  try { derivItems = (await fetchJson('content/qm/derivations.json')).items; } catch { derivItems = []; }
  try { campaign = createCampaign({ sprint: () => (params.has('test') && !params.has('desk') ? null : desk), openDesk: (k, arg) => { deskArg = arg; openOverlay(k); }, runMode: (step, done) => tower?.runStop(step, done), modesFor: (key) => { try { const p = questPools().byTopic.get(key); return p ? modesOf(p, key.split('/')[0]) : []; } catch { return []; } }, modeName: (m) => QMODES[m]?.name || m, modeVerb: (m) => QMODES[m]?.verb || '', blocking: () => blocking(),
    cfg: await fetchJson('content/campaign.json'), store, catalog, sheetsByCourse, encIndex, isLockedId: (id) => { const e = encIndex.get(id)?.enc; return !e || isLocked(e); },
    openQueue: (ids, label, startId) => { queueLabel = label || 'pile'; pileQueue = label ? ids : []; closeOverlay(true); openById(startId); player.enabled = true; }, toast, courseName: (id) => findCourse(id)?.name || id, sheetDue, M, onChange: () => refresh(), openCampaign: () => openOverlay('campaign'), setDungeon: (on) => document.body.classList.toggle('dungeon', !!on), forgeDue: () => forgeDue(forgeItems).length, nextDeriv: () => runDeriv(derivItems), mistakes, openTab: (t, arg) => { derivStart = t === 'derivs' ? arg || null : null; summaryStart = t === 'summary' ? arg || null : null; openOverlay('pile'); renderStudy(t); derivStart = null; summaryStart = null; }, openExam: (c) => { if (c) store.setVal('exam-course', c); closeOverlay(true); openOverlay('exam'); }, openMissions: () => openOverlay('missions'), openConnection: (k) => { closeOverlay(true); openConnections(k); }, go: (k) => { closeOverlay(true); if (k === 'quick') startQuick(); else if (k === 'codex') openCodex(); else if (k === 'nexus') { loadNexus({ silent: false }); player.enabled = true; } else if (k === 'map') openOverlay('map'); },
    missions: () => { const day = store.missionsOf(todayStr()); return todays().map((m) => ({ title: String(m.title || '').replace(/<[^>]+>/g, ''), done: !!day.done[m.id] })); },
    openTower: (cid) => { if (tower) { if (cid) tower.show(cid); openOverlay('tower'); } }, dayStreak: () => streakNow().count, radar: () => drillData.radar?.topics || (Array.isArray(drillData.radar) ? drillData.radar : []), links: () => linksData }); } catch (e) { console.warn('campaign unavailable', e); campaign = null; }
  desk = createDesk({ catalog, packs: examPacks, campaign: () => campaign, encIndex, sheetsByCourse, courseName: (id) => findCourse(id)?.name || id, estMin, isLocked: (id) => { const e = encIndex.get(id)?.enc; return !e || isLocked(e); }, refresh: () => refresh(),
    open: (id) => { closeOverlay(true); deskFlow = true; openById(id); player.enabled = true; }, openKind: (k, arg) => { deskArg = arg; openOverlay(k); } });
  try { initSideQuests(); } catch (e) { console.warn('side quests unavailable', e); }
  try { if (campaign) initTower(); } catch (e) { console.warn('tower unavailable', e); tower = null; }
  try { initHub(); } catch (e) { console.warn('hub unavailable', e); hub = null; }
  try { if (hub && tower) initTutorial(); } catch (e) { console.warn('tutorial unavailable', e); tutorial = null; }
  // Phase 3: one minimal HUD for everyone (hub button, level and XP, the gear); the old chip rows are gone
  document.body.classList.add('hudc');
  progress(88, 'Building the 3D world...'); await nextFrame();
  world = new World(canvas);
  player = new Player(canvas, world);
  if (touch) document.body.classList.add('touch');
  watchPanels();
  applySettings();
  initBreaks({ studySeconds: () => studyToday(), onStart: () => { try { player.unlock?.(); } catch { /* ignore */ } },
    onEnd: (m, full) => { toast(full ? `<b>Break over</b> (${m} min). Back to it${campaign ? `: ${campaign.chipText()}` : ''}. Press R for the run.` : `Break ended after ${m} min. Back to it.`, 6000); if (full) { sfx.right?.(); pulse('right'); } } });
  setXpHook(floatXp); watchAnswers([$('panel'), $('ov-body')]); window.addEventListener('encounter-done', () => setTimeout(() => checkGoal(true), 50));
  onSyncStatus(updateProfileChip);
  window.addEventListener('store-replaced', () => { try { refresh(); } catch (e) { console.warn(e); } }); // progress from another device arrived (merged)
  $('close').onclick = () => closePanel();
  const last0 = store.last, lastRoom = last0 && findRoom(last0.course, last0.room);
  if (lastRoom) { $('resume').style.display = ''; $('resume').textContent = `Continue in ${lastRoom.title}`; $('resume').onclick = (ev) => { ev.stopPropagation(); requestStart(async () => { player.enabled = true; await loadRoom(last0.course, last0.room, { silent: false }); if ($('tour-chip').style.display === 'none') player.lock(); }); }; }
  $('start-profile').textContent = `Profile: ${store.profile}`;
  $('st-profile').onclick = (ev) => { ev.stopPropagation(); requestStart(() => { player.enabled = true; openOverlay('profile'); }); };
  $('st-go').onclick = (ev) => { ev.stopPropagation(); requestStart(); };
  startEl.onclick = (ev) => { if (!ev.target.closest('#st-profile, #resume, #st-go, #st-run')) requestStart(); };
  // the top bar keeps only the hub button, level / XP and the gear (Phase 3); everything else is on the hub or behind a key
  $('btn-hub').onclick = () => (overlay === 'hub' ? closeOverlay() : openOverlay('hub'));
  $('side-cx').onclick = () => toggleCodex(); $('btn-fx').onclick = () => toggleCodex(); $('cx-close').onclick = () => closeCodex();
  $('ov-close').onclick = () => closeOverlay();
  $('debug-due').onclick = () => { store.makeAllDue(); refresh(); };
  $('debug-reset').onclick = () => { store.reset(); refresh(); };
  wirePlaybackBar();
  window.addEventListener('keydown', onKey);
  let downAt = null; canvas.addEventListener('mousedown', (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('click', (e) => {
    // in the tower's crypt a click on a door, a signboard or a portal opens it (a drag to look around is not a click)
    if (inTowerFloor && set?.pick && !blocking() && !(downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6)) {
      const r = canvas.getBoundingClientRect(), ndc = player.locked ? { x: 0, y: 0 } : { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 };
      const it = set.pick(ndc, world.camera); if (it) { tower.interact(it); return; }
    }
    if (!blocking() && !player.locked && player.enabled) player.lock();
  });
  // zoom on a PC (phones pinch or use their + / - buttons): the mouse wheel over the 3D view, the keys + / - (0 resets), and the
  // small + / - buttons in the corner. The same zoom as on the phone, remembered across visits.
  const zoomBy = (f) => world.setZoom(world.zoom * f);
  canvas.addEventListener('wheel', (e) => { if (blocking()) return; e.preventDefault(); zoomBy(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0018)); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target?.tagName || '') || document.getElementById('brk-view')?.classList.contains('on')) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd') { zoomBy(1.2); e.preventDefault(); } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { zoomBy(1 / 1.2); e.preventDefault(); } else if (e.code === 'Digit0' || e.code === 'Numpad0') { if (!current && !overlay) world.setZoom(1); } });
  { const z = document.createElement('div'); z.id = 'd-zoom'; z.innerHTML = '<button class="chip btn" title="Zoom in (mouse wheel, +)">+</button><button class="chip btn" title="Zoom out (mouse wheel, -)">&minus;</button>'; document.getElementById('hud').append(z);
    const [zi, zo] = z.querySelectorAll('button'); zi.onclick = () => zoomBy(1.25); zo.onclick = () => zoomBy(1 / 1.25); }
  document.addEventListener('pointerlockchange', () => $('hint').classList.toggle('dim', player.locked));
  if (params.has('debug')) document.body.classList.add('debug');
  const last = store.last, start = last && findRoom(last.course, last.room) ? last : { course: 'qm', room: params.has('test') ? 'tunneling-bridge' : 'wave-mechanics-basics' }; // tests rely on the bridge
  // the game opens in the Nexus (the browser tests open a room directly unless ?nexus is given)
  if (params.has('test') && !params.has('nexus')) await loadRoom(start.course, start.room, { silent: true });
  else await loadNexus({ silent: true });
  exposeTestApi();
  if (params.has('test')) { $('start').style.display = 'none'; player.enabled = true; if (params.has('tutorial')) startTutorial(); if (params.has('hub')) openOverlay('hub'); if (params.has('desk')) openOverlay('desk'); if (params.has('tour')) setTimeout(() => tutorial?.start(), 300); }
  $('xp').onclick = () => openLedger('stats'); $('xp').title = 'Your stats'; $('xp').style.cursor = 'pointer';
  $('btn-gear').onclick = () => (overlay === 'settings' ? closeOverlay() : openOverlay('settings'));
  $('reviews').onclick = () => { closeOverlay(true); if (dueTarget) openById(dueTarget); }; $('reviews').title = 'Open the first card that is due again';
  $('st-run').onclick = (ev) => { ev.stopPropagation(); requestStart(() => { player.enabled = true; if (campaign) campaign.startRun(); }); };
  // keys on the start screen: Enter (or Space) = the main button (today's run, or setting the campaign up), C = straight into the campaign
  document.addEventListener('keydown', (e) => {
    if (startEntered || startEl.style.display === 'none' || document.getElementById('theme-pick') || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); ($('st-run').style.display !== 'none' ? $('st-run') : $('st-go')).click(); }
    else if (e.code === 'KeyC') { e.preventDefault(); e.stopPropagation(); requestStart(() => { player.enabled = true; openLedger('today'); }); }
  }, true);
  // the keyboard-and-mouse layout on a device that has a touch screen: always offer the way back
  if (!touch && !lite && (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && innerWidth < 1000))) {
    const bt = $('back-to-touch'); bt.style.display = ''; bt.onclick = () => { setControlsChoice('touch'); reloadWithout('touch', 'controls'); };
  }
  if (lite) { document.body.classList.add('lite'); $('start').style.display = 'none'; player.enabled = true; if (!inNexus) await loadNexus({ silent: true }); setTimeout(() => openOverlay(desk?.on() ? 'desk' : 'hub'), 200); }
  else if (touch) {
    touchUI = initTouch({ player, canvas, act: () => { if (promptTarget && !blocking()) interact(promptTarget); }, fullscreen: toggleFullscreen, zoom: { get: () => world.zoom, set: (z) => world.setZoom(z) } });
    $('pb-replay').textContent = 'Replay';
    setupRotateHint();
  }
  // deep links (notifications): ?open=<exercise id> and/or ?room=<course>/<room>
  const deepOpen = params.get('open'), deepRoom = params.get('room');
  const spec = params.get('suggest');
  if (spec && !params.has('test')) { $('start').style.display = 'none'; player.enabled = true; setTimeout(() => showSuggest(spec), lite ? 450 : 50); }
  else if (params.has('run') && !params.has('test') && campaign) { $('start').style.display = 'none'; player.enabled = true; campaign.startRun(); }
  else if (params.has('quick') && !params.has('test') && !lite) { $('start').style.display = 'none'; player.enabled = true; startQuick(); }
  else if ((deepOpen || deepRoom) && !params.has('test') && !lite) {
    $('start').style.display = 'none'; player.enabled = true;
    try {
      if (deepRoom) { const [c, r] = deepRoom.split('/'); if (findRoom(c, r)) await loadRoom(c, r, { silent: false }); }
      if (deepOpen && encIndex.has(deepOpen)) await openById(deepOpen);
    } catch (e) { console.warn('deep link failed', e.message); }
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || params.has('sw') || /PhysicsRPG-Desktop/.test(navigator.userAgent))) navigator.serviceWorker.register('sw.js').catch(() => {}); // makes the page installable as an app
  if (campaign) { $('st-run').style.display = ''; $('st-run').textContent = campaign.isSetup() ? '\u25b6 Today\u2019s run' : '\u25b6 Set up my campaign'; document.querySelector('.st-card').classList.add('has-run'); $('st-go').textContent = 'Just walk around'; updateRunChips(); }
  try { const un = sessionStorage.getItem('rpg-updated'); if (un !== null) { sessionStorage.removeItem('rpg-updated'); setTimeout(() => toast(`Updated. ${un}`, 9000), 1500); } } catch { /* private mode */ }
  startReady = true; progress(100, ''); $('st-bar').classList.add('done'); $('st-status').textContent = '';
  if (startWanted || window.__want || (hub && !params.has('test') && !lite)) enterGame(); // Phase 3: no extra tap, the hub is the start screen
  // The frame loop must never stop: the next frame is scheduled first, an error in one frame is logged and skipped, and a watchdog restarts the loop if frames stop
  // while the page is visible. While a maximized panel (or a hidden tab) covers the 3D view nothing is drawn, which spares the phone's graphics memory.
  let lastT = performance.now(), loopId = 0, lastFrameAt = performance.now(), frameErrors = 0;
  // keep the scene centred in the part of the screen the panels leave free (the exhibit used to hide behind the exercise panel)
  let shiftKey = '';
  const updateShift = () => {
    const W = innerWidth, H = innerHeight; let l = 0, r = 0, t = 0, b = 0;
    for (const id of ['cx', 'side']) {
      const e = $(id); if (e.classList.contains('hidden') || e.classList.contains('max')) continue; const q = e.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue;
      if (q.width < W * 0.9) { if (q.left < 5) l = Math.max(l, q.right); else if (q.right > W - 5) r = Math.max(r, W - q.left); } else if (q.top < 5) t = Math.max(t, q.bottom); else if (q.bottom > H - 5) b = Math.max(b, H - q.top);
    }
    r = Math.max(0, Math.min(r, W * 0.7)); l = Math.max(0, Math.min(l, W * 0.7)); b = Math.max(0, Math.min(b, H * 0.7)); t = Math.max(0, Math.min(t, H * 0.7));
    const x = Math.round(W / 2 - (l + (W - r)) / 2), y = Math.round(H / 2 - (t + (H - b)) / 2), key = `${W}x${H}|${x}|${y}`; if (key === shiftKey) return; shiftKey = key;
    world.setShift(x, y);
  };
  const covered = () => document.hidden || $('side').classList.contains('max') || $('cx').classList.contains('max');
  const startLoop = () => {
    const id = ++loopId;
    const tick = (now) => {
      if (id !== loopId) return; requestAnimationFrame(tick); lastFrameAt = performance.now();
      try {
        if (testHooks.failFrames > 0) { testHooks.failFrames--; throw new Error('test: frame error'); }
        const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
        stepRunner(dt, now);
        touchUI?.update({ promptText: promptTarget && !blocking() ? $('prompt').textContent : null, flying: inNexus });
        tickStudy(dt); player.update(dt); world.update(dt); set?.update(dt, player.pos, world.camera); if (inTowerFloor) tower?.tick(dt, player.pos, promptTarget); holos?.update(dt, player.pos); if (inNexus) updateNexusCard(); updatePrompt();
        if (!lite && !covered()) {
          // an exercise that is only being read (no simulation, no experiment) lets the 3D view idle at a few frames a second
          const reading = (!!current?.enc && !(runner && !runner.finished) && !view.variant && !['lab', 'predict-observe', 'sandbox'].includes(current.enc.type) && !tut) || (inTowerFloor && !!document.querySelector('.tw-modal')); // a tower fight or stop modal: the crypt behind it idles too
          lastReading = reading; if (!quality || quality.shouldRender(now, { reading })) { updateShift(); world.render(player.camera); quality?.sample(now, now - lastDrawAt, { reading, hidden: document.hidden }); lastDrawAt = now; }
        }
      } catch (e) { lastT = now; if (frameErrors++ < 5) console.error('frame error (skipped)', e); }
    };
    requestAnimationFrame(tick);
  };
  window.__frames = () => loopId;
  setInterval(() => { if (!document.hidden && performance.now() - lastFrameAt > 2500) { console.warn('frame loop restarted'); startLoop(); } }, 2000);
  startLoop();
  // the phone can take back the graphics memory (long exercise, screen off): three.js asks for the context back, and if it does not come back the player can reload
  let glLostAt = 0; const banner = $('gl-banner');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glLostAt = performance.now(); });
  canvas.addEventListener('webglcontextrestored', () => { glLostAt = 0; banner.style.display = 'none'; world.resize(); });
  setInterval(() => { if (glLostAt && !document.hidden && performance.now() - glLostAt > 4000) banner.style.display = ''; }, 1000);
  $('gl-reload').onclick = () => location.reload();
  const releaseTouch = () => touchUI?.reset(); // a finger that vanished (system gesture, screen off) must not leave the stick or the look drag stuck
  document.addEventListener('visibilitychange', () => { releaseTouch(); if (!document.hidden && world.renderer.getContext().isContextLost()) glLostAt = glLostAt || performance.now() - 3000; });
  addEventListener('blur', releaseTouch); addEventListener('pagehide', releaseTouch);
}
const findCourse = (id) => catalog.find((c) => c.id === id);
const findRoom = (cid, rid) => findCourse(cid)?.rooms.find((r) => r.slug === rid);
const blocking = () => !!(current || overlay || tut || tower?.modalOpen());

function startPlay() {
  player.enabled = true;
  // the playable tutorial starts on the first launch (and whenever the Settings checkbox is ticked)
  const wantTut = tutorial && !params.has('test') && !lite && (!store.flag('tutorial-done') || (store.val('settings', {}) || {}).tutorial);
  if (desk?.on() && (!params.has('test') || params.has('desk'))) { openOverlay('desk'); return; }
  if (hub && !(params.has('test') && !params.has('hub'))) { openOverlay('hub'); if (wantTut) setTimeout(() => tutorial.start(), 400); return; }
  if (offerTour()) return; } // the hub is the start screen (Phase 3) // the mouse stays free: a click into the 3D view makes you the player
// The tour used to open by itself and block the screen for 5 taps. Now it is a small offer on the first visit of the Nexus and of each room.
function offerTour() {
  const chip = $('tour-chip'); clearTimeout(offerTour.t); chip.style.display = 'none';
  const key = `tutorial:${room.id}`; if (store.flag(key) || params.has('test') || lite || tut) return false;
  const hide = (seen) => { chip.style.display = 'none'; if (seen) store.setFlag(key); };
  $('tour-go').onclick = () => { hide(false); startTutorial(); }; $('tour-x').onclick = () => hide(true);
  chip.style.display = ''; offerTour.t = setTimeout(() => hide(false), 20000); return true;
}

// (rooms below)
// ================================================================ the Nexus (main hub)
const NEXUS_ROOM = {
  id: 'nexus', slug: 'hub', title: 'The Nexus', topics: [], encounters: [], sources: [],
  intro: 'The map of everything you study.',
  tutorial: [
    { title: 'The Nexus: a map of everything', look: { x: 0, z: -40, pitch: 0.1 }, html: '<p>Every <b>galaxy</b> is a course, every <b>star</b> a room. The ring around a star shows your progress (gold = cleared), a <span class="due">red pulse</span> means a respawn is due, a tall <b>light beam</b> marks the room recommended next.</p>' },
    { title: 'Flying', look: { x: -36, z: -8, pitch: 0.05 }, html: '<p><b>W A S D</b> fly in the direction you look, <b>Space</b> up, <b>C</b> down, <b>Shift</b> fast, mouse to look. Fly close to a star to read what is in the room and what it connects to; press <b>E</b> to fly in. <b>N</b> brings you back here from any room, <b>M</b> opens the list.</p>' },
    { title: 'Each galaxy has a living exhibit', look: { x: 36, z: -8, pitch: 0.0 }, html: '<p>In the cores: a <b>ripple tank</b> (two coherent sources interfere, $I\\propto|\\psi_1+\\psi_2|^2$), a <b>crystal with its Fermi sphere</b> ($k_F=(3\\pi^2n)^{1/3}$) and a <b>rotating galaxy</b> with a flat rotation curve ($\\omega=v/r$). They are the core ideas of the three courses.</p>' },
    { title: 'Beams connect the topics', look: { x: 0, z: -26, pitch: 0.12 }, html: '<p>Curved beams with travelling pulses connect topics <i>across</i> courses: tunnelling lets the Sun fuse hydrogen, the Fermi gas of a metal is the white dwarf, phonons are quantised oscillators, the 21 cm line is spin addition. Fly next to a white diamond on a beam to read why. The thin straight lines are the study order inside a course.</p>' },
    { title: 'Where to start', look: { x: -36, z: -8, pitch: 0.05 }, html: '<p><b>Guide mode</b> (button at the top, on by default) shows exactly one next step: follow the <b>gold beam</b> to the next room, and inside a room the pulsing console holds your next task. Learn there, then press <b>N</b> to come back and watch the map fill in. Cross-links are great revision: if you cannot say why a beam exists, revisit both rooms.</p>' },
  ],
};
const NEXUS_COURSE = { id: 'nexus', name: 'The Nexus', region: 'The Nexus', bridge: false, module: null, rooms: [NEXUS_ROOM] };
// ---- guided route: one recommended next step at a time (can be switched off with the Guide button)
const guideOn = () => !store.flag('guide-off');
const GUIDE_SKIP = ['sandbox', 'boss']; // never forced by the guide
// the core of a room: what opens the door, fills the progress rings and is followed by the guide (book exercises are optional extra practice)
const core = (e) => e.type !== 'sandbox' && !e.book && !e.sim && !e.sheet;
function routeDone(r) { const es = r.encounters.filter((e) => !['sandbox', 'boss', 'lab'].includes(e.type) && core(e)); return !es.length || es.filter(passed).length / es.length >= 0.75; }
function nextRouteStep() {
  for (const item of route) {
    const [c, slug] = item.key.split('/'), r = findRoom(c, slug); if (!r || routeDone(r)) continue;
    const enc = r.encounters.find((e) => !GUIDE_SKIP.includes(e.type) && core(e) && !store.isSolved(e.id) && !isLocked(e)) || r.encounters.find((e) => core(e) && !store.isPassed(e.id) && !isLocked(e));
    return { course: c, slug, room: r, enc, why: item.why, key: item.key };
  }
  return null;
}
const FLAGS = ['book', 'sim', 'sheet'];
const inGroup = (g, e) => g.types.includes(e?.type) && FLAGS.every((f) => !!g[f] === !!e?.[f]); // book, simulation and sheet exercises have their own consoles
const groupOf = (enc) => GROUPS.find((g) => inGroup(g, enc));
function roomKeysDue() { const s = new Set(); for (const id of store.dueReviews()) { const r = encIndex.get(id); if (r) s.add(`${r.course}/${r.roomId}`); } return s; }
function roomsRecommended() {
  const s = new Set();
  if (guideOn()) { const n = nextRouteStep(); if (n) s.add(n.key); return s; }
  for (const c of catalog) { let best = null, bf = 2; for (const r of c.rooms) { const p = roomProgress(r), f = p.total ? p.done / p.total : 1; if (f < 1 && f < bf) { bf = f; best = r; } } if (best) s.add(`${c.id}/${best.slug}`); }
  return s;
}
async function loadNexus({ silent = false } = {}) {
  closePanel(true); closeOverlay(true); closeCodex(); leaveTowerFloor();
  runner = null; view = { variant: null, sim: null };
  disposeSet();
  inNexus = true; nexusFocusKey = null;
  course = NEXUS_COURSE; room = NEXUS_ROOM; groups = []; bridgeOn = false;
  world.clearTerminals(); world.setMode('hub'); world.setBridgeVisible(false);
  setGlossaryCourse('qm');
  set = buildNexus(world, { catalog, links: linksData, progress: (r) => { const p = roomProgress(r); return p.total ? p.done / p.total : 0; }, dueRooms: roomKeysDue(), recommended: roomsRecommended() });
  $('region').textContent = 'The Nexus'; $('room-title').textContent = 'overview of all topics';
  $('sources').textContent = ''; $('hint').textContent = 'WASD fly · mouse look · Space up · C down · Shift fast · E enter a star · M map · B formulas';
  player.flying = true; player.enabled = player.enabled || params.has('test');
  player.teleport(0, 22, 0, -0.04, 7);
  updateBar(); refresh();
  if (!silent && player.enabled) offerTour();
}
function goNexus() { warpTo(() => loadNexus({ silent: false })); }
function warpTo(fn) {
  const w = $('warp'); w.classList.add('on');
  setTimeout(async () => { await fn(); setTimeout(() => w.classList.remove('on'), 120); }, 280);
}
function updateNexusCard() {
  const f = set?.focus, card = $('nx-card');
  const key = f?.node ? f.node.key : f?.link ? `${f.link.a.key}|${f.link.b.key}` : null;
  if (key === nexusFocusKey) return;
  nexusFocusKey = key;
  if (!key || tut) { card.style.display = 'none'; document.body.classList.remove('nx-card-on'); return; }
  const course = (id) => (NEXUS_STYLE[id]?.name || id).toLowerCase();
  let html = '';
  const tex = (t) => { try { return katex.renderToString(t, { displayMode: true, throwOnError: false, strict: 'ignore' }); } catch { return ''; } };
  if (f.node) {
    const n = f.node, es = n.room.encounters.filter((e) => core(e)), done = es.filter((e) => store.isPassed(e.id)).length;
    const nb = set.neighbours(n);
    html = `<h3>${n.room.title}</h3><div class="src">${course(n.course)} · ${done} / ${es.length} done${n.due ? ' · <b class="due">respawn due</b>' : ''}${n.rec ? ' · <b style="color:var(--warn)">recommended next</b>' : ''}</div>
      <p>${(n.room.intro || '').replace(/<[^>]+>/g, '').slice(0, 230)}${(n.room.intro || '').length > 230 ? '…' : ''}</p>
      ${nb.length ? `<h4>Connections (${nb.length})</h4><ul>${nb.slice(0, 5).map(({ other, link }, i) => `<li><button class="link lkopen" data-lkopen="${i}"><b>${link.title}</b> with <i>${other.room.title}</i> (${course(other.course)})</button></li>`).join('')}</ul><button class="chip btn" data-allconn="${n.key}">Open all ${nb.length} in detail</button>` : ''}
      <div class="src">[E] to fly in</div>`;
  } else {
    const l = f.link;
    html = `${linkCardHtml(l, { compact: true })}<div class="src">${l.a.room.title} (${course(l.a.course)}) ↔ ${l.b.room.title} (${course(l.b.course)})</div><div class="src"><b>[E] read the full explanation: equations, dictionary, experiment</b></div>`;
  }
  card.innerHTML = M(html); card.style.display = ''; document.body.classList.add('nx-card-on');
  if (f.node) { const nbs = set.neighbours(f.node); card.querySelectorAll('[data-lkopen]').forEach((b) => (b.onclick = () => openLinkPanel(nbs[+b.dataset.lkopen].link))); card.querySelectorAll('[data-allconn]').forEach((b) => (b.onclick = () => openConnections(b.dataset.allconn))); }
}

// remove the current 3D set piece (nexus, course exhibit) from the scene completely
function disposeSet() {
  if (holos) { holos.dispose(); holos = null; }
  if (!set) return;
  if (set.dispose) set.dispose();
  else { world.scene.remove(set.group); set.group.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m && !Array.isArray(m)) m.dispose?.(); }); }
  set = null;
}
// ================================================================ rooms
async function loadRoom(courseId, roomId, { silent = false } = {}) {
  closePanel(true); closeOverlay(true); leaveTowerFloor();
  runner = null; view = { variant: null, sim: null };
  inNexus = false; nexusFocusKey = null; player.flying = false; world.setMode('room'); $('nx-card').style.display = 'none'; document.body.classList.remove('nx-card-on');
  course = findCourse(courseId); room = findRoom(courseId, roomId);
  store.setLast({ course: courseId, room: roomId });
  setGlossaryCourse(courseId);
  // 3D scene: QM bridge or this course's set piece
  disposeSet();
  world.resetEnvironment(); world.setRegion(courseId);
  // QM rooms show the tunnelling bridge only if the room says exhibit: "bridge"; any other room builds its own set piece
  bridgeOn = room.exhibit ? room.exhibit === 'bridge' : course.bridge && !course.module;
  world.setBridgeVisible(bridgeOn);
  if (bridgeOn) world.clearSim();
  else if (course.module) {
    try { modules[course.id] ??= await import(course.module); set = modules[course.id].buildRoom(world, room); }
    catch (err) { console.warn(`no 3D set piece for ${room.id}: ${err.message}`); set = null; }
  }
  try { holos = buildLabHolos(world, room); } catch (err) { console.warn('lab holograms failed', err.message); holos = null; }
  // consoles: one per group present in this room
  world.clearTerminals();
  groups = GROUPS.map((g) => ({ ...g, id: `${room.id}:${g.key}`, items: room.encounters.filter((e) => inGroup(g, e)) })).filter((g) => g.items.length);
  const n = groups.length;
  groups.forEach((g, i) => { g.terminal = world.addTerminal(g, (i - (n - 1) / 2) * 2.1, g.label); });
  $('region').textContent = course.region; $('room-title').textContent = room.title;
  $('sources').innerHTML = 'Sources: ' + (room.sources || []).map((s) => `${s.file.split('/').pop()} (${s.where})`).join('; ');
  if (codexOpen) buildCodex();
  $('hint').textContent = bridgeOn ? 'WASD move · E interact · H Camp · Q quick session · B formulas · Esc frees mouse / closes · Space pause, Shift+R replay, O loop, [ ] speed, L labels' : 'WASD move · E interact · H Camp · Q quick session · B formulas · Esc frees mouse / closes';
  const ci = course.rooms.indexOf(room), nextRoom = course.rooms[ci + 1];
  world.setDoorSign(['MAP / NEXT ROOM', nextRoom ? nextRoom.title : 'last room of this region']);
  updateBar(); refresh();
  if (silent) player.pos.y = 1.7;
  if (!silent) { player.teleport(0, 8.0, 0, 0); if (player.enabled) offerTour(); }
}

// ================================================================ state shown in the world and HUD
const isLocked = (enc) => !!enc.requires && !store.isPassed(enc.requires);
const passed = (enc) => store.isPassed(enc.id);
const roomProgress = (r) => { const es = r.encounters.filter((e) => core(e)); return { done: es.filter((e) => store.isPassed(e.id)).length, total: es.length }; };
function refresh() {
  { const lv = levelOf(store.xp); $('xp').innerHTML = `<b class="hx-lv">${lv.lv}</b><span class="hx-xp">${store.xp} XP</span><span class="hx-st">${ic('flame')} ${streakNow().count}</span>`; }
  if (campaign) { try { const cs = JSON.stringify(campaign.stat()); if (cs !== JSON.stringify(store.val('campaignStat', null))) store.setVal('campaignStat', JSON.parse(cs)); } catch (e) { console.warn('campaign stat', e); } }
  if (campaign) { if (campaign.onProgress() && (store.markActiveDay(todayStr(), yesterdayStr(), dayBeforeYesterdayStr()), true)) setTimeout(() => { if (!current || $('panel').querySelector('#result .msg')) { toast('Run complete. Well done.'); sfx.goal(); } openOverlayWhenFree('campaign'); setTimeout(runAchievements, 2500); }, 900); updateRunChips(); }
  const due = store.dueReviews();
  $('reviews').textContent = `Respawns due: ${due.length}`;
  $('reviews').classList.toggle('review', due.length > 0);
  world.setPortalDue(due.length);
  if (room && !inNexus && !inTowerFloor) { // the room looks overrun until its exercises are done: darker and redder while reviews of its cards are due
    const cs = room.encounters.filter((e) => core(e) && e.type !== 'boss'), left = cs.length ? 1 - cs.filter(passed).length / cs.length : 0, key = `${course.id}/${room.slug}`;
    const overdue = !!campaign?.isSetup() && campaign.roomOverdue(course.id, room.slug);
    const kept = meanRetention(cs.filter(passed).map((e) => e.id), store.val('mem', {}) || {}, store.snapshot.solved); // what you passed here fades: the room is slowly overrun again
    world.setThreat(Math.max(left * (overdue ? 1 : 0.3), kept === null ? 0 : (1 - kept) * 0.8 * (1 - left)));
    const rec = store.val('reclaimed', {}) || {};
    if (cs.length && left === 0 && !rec[key]) { store.setVal('reclaimed', { ...rec, [key]: Date.now() }); toast(`<b>${room.title}</b> reclaimed: every exercise of this room is done.`); world.successEffect(); sfx.goal(); }
  }
  dueTarget = due.find((id) => encIndex.has(id)) || null;
  for (const g of groups) {
    const es = g.items.filter((e) => e.type !== 'sandbox'), done = es.filter(passed).length;
    const hasReview = g.items.some((e) => store.hasReview(e.id));
    const status = hasReview ? 'review' : es.length && done === es.length ? 'done' : 'new';
    world.setTerminalStatus(g.terminal, status, false, es.length ? `${done} / ${es.length} done${hasReview ? ', respawn due' : ''}` : 'open');
  }
  const cleared = room.encounters.filter((e) => core(e)).every(passed);
  world.setDoorOpen(cleared || room.encounters.some((e) => e.unlocks && passed(e)));
  const next = room.encounters.find((e) => core(e) && !store.isSolved(e.id) && !isLocked(e));
  const gs = guideOn() ? nextRouteStep() : null;
  updateProfileChip(); updatePileChip();
  if (hub?.isOpen() && overlay === 'hub') hub.render();
  for (const g of groups) g.terminal.guide = !!(gs && gs.slug === room.slug && gs.course === course.id && gs.enc && g.items.includes(gs.enc));
  // with a campaign the guide follows today's run (the fixed route would contradict it)
  const runGuide = (() => { try { if (!campaign?.isSetup?.()) return null; const { r, st, complete } = campaign.runInfo(); if (complete) return 'Today\u2019s run is done. Anything more is a bonus: the campaign (C) offers another run.';
    const i = r.stops.findIndex((x, k) => st[k] === 'open' && !(x.action && x.kind !== 'mock')); if (i < 0) return null; const e = encIndex.get(r.stops[i].id)?.enc;
    return `Today\u2019s run, next stop: ${e ? String(e.title).replace(/<[^>]+>/g, '').replace(/\$/g, '') : r.stops[i].why || r.stops[i].kind} (press R).`; } catch { return null; } })();
  $('objective').textContent = dueTarget ? 'A respawn is due: step into the review portal (west end).' : runGuide ? runGuide
    : gs ? (gs.slug === room.slug && gs.course === course.id && gs.enc ? `Guide: ${groupOf(gs.enc)?.label} console (pulsing) → ${gs.enc.title}` : `Guide: next room is "${gs.room.title}": ${gs.why}. Press N for the Nexus and follow the gold beam, or M.`)
    : next ? `Next: ${next.title}` : 'Room cleared. Walk to the east door (or press Shift+M) to travel to the next room.';
  const p = roomProgress(room); $('room-progress').textContent = `${p.done} / ${p.total}`;
  if (inNexus && guideOn() && nextRouteStep()) { /* objective set below */ }
  if (inNexus) { const all = catalog.flatMap((c) => c.rooms), t = all.reduce((s, r) => s + roomProgress(r).total, 0), d = all.reduce((s, r) => s + roomProgress(r).done, 0); $('room-progress').textContent = `${d} / ${t} overall`; const gs2 = guideOn() ? nextRouteStep() : null; $('objective').textContent = dueTarget ? 'A respawn is due (red pulse). [E] on a star flies in.' : gs2 ? `Guide: fly to the gold beam: "${gs2.room.title}": ${gs2.why}. [E] flies in.` : 'Fly through the Nexus: every star is a room, beams connect the topics. [E] on a star enters it.'; }
}

// ================================================================ connections (what exactly is connected)
const LEVELS = { 'same-equation': 'same equation', analogy: 'analogy', application: 'application', prerequisite: 'prerequisite' };
const courseName = (id) => (NEXUS_STYLE[id]?.name || id).toLowerCase();
function linkCardHtml(link, { compact = false } = {}) {
  const d = link.data || link, A = link.a, B = link.b, an = A?.room?.title ?? '', bn = B?.room?.title ?? '';
  const tex = (t) => { try { return katex.renderToString(t, { displayMode: true, throwOnError: false, strict: 'ignore' }); } catch { return ''; } };
  if (compact || !d.sideA) return `<h3>${d.title || link.title}</h3>${link.tex || d.tex ? tex(link.tex || d.tex) : ''}<p>${d.intuition || d.why || link.why || ''}</p>`;
  const plain = d.plain ? `<div class="lk-plain"><div class="lk-plain-h">In plain words</div><p>${d.plain.story}</p>${d.plain.example ? `<p><b>A concrete picture.</b> ${d.plain.example}</p>` : ''}${d.plain.remember ? `<p class="lk-rem"><b>Remember:</b> ${d.plain.remember}</p>` : ''}</div>` : '';
  const side = (s, name) => `<div class="lk-side"><div class="lk-ctx"><b>${name}</b><br>${s.context || ''}</div>${s.tex ? tex(s.tex) : ''}</div>`;
  return `<h3>${d.title} <span class="tag">${LEVELS[d.level] || d.level || 'connection'}</span></h3>${plain}<details class="lk-tech"${d.plain ? '' : ' open'}><summary>${d.plain ? 'The equations side by side, when it holds, what you can measure' : 'Details'}</summary>
    <div class="lk-sides">${side(d.sideA, an)}<div class="lk-arrow">↔</div>${side(d.sideB, bn)}</div>
    ${d.map?.length ? `<table class="lk-map"><tr><th>${an}</th><th>${bn}</th></tr>${d.map.map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</table>` : ''}
    ${d.regime ? `<p><b>When it holds.</b> ${d.regime}</p>` : ''}${d.experiment ? `<p><b>What you can see or measure.</b> ${d.experiment}</p>` : ''}${d.intuition ? `<p><b>The picture.</b> ${d.intuition}</p>` : ''}${d.exam ? `<p class="src"><b>In exams:</b> ${d.exam}</p>` : ''}</details>`;
}
function linkKey(l) { return `${l.a.key}|${l.b.key}`; }
function openLinkPanel(link) {
  store.setVal('stats', { ...(store.val('stats', {}) || {}), links: ((store.val('stats', {}) || {}).links || 0) + 1 }); runAchievements();
  closePanel(true); current = { link }; player.unlock(); $('side').classList.remove('hidden');
  $('panel').innerHTML = M(`${linkCardHtml(link)}<div class="row"><button class="go" data-go="${link.a.key}">Fly to ${link.a.room.title}</button><button class="go" data-go="${link.b.key}">Fly to ${link.b.room.title}</button></div>`);
  $('panel').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const [c, s] = b.dataset.go.split('/'); closePanel(true); warpTo(() => loadRoom(c, s, { silent: false })); }));
}
// the Connections panel of a room: every link touching this room, each as a full card
// Connections between topics. key = a room ('course/slug'): its connections; key = null: every connection of all topics (the Nexus overview).
const linkItem = (l) => { const [ac, as] = l.a.split('/'), [bc, bs] = l.b.split('/'), ra = findRoom(ac, as), rb = findRoom(bc, bs); return ra && rb ? { ...l, a: { key: l.a, course: ac, room: ra }, b: { key: l.b, course: bc, room: rb }, data: l } : null; };
function openConnections(key = null) {
  const here = key, items = linksData.filter((l) => !here || l.a === here || l.b === here).map(linkItem).filter(Boolean), lazy = !here && items.length > 6; // many cards: typeset a card when it is opened
  const title = here ? findRoom(...here.split('/'))?.title : null;
  closePanel(true); current = { connections: true }; player.unlock(); $('side').classList.remove('hidden');
  const sum = (l) => { const other = here ? (l.a.key === here ? l.b : l.a) : null; return here ? `<b>${l.title}</b> \u2194 ${other.room.title} <span class="src">(${courseName(other.course)})</span>` : `<b>${l.title}</b> <span class="src">${l.a.room.title} (${courseName(l.a.course)}) \u2194 ${l.b.room.title} (${courseName(l.b.course)})</span>`; };
  const go = (l) => (here ? `<button class="link" data-go="${(l.a.key === here ? l.b : l.a).key}">fly to ${(l.a.key === here ? l.b : l.a).room.title}</button>` : `<button class="link" data-go="${l.a.key}">fly to ${l.a.room.title}</button> <button class="link" data-go="${l.b.key}">fly to ${l.b.room.title}</button>`);
  $('panel').innerHTML = M(`<h2>${here ? `Connections of "${title}"` : 'All connections'}</h2><p class="src">${items.length} link${items.length === 1 ? '' : 's'} ${here ? 'to other topics' : 'between the topics of the three courses'}. Open one to see exactly which equations correspond, in which situation, and what it means for experiments and intuition.</p>` +
    (items.length ? items.map((l, i) => `<details class="deriv-d" data-lk="${i}" ${!lazy && i === 0 ? 'open' : ''}><summary>${sum(l)}</summary><div class="lk-body">${lazy ? '' : linkCardHtml(l)}</div>${go(l)}</details>`).join('') : '<p>No connections defined for this room yet.</p>'));
  if (lazy) $('panel').querySelectorAll('details[data-lk]').forEach((d) => d.addEventListener('toggle', () => { const body = d.querySelector('.lk-body'); if (d.open && !body.innerHTML) body.innerHTML = M(linkCardHtml(items[+d.dataset.lk])); }));
  $('panel').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const [c, s] = b.dataset.go.split('/'); closePanel(true); warpTo(() => loadRoom(c, s, { silent: false })); }));
}
// the connections the player is looking at: the room they are in, the star they face in the Nexus, or all of them
const connectionsHere = () => openConnections(inNexus ? set?.focus?.node?.key ?? null : `${course.id}/${room.slug}`);
// ================================================================ profile, settings, achievements, study time
function applySettings() {
  setExamDates(store.val('examDates', {}));
  const s = { sens: 1, quality: 'auto', sound: false, haptics: true, goal: 'normal', ...(store.val('settings', {}) || {}) };
  configureFeedback({ sound: !!s.sound, haptics: s.haptics !== false });
  quality ||= createQuality({ setPixelRatio: (r) => { world.renderer.setPixelRatio(r); world.resize(); } });
  if (!Object.getOwnPropertyDescriptor(world, 'lowGfx')) Object.defineProperty(world, 'lowGfx', { get: () => ['low', 'minimal'].includes(quality?.level) }); // the tower crypt reads it: one torch light, no dust
  player.sens = s.sens; quality.setMode(params.get('quality') || (params.has('test') ? 'high' : s.quality)); // tests draw every frame unless they ask for a level
}
const lowGfxOn = () => ['low', 'minimal'].includes((store.val('settings', {}) || {}).quality);
function updateProfileChip() {
  const el = $('btn-profile'); if (!el) return; const ok = sync.available && /saved/.test(sync.status) && !sync.offline;
  el.textContent = `${store.profile} · ${sync.available ? (ok ? 'saved' : sync.offline ? 'offline \u00b7 saved here' : sync.status) : 'browser only'}`;
  el.classList.toggle('review', !sync.available || /error/.test(sync.status)); el.title = `Profile "${store.profile}": ${sync.status}`;
}
const studyToday = () => store.activeSecondsOn(todayStr());
// Active study time = time spent working on exercises, not time with the game open: an exercise is open (lesson, quiz, experiment, derivation, fight,
// station, boss, a mission quiz), or the exam hall, or a practice tab (drills, mixed practice, Feynman, calibration), AND you used the screen or keyboard
// in the last 5 minutes (20 for derivations, bosses and the exam hall: they are done on paper). The working tabs of the study hub count too. Reading the script and the sheets tab count too (20 min idle limit, reading needs few clicks). Menus, maps, lists, formulas and reading connections do not count.
let studyAcc = 0, lastInput = performance.now();
const IDLE_MS = params.has('test') && params.get('idle') ? +params.get('idle') : 5 * 60e3, IDLE_PAPER_MS = params.has('test') && params.get('idle') ? +params.get('idle') : 20 * 60e3;
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'input']) addEventListener(ev, () => { lastInput = performance.now(); }, { capture: true, passive: true });
function activelyStudying() {
  if (document.hidden || onBreak()) return false;
  const paper = (current?.enc && ['derive', 'boss'].includes(current.enc.type)) || overlay === 'exam' || (overlay === 'pile' && ['derivs', 'script', 'sheets'].includes(studyTab)); // paper or reading: few clicks
  if (performance.now() - lastInput > (paper ? IDLE_PAPER_MS : IDLE_MS)) return false;
  return !!current?.enc || overlay === 'exam' || (overlay === 'pile' && STUDY_TABS.includes(studyTab));
}
// study-hub tabs where you actually work (derivations, formula forge, units duel, summaries, mistakes, drills...): they count like exercises
const STUDY_TABS = ['script', 'sheets', 'drills', 'mix', 'feynman', 'calib', 'derivs', 'forge', 'units', 'summary', 'mistakes'];
// What the time goes to (course + kind), so Questboard can show it per course and per kind of work.
const KIND_OF_TYPE = { lesson: 'lesson', quiz: 'quiz', derive: 'derivation', calc: 'calculation', lab: 'experiment', sandbox: 'experiment',
  'predict-observe': 'station', boss: 'exam-problem' };
function studyTagNow() {
  if (overlay === 'exam') return { course: store.val('exam-course', null), kind: 'exam-hall' };
  const e = current?.enc;
  if (e) {
    const kind = e.sheet ? 'sheet' : e.book ? 'book' : e.sim ? 'simulation' : e.synthetic ? 'mission' : (KIND_OF_TYPE[e.type] || e.type || 'other');
    return { course: encIndex.get(e.id)?.course || e.course || null, kind };
  }
  if (overlay === 'pile') return { course: studyTab === 'derivs' ? 'qm' : null, kind: { drills: 'drills', mix: 'mixed-practice', feynman: 'explain-it', calib: 'calibration', derivs: 'derivation', forge: 'formula-forge', units: 'units-duel', summary: 'summary', mistakes: 'mistakes', script: 'script-reading', sheets: 'sheet' }[studyTab] || studyTab };
  return { course: null, kind: 'other' };
}
let lastStudyAt = performance.now(), studyTag = null;
function flushStudy() { if (studyAcc >= 1) store.addActive(Math.round(studyAcc), studyTag); studyAcc = 0; }
// time on each card (active study seconds, the same measure as the study time): when a card is finished, its measured time over its
// planned time updates your pace for that kind of card (flags.pace {kind: {f, n}}), which the runs use for their estimates
const encSec = {}; let encSecId = null;
function notePace(id) {
  const ref = encIndex.get(id); if (!ref) return; const sec = (encSec[id] || 0) + ((store.val('encSec', {}) || {})[id] || 0); delete encSec[id];
  { const all = { ...(store.val('encSec', {}) || {}) }; if (all[id]) { delete all[id]; store.setVal('encSec', all); } }
  if (sec < 60) return; // opened and finished at once (done on paper before, or a misclick): says nothing about the pace
  const kind = paceKind(ref.enc), ratio = Math.min(5, Math.max(0.3, sec / 60 / baseMin(ref.enc)));
  const pace = { ...(store.val('pace', {}) || {}) }, p = pace[kind] || { f: 1, n: 0 };
  const w = p.n < 2 ? 0.6 : 0.3; // the first cards move the estimate quickly, later ones smooth it
  pace[kind] = { f: Math.round(((1 - w) * p.f + w * ratio) * 100) / 100, n: p.n + 1 }; store.setVal('pace', pace); setPace(pace);
}
window.addEventListener('encounter-done', (ev) => { if (ev.detail?.ok) notePace(ev.detail.id); });
function tickStudy() { // real elapsed time, not the frame step: a slow frame rate must not shorten the count
  const now = performance.now(), dt = Math.min(2, (now - lastStudyAt) / 1000); lastStudyAt = now;
  if (!activelyStudying()) return;
  const tag = studyTagNow();
  if (studyTag && (tag.course !== studyTag.course || tag.kind !== studyTag.kind)) flushStudy(); // switched exercise kind: book the time so far
  studyTag = tag;
  studyAcc += dt; if (current?.enc?.id) encSec[current.enc.id] = (encSec[current.enc.id] || 0) + dt;
  if (studyAcc >= 15) { flushStudy(); checkGoal(); checkBreak(); if (current?.enc?.id && encSec[current.enc.id] > 60) { const all = { ...(store.val('encSec', {}) || {}) }, id = current.enc.id; all[id] = (all[id] || 0) + encSec[id]; encSec[id] = 0; store.setVal('encSec', Object.fromEntries(Object.entries(all).slice(-200))); } }
}
const achCtx = () => achContext({ catalog, isPassed: isPassedEnc, store, level: levelOf(store.xp).lv, streak: streakNow().count, extra: { pct: campaign?.isSetup() ? campaign.coursePct() : {} } });
function runAchievements() {
  const have = { ...(store.val('ach', {}) || {}) }, ctx = achCtx();
  const fresh = unlockedNow(ctx, have); if (!fresh.length) return;
  for (const a of fresh) have[a.id] = todayStr(); store.setVal('ach', have);
  const xp = fresh.reduce((s, a) => s + (a.xp || 0), 0); if (xp) store.addXp(xp);
  const list = fresh.length > 4 ? `${fresh.slice(0, 4).map((a) => a.title).join(', ')} and ${fresh.length - 4} more` : fresh.map((a) => `<b>${a.title}</b> \u2014 ${a.desc}`).join('<br>');
  toast(`<div class="achtoast">\u{1F3C6} <b>Trophy${fresh.length > 1 ? `s (${fresh.length})` : ''} unlocked</b> \u00b7 +${xp} XP<br>${list}</div>`, 6500);
  sfx.goal?.(); pulse?.('right'); try { world?.successEffect?.(); } catch { /* no 3D scene */ } refresh();
}
// the player card on top of the campaign: rank, level, XP to the next level, streak, trophies, XP today
const trophiesHtml = () => achHtml(achCtx(), store.val('ach', {}) || {});
const nextTrophies = () => nextUp(achCtx(), store.val('ach', {}) || {});
window.addEventListener('encounter-done', () => setTimeout(runAchievements, 600));
setTimeout(() => { try { runAchievements(); } catch { /* catalog not ready */ } }, 4000); // trophies earned elsewhere (sync, older profile)
const fmtMin = (s) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ' h ' : ''}${Math.round((s % 3600) / 60)} min`;
function profileHtml() {
  const have = store.val('ach', {}) || {}, st = { sens: 1, quality: 'auto', sound: false, haptics: true, goal: 'normal', ...(store.val('settings', {}) || {}) }, week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return [todayStr(d), store.activeSecondsOn(todayStr(d))]; }), mx = Math.max(600, ...week.map((w) => w[1]));
  return `<div class="msn-head"><div><b>Profile: ${store.profile}</b><div class="src">${sync.available ? `Saved as <code>profiles/${store.profile}.json</code> next to the game (${sync.status}).` : 'No save server found: progress is kept in this browser only. Start the game with <code>python3 serve.py</code> to save it to a file.'}</div></div>
    <div><b>Time on exercises</b><div class="src">today ${fmtMin(studyToday())}; total ${fmtMin(store.activeTotal())}</div>${week.some(([, s]) => s >= 30) ? `<div class="spark">${week.map(([d, s]) => `<i title="${d}: ${fmtMin(s)}" style="height:${Math.max(3, Math.round(34 * s / mx))}px"></i>`).join('')}</div>` : '<div class="src">The last 7 days appear here as bars once you have done an exercise.</div>'}</div>
    <div><b>Settings</b><label class="labrow">mouse sensitivity <input type="range" id="set-sens" min="0.3" max="2.5" step="0.1" value="${st.sens}"></label><label class="labrow">graphics <select id="set-q"><option value="auto" ${st.quality === 'auto' ? 'selected' : ''}>automatic (follows the frame rate${quality ? `; now: ${quality.level}` : ''})</option><option value="high" ${st.quality === 'high' ? 'selected' : ''}>high quality</option><option value="medium" ${st.quality === 'medium' ? 'selected' : ''}>medium</option><option value="low" ${st.quality === 'low' ? 'selected' : ''}>fast (lower resolution, 30 fps)</option><option value="minimal" ${st.quality === 'minimal' ? 'selected' : ''}>minimal (half resolution, 30 fps)</option></select></label>
      <div class="examdates"><b>Exam dates</b> <span class="src">(leave empty while unknown: the game assumes ${EXAM_DATE}; everything that counts down recalculates when you set them)</span>${catalog.map((c) => `<label class="labrow">${c.name} <input type="date" data-exdate="${c.id}" value="${examDateKnown(c.id) ? examDateOf(c.id) : ''}"> <span class="src">${daysToExam(new Date(), c.id)} days</span></label>`).join('')}</div>
      <div class="examdates"><b>Courses this semester</b> <span class="src">(a course switched off leaves the game: no tower, no run stops, no stats or countdown. Its cards and your progress are kept and come back when you switch it on again. The game reloads.)</span>${ALL.map((c) => `<label class="labrow"><input type="checkbox" data-shelf="${c.id}" ${isShelved(c.id) ? '' : 'checked'}> ${c.name}${isShelved(c.id) ? ' <span class="src">(off: later semester)</span>' : ''}</label>`).join('')}</div>
      <label class="labrow"><span><input type="checkbox" id="set-sound" ${st.sound ? 'checked' : ''}> sounds for right answers</span></label>
      <label class="labrow"><span><input type="checkbox" id="set-haptics" ${st.haptics !== false ? 'checked' : ''}> vibration</span></label>
      <label class="labrow">theme <select id="set-theme">${[['dark', 'dark'], ['light', 'light (white room)'], ['auto', 'like the phone']].map(([v, t]) => `<option value="${v}" ${themeChoice() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="labrow">controls <select id="set-ctl">${[['auto', 'automatic'], ['touch', 'touch (stick, drag to look)'], ['desktop', 'keyboard and mouse']].map(([v, t]) => `<option value="${v}" ${controlsChoice() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div></div>
    <h3>Profiles</h3><div class="row" id="prof-list"><span class="src">loading…</span></div>
    <div class="row"><input type="text" id="prof-new" placeholder="new profile name (letters, digits, - _)" maxlength="40"><button class="go" id="prof-create">Create and switch</button><button class="link" id="exp2">export progress file</button><label class="link">import <input id="imp2" type="file" accept="application/json" style="display:none"></label></div>
    <h3>Trophies (${ACH.filter((a) => have[a.id]).length} / ${ACH.length})</h3>${trophiesHtml()}`;
}
async function wireProfile() {
  const sens = $('set-sens'), q = $('set-q');
  const save = () => { store.setVal('settings', { ...(store.val('settings', {}) || {}), sens: +sens.value, quality: q.value, sound: $('set-sound').checked, haptics: $('set-haptics').checked }); applySettings(); refresh(); };
  document.querySelectorAll('[data-exdate]').forEach((inp) => (inp.onchange = () => { const v = inp.value, ed = { ...(store.val('examDates', {}) || {}) }; if (v) ed[inp.dataset.exdate] = v; else delete ed[inp.dataset.exdate]; store.setVal('examDates', ed); setExamDates(ed); dayMissions = null; refresh(); renderStartStats?.(); const n = inp.parentElement.querySelector('.src'); if (n) n.textContent = `${daysToExam(new Date(), inp.dataset.exdate)} days`; toast(`Exam date saved: ${findCourse(inp.dataset.exdate)?.name}, ${v || 'not set'}`); }));
  document.querySelectorAll('[data-shelf]').forEach((cb) => (cb.onchange = () => {
    const off = [...document.querySelectorAll('[data-shelf]')].filter((x) => !x.checked).map((x) => x.dataset.shelf);
    if (off.length >= ALL.length) { cb.checked = true; toast('At least one course stays in the game.'); return; }
    store.setVal('settings', { ...(store.val('settings', {}) || {}), shelved: off }); setShelved(off);
    toast(`${findCourse(cb.dataset.shelf)?.name || ALL.find((x) => x.id === cb.dataset.shelf).name} ${cb.checked ? 'is back in the game' : 'is out of the game for now (nothing deleted)'}. Reloading...`);
    Promise.resolve(pushNow?.()).catch(() => {}).finally(() => setTimeout(() => location.reload(), 900));
  }));
  sens.oninput = save; q.onchange = save; $('set-sound').onchange = () => { save(); if ($('set-sound').checked) sfx.right(); }; $('set-haptics').onchange = () => { save(); if ($('set-haptics').checked) sfx.wrong(); };
  $('set-theme').onchange = (e) => { setThemeChoice(e.target.value); reloadWithout(); };
  $('set-ctl').onchange = (e) => { setControlsChoice(e.target.value); reloadWithout('touch'); };
  const ex = $('exp2'); ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([store.exportJson()], { type: 'application/json' })); a.download = `physics-rpg-${store.profile}.json`; a.click(); };
  const im = $('imp2'); im.onchange = async () => { const f = im.files[0]; if (f && store.importJson(await f.text())) { await pushNow(); refresh(); closeOverlay(); toast('Progress imported.'); } else alert('Not a valid progress file.'); };
  $('prof-create').onclick = () => { const n = $('prof-new').value.trim(); if (/^[A-Za-z0-9_-]{1,40}$/.test(n)) switchProfile(n); else alert('Use letters, digits, - and _ (max 40).'); };
  const list = (await listProfiles()) || [], names = new Set([store.profile, ...list.map((p) => p.name)]);
  const host = $('prof-list'); if (!host) return;
  host.innerHTML = [...names].map((n) => { const p = list.find((x) => x.name === n); return `<button class="chip btn${n === store.profile ? ' cur' : ''}" data-prof="${n}">${n}${p ? ` · ${p.xp} XP` : ''}</button>`; }).join('') || '<span class="src">no saved profiles yet</span>';
  host.querySelectorAll('[data-prof]').forEach((b) => (b.onclick = () => { if (b.dataset.prof !== store.profile) switchProfile(b.dataset.prof); }));
}
function helpHtml() {
  const t = touch ? `<h3>On the phone</h3><p><b>Left stick</b> walks (in the Nexus it flies where you look; the ▲ ▼ » buttons fly up, down and fast). <b>Drag</b> anywhere on the 3D view to look. The big <b>button at the bottom right</b> does what <b>E</b> does: it appears when you stand at a console, a star or an experiment.</p>
    <p>The <b>Camp</b> button at the top has everything: the towers, today, the codex, the Logbook, the bounty board and the free-practice places. <b>Formulas</b> opens the formula drawer; with an exercise open too, both show side by side (phone held sideways) or one above the other (upright). The <b>⤢</b> button of a panel makes it fill the screen, tap it again to go back. Add the page to your home screen for full screen.</p>` : '';
  return `<div class="cols"><div>${t}<h3>Moving</h3><p><b>W A S D</b> walk (in the Nexus: fly; <b>Space</b> up, <b>C</b> down, <b>Shift</b> faster). Mouse looks around; with a panel open drag with the mouse. <b>E</b> interacts with the console or star you face. <b>Esc</b> frees the mouse or closes a panel.</p>
    <h3>Keys</h3><p><b>H</b> or <b>M</b> the Camp · <b>R</b> today's run · <b>C</b> today, progress, stats · <b>T</b> the tower · <b>J</b> missions (journal) · <b>Q</b> quick session · <b>N</b> Nexus · <b>Shift+M</b> map and route · <b>X</b> exam hall · <b>V</b> the last practice place · <b>B</b> formulas · <b>K</b> connections of this room · <b>P</b> profile · <b>F1</b> this help · <b>L</b> labels · QM bridge: <b>Space</b> pause, <b>Shift+R</b> replay, <b>O</b> loop, <b>[ ]</b> speed.</p></div>
    <div><h3>The consoles of a room</h3><p><b>Library</b>: theory and intuition. <b>Experiments</b>: interactive simulations, change things and see what happens. <b>Quiz hall</b>: exam-style multiple choice. <b>Derivation desk</b>: show-that problems on paper. <b>Stations</b>: predict, watch, explain. <b>Fights</b>: calculations; afterwards a "What if?" explorer opens. <b>Boss gate</b>: a real old-exam problem on paper.</p>
    <h3>How to use it</h3><p>Follow the <b>Guide</b>. Do the daily missions (J): they mix question types like the exam. Wrong answers come back as <b>respawns</b> after 1, 3, 7, 16 days. Your progress is saved in your <b>profile</b> (P).</p></div></div>`;
}
// ================================================================ "look later again" pile (bookmarks, never timed)
const pile = () => store.val('pile', {}) || {};
const inPile = (id) => !!pile()[id];
function togglePile(id) {
  const p = { ...pile() }; if (p[id]) delete p[id]; else p[id] = { at: Date.now(), seen: Date.now() }; store.setVal('pile', p); updatePileChip(); return !!p[id];
}
function updatePileChip() { const el = $('btn-pile'); if (el) el.textContent = `Study (V) · pile ${Object.keys(pile()).length}`; }
let pileQueue = [];
let quality = null, lastDrawAt = 0, lastReading = false; // graphics governor (quality.js)
let derivItems = [], derivStart = null; // derivStart: {id, mode} the run asks the Derivations screen to open // content/qm/derivations.json
let unitsDuel = { items: [], seconds: 75 }; // content/units-duel.json
let forgeItems = []; // QM formulas to know by heart (content/qm/forge.json)
let campaign = null; // catch-up campaign and daily run (campaignui.js)
let tower = null, inTowerFloor = false; // the Tower (towerui.js): overview, floor runs; inTowerFloor: the 3D crypt of a floor is loaded
// Phase 5: what each topic offers per practice mode (quests.js), shared by the tower (floor quests, bounties) and the campaign (runs)
let qpools = null;
function questPools() { return (qpools ||= buildPools({ drills: drillData.items, units: unitsDuel.items || [], forge: forgeItems, formulas: cards.deck(catalog, () => true), blitz: Object.fromEntries(Object.entries(banks).map(([c, b]) => [c, b?.questions || []])), derivs: derivItems,
  topics: campaign.topics().courses, topicOf: campaign.topics().topicOf, encOf: (id) => encIndex.get(id)?.enc })); }
let sideq = null; // side quests and bounties around sheet / book questions (sidequest.js)
function initSideQuests() {
  sideq = createSideQuests({ store, encIndex, catalog, radar: () => drillData.radar?.topics || (Array.isArray(drillData.radar) ? drillData.radar : []), links: () => linksData,
    topicRoomsOf: (enc) => { try { return campaign?.roomsOfTopicOf(enc.id) || []; } catch { return []; } },
    isLocked: (e) => isLocked(e), isPassed: (id) => store.isPassed(id), openQueue: (ids, label, startId) => { queueLabel = label; pileQueue = ids; closeOverlay(true); openById(startId); player.enabled = true; },
    toast, M, courseName: (id) => findCourse(id)?.name || id, offerBreak: () => offerBreak(), onChange: () => refresh() });
}
window.addEventListener('encounter-done', (ev) => { if (sideq && ev.detail?.id) setTimeout(() => sideq.onDone(ev.detail.id, !!ev.detail.ok), 300); });
// the position shown above an exercise in a queue; for today's run the run's own progress (all stops, also the practice ones
// that are not exercises), so a long run does not look like "1 / 5"
// ---- the Tower (towerui.js): its floors open in a 3D crypt corridor (rooms/crypt.js); the cards open in the usual panel
function initTower() {
  tower = createTower({ store, encIndex, campaign, M, toast, sfx, links: () => linksData, board: () => sideq?.board(sheetsByCourse, sheetDue, 40) || [],
    readingFor: (enc) => readingForAny(enc), readingsOf: (cid) => scriptCards(cid), isLocked: (id) => { const e = encIndex.get(id)?.enc; return !e || isLocked(e); },
    units: () => unitsDuel.items || [], blitz: (cid) => banks[cid]?.questions || [],
    formulas: (cid) => [...cards.deck(catalog, () => true).filter((c) => c.course === cid), ...(cid === 'qm' ? forgeItems.map((f) => ({ key: `forge:${f.id}`, label: f.name, tex: f.tex, roomTitle: 'Formula forge', room: '' })) : [])],
    enterFloor: (spec) => enterTowerFloor(spec), leaveFloor: () => { inTowerFloor = false; player.bounds = null; loadNexus({ silent: true }); },
    openCard: (id) => { const ref = encIndex.get(id); if (!ref) return; queueLabel = 'tower'; pileQueue = []; openEncounter(ref.enc); }, closeCard: () => closePanel(true),
    openExam: (cid) => { if (cid) store.setVal('exam-course', cid); closeOverlay(true); openOverlay('exam'); }, openCodex: () => openCodex(), closeCodex: () => closeCodex(),
    open: () => openOverlay('tower'), close: () => openOverlay('hub'), closeOverlay: () => closeOverlay(true), openPortal: (k) => campaign?.openPortal(k), blocking: () => blocking(), flash: (ok) => flashWorld(ok), onModal: (on) => { if (on) player.unlock(); },
    // Phase 5: the content the quest stops are made of (quests.js buildPools) and the pages some stops open
    pools: () => questPools(),
    openQueue: (ids, label, startId) => { queueLabel = label; pileQueue = ids; closeOverlay(true); openById(startId); player.enabled = true; },
    toggleFormulas: () => toggleCodex(), dockOverlay: () => $('overlay').classList.add('dock'), // a quest stop's practice page is a working window: docked right, the formulas beside it
    openTab: (t, arg) => { derivStart = t === 'derivs' ? arg || null : null; summaryStart = t === 'summary' ? arg || null : null; openOverlay('pile'); renderStudy(t); derivStart = null; summaryStart = null; }, openMissions: () => openOverlay('missions'), missionsDone: () => Object.keys(store.missionsOf(todayStr()).done || {}).length,
    weakCards: () => { const out = []; for (const w of weakSpots(encIndex, 4)) { const [c, sl] = w.key.split('/'), r = findRoom(c, sl); for (const e of r?.encounters || []) if (core(e) && store.isSolved(e.id) && !store.isPassed(e.id)) out.push(e.id); for (const e of r?.encounters || []) if (core(e) && !store.isPassed(e.id) && !isLocked(e) && !out.includes(e.id) && out.length < 6) out.push(e.id); } return out; },
    forgeGrade: (id, ok) => forgeGrade(id, ok), onChange: () => { refresh(); hub?.render(); } });
  battle.setHooks({ wrong: (id) => tower?.onWrong(id), hint: (id) => { const x0 = store.xp; setTimeout(() => tower?.onHint(id, Math.max(0, x0 - store.xp)), 0); } });
}
// ---- the hub (hub.js, Phase 3): the start screen and the root of every page
let hub = null;
function initHub() {
  hub = createHub({ campaign, store, tower, M, level: () => levelOf(store.xp), streak: () => streakNow().count, days: () => daysToExam(), trophies: () => Object.keys(store.val('ach', {}) || {}).filter((k) => ACH.some((a) => a.id === k)).length,
    dueCount: () => store.dueReviews().filter((id) => encIndex.has(id)).length,
    badge: (k) => { if (k === 'pile') { const n = store.dueReviews().filter((id) => encIndex.has(id)).length; return n ? `${n} due` : ''; } if (k === 'calib' || k === 'weak') { const n = k === 'weak' ? weakSpots(encIndex, 9).length : 0; return n ? `${n}` : ''; } return campaign?.portalBadge(k) || ''; },
    open: (k) => { if (k === 'desk') { openOverlay(desk?.on() ? 'desk' : 'exam'); return; } if (k === 'glossary' || k === 'sims') { openOverlay(k); return; } if (!campaign) return; campaign.openPortal(k); },
    openTower: (cid) => { if (!tower) return; tower.show(cid); openOverlay('tower'); },
    openLedger: (tab) => openLedger(tab), openCard: (id) => { closeOverlay(true); openById(id); player.enabled = true; },
    walk: async () => { deskFlow = false; closeOverlay(true); player.enabled = true; const l = store.last; if (inNexus && l && findRoom(l.course, l.room)) await loadRoom(l.course, l.room, { silent: false }); },
    gear: () => openOverlay('settings'),
    todayMin: () => Math.round((studyToday() + studyAcc) / 60), hearts: () => tower?.heartsInfo() || { max: 3, relics: [] }, startBounty: (id) => tower?.startBounty(id) });
}
// ---- the playable tutorial (tutorial.js, Phase 5): Settings "Play the tutorial", the first launch, ?tour=1
let tutorial = null;
function initTutorial() {
  tutorial = createTutorial({ store, M, tower, openHub: (v) => { openOverlay('hub'); if (v) hub.setView(v); }, overlay: () => overlay, openTower: (cid) => { tower.show(cid); openOverlay('tower'); },
    inFloor: () => inTowerFloor, enterFloor: (key) => tower.enter(key, 'full'), floorKey: () => tutorialFloor(),
    openDoor: () => { const it = world.interactables.find((x) => x.type === 'tw-door' && !['duel', 'boss'].includes(x.ref.sort) && x.ref.state !== 'open') || world.interactables.find((x) => x.type === 'tw-door'); if (it) tower.interact(it); },
    panelOpen: () => !!current, closePanel: () => { if (current) closePanel(true); }, closeAll: () => { closePanel(true); closeCodex(); tower?.closeModal(); },
    codexOpen: () => codexOpen, openCodex: () => openCodex(), closeCodex: () => closeCodex(),
    onEnd: () => { refresh(); hub?.render(); toast(`${ic('scroll')} Tutorial over: your real progress is back.`, 4200); openOverlay('hub'); } });
}
// the floor the tutorial plays: a QM floor with signboards, a units trap and an oracle before duels (the most complete quest chain)
let tutFloor = null;
function tutorialFloor() {
  if (tutFloor) return tutFloor; const fl = tower.test.towers().qm.filter((f) => f.kind === 'floor');
  const score = (f) => { const st = tower.floorStops(f.key).join(); return (st.includes(':units') ? 2 : 0) + (st.includes(':calib') ? 2 : 0) + (st.includes(':drills') ? 1 : 0) - f.doors / 40; };
  return (tutFloor = [...fl].sort((a, b) => score(b) - score(a))[0]?.key || fl[0]?.key);
}
// the glossary of the Codex: every symbol with its meaning, per course (content/glossary.json)
let glossCourse = null;
function renderGlossary() {
  glossCourse ||= course?.id || 'qm';
  const sects = [...catalog.map((c) => [c.id, c.name]), ['global', 'Constants']], list = glossaryEntries(glossCourse);
  const tex = (t) => { try { return katex.renderToString(t, { throwOnError: false, strict: 'ignore' }); } catch { return esc(t); } };
  $('ov-body').innerHTML = M(`<nav class="cp-suits">${sects.map(([k, n]) => `<button class="cp-suit${k === glossCourse ? ' cur' : ''}" data-gl="${k}">${ic(k === 'global' ? 'sigma' : { qm: 'portal', 'solid-state': 'bricks', astrophysics: 'sparkle' }[k] || 'book')}<span>${n}</span></button>`).join('')}</nav>
    <dl class="gl-list">${list.map(([k, v]) => `<div><dt>${tex(k)}</dt><dd>${v}</dd></div>`).join('') || '<p class="src">No symbols for this course yet.</p>'}</dl>`);
  $('ov-body').querySelectorAll('[data-gl]').forEach((b) => (b.onclick = () => { glossCourse = b.dataset.gl; renderGlossary(); }));
}
async function enterTowerFloor(spec) {
  closePanel(true); closeOverlay(true); closeCodex();
  runner = null; view = { variant: null, sim: null };
  disposeSet(); inNexus = false; nexusFocusKey = null; $('nx-card').style.display = 'none'; document.body.classList.remove('nx-card-on');
  world.clearTerminals(); world.setMode('hub'); world.setBridgeVisible(false);
  groups = []; course = findCourse(spec.cid) || catalog[0];
  // the floor is a room of its own: its cards in door order, so "Next" in a card goes to the next door
  room = { id: `tower:${spec.key}`, slug: `tower:${spec.key}`, title: spec.title, encounters: spec.ids.map((id) => encIndex.get(id)?.enc).filter(Boolean), sources: [], intro: '', tutorial: [] };
  setGlossaryCourse(course.id);
  set = buildCrypt(world, spec); inTowerFloor = true;
  player.flying = false; player.bounds = set.bounds; player.enabled = true; player.teleport(0, set.start, 0, 0);
  $('region').textContent = 'The Tower'; $('room-title').textContent = spec.title; $('sources').textContent = '';
  $('hint').textContent = 'WASD walk · E or click a door · Q leave the floor · T the tower · B formulas';
  updateBar(); refresh();
  return set;
}
// leaving the floor any other way (Nexus, a room, the map): the floor run ends quietly
function leaveTowerFloor() { if (!inTowerFloor) return; inTowerFloor = false; player.bounds = null; tower?.detach(); }
function queueText(qi) {
  if (queueLabel === 'Today\u2019s run' && campaign) { try { const { done, total, r } = campaign.runInfo(); return `Today\u2019s run${r.n > 1 ? ` #${r.n}` : ''}: ${done} of ${total} stops done`; } catch { /* fall back */ } }
  return `${queueLabel} ${qi + 1} / ${pileQueue.length}`;
}
// inside today's run: the optional bonus stops, as a choice next to "Next" (they lead to the practice tab named on the chip)
function runBonusHtml() {
  if (queueLabel !== 'Today\u2019s run' || !campaign) return '';
  let b = []; try { b = campaign.bonusOpen(); } catch { return ''; } if (!b.length) return '';
  return `<span class="src rb-or">or a bonus:</span>${b.slice(0, 3).map((x) => `<button class="chip btn rb-chip" data-rbonus="${x.id}" title="${String(x.why || '').replace(/"/g, '&quot;')} (optional)">${ic('sparkle')} ${x.label}</button>`).join('')}`;
}
function pileBar(enc) {
  const bar = document.createElement('div'); bar.className = 'pilebar';
  const render = () => {
    const on = inPile(enc.id), qi = pileQueue.indexOf(enc.id), p = pile()[enc.id];
    bar.innerHTML = `<button class="chip btn pilebtn${on ? ' on' : ''}" title="Keep this exercise in your personal pile, to look at again whenever you want (V opens the pile)">${on ? `${ic('starFull')} In my pile` : `${ic('star')} Keep for later`}</button>${on ? `<input class="pilenote" maxlength="140" placeholder="why keep it? (optional note)" value="${(p.note || '').replace(/"/g, '&quot;')}">` : ''}${qi >= 0 ? `<span class="src">${queueText(qi)}</span> ${qi + 1 < pileQueue.length ? '<button class="go pilenext">Next →</button>' : '<span class="src">last one</span>'}${runBonusHtml()}` : ''}`;
    bar.querySelector('.pilebtn').onclick = () => { togglePile(enc.id); render(); };
    const note = bar.querySelector('.pilenote'); if (note) { note.onkeydown = (e) => e.stopPropagation(); note.onchange = () => { const q = { ...pile() }; if (q[enc.id]) { q[enc.id] = { ...q[enc.id], note: note.value }; store.setVal('pile', q); } }; }
    const nx = bar.querySelector('.pilenext'); if (nx) nx.onclick = () => { if (queueLabel === 'Today\u2019s run' && campaign?.questAfter(enc.id)) { closePanel(true); campaign.playAfter(enc.id); return; } openFromPile(pileQueue[qi + 1], true); };
    bar.querySelectorAll('[data-rbonus]').forEach((b) => (b.onclick = () => { closePanel(true); campaign?.doBonus(b.dataset.rbonus); }));
  };
  render(); return bar;
}
// ---- exercise sheets: due dates of this year (the sheets are the HS25 set: same weekday one year later), current sheet, links
const DAY = 86400000;
// A course whose sheets are this year's own (solid state) sets dueShiftDays: 0 in its sheets.json; the default 364 is for last year's set (QM).
const sheetDue = (sh) => (sh.due ? new Date(Date.parse(sh.due + 'T23:59:00') + (sheetShift.get(sh) ?? 364) * DAY) : null);
const fmtDue = (d) => (d ? d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : '');
function currentSheet(cid) { const s = sheetsByCourse[cid]; if (!s) return null; const now = Date.now(); return s.sheets.find((x) => sheetDue(x) && sheetDue(x) >= now - DAY / 2) || s.sheets[s.sheets.length - 1]; }
function sheetMenuLabel() {
  const parts = Object.keys(sheetsByCourse).map((cid) => { const sh = currentSheet(cid); return sh ? `${findCourse(cid)?.name || cid} sheet ${sh.n}` : ''; }).filter(Boolean);
  return parts.length ? `Exercise sheets: ${parts.join(', ')}` : 'Exercise sheets';
}
const sheetRefs = () => { const out = []; for (const [cid, s] of Object.entries(sheetsByCourse)) for (const sh of s.sheets) for (const q of sh.questions) out.push({ cid, sh, q }); return out; };
function relatedBtn(id) { const ref = encIndex.get(id); if (!ref) return ''; const e = ref.enc; return `<button class="chip btn${passed(e) ? ' ok' : ''}" data-sopen="${id}">${passed(e) ? ic('check') + ' ' : ''}${typeName[e.type] || e.type}: ${e.title || id}</button>`; }
function sheetLinksHtml(enc) {
  if (enc.sheet) {
    const hit = sheetRefs().find((x) => x.q.enc.id === enc.id); if (!hit) return '';
    const rel = (hit.q.related || []).map(relatedBtn).filter(Boolean).join(' ');
    const pr = enc.primer ? `<details class="primer"><summary><b>Theory first (~10 min)</b> \u00b7 missed the lecture? Read this before the question</summary><div class="primerbody">${enc.primer}</div></details>` : '';
    return `<div class="callout sheetlink"><div class="ctitle">${findCourse(hit.cid)?.name || ''} sheet ${hit.sh.n}, question ${hit.q.q} \u00b7 due ${fmtDue(sheetDue(hit.sh))}</div>${pr}${rel ? `<p class="src">In the game, to read up or practise around this question:</p><div class="row wrap">${rel}</div>` : ''}</div>`;
  }
  const back = sheetRefs().filter((x) => (x.q.related || []).includes(enc.id));
  if (!back.length) return '';
  return `<div class="callout sheetlink"><div class="ctitle">On your exercise sheets</div><div class="row wrap">${back.map((x) => `<button class="chip btn" data-sopen="${x.q.enc.id}">Sheet ${x.sh.n} Q${x.q.q}: ${x.q.title}</button>`).join(' ')}</div></div>`;
}
// Back navigation between a sheet question and its linked lessons: each jump pushes where you came from (the exercise with its
// scroll position and open primer, or the Sheets tab); the opened exercise shows a sticky "back" bar while it is the jump target.
const navStack = [];
function wireSheetLinks(host) {
  host.querySelectorAll('[data-sopen]').forEach((b) => (b.onclick = async () => {
    const to = b.dataset.sopen, fromOverlay = overlay === 'pile' && studyTab === 'sheets';
    const from = current?.enc && !fromOverlay ? { id: current.enc.id, title: current.enc.title || current.enc.id, scroll: $('side').scrollTop, primer: !!$('panel').querySelector('details.primer[open]') } : fromOverlay ? { tab: 'sheets', title: 'Sheets tab' } : null;
    if (from && from.id !== to) navStack.push({ from, to }); else navStack.length = 0;
    const mx = $('side').classList.contains('max');
    closeOverlay(true); await openById(to); player.enabled = true;
    if (mx) $('side').classList.add('max');
  }));
}
function navBackBar(enc) {
  const top = navStack[navStack.length - 1];
  if (!top || top.to !== enc.id) { navStack.length = 0; return null; }
  const bar = document.createElement('div'); bar.className = 'navback';
  bar.innerHTML = `<button class="go">\u2190 Back to ${top.from.title}</button>${navStack.length > 1 ? `<span class="src">${navStack.length} steps deep</span>` : ''}`;
  bar.querySelector('button').onclick = async () => {
    navStack.pop(); const f = top.from, mx = $('side').classList.contains('max');
    if (f.tab) { closePanel(true); navStack.length = 0; openOverlay('pile'); renderStudy(f.tab); return; }
    await openById(f.id); if (mx) $('side').classList.add('max');
    if (f.primer) { const d = $('panel').querySelector('details.primer'); if (d) d.open = true; }
    requestAnimationFrame(() => { $('side').scrollTop = f.scroll || 0; });
  };
  return bar;
}
function sheetsHtml() {
  const cs = Object.entries(sheetsByCourse);
  if (!cs.length) return '<p class="src">No exercise sheets loaded yet.</p>';
  return cs.map(([cid, s]) => {
    const cur = currentSheet(cid);
    const block = (sh) => {
      const qs = sh.questions.map((q) => { const e = encIndex.get(q.enc.id)?.enc, ok = e && passed(e), rev = e && store.hasReview(e.id);
        return `<div class="maprow"><button class="link" data-sopen="${q.enc.id}"><span class="mt">${ok ? ic('check') : rev ? ic('review') : '\u25cb'} Q${q.q}: ${q.title}</span></button><span class="src">${q.enc.primer ? '\ud83d\udcd6 theory first \u00b7 ' : ''}${findRoom(cid, q.room)?.title || ''} \u00b7 ${(q.related || []).length} linked</span></div>`; }).join('');
      const done = sh.questions.filter((q) => passed(encIndex.get(q.enc.id)?.enc || {})).length;
      return `<details${sh === cur ? ' open' : ''}><summary><b>Sheet ${sh.n}</b>${sh === cur ? ' <span class="tag">this week</span>' : ''} \u00b7 ${sh.title} \u00b7 due ${fmtDue(sheetDue(sh))} \u00b7 ${done}/${sh.questions.length}</summary>${qs}</details>`;
    };
    return `<h3>${findCourse(cid)?.name || cid}: ${s.title}</h3>${s.note ? `<p class="src">${s.note}</p>` : ''}${s.sheets.map(block).join('')}`;
  }).join('');
}
function openFromPile(id, keepQueue) {
  const p = { ...pile() }; if (p[id]) { p[id] = { ...p[id], seen: Date.now() }; store.setVal('pile', p); }
  if (!keepQueue) pileQueue = [];
  closeOverlay(true); openById(id); player.enabled = true;
}
function pileHtml() {
  const p = pile(), rows = Object.entries(p).map(([id, v]) => ({ id, v, ref: encIndex.get(id) })).filter((x) => x.ref);
  rows.sort((a, b) => a.v.seen - b.v.seen);
  const days = (t) => Math.floor((Date.now() - t) / 86400000), ago = (t) => (days(t) <= 0 ? 'today' : `${days(t)} d ago`);
  if (!rows.length) return '<p>Your pile is empty. Open any exercise and press <b>' + ic('star') + ' Keep for later</b> at the top of its panel. Exercises you keep stay here for good: no timer, no schedule. Look at them whenever you want (also in two months).</p>';
  const byCourse = catalog.map((c) => ({ c, items: rows.filter((r) => r.ref.course === c.id) })).filter((g) => g.items.length);
  return `<p class="src">${rows.length} exercise${rows.length > 1 ? 's' : ''} kept. Sorted by the one you looked at longest ago. Nothing here is timed.</p>
    <div class="row"><button class="go" id="pile-all">Review all in order</button>${byCourse.map((g) => `<button class="chip btn" data-pilec="${g.c.id}">only ${g.c.region} (${g.items.length})</button>`).join('')}</div>
    ${byCourse.map((g) => `<h3>${g.c.region}</h3><div class="maplist">${g.items.map((r) => `<div class="maprow pilerow"><button class="link" data-pileopen="${r.id}"><span class="mt">${r.ref.enc.title || r.id}</span></button><span class="mp">${r.ref.enc.type}</span><span class="md">${findRoom(r.ref.course, r.ref.roomId)?.title || ''} · kept ${ago(r.v.at)} · last looked ${ago(r.v.seen)}${r.v.note ? ` · <i>${r.v.note.replace(/</g, '&lt;')}</i>` : ''} <button class="link" data-pilerm="${r.id}">remove</button></span></div>`).join('')}</div>`).join('')}`;
}
function wirePile() {
  const ids = (cid) => Object.entries(pile()).map(([id, v]) => ({ id, v, ref: encIndex.get(id) })).filter((x) => x.ref && (!cid || x.ref.course === cid)).sort((a, b) => a.v.seen - b.v.seen).map((x) => x.id);
  const start = (cid) => { queueLabel = 'pile'; pileQueue = ids(cid); if (pileQueue.length) openFromPile(pileQueue[0], true); };
  const all = $('pile-all'); if (all) all.onclick = () => start();
  document.querySelectorAll('[data-pilec]').forEach((b) => (b.onclick = () => start(b.dataset.pilec)));
  document.querySelectorAll('[data-pileopen]').forEach((b) => (b.onclick = () => openFromPile(b.dataset.pileopen)));
  document.querySelectorAll('[data-pilerm]').forEach((b) => (b.onclick = () => { togglePile(b.dataset.pilerm); renderStudy('pile'); }));
}
// ---- Script tab: every guided-reading card of a course in script order, read (✓) / read again in the second pass (↺)
let scriptCourse = null;
const secKey = (e) => (String(e.source?.[0]?.where || '').match(/\d+(?:\.\d+)*/)?.[0] || '0').split('.').map(Number);
const cmpSec = (a, b) => { const x = secKey(a), y = secKey(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? -1) - (y[i] ?? -1); if (d) return d; } return 0; };
function scriptCards(cid) { const out = []; for (const r of findCourse(cid)?.rooms || []) for (const e of r.encounters) if (e.reading) out.push(e); return out.sort(cmpSec); }
function scriptHtml() {
  const withCards = catalog.filter((c) => scriptCards(c.id).length); if (!withCards.length) return '<p class="src">No guided reading yet.</p>';
  if (!withCards.some((c) => c.id === scriptCourse)) scriptCourse = withCards[0].id;
  const cards = scriptCards(scriptCourse), rr = campaign?.rereadInfo(scriptCourse), read = cards.filter((e) => store.isPassed(e.id)).length;
  const book = scriptCourse === 'astrophysics' ? 'Choudhuri' : 'the script';
  const tabs = `<div class="row studytabs sub">${withCards.map((c) => `<button class="chip btn${c.id === scriptCourse ? ' cur' : ''}" data-scourse="${c.id}">${c.name}</button>`).join('')}</div>`;
  const tn = (e) => { try { return campaign?.topicOf(e.id)?.n || 1; } catch { return 1; } }, tl = (e) => { try { return campaign?.topicOf(e.id)?.label || ''; } catch { return ''; } };
  const pass = rr ? `<p class="src">${ic('again')} Second pass from topic ${rr.from}: ${cards.filter((e) => tn(e) >= rr.from && rr.done.has(e.id)).length} of ${cards.filter((e) => tn(e) >= rr.from).length} read again. <button class="chip btn" data-sstop>Stop the second pass</button></p>`
    : `<p class="src">Second pass: go through ${book} again, one card per daily run. <button class="chip btn" data-sstart="1">Start from the beginning</button></p>`;
  const rows = cards.map((e) => { const ok = store.isPassed(e.id), again = rr?.done.has(e.id);
    return `<div class="maprow srow"><button class="link" data-sread="${e.id}"><span class="mt">${again ? ic('again') : ok ? ic('check') : '○'} ${e.title.replace(/^Read /, '')}</span></button><span class="src">pp. ${e.pages} · ${tl(e)}</span>${`<button class="sfrom" data-sfrom="${tn(e)}" title="Start the second pass at topic ${tn(e)}">↺ from here</button>`}</div>`; }).join('');
  return `${tabs}<p class="src">Guided reading of ${book}: questions to keep in mind, the pages, questions to answer afterwards. ${read} of ${cards.length} read (✓).</p>${pass}<div class="list">${rows}</div>`;
}
function wireScript(host) {
  host.querySelectorAll('[data-scourse]').forEach((b) => (b.onclick = () => { scriptCourse = b.dataset.scourse; renderStudy('script'); }));
  host.querySelectorAll('[data-sread]').forEach((b) => (b.onclick = () => { closeOverlay(true); openById(b.dataset.sread); player.enabled = true; }));
  host.querySelectorAll('[data-sstart]').forEach((b) => (b.onclick = () => { campaign?.setReread(scriptCourse, +b.dataset.sstart); refresh(); renderStudy('script'); }));
  host.querySelectorAll('[data-sfrom]').forEach((b) => (b.onclick = () => { campaign?.setReread(scriptCourse, +b.dataset.sfrom); refresh(); renderStudy('script'); }));
  host.querySelectorAll('[data-sstop]').forEach((b) => (b.onclick = () => { campaign?.setReread(scriptCourse, 0); refresh(); renderStudy('script'); }));
}
// ---- Study hub: tabs for the pile, mistakes, weak spots and Feynman mode (the session planner left the menu: the campaign's runs
// and finish plan do its job; its code stays, renderStudy('plan') still works)
let studyTab = 'today'; // in the compact layout the hub opens on the sheets
const TABS = [['today', 'Today'], ['script', 'Script'], ['sheets', 'Sheets'], ['week', 'This week'], ['drills', 'Drills'], ['mix', 'Mixed practice'], ['pile', 'My pile'], ['derivs', 'Derivations'], ['forge', 'Forge (QM by heart)'], ['units', 'Units duel'], ['summary', 'My summary'], ['mistakes', 'Mistakes'], ['weak', 'Weak spots'], ['radar', 'Exam radar'], ['feynman', 'Feynman'], ['calib', 'Calibration']];
let studyOpened = false;
// the place of each practice mode (hub.js PLACES and CODEX): [icon, title of the page]
const STUDY_PLACE = { today: ['sun', 'Today: what you did'], script: ['scroll', 'Script'], sheets: ['quill', 'Exercise sheets'], week: ['list', 'This week'], drills: ['dummy', 'Drill yard'], mix: ['cauldron', 'Cauldron: mixed practice'],
  pile: ['well', 'The well: your pile'], derivs: ['ritual', 'Altar: derivations'], forge: ['anvil', 'Anvil: formula forge'], units: ['trap', 'Trap: units duel'], summary: ['journal', 'My summary'], mistakes: ['grave', 'Graveyard: mistakes'],
  weak: ['cross', 'Infirmary: weak spots'], radar: ['compass', 'Exam radar'], feynman: ['shrine', 'Shrine: explain it'], calib: ['oracle', 'Oracle: calibration'], plan: ['timer', 'Session planner'] };
function renderStudy(tab) {
  // Phase 3: no tab row. Each practice mode is a place on the hub (courtyard, codex, tower side doors); this page shows one mode,
  // titled with its place, and the Hub button goes back. The study tab is kept on the page (data-stab) for the shortcuts and tests.
  studyTab = tab || studyTab; const body = $('ov-body');
  const pl = STUDY_PLACE[studyTab];
  $('ov-title').innerHTML = pl ? `${ic(pl[0])} ${pl[1]}` : (Object.fromEntries(TABS)[studyTab] || 'Practice');
  body.innerHTML = `<div id="study-body" data-stab-cur="${studyTab}"></div>`;
  const host = $('study-body');
  if (studyTab === 'today') { host.innerHTML = M(todayHtml()); wireToday(host); }
  else if (studyTab === 'sheets') { host.innerHTML = M(sheetsHtml()); wireSheetLinks(host); }
  else if (studyTab === 'script') { host.innerHTML = M(scriptHtml()); wireScript(host); }
  else if (studyTab === 'week') { host.innerHTML = weekHtml(); $('week-quick').onclick = () => startQuick(); $('week-plan').onclick = () => { if (campaign) { closeOverlay(true); openOverlay('campaign'); } else renderStudy('plan'); }; }
  else if (studyTab === 'pile') { host.innerHTML = pileHtml(); wirePile(); }
  else if (studyTab === 'forge') renderForge(host, { items: forgeItems, rooms: findCourse('qm')?.rooms || [], M, onChange: () => refresh(), openEnc: (id) => { closeOverlay(true); openById(id); player.enabled = true; } })
  else if (studyTab === 'derivs') renderDerivs(host, { items: derivItems, M, onChange: () => refresh(), openEnc: (id) => { closeOverlay(true); openById(id); player.enabled = true; }, start: derivStart?.id, startMode: derivStart?.mode })
  else if (studyTab === 'units') renderUnits(host, { items: unitsDuel.items, seconds: unitsDuel.seconds, symbols: unitsDuel.symbols, M, courseName: (id) => findCourse(id)?.name || id, onChange: () => refresh() })
  else if (studyTab === 'summary') renderSummary(host, { toast, catalog, isPassed: (id) => store.isPassed(id), courses: catalog.filter((c) => c.id !== 'qm').map((c) => ({ id: c.id, name: c.name })), M, start: summaryStart })
  else if (studyTab === 'mistakes') { host.innerHTML = M(mistakesHtml()); wireMistakes(host); }
  else if (studyTab === 'weak') { host.innerHTML = M(weakHtml()); wireGoto(host); }
  else if (studyTab === 'feynman') { renderFeynman(host); }
  else if (['drills', 'mix', 'radar', 'calib'].includes(studyTab)) renderDrillTab(studyTab, host, { catalog, findRoom, roomProgress, refresh, goto: (k) => { const [c, r] = k.split('/'); closeOverlay(true); loadRoom(c, r, { silent: false }); player.enabled = true; } });
  else renderPlan(host);
}
const ago = (t) => { const d = Math.floor((Date.now() - t) / 86400000); return d <= 0 ? 'today' : `${d} d ago`; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function wireGoto(host) { host.querySelectorAll('[data-goto]').forEach((b) => (b.onclick = () => { const [c, r] = b.dataset.goto.split('/'); closeOverlay(true); loadRoom(c, r, { silent: false }); player.enabled = true; })); host.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => { closeOverlay(true); openById(b.dataset.open); player.enabled = true; })); }
function mistakesHtml() {
  const all = [...mistakes()].reverse(), open = all.filter((x) => x.open), done = all.filter((x) => !x.open).slice(0, 5);
  if (!all.length) return '<p>No mistakes logged yet. Wrong numeric answers in fights, bosses and the exam hall are collected here with the likely slip. Review them, write down in one line what you do differently, and mark them as understood. That is the habit.</p>';
  const card = (x) => { const ref = encIndex.get(x.encId); return `<div class="mcard${x.open ? '' : ' fixed'}"><div class="src">${ref ? findRoom(ref.course, ref.roomId)?.title : ''} · ${ago(x.t)}</div><div>${x.prompt}</div><div>You wrote <b>${esc(x.given)}</b>, expected <b>${esc(x.expected)}</b>.${x.diag ? ` <span class="diag">Likely slip: ${x.diag}</span>` : ''}</div><div class="row"><input class="mnote" data-mn="${x.id}" maxlength="160" placeholder="what will I do differently?" value="${esc(x.note)}"><button class="go" data-mfix="${x.id}">${x.open ? 'Understood' : 'Reopen'}</button>${ref ? `<button class="link" data-open="${x.encId}">retry the exercise</button>` : ''}</div></div>`; };
  return `<p class="src">${open.length} open. Write a one-line correction for each and mark it understood.</p>${open.map(card).join('') || '<p class="msg good">All mistakes understood.</p>'}${done.length ? `<h3>Recently understood</h3>${done.map(card).join('')}` : ''}`;
}
function wireMistakes(host) {
  host.querySelectorAll('[data-mn]').forEach((i) => { i.onkeydown = (e) => e.stopPropagation(); i.onchange = () => updateMistake(i.dataset.mn, { note: i.value }); });
  host.querySelectorAll('[data-mfix]').forEach((b) => (b.onclick = () => { const id = b.dataset.mfix, cur = mistakes().find((x) => x.id === id); const note = host.querySelector(`[data-mn="${id}"]`).value; updateMistake(id, { open: !cur.open, note }); renderStudy('mistakes'); }));
  wireGoto(host);
}
function weakHtml() {
  const ws = weakSpots(encIndex);
  if (!ws.length) return '<p>Nothing weak yet: no open mistakes, failed exercises or weak exam parts. Take a mock exam (X) to find the gaps.</p>';
  return `<p class="src">The rooms where you lose the most: open mistakes, failed exercises (respawns) and weak parts of recent mock exams.</p><div class="maplist">${ws.map((w) => { const [c, s] = w.key.split('/'), r = findRoom(c, s); return r ? `<button class="maprow" data-goto="${w.key}"><span class="mt">${r.title}</span><span class="mp">${Object.entries(w.why).map(([k, v]) => `${v} ${k}`).join(', ')}</span><span class="md">${findCourse(c).region}</span></button>` : ''; }).join('')}</div>`;
}
function renderFeynman(host) {
  const hist = store.val('feynman', {}) || {}, cs = catalog.map((c) => c.id);
  const pool = [...encIndex.values()].filter((r) => r.enc.type === 'derive' && r.enc.keyPoints?.length && r.enc.goal);
  const pick = (cid) => pool.filter((r) => !cid || r.course === cid).sort((a, b) => (hist[a.enc.id] || 0) - (hist[b.enc.id] || 0) || Math.random() - 0.5)[0];
  const show = (cid) => {
    const r = pick(cid); if (!r) { host.innerHTML = '<p>No suitable topics.</p>'; return; }
    const e = r.enc;
    host.innerHTML = M(`<p class="src">Feynman method: explain it in your own words as if to a friend who missed the lecture. Writing it yourself shows what you really understand.</p>
      <div class="row">${catalog.map((c) => `<button class="chip btn${c.id === cid ? ' cur' : ''}" data-fc="${c.id}">${c.region}</button>`).join('')}<button class="chip btn${cid ? '' : ' cur'}" data-fc="">any course</button></div>
      <h3>${e.title}</h3><p><b>Explain:</b> ${e.goal}</p><p class="src">${findRoom(r.course, r.roomId)?.title}. Three to six sentences, no formulas needed unless they help. What is the idea, why is it true, where is it used?</p>
      <textarea id="fy-text" rows="6" style="width:100%" placeholder="Your explanation..."></textarea>
      <div class="row"><button class="go" id="fy-cmp">Compare with the key points</button><button class="link" id="fy-skip">another topic</button></div><div id="fy-res"></div>`);
    const ta = host.querySelector('#fy-text'); ta.onkeydown = (ev) => ev.stopPropagation();
    host.querySelectorAll('[data-fc]').forEach((b) => (b.onclick = () => show(b.dataset.fc || null)));
    host.querySelector('#fy-skip').onclick = () => { hist[e.id] = Date.now(); store.setVal('feynman', hist); show(cid); };
    host.querySelector('#fy-cmp').onclick = () => {
      if (ta.value.trim().length < 40) { host.querySelector('#fy-res').innerHTML = '<p class="msg bad">Write a few sentences first (at least a line or two). That is the exercise.</p>'; return; }
      host.querySelector('#fy-res').innerHTML = M(`<h4>Tick every key point your explanation really contains</h4><ul class="key" style="list-style:none;padding:0">${e.keyPoints.map((k) => `<li><label><input type="checkbox" class="fyk"> ${k}</label></li>`).join('')}</ul><button class="go" id="fy-save">Save (+10 XP)</button><div id="fy-out"></div>`);
      host.querySelector('#fy-save').onclick = () => {
        const got = [...host.querySelectorAll('.fyk')].filter((c) => c.checked).length, n = e.keyPoints.length;
        hist[e.id] = Date.now(); store.setVal('feynman', hist); const log = store.val('feynman-log', []) || []; store.setVal('feynman-log', [...log, { t: Date.now(), id: e.id, got, n, text: ta.value.slice(0, 1200) }].slice(-100));
        store.addXp(10); refresh(); host.querySelector('#fy-save').disabled = true;
        host.querySelector('#fy-out').innerHTML = M(`<p class="msg ${got >= n * 0.7 ? 'good' : 'bad'}">${got} of ${n} key points. ${got >= n * 0.7 ? 'You can explain this.' : 'The missing points are exactly what to revisit: open the derivation again.'}</p><div class="row"><button class="go" id="fy-next">Next topic</button><button class="link" data-open="${e.id}">open the exercise</button></div>`);
        host.querySelector('#fy-next').onclick = () => show(cid); wireGoto(host);
      };
    };
  };
  show(null);
}
// session planner: builds a study session from what is due, what went wrong and what is weak
const EST = { lesson: 10, quiz: 8, derive: 15, calc: 15, lab: 12, 'predict-observe': 10, boss: 30, sandbox: 5 };
const typeName = { lesson: 'Lesson', quiz: 'Quiz', derive: 'Derivation', calc: 'Calculation fight', lab: 'Experiment', 'predict-observe': 'Station', boss: 'Exam problem' };
// new material in route order for one course: the next unfinished exercises of the first room that is not done
function newMaterial(courseId, budget, skip) {
  const out = []; let left = budget;
  for (const item of route) {
    const [c, slug] = item.key.split('/'); if (c !== courseId) continue; const r = findRoom(c, slug); if (!r || routeDone(r)) continue;
    for (const e of r.encounters) {
      if (['sandbox', 'boss'].includes(e.type) || !core(e) || store.isPassed(e.id) || isLocked(e) || skip.has(e.id)) continue;
      const min = EST[e.type] || 10; if (min > left) { if (left < 8) return out; continue; }
      out.push({ key: `new:${e.id}`, label: `[${findCourse(c).region.split(' ')[0]}] ${typeName[e.type] || e.type}: ${e.title || e.id}`, min, act: { open: e.id }, kind: 'new', room: r.title }); skip.add(e.id); left -= min;
    }
    if (out.length) return out; // finish one room at a time: that is the guided route
  }
  return out;
}
// which course gets the most time today: the one that is furthest behind (and has weak spots), rotating on ties
function courseOrder() {
  const day = Math.floor(Date.now() / 86400000), weak = new Set(weakSpots(encIndex, 6).map((w) => w.key.split('/')[0]));
  return catalog.map((c, i) => { const all = c.rooms.flatMap((r) => r.encounters.filter((e) => core(e))), done = all.filter((e) => store.isPassed(e.id)).length, behind = 1 - done / Math.max(1, all.length); return { id: c.id, score: behind + (weak.has(c.id) ? 0.15 : 0) + ((i + day) % 3) * 0.01 }; }).sort((a, b) => b.score - a.score).map((x) => x.id);
}
function planSteps(minutes) {
  const groups = { review: [], fresh: [], extra: [] }, seen = new Set();
  const add = (g, key, label, min, act, kind) => groups[g].push({ key, label, min, act, kind });
  const due = store.dueReviews().filter((id) => encIndex.has(id)).slice(0, 3);
  for (const id of due) { seen.add(id); add('review', `due:${id}`, `Respawn: ${encIndex.get(id).enc.title || id}`, 8, { open: id }, 'respawn'); }
  const open = [...new Map(mistakes().filter((x) => x.open && encIndex.has(x.encId)).reverse().map((x) => [x.encId, x])).values()].slice(0, 2);
  for (const x of open) if (!seen.has(x.encId)) { seen.add(x.encId); add('review', `mis:${x.encId}`, `Redo after a mistake: ${encIndex.get(x.encId).enc.title || x.encId}`, 6, { open: x.encId }, 'mistake'); }
  const pl = Object.entries(pile()).filter(([id]) => encIndex.has(id) && !seen.has(id)).sort((a, b) => a[1].seen - b[1].seen)[0];
  if (pl) { seen.add(pl[0]); add('review', `pile:${pl[0]}`, `From your pile: ${encIndex.get(pl[0]).enc.title || pl[0]}`, 8, { open: pl[0] }, 'pile'); }
  // review gets at most a third of the time; the rest goes to new material in the chosen courses
  let left = minutes; const out = []; const take = (list, cap) => { let used = 0; for (const s of list) if (s.min <= left && used + s.min <= cap) { out.push(s); left -= s.min; used += s.min; } };
  take(groups.review, Math.max(8, Math.round(minutes / 3)));
  const feyn = minutes >= 45 ? 8 : 0, boss = minutes >= 90 ? 30 : 0, newBudget = left - feyn - boss, order = courseOrder();
  const mainBudget = minutes >= 90 ? Math.round(newBudget * 0.6) : newBudget;
  const first = newMaterial(order[0], mainBudget, seen); for (const s of first) { out.push(s); left -= s.min; }
  if (minutes >= 90) { const second = newMaterial(order[1], newBudget - first.reduce((a, s) => a + s.min, 0), seen); for (const s of second) { out.push(s); left -= s.min; } }
  const ws = weakSpots(encIndex, 3);
  if (minutes >= 60) for (const w of ws.slice(0, 1)) { const [c, s] = w.key.split('/'), r = findRoom(c, s), lab = r?.encounters.find((e) => e.type === 'lab'), der = r?.encounters.find((e) => e.type === 'derive' && !passed(e)), pick = lab || der; if (pick && !seen.has(pick.id) && (EST[pick.type] || 12) <= left) { seen.add(pick.id); out.push({ key: `weak:${pick.id}`, label: `Weak spot, ${pick.type === 'lab' ? 'experiment' : 'derivation'}: ${pick.title || pick.id}`, min: EST[pick.type] || 12, act: { open: pick.id }, kind: 'weak' }); left -= EST[pick.type] || 12; } }
  if (feyn && left >= feyn) { out.push({ key: 'feynman', label: 'Feynman: explain one topic in your own words', min: feyn, act: { tab: 'feynman' }, kind: 'feynman' }); left -= feyn; }
  if (boss && left >= 25) { const bs = [...encIndex.values()].filter((r) => r.enc.type === 'boss' && r.course === order[0] && !seen.has(r.enc.id)).sort((a, b) => (store.isSolved(a.enc.id) ? 1 : 0) - (store.isSolved(b.enc.id) ? 1 : 0) || Math.random() - 0.5)[0]; if (bs) out.push({ key: `boss:${bs.enc.id}`, label: `Exam problem: ${bs.enc.title}`, min: Math.min(left, bs.enc.minutes), act: { open: bs.enc.id }, kind: 'boss' }); }
  if (minutes >= 30 && !out.some((s) => s.kind === 'new')) out.push({ key: 'drill', label: 'Drill: spot the error / limiting cases', min: 10, act: { tab: 'drills' }, kind: 'drill' });
  return out;
}
function renderPlan(host) {
  const ses = store.val('session', {}) || {}, today = todayStr(), done = ses.date === today ? ses.done || {} : {}, minutes = ses.date === today ? ses.minutes || 60 : 60;
  const steps = ses.date === today && ses.steps ? ses.steps : null;
  const draw = () => {
    const cur = store.val('session', {}) || {}, st = cur.date === today ? cur.steps : null, dn = cur.date === today ? cur.done || {} : {};
    host.innerHTML = M(`<p class="src">Tell me how much time you have. I pick the course that needs it most and the next exercises of its guided route, plus your due respawns, open mistakes, pile and weak spots. Nothing is forced: skip what you like.</p><div class="row">${[30, 60, 90, 120].map((x) => `<button class="${(cur.minutes || 60) === x && st ? 'go' : 'chip btn'}" data-pm="${x}">${x} min</button>`).join('')}</div>
      ${st ? `<h3>Today's session (${st.reduce((s, x) => s + x.min, 0)} min, ${st.filter((x) => dn[x.key]).length}/${st.length} done)</h3><p class="src">Review first (${st.filter((x) => ['respawn', 'mistake', 'pile'].includes(x.kind)).reduce((s, x) => s + x.min, 0)} min), then new material in the course that needs it most, then a weak spot, Feynman and an exam problem for long sessions.</p><div class="maplist">${st.map((x) => `<div class="maprow pilerow${dn[x.key] ? ' fixed' : ''}"><label class="mt"><input type="checkbox" data-pdone="${x.key}" ${dn[x.key] ? 'checked' : ''}> ${x.label}</label><span class="md">${x.room ? x.room + ' · ' : ''}<button class="go" data-pstart="${x.key}">Start</button></span></div>`).join('')}</div>` : '<p>Choose a duration to get a session.</p>'}`);
    host.querySelectorAll('[data-pm]').forEach((b) => (b.onclick = () => { store.setVal('session', { date: today, minutes: +b.dataset.pm, steps: planSteps(+b.dataset.pm), done: {} }); draw(); }));
    host.querySelectorAll('[data-pdone]').forEach((c) => (c.onchange = () => { const s2 = store.val('session', {}); store.setVal('session', { ...s2, done: { ...(s2.done || {}), [c.dataset.pdone]: c.checked } }); draw(); }));
    host.querySelectorAll('[data-pstart]').forEach((b) => (b.onclick = () => { const x = (store.val('session', {}).steps || []).find((y) => y.key === b.dataset.pstart); if (!x) return; if (x.act.tab) { renderStudy(x.act.tab); return; } const s2 = store.val('session', {}); store.setVal('session', { ...s2, done: { ...(s2.done || {}), [x.key]: true } }); closeOverlay(true); openById(x.act.open); player.enabled = true; }));
  };
  void steps; void done; void minutes; draw();
}
// ---- settings behind the gear (Phase 3: the long menu and the compact menu are gone; the hub replaced them)
function settingsHtml() {
  const SYM = { gfx: 'torch', profile: 'journal', update: 'review', theme: 'sun', controls: 'compass', guide: 'map', connections: 'bridge', litetoggle: 'list', landscape: 'shuffle', unlock: 'shuffle', help: 'book', tutorial: 'scroll' };
  const big = (m, title, sub) => `<button class="bigbtn" data-m="${m}">${ic(SYM[m] || 'sparkle')}<b>${title}</b><span>${sub}</span></button>`;
  const tutOn = !!(store.val('settings', {}) || {}).tutorial || !!tutorial?.isOn();
  return `<label class="tt-check" for="set-tutorial"><input type="checkbox" id="set-tutorial" ${tutOn ? 'checked' : ''}><span class="tt-box">${ic('check')}</span><span class="tt-ctext"><b>${ic('scroll')} Play the tutorial</b><span>a guided walk you play yourself: the Camp, a tower, a floor, cards and hearts, quest stops, bounties, the keys. A sandbox: nothing in it is saved.</span></span></label>
    <div class="menu menu6">${big('profile', 'Profile and settings', `${store.profile} \u00b7 ${sync.available ? sync.status : 'browser only'} \u00b7 graphics, sound, achievements (P)`)}
    ${big('update', 'Update now', 'get the newest version of the game from the server onto this device')}
    ${big('gfx', `Low graphics: ${lowGfxOn() ? 'on' : 'off'}`, lowGfxOn() ? 'fewer pixels, 30 frames a second, one torch light in the tower: switch back to automatic' : 'for a slow or laggy PC: fewer pixels and lights, 30 frames a second')}
    ${big('theme', `Theme: ${isLight() ? 'light' : 'dark'}`, isLight() ? 'switch to the dark theme' : 'switch to the white room (light theme)')}
    ${big('controls', `Controls: ${touch ? 'touch' : 'keyboard and mouse'}`, touch ? 'switch to the keyboard and mouse layout' : 'switch to the touch layout (stick, drag to look)')}
    ${big('guide', `Guide: ${guideOn() ? 'on' : 'off'}`, guideOn() ? 'the gold beam and the objective line point to the next room' : 'switch the guided route back on')}
    ${big('connections', 'Connections here', 'how the room or star in front of you links to other topics (K)')}
    ${big('litetoggle', lite ? 'Switch to the 3D game' : 'Simple menu (no 3D)', lite ? 'walk around, experiments, both panels side by side' : 'for slow phones: no walking, only lists')}
    ${touch && !lite ? big('landscape', 'Play sideways', 'lock the screen to landscape (this visit only)') + big('unlock', 'Let the screen rotate', 'unlock the rotation') : ''}
    ${big('help', 'Controls and help', touch ? 'stick, look, buttons, both panels (F1)' : 'keys and tips (F1)')}${lite ? '' : big('tutorial', 'Room tour', 'the labelled tour of the room you are in')}</div>`;
}
function roomMenuHtml() {
  if (!room) return '';
  return `<div class="menu"><p class="src">${room.intro || ''}</p>${groups.map((g, i) => `<button class="bigbtn" data-m="group:${i}"><b>${g.label}</b><span>${g.items.filter(passed).length} of ${g.items.length} done</span></button>`).join('')}<button class="bigbtn" data-m="conn"><b>Connections</b><span>how this room links to others</span></button><button class="bigbtn" data-m="hub"><b>Back to the Camp</b></button></div>`;
}
function wireMenu() {
  const tc = document.getElementById('set-tutorial'); if (tc) tc.onchange = () => { const st = store.val('settings', {}) || {}; store.setVal('settings', { ...st, tutorial: tc.checked }); if (tc.checked) { closeOverlay(true); tutorial?.start(); } else tutorial?.end(true); };
  document.querySelectorAll('[data-m]').forEach((b) => (b.onclick = async () => {
    const [k, arg] = b.dataset.m.split(':');
    if (k === 'stats') openOverlay('stats'); else if (k === 'missions') openOverlay('missions'); else if (k === 'study') openOverlay('pile'); else if (k === 'exam') openOverlay('exam'); else if (k === 'map') openOverlay('map'); else if (k === 'profile') openOverlay('profile'); else if (k === 'menu' || k === 'hub') openOverlay('hub');
    else if (k === 'guide') { store.setFlag('guide-off', guideOn()); refresh(); openOverlay('settings'); if (inNexus) goNexus(); }
    else if (k === 'formulas') { closeOverlay(true); openCodex(); }
    else if (k === 'goto') { const [c, r] = arg.split('/'); if (lite) { await loadRoom(c, r, { silent: true }); openOverlay('roomMenu'); } else { closeOverlay(true); await loadRoom(c, r, { silent: false }); player.enabled = true; } }
    else if (k === 'quick') { closeOverlay(true); startQuick(); }
    else if (k === 'today') { openOverlay('pile'); renderStudy('today'); }
    else if (k === 'sheets') { openOverlay('pile'); renderStudy('sheets'); }
    else if (k === 'help') openOverlay('help'); else if (k === 'tutorial') { closeOverlay(true); startTutorial(); }
    else if (k === 'settings') openOverlay('settings');
    else if (k === 'update') { closeOverlay(true); try { await window.__game?.syncNow?.(); } catch { /* offline */ } updateNow((html, last) => toast(html, last ? 8000 : 600000)); }
    else if (k === 'run') { closeOverlay(true); campaign.startRun(); } else if (k === 'campaign') openOverlay('campaign'); else if (k === 'tower') openOverlay('tower');
    else if (k === 'gfx') { const st = store.val('settings', {}) || {}, q = lowGfxOn() ? 'auto' : 'low'; store.setVal('settings', { ...st, quality: q }); quality?.setMode(q); if (inTowerFloor) toast('Low graphics apply fully from the next floor you enter.'); openOverlay('settings'); }
    else if (k === 'theme') { setThemeChoice(isLight() ? 'dark' : 'light'); reloadWithout(); }
    else if (k === 'controls') { setControlsChoice(touch ? 'desktop' : 'touch'); reloadWithout('touch'); }
    else if (k === 'landscape') { closeOverlay(true); lockLandscape(); }
    else if (k === 'unlock') { closeOverlay(true); unlockOrientation(); }
    else if (k === 'nexus') { closeOverlay(true); goNexus(); } else if (k === 'litetoggle') setLitePref(!lite);
    else if (k === 'group') { closeOverlay(true); openGroup(groups[+arg]); }
    else if (k === 'conn') { closeOverlay(true); openConnections(`${course.id}/${room.slug}`); }
    else if (k === 'connections') { closeOverlay(true); connectionsHere(); } else if (k === 'allconn') { closeOverlay(true); openConnections(null); }
  }));
}
// ================================================================ "start now or remind me later" (opened by tapping a notification: ?suggest=quick | ?suggest=open:<exercise id>)
let suggestion = null;
function showSuggest(spec) {
  let title, detail, start;
  if (spec === 'quick') { title = 'Quick session'; detail = quickInfo(); start = () => startQuick(); }
  else if (spec === 'run' && campaign) { title = 'Today\u2019s run'; detail = campaign.startLine(); start = () => campaign.startRun(); }
  else if (spec.startsWith('open:') && encIndex.has(spec.slice(5))) {
    const ref = encIndex.get(spec.slice(5)), e = ref.enc; title = `${typeName[e.type] || e.type} \u201c${prettyText(e.title || e.id)}\u201d`; detail = `${findRoom(ref.course, ref.roomId)?.title || ''}`; start = () => openById(e.id);
  } else return false;
  const soon = new Date(Date.now() + 3600e3), hhmm = `${String(soon.getHours()).padStart(2, '0')}:${String(Math.ceil(soon.getMinutes() / 5) * 5 % 60).padStart(2, '0')}`;
  suggestion = { spec, what: `${title}: ${detail}`, start, html: `<p class="src">Suggested for now</p><h2>${title}</h2><p class="src">${detail}</p>
    <div class="row"><button class="go" id="sg-now">Start now</button></div>
    <h3>Not now? Remind me</h3>
    <div class="row">${[[5, '5 min'], [10, '10 min'], [30, '30 min'], [60, '1 hour']].map(([n, l]) => `<button class="chip btn sg-later" data-min="${n}">in ${l}</button>`).join('')}</div>
    <div class="row"><label>or at <input type="time" id="sg-time" value="${hhmm}"></label><button class="chip btn" id="sg-at">Remind me then</button></div>
    <div class="msg" id="sg-msg"></div>` };
  openOverlay('suggest'); return true;
}
function wireSuggest() {
  $('sg-now').onclick = () => { const go = suggestion.start; closeOverlay(true); player.enabled = true; go(); };
  const say = (t, cls = '') => { const el = $('sg-msg'); el.className = `msg ${cls}`; el.textContent = t; };
  const remind = async (body) => {
    say('One moment...', 'dim');
    try {
      const r = await fetch('/api/remind', { method: 'POST', headers: { 'Content-Type': 'application/json', ...apiHeaders() }, body: JSON.stringify({ spec: suggestion.spec, what: suggestion.what.replace(/<[^>]+>/g, ''), ...body }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { say(`Okay. I will remind you ${j.day === 'tomorrow' ? 'tomorrow ' : ''}at ${j.at}.`, 'good'); document.querySelectorAll('#ov-body .sg-later, #sg-at').forEach((b) => (b.disabled = true)); }
      else if (r.status === 503) say('Reminders are not switched on at the server yet. On the server run rpg-update once. If you never set up the notifications: sudo bash /opt/physics-rpg/deploy/notify-setup.sh', 'bad');
      else say(j.error || 'Could not set the reminder.', 'bad');
    } catch { say('Could not reach the server.', 'bad'); }
  };
  document.querySelectorAll('.sg-later').forEach((b) => (b.onclick = () => remind({ minutes: +b.dataset.min })));
  $('sg-at').onclick = () => { const v = $('sg-time').value; if (/^\d{1,2}:\d{2}$/.test(v)) remind({ at: v }); else say('Pick a time first.', 'bad'); };
}
// ================================================================ what I did today
function todayItems() {
  const date = todayStr(), log = store.activityOn(date), seen = new Set(log.map((x) => x.id)), items = log.map((x) => ({ ...x }));
  for (const [id, v] of Object.entries(store.snapshot.solved || {})) // finished earlier today, before the activity log existed: shown without XP
    if (!seen.has(id) && v.at && localDate(v.at) === date && encIndex.has(id)) { const e = encIndex.get(id).enc; items.push({ t: v.at, id, title: e.title || id, type: e.type, ok: !v.failed, xp: null, review: false }); }
  return items.sort((a, b) => a.t - b.t);
}
const hhmm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
function todayHtml() {
  const date = todayStr(), all = todayItems(), items = all.filter((x) => !x.mission), ms = todays(), day = store.missionsOf(date), doneM = ms.filter((m) => day.done[m.id]), g = goalInfo();
  const okN = items.filter((x) => x.ok).length, failN = items.length - okN, cleared = items.filter((x) => x.ok && x.review).length, xp = store.xpOn(date);
  const row = (x) => { const ref = encIndex.get(x.id), room = ref ? findRoom(ref.course, ref.roomId) : null, course = ref ? findCourse(ref.course)?.region : '';
    return `<div class="maprow todayrow ${x.ok ? 'ok' : 'miss'}"><button class="link" data-todayopen="${x.id}"${ref ? '' : ' disabled'}><span class="mt">${x.ok ? ic('check') : ic('x')} ${typeName[x.type] || x.type} \u201c${prettyText(x.title)}\u201d</span></button><span class="mp">${x.xp ? `+${x.xp} XP` : x.xp === 0 ? 'no XP' : ''}</span><span class="md">${[course, room?.title, hhmm(x.t)].filter(Boolean).join(' \u00b7 ')}${x.review && x.ok ? ' \u00b7 respawn cleared' : ''}${!x.ok ? ' \u00b7 comes back as a respawn' : ''}</span></div>`; };
  return `<div class="msn-head"><div><b>${g.min} min</b> on exercises today<div class="src">${g.ex} finished${campaign ? ` · ${campaign.chipText()}` : ''}</div></div>
    <div><b>${okN} exercise${okN === 1 ? '' : 's'}</b> passed${cleared ? ` (${cleared} respawn${cleared === 1 ? '' : 's'} cleared)` : ''}<div class="src">${failN ? `${failN} to retry: they come back as respawns` : 'nothing failed so far'}</div></div>
    <div><b>${xp >= 0 ? '+' : '\u2212'}${Math.abs(xp)} XP</b> today<div class="src">${doneM.length} of ${ms.length} missions done, streak ${streakNow().count} day${streakNow().count === 1 ? '' : 's'}</div></div></div>
    ${items.length ? `<h3>Exercises (${items.length})</h3><div class="maplist">${items.map(row).join('')}</div>` : '<p>Nothing finished yet today. A quick session is the easiest start.</p>'}
    ${doneM.length ? `<h3>Missions done (${doneM.length})</h3><div class="maplist">${doneM.map((x) => `<div class="maprow msn done"><span class="mt"><span class="tag">${x.kind}</span> ${x.title}</span><span class="mp">done</span></div>`).join('')}</div>` : ''}
    <div class="row"><button class="go" id="today-quick">Quick session (${quickInfo()})</button></div>`;
}
function wireToday(host) {
  host.querySelectorAll('[data-todayopen]').forEach((b) => (b.onclick = () => openFromPile(b.dataset.todayopen)));
  const q = host.querySelector('#today-quick'); if (q) q.onclick = () => startQuick();
}
// ================================================================ motivation, quick session, weekly summary
const exercisesToday = () => new Set(todayItems().filter((x) => !x.mission).map((x) => x.id)).size; // finished today, passed or not
// minutes on exercises and exercises finished today (shown on the Today page; the run decides how much to do)
function goalInfo() { return { min: Math.floor(studyToday() / 60), ex: exercisesToday() }; }
// Motivation: a short message now and then while you work, not a target. After every few finished exercises (4 to 7, irregular)
// and after about every 25 minutes of active study, one line, never two within 4 minutes. No message without real work behind it.
const MOT = { ex: 0, nextEx: 4 + Math.floor(Math.random() * 4), sec: studyToday(), nextSec: studyToday() + (22 + Math.random() * 8) * 60, last: -Infinity };
const MOT_EX = ['Nice rhythm. {n} exercises in this session: this is how exams get easy.', '{n} exercises done in a row. Each one is a pattern you will recognise in the exam.',
  'Keep going: {n} exercises this session. Small steps, every day, add up fast.', 'That is {n} exercises. You are building the routine that wins in January.',
  '{n} exercises solved. Future you in the exam hall says thanks.', 'Steady work: {n} exercises. Mistakes now are cheaper than mistakes in the exam.'];
const MOT_TIME = ['{m} minutes of real study today. A short break (stand up, water) keeps the next block sharp.', '{m} minutes focused today. Strong. Two minutes of break, then on.',
  '{m} minutes in. The hard part is starting, and you are well past it.', '{m} minutes of work today. If something feels stuck: walk away for 3 minutes, then look again.',
  '{m} minutes today. Consistency beats intensity, and today you are consistent.'];
// A computed reason to go on: what the rest of today's run does for the exam. An old-exam problem (a boss) counts as "within reach"
// once you have the theory it needs: every lesson of its room passed, plus its own prerequisite fight (boss.requires) if it lists one;
// a boss you passed counts too. The course share is the passed exercises of that course. `next` is the closest boss not yet in reach.
const counted = (e) => e.type !== 'sandbox' && !e.book && !e.sim && !e.synthetic;
function examReach(extra = new Set()) {
  const ok = (e) => store.isPassed(e.id) || extra.has(e.id), out = { bosses: 0, reach: 0, courses: {}, next: null };
  for (const c of catalog) {
    let n = 0, d = 0;
    for (const r of c.rooms) {
      const es = r.encounters.filter(counted), lessons = es.filter((e) => e.type === 'lesson' && !e.reading); /* the script-reading cards are their own track, as in the campaign */
      n += es.length; d += es.filter(ok).length;
      for (const b of es.filter((e) => e.type === 'boss')) {
        out.bosses++;
        const need = [...lessons, ...[].concat(b.requires || []).map((id) => encIndex.get(id)?.enc).filter(Boolean)].filter((e) => !ok(e));
        if (ok(b) || !need.length) { out.reach++; continue; }
        if (!out.next || need.length < out.next.need.length) out.next = { boss: b, room: r, need };
      }
    }
    out.courses[c.id] = { n, d };
  }
  return out;
}
function reasonLine() {
  if (!campaign?.isSetup?.()) return '';
  const ri = campaign.runInfo?.(); if (!ri || ri.complete) return '';
  const open = ri.r.stops.filter((x, i) => !x.action && ri.st[i] === 'open' && encIndex.has(x.id)).map((x) => x.id);
  if (!open.length) return '';
  const now = examReach(), then = examReach(new Set(open)), gain = then.reach - now.reach;
  const cs = [...new Set(open.map((id) => encIndex.get(id).course))].map((c) => {
    const a = now.courses[c], b = then.courses[c], nm = findCourse(c)?.name || c;
    const x = Math.round(100 * a.d / a.n), y = Math.round(100 * b.d / b.n); return y > x ? `${nm} from ${x}% to ${y}% done` : ''; }).filter(Boolean).join(', ');
  const first = encIndex.get(open[0]).enc.title, rest = open.length - 1;
  const what = `“${String(first).replace(/<[^>]+>/g, '').slice(0, 60)}”${rest ? ` and the other ${rest} stop${rest === 1 ? '' : 's'} of today's run` : ''}`;
  const nx = now.next, clean = (t) => String(t).replace(/<[^>]+>/g, '').replace(/^(Boss|Test exam boss):\s*/i, '').slice(0, 60);
  const closest = nx ? ` Closest next: \u201c${clean(nx.boss.title)}\u201d (${nx.room.title}), ${nx.need.length} to go: ${nx.need.slice(0, 2).map((e) => clean(e.title)).join(', ')}${nx.need.length > 2 ? ', \u2026' : ''}.` : '';
  return `<br><b>Why go on:</b> finishing ${what} brings ${cs || 'you closer to the exam'}` + (gain > 0 ? `; you can then take on <b>${then.reach} of ${then.bosses}</b> old-exam problems (${gain} more than now).` : `; ${now.reach} of ${now.bosses} old-exam problems are within reach so far.${closest}`);
}
function motivate(kind) {
  if (performance.now() - MOT.last < 4 * 60e3) return; MOT.last = performance.now();
  const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
  let t = kind === 'ex' ? pick(MOT_EX).replace('{n}', MOT.ex) : pick(MOT_TIME).replace('{m}', Math.round(studyToday() / 60));
  let why = ''; try { why = reasonLine(); } catch { /* the reason is optional */ }
  toast(t + why, why ? 11000 : 5000); // long enough to read the reason
}
function checkGoal(finished = false) {
  if (finished) { MOT.ex++; if (MOT.ex >= MOT.nextEx) { MOT.nextEx = MOT.ex + 4 + Math.floor(Math.random() * 4); motivate('ex'); } }
  const sec = studyToday(); if (sec >= MOT.nextSec) { MOT.nextSec = sec + (22 + Math.random() * 8) * 60; motivate('time'); }
}
let queueLabel = 'pile';
// A short session: due respawns first (at most 2), then the next unfinished exercises of the recommended room, usually 10 to 20 minutes in all
function quickIds() {
  const out = [], push = (id) => { if (id && encIndex.has(id) && !out.includes(id)) out.push(id); }, mins = () => out.reduce((s, id) => s + (EST[encIndex.get(id).enc.type] || 10), 0);
  const rv = store.snapshot.reviews || {};
  store.dueReviews().filter((id) => encIndex.has(id)).sort((a, b) => (rv[a].due || 0) - (rv[b].due || 0)).slice(0, 2).forEach(push); // most overdue first
  const n = nextRouteStep();
  if (n) {
    push(n.enc?.id);
    for (const e of n.room.encounters) { if (mins() >= 10 || out.length >= 3) break; if (!['sandbox', 'boss'].includes(e.type) && core(e) && !store.isPassed(e.id) && !isLocked(e) && (EST[e.type] || 10) + mins() <= 14) push(e.id); }
  }
  return out.slice(0, 3);
}
function quickInfo() { const ids = quickIds(); if (!ids.length) return 'nothing left'; const min = ids.reduce((s, id) => s + (EST[encIndex.get(id).enc.type] || 10), 0); return `${ids.length} exercise${ids.length > 1 ? 's' : ''}`; }
function startQuick() {
  const ids = quickIds();
  if (!ids.length) { toast('Nothing to do right now: no respawns are due and the guided route is finished. Try the exam hall.'); return; }
  queueLabel = 'Quick session'; pileQueue = ids; openFromPile(ids[0], true);
}
// ---- Stats page (tap the XP counter or Menu > Stats): streak, calendar, last 7 days and every course at a glance
// one day of the heatmap, shown under it when a day is tapped: minutes, exercises, runs and the minutes per course
function dayInfoHtml(d) {
  const m = Math.round(store.activeSecondsOn(d) / 60), acts = store.activityOn(d), ok = acts.filter((x) => x.ok).length, miss = acts.filter((x) => !x.ok).length;
  const runs = (store.val('runLog', []) || []).filter((x) => x.date === d).length, by = ((store.snapshot.flags || {}).activeBy || {})[d] || {};
  const per = {}; for (const [k, sec] of Object.entries(by)) { const c = k.split('|')[0]; per[c] = (per[c] || 0) + sec; }
  const courses = Object.entries(per).filter(([, sec]) => sec >= 30).sort((a, b) => b[1] - a[1]).map(([c, sec]) => `${findCourse(c)?.name || (c === 'mixed' ? 'mixed' : c)} ${Math.round(sec / 60)} min`).join(' \u00b7 ');
  const when = new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  return `<b>${when}${d === todayStr() ? ' (today)' : ''}:</b> ${m} min studied${ok || miss ? ` \u00b7 ${ok} exercise${ok === 1 ? '' : 's'} passed${miss ? `, ${miss} to retry` : ''}` : ''}${runs ? ` \u00b7 ${runs} run${runs === 1 ? '' : 's'} finished` : ''}${breaksOn(d) || breakSecondsOn(d) ? ` \u00b7 ${Math.round(breakSecondsOn(d) / 60)} min break (${breaksOn(d)}\u00d7)` : ''}${courses ? `<br><span class="src">${courses}</span>` : ''}`;
}
// a tap on a heatmap day shows that day (delegated: the stats are drawn into the campaign page and redrawn often)
document.addEventListener('click', (ev) => { const c = ev.target.closest?.('.st-c[data-day]'); if (!c) return; const box = c.closest('.st-cal')?.parentElement?.querySelector('.st-dayinfo'); if (!box) return;
  box.innerHTML = dayInfoHtml(c.dataset.day); c.parentElement.querySelectorAll('.st-c.sel').forEach((x) => x.classList.remove('sel')); c.classList.add('sel'); });
document.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('.st-c[data-day]')) { ev.preventDefault(); ev.target.click(); } });
function statsHtml() {
  const sn = streakNow(), lv = levelOf(store.xp), log = store.val('runLog', []) || [], runDates = new Set(log.map((x) => x.date)), active = activeDays();
  const days = []; const start = new Date(); start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - 7 * 11);
  for (let i = 0; i < 84; i++) { const d = new Date(start); d.setDate(start.getDate() + i); days.push(todayStr(d)); }
  const today = todayStr(), mins = (d) => Math.round(store.activeSecondsOn(d) / 60), exs = (d) => store.activityOn(d).filter((x) => x.ok).length;
  const lvl = (d) => { const m = mins(d), e = exs(d); return d > today ? -1 : !m && !e && !active.has(d) ? 0 : m >= 60 || e >= 8 ? 4 : m >= 30 || e >= 4 ? 3 : m >= 10 || e >= 2 ? 2 : 1; };
  const cells = days.map((d) => `<i class="st-c l${lvl(d)}${runDates.has(d) ? ' run' : ''}${d === today ? ' now' : ''}"${d > today ? '' : ` data-day="${d}" role="button" tabindex="0"`} title="${d}: ${mins(d)} min, ${exs(d)} passed${runDates.has(d) ? ', run finished' : ''}"></i>`).join('');
  const w = weekStats(), mx = Math.max(30, ...w.minutes);
  const bars = w.days.map((d, i) => `<div class="sx-day"><span style="height:${Math.round(100 * w.minutes[i] / mx)}%"></span><b>${w.minutes[i] || ''}</b><em>${new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}</em></div>`).join('');
  const grades = Object.fromEntries((campaign?.grades?.() || []).map((g) => [g.cid, g.grade]));
  const course = (c) => { const all = c.rooms.flatMap((r) => r.encounters.filter((e) => core(e))), pass = all.filter((e) => store.isPassed(e.id)).length, reads = c.rooms.flatMap((r) => r.encounters.filter((e) => e.reading)), rp = reads.filter((e) => store.isPassed(e.id)).length;
    const pct = (a, b) => (b ? Math.round(100 * a / b) : 0), days2 = daysToExam(new Date(), c.id);
    return `<div class="st-course"><div class="st-ch"><b>${c.name}</b><span class="src">${days2 > 0 ? `exam in ${days2} days` : ''}${grades[c.id] ? ` · forecast ${grades[c.id]}` : ''}</span></div>
      <div class="st-line"><span>Exercises</span><span class="fg-bar"><i style="width:${pct(pass, all.length)}%"></i></span><b>${pass}/${all.length}</b></div>
      ${reads.length ? `<div class="st-line"><span>Script read</span><span class="fg-bar"><i style="width:${pct(rp, reads.length)}%"></i></span><b>${rp}/${reads.length}</b></div>` : ''}
</div>`; };
  const deriv = Object.values(store.val('derivs', {}) || {}).filter((x) => x.lv >= 4).length, cardsN = cards.deck(catalog, (id) => store.isPassed(id)).length;
  const tile = (big, small, cls = '') => `<div class="st-tile ${cls}"><b>${big}</b><span>${small}</span></div>`;
  // all-time study hours (active time only: the clock stops after a minute without input), split by course and by kind of study
  const hm = (sec) => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  const tot = store.activeTotal(), split = store.activeSplit(), KINDN = { drills: 'Drills', 'mixed-practice': 'Mixed practice', 'explain-it': 'Feynman', calibration: 'Calibration', derivation: 'Derivations', 'formula-forge': 'Forge', 'units-duel': 'Units duel', summary: 'Summary', mistakes: 'Mistakes', 'script-reading': 'Script', sheet: 'Sheets', exam: 'Exam hall', other: 'Rooms and other' };
  const kindName = (k) => KINDN[k] || String(k).replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase());
  const hrow = (name, sec, cls = '') => `<div class="st-hrow ${cls}"><span>${esc(name)}</span><span class="fg-bar"><i style="width:${Math.round(100 * sec / Math.max(1, tot))}%"></i></span><b>${hm(sec)}</b></div>`;
  const byCourse = Object.entries(split.course).sort((a, b) => b[1] - a[1]).map(([c, v]) => hrow(c === 'mixed' ? 'Mixed / several courses' : findCourse(c)?.name || c, v)).join('') + (split.untagged >= 60 ? hrow('Before the split was recorded', split.untagged, 'dim') : '');
  const byKind = Object.entries(split.kind).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => hrow(kindName(k), v)).join('');
  const hoursHtml = `<h3>${ic('timer')} Study time, all time: ${hm(tot)}</h3><p class="src">Only active time counts: the clock stops after a minute without input. ${activeDaysAll()} study days in total.</p><div class="st-hours"><div><b class="src">By course</b>${byCourse || '<p class="src">Nothing recorded yet.</p>'}</div><div><b class="src">By kind of study</b>${byKind || '<p class="src">Nothing recorded yet.</p>'}</div></div>`;
  return `<div class="st-tiles">${tile(`${ic('flame')} ${sn.count}`, `day streak${sn.saved ? ' (kept by the weekly freeze)' : sn.today ? ' · today counted' : sn.alive ? ' · study today to keep it' : ''}`, 'fire')}${tile(`Lv ${lv.lv}`, `${lv.rank} · ${store.xp} XP<span class="fg-bar"><i style="width:${Math.round(100 * lv.into / lv.need)}%"></i></span>`)}${tile(log.length, `runs finished · ${new Set(log.filter((x) => x.date > todayStr(new Date(Date.now() - 30 * 86400000))).map((x) => x.date)).size} run days in 30 days`)}${tile(hm(tot), `total study time · ${hm(w.total * 60)} this week`, 'time')}</div>
    <p class="src">A day counts for the streak when you finish a run or complete a daily mission; one missed day per week is forgiven.</p>
    ${hoursHtml}
    <h3>Last 12 weeks</h3><div class="st-cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<em>${x}</em>`).join('')}${cells}</div><div class="st-dayinfo" id="st-dayinfo">${dayInfoHtml(today)}</div><p class="src st-legend">less <i class="st-c l1"></i><i class="st-c l2"></i><i class="st-c l3"></i><i class="st-c l4"></i> more · <i class="st-c l2 run"></i> run finished</p>
    <h3>Last 7 days (minutes)</h3><div class="sx-days">${bars}</div>
    <h3>Courses</h3><div class="st-courses">${catalog.map(course).join('')}</div>
    <p class="src">${w.exercises} exercises passed this week · ${cardsN} formula cards · ${deriv} of ${derivItems.length} QM derivations mastered</p>`;
}
function activeDaysAll() { const f = store.snapshot.flags || {}; return new Set([...Object.entries(f.active || {}), ...Object.entries(f.study || {})].filter(([, v]) => v >= 60).map(([d]) => d)).size; }
function weekStats() {
  const day = 86400000, now = Date.now(), days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return todayStr(d); });
  const minutes = days.map((d) => Math.round(store.activeSecondsOn(d) / 60));
  const solved = Object.entries(store.snapshot.solved || {}).filter(([id, v]) => encIndex.has(id) && v.at >= now - 7 * day && !v.failed);
  const courses = catalog.map((c) => { const all = c.rooms.flatMap((r) => r.encounters.filter((e) => core(e))), passedN = all.filter((e) => store.isPassed(e.id)).length; return { id: c.id, region: c.region, passed: passedN, total: all.length, week: solved.filter(([id]) => encIndex.get(id).course === c.id).length }; });
  return { days, minutes, studied: minutes.filter((x) => x > 0).length, total: minutes.reduce((a, b) => a + b, 0), exercises: solved.length, missions: days.reduce((n, d) => n + Object.keys(store.missionsOf(d).done).length, 0), courses, weak: weakSpots(encIndex, 2).map((w) => { const [c, s] = w.key.split('/'); return findRoom(c, s)?.title || w.key; }) };
}
function weekHtml() {
  const w = weekStats(), mx = Math.max(20, ...w.minutes), plan = examPlan(catalog, isPassedEnc), best = [...w.courses].sort((a, b) => b.passed / b.total - a.passed / a.total)[0], sn = streakNow();
  const dn = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  return `<div class="msn-head"><div><b>${w.total} min</b> on exercises<div class="src">on ${w.studied} of the last 7 days</div></div>
    <div><b>${w.exercises} exercises</b> passed<div class="src">${w.missions} mission${w.missions === 1 ? '' : 's'} done, streak ${sn.count} day${sn.count === 1 ? '' : 's'}</div></div>
    <div><b>${store.dueReviews().length} respawns</b> due<div class="src">exam in ${plan.days} days: ${plan.left} items to go</div></div></div>
    <div class="spark week">${w.minutes.map((x, i) => `<span><i title="${w.days[i]}: ${x} min" style="height:${Math.max(3, Math.round(38 * x / mx))}px"></i><em>${dn[new Date(w.days[i] + 'T00:00:00').getDay()]}</em></span>`).join('')}</div>
    <h3>Progress per course</h3>${w.courses.map((c) => `<div class="goalrow"><b>${c.region}</b> <span class="src">${c.passed} / ${c.total} done${c.week ? `, ${c.week} new this week` : ''}</span><div class="bar"><i style="width:${Math.round(100 * c.passed / Math.max(1, c.total))}%"></i></div></div>`).join('')}
    <p><b>Strongest:</b> ${best.region}. ${w.weak.length ? `<b>Needs work:</b> ${w.weak.join(' and ')}.` : 'No weak spots recorded yet.'}</p>
    <div class="row"><button class="go" id="week-quick">Quick session</button><button class="chip btn" id="week-plan">Plan longer runs (campaign)</button></div>`;
}
// ================================================================ daily missions
const isPassedEnc = (e) => store.isPassed(e.id);
function todays() {
  const k = todayStr();
  if (!dayMissions || dayKey !== k) { dayMissions = buildMissions({ catalog, banks, links: linksData, store, isPassed: (e) => isPassedEnc(e) || store.hasReview(e?.id ?? e) }); /* a missed question waits for its review date */ dayKey = k; }
  return dayMissions;
}
// One streak for the whole game: a day counts when you finished a run or completed a daily mission. One missed day per
// calendar week (Monday to Sunday) is forgiven. Computed from the history, so runs count even from before this rule.
const mondayOf = (ds) => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return todayStr(d); };
function activeDays() {
  const s = new Set((store.val('runLog', []) || []).map((x) => x.date));
  for (const [d, v] of Object.entries(store.snapshot.missions || {})) if (Object.keys(v?.done || {}).length) s.add(d);
  const st = store.streak; if (st.last) { const d = new Date(st.last + 'T12:00:00'); for (let i = 0; i < Math.min(st.count, 400); i++) { s.add(todayStr(d)); d.setDate(d.getDate() - 1); } }
  return s;
}
function streakNow() {
  const has = activeDays(), d = new Date(), today = todayStr(d), frozen = new Set(); let count = 0, saved = false;
  // a week's one free missed day may already have been spent on another day (stored by the missions, read by the notifier too)
  const fu = store.freezeUsed, spent = (ds) => !!fu && fu.week === weekKey(ds) && fu.saved !== ds;
  if (!has.has(today)) d.setDate(d.getDate() - 1);
  if (!has.has(todayStr(d))) { const prev = new Date(d); prev.setDate(prev.getDate() - 1); if (!has.has(todayStr(prev)) || spent(todayStr(d))) return { count: 0, alive: false, saved: false, today: false }; frozen.add(mondayOf(todayStr(d))); saved = true; d.setDate(d.getDate() - 1); }
  for (let guard = 0; guard < 500; guard++) {
    const ds = todayStr(d);
    if (has.has(ds)) count++;
    else { const prev = new Date(d); prev.setDate(prev.getDate() - 1); if (frozen.has(mondayOf(ds)) || spent(ds) || !has.has(todayStr(prev))) break; frozen.add(mondayOf(ds)); }
    d.setDate(d.getDate() - 1);
  }
  return { count, alive: count > 0, saved, today: has.has(today) };
}
const streakMult = () => 1 + 0.05 * Math.min(10, streakNow().count);
function missionStatus() { const day = store.missionsOf(todayStr()), ms = todays(); return { done: ms.filter((m) => day.done[m.id]).length, total: ms.length, day }; }
// a toast can be dismissed with its small x (long ones are often read faster than they time out)
function toast(html, ms = 4200) { const t = $('toast'); t.innerHTML = `<button class="toast-x" aria-label="Dismiss" title="Dismiss">×</button>${M(html)}`; t.classList.toggle('low', $('overlay').style.display !== 'none' && !!overlay); t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms);
  t.querySelector('.toast-x').onclick = (ev) => { ev.stopPropagation(); clearTimeout(toast.h); t.classList.remove('on'); }; }
function completeMission(m) {
  const date = todayStr(); if (!store.completeMission(date, m.id, m.xp, yesterdayStr(), dayBeforeYesterdayStr())) return;
  const gain = Math.round(m.xp * streakMult()); store.addXp(gain); store.setVal('stats', { ...(store.val('stats', {}) || {}), missions: ((store.val('stats', {}) || {}).missions || 0) + 1 }); setTimeout(runAchievements, 800);
  const st = missionStatus(); let extra = '';
  if (st.done === st.total) { store.addXp(50); extra = ' All missions of the day done: <b>+50 XP bonus</b>.'; }
  const frozen = store.freezeJustUsed === date ? ' <b>Your weekly streak freeze saved the streak.</b>' : '';
  toast(`<b>Mission complete:</b> ${m.title}<br>+${gain} XP (streak bonus ×${streakMult().toFixed(2)}).${extra}${frozen}`);
  sfx.goal(); pulse('right'); refresh(); flashWorld(true);
}
function flashWorld(ok) { if (world) (ok ? world.successEffect() : world.failEffect()); }
window.addEventListener('encounter-done', (ev) => { // memory model: every pass makes the memory of that exercise last longer, a fail weakens it
  const { id, ok } = ev.detail; if (!encIndex.has(id)) return;
  if (ok) { const e = encIndex.get(id).enc, n = cards.lootOf(e); if (n) { const re = cards.rechargeLesson(id); setTimeout(() => toast(`Loot: ${cards.namesOf(e).map((x) => `\u201c${x}\u201d`).join(', ')}${re ? ' (recharged)' : ''}. Play them in fights with the Cards button.`), 1500); } }
  store.setVal('mem', ok ? notePass(store.val('mem', {}) || {}, id) : noteFail(store.val('mem', {}) || {}, id));
});
window.addEventListener('encounter-done', (ev) => {
  const { id, ok } = ev.detail; if (!ok) return;
  for (const m of todays()) if ((m.enc && m.enc.id === id) || m.encId === id) completeMission(m);
});
function missionsHtml() {
  const ms = todays(), day = store.missionsOf(todayStr()), lv = levelOf(store.xp), plan = examPlan(catalog, isPassedEnc), sn = streakNow(), active = sn.count, g = goalInfo();
  return `<div class="msn-head"><div><b>${lv.rank}</b> · level ${lv.lv}<div class="bar"><i style="width:${Math.round(100 * lv.into / lv.need)}%"></i></div><span class="src">${lv.into} / ${lv.need} XP to the next rank</span></div>
    <div><b>Streak: ${active} day${active === 1 ? '' : 's'}</b><div class="src">bonus ×${(1 + 0.05 * Math.min(10, active)).toFixed(2)} on mission XP</div><div class="src">A day counts when you finish today\u2019s run <i>or</i> complete one of these missions. Missions are bonus goals.</div><div class="src">${sn.saved ? '<b class="due">Do one mission today: only your weekly freeze is keeping the streak.</b>' : sn.alive && !sn.today ? 'Do one mission today to keep it.' : ''} ${store.freezeAvailable(todayStr()) ? 'Weekly freeze ready: it forgives one missed day.' : 'Freeze used this week, back on Monday.'}</div></div>
    <div><b>First exam in ${daysToExam()} days</b><div class="src">${plan.done} / ${plan.total} items done; ${plan.left} to go</div></div></div>
    <p class="src">Done today: ${todayItems().filter((x) => !x.mission && x.ok).length} exercises, ${store.xpOn(todayStr()) >= 0 ? '+' : '\u2212'}${Math.abs(store.xpOn(todayStr()))} XP. <button class="link" id="msn-today">See what you did today</button></p>
    <div class="row"><button class="go" id="quick-go">Quick session (${quickInfo()})</button></div>
    <h3>Today's missions (${ms.filter((m) => day.done[m.id]).length} / ${ms.length})</h3><div class="maplist">${ms.map((m) => `<div class="maprow msn${day.done[m.id] ? ' done' : ''}"><span class="mt"><span class="tag">${m.kind}</span> ${m.title}</span><span class="mp">${day.done[m.id] ? 'done' : '+' + Math.round(m.xp * streakMult()) + ' XP'}</span><span class="md">${m.desc}</span>${day.done[m.id] ? '' : `<button class="go" data-mission="${m.id}">Start</button>`}</div>`).join('')}</div>
    <p class="src">New missions every day, chosen by question type like the real exam (multiple choice, derivation, estimation, full problem). Rotating focus course: ${catalog.find((c, i) => i === Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000) % catalog.length)?.region}. Answer at least one mission per day to keep the streak.</p>`;
}
function wireMissions() {
  const qg = $('quick-go'); if (qg) qg.onclick = () => startQuick();
  const mt = $('msn-today'); if (mt) mt.onclick = () => { openOverlay('pile'); renderStudy('today'); };
  document.querySelectorAll('[data-mission]').forEach((b) => (b.onclick = async () => {
    const m = todays().find((x) => x.id === b.dataset.mission); if (!m) return;
    closeOverlay(true);
    if (m.qids) store.setVal('seen-q', [...(store.val('seen-q', []) || []), ...m.qids].slice(-500));
    if (m.enc) openEncounter(m.enc); else await openById(m.encId);
  }));
}
// ================================================================ interaction
let promptTarget = null;
function updatePrompt() {
  if (inNexus) {
    const f = set?.focus, el = $('prompt');
    if (!blocking() && f?.node) { el.style.display = ''; el.textContent = `[E] Fly into: ${f.node.room.title}`; promptTarget = { type: 'nexus', node: f.node }; }
    else if (!blocking() && f?.link) { el.style.display = ''; el.textContent = `[E] Read: ${(f.link.data?.title || f.link.title)}`; promptTarget = { type: 'nexuslink', link: f.link }; } else { el.style.display = 'none'; promptTarget = null; }
    return;
  }
  promptTarget = !blocking() && player.enabled ? player.target() : null;
  const el = $('prompt');
  if (!promptTarget) { el.style.display = 'none'; return; }
  el.style.display = '';
  const t = promptTarget;
  if (t.type === 'portal') el.textContent = dueTarget ? '[E] Enter the review portal' : 'Review portal: nothing is due. Exercises you got wrong come back here after 1, 3, 7 and 16 days (use the Pile (V) for ones you just want to keep)';
  else if (t.type === 'door') el.textContent = '[E] Open the map: travel to another room';
  else if (t.type === 'labholo') el.textContent = `[E] Experiment: ${String(t.enc.title).replace(/\$/g, '')}`;
  else if (String(t.type).startsWith('tw-')) el.textContent = '[E] open';
  else el.textContent = `[E] ${t.spec.label}: ${t.spec.blurb}`;
}
function onKey(e) {
  if (e.code === 'Escape' && !codexOpen && !current && tower?.modalOpen()) { tower.closeModal(); return; } // a tower window sits on top (also of the Camp): Esc closes it first, also while typing in it
  if (e.code === 'Escape' && (overlay || codexOpen)) { codexOpen ? closeCodex() : closeOverlay(); return; } // also while typing in the codex search
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.code === 'Escape') {
    if (codexOpen) { closeCodex(); return; }
    if (overlay) { closeOverlay(); return; }
    if (current && !(runner && !runner.finished)) { closePanel(); return; }
  }
  if (e.code === 'Escape' && tower?.modalOpen()) { tower.closeModal(); return; }
  if ((e.code === 'KeyT' || e.code === 'KeyU') && !tut && !current && tower) { overlay === 'tower' ? closeOverlay() : openOverlay('tower'); return; } // T: the tower (U kept as an alias)
  if (e.code === 'KeyH' && !tut && !current && hub) { if (overlay === 'hub' && hub.view() === 'spread') closeOverlay(); else openOverlay('hub'); return; } // H: the hub (from anywhere)
  if (e.code === 'KeyQ' && !tut && !current && inTowerFloor && !overlay) { tower.endRun('left'); return; }
  if (e.code === 'KeyB' && !tut && tower?.modalOpen()) { toggleCodex(); return; } // the formulas open beside a tower window
  if (tower?.modalOpen()) return;
  if (e.code === 'KeyK' && !tut && !current) { connectionsHere(); return; }
  if (e.code === 'KeyP' && !tut && !current) { overlay === 'profile' ? closeOverlay() : openOverlay('profile'); return; }
  if (e.code === 'F1' && !tut) { e.preventDefault(); overlay === 'help' ? closeOverlay() : openOverlay('help'); return; }
  if (e.code === 'KeyC' && !tut && !current) { overlay === 'campaign' ? closeOverlay() : openOverlay('campaign'); return; } // C: the run ledger (Today, Progress, Trophies, Stats, Log)
  if ((e.code === 'KeyR' && !e.shiftKey || e.code === 'KeyG') && !tut && !current && campaign) { closeOverlay(true); campaign.startRun(); return; } // R: today's run (G still works)
  if (e.code === 'KeyV' && !tut && !current) { overlay === 'pile' ? closeOverlay() : openOverlay('pile'); return; } // V: the last practice place you used
  if (e.code === 'KeyX' && !tut && !current) { const k = desk?.on() ? 'desk' : 'exam'; overlay === k ? closeOverlay() : openOverlay(k); return; }
  if (e.code === 'KeyJ' && !tut && !current) { overlay === 'missions' ? closeOverlay() : openOverlay('missions'); return; }
  if (e.code === 'KeyM' && e.shiftKey && !tut && !current) { overlay === 'map' ? closeOverlay() : openOverlay('map'); return; } // Shift+M: map
  if (e.code === 'KeyM' && !tut && !current) { overlay === 'hub' ? closeOverlay() : openOverlay('hub'); return; } // M: the hub (it replaced the menu)
  if (e.code === 'KeyB' && !tut) { toggleCodex(); return; }
  if (e.code === 'KeyE' && promptTarget && !blocking()) interact(promptTarget);
  if (e.code === 'KeyQ' && !tut && !current) { closeOverlay(true); startQuick(); return; }
  if (e.code === 'KeyN' && !tut && !current && !inNexus) goNexus();
  if (e.code === 'KeyL' && bridgeOn) world.setLabelsVisible(!world.labelsOn);
  if (e.code === 'Space' && view.variant) { e.preventDefault(); togglePause(); }
  if (e.code === 'KeyR' && e.shiftKey && view.variant) replay(); // Shift+R: replay the simulation (R is today's run)
  if (e.code === 'KeyO' && view.variant) toggleLoop();
  if (e.code === 'BracketLeft') setSpeed(pb.speed / 2);
  if (e.code === 'BracketRight') setSpeed(pb.speed * 2);
}
async function interact(it) {
  if (String(it.type).startsWith('tw-')) { tower?.interact(it); return; }
  if (it.type === 'nexuslink') { openLinkPanel(it.link); return; }
  if (it.type === 'nexus') { const n = it.node; warpTo(() => loadRoom(n.course, n.room.slug, { silent: false })); return; }
  if (it.type === 'portal') { if (dueTarget) await openById(dueTarget); return; }
  if (it.type === 'door') { openOverlay('map'); return; }
  if (it.type === 'labholo') { openEncounter(it.enc); return; }
  openGroup(it.spec);
}
async function openById(id) {
  const ref = encIndex.get(id); if (!ref) return;
  if (ref.roomId !== room.slug) await loadRoom(ref.course, ref.roomId, { silent: true });
  openEncounter(ref.enc);
}

// ================================================================ overlays: map and formula codex
// Back inside menus: every overlay opened from another one remembers where it came from; the menu is the root for everything else.
const ovStack = [];
function openOverlay(kind, { back = false } = {}) {
  if (kind === 'menu') kind = hub ? 'hub' : 'settings'; // the long menu is gone (Phase 3): the hub replaced it
  if (kind === 'hub' && hub) { if (stopExam) { stopExam(); stopExam = null; } tower?.hide(); $('overlay').style.display = 'none'; ovStack.length = 0; overlay = 'hub'; player.unlock(); hub.show(back ? hub.view() : 'spread'); return; }
  hub?.hide();
  if (kind === 'tower') { if (!tower) return; if (stopExam) { stopExam(); stopExam = null; } $('overlay').style.display = 'none'; ovStack.length = 0; overlay = 'tower'; player.unlock(); tower.show(); return; }
  tower?.hide();
  if (!back) { if (overlay && overlay !== kind && ovStack[ovStack.length - 1] !== overlay) ovStack.push(overlay); else if (!overlay) ovStack.length = 0; }
  const root = hub ? 'hub' : 'settings', prev = ovStack[ovStack.length - 1] || (['suggest', 'roomMenu'].includes(kind) ? null : root);
  const bb = $('ov-back'); bb.style.display = prev ? '' : 'none'; bb.innerHTML = prev === 'hub' ? `${ic('spread')} Camp` : '\u2190 Back';
  bb.onclick = () => { const to = ovStack.pop() || root; openOverlay(to, { back: true }); };
  overlay = kind; player.unlock();
  $('overlay').style.display = '';
  $('ov-title').textContent = { stats: 'Your stats', settings: 'Settings and help', campaign: 'Today', missions: 'Daily missions', profile: 'Profile, settings and achievements', exam: 'Exam hall: pure exam training', pile: 'Practice', roomMenu: room?.title || 'Room', help: 'Controls and help', suggest: 'Ready?', glossary: 'Glossary', sims: 'Simulation gallery' }[kind] || 'Map: choose a room';
  $('overlay').dataset.kind = kind; if (['desk', 'paper', 'plan'].includes(kind)) { $('ov-title').textContent = kind === 'desk' ? 'Exam desk' : kind === 'paper' ? 'Whole paper' : 'Plans from memory'; }
  if (stopExam) { stopExam(); stopExam = null; }
  if (kind === 'desk') { deskFlow = true; desk.render($('ov-body')); return; }
  if (kind === 'paper') { stopExam = desk.paper($('ov-body'), deskArg, () => openOverlay('desk')); return; }
  if (kind === 'plan') { stopExam = desk.plans($('ov-body'), deskArg, () => openOverlay('desk')); return; }
  if (kind === 'exam') { $('ov-body').innerHTML = ''; stopExam = mountExamHall($('ov-body'), { catalog, banks, store, onGoto: (k) => { const [c, r] = k.split('/'); closeOverlay(true); loadRoom(c, r, { silent: false }); player.enabled = true; } }); return; }
  if (kind === 'pile') { if (studyTab === 'today' && !studyOpened) studyTab = 'sheets'; studyOpened = true; renderStudy(); return; }
  if (kind === 'glossary') { renderGlossary(); return; }
  if (kind === 'sims') { $('ov-body').innerHTML = M(campaign ? campaign.simsHtml() : '<p class="src">No simulations loaded.</p>'); $('ov-body').querySelectorAll('[data-wopen]').forEach((b) => (b.onclick = () => { closeOverlay(true); openById(b.dataset.wopen); player.enabled = true; })); return; }
  if (kind === 'campaign') { renderCampaign(); return; }
  if (kind === 'stats') { $('ov-body').innerHTML = M(statsHtml()); return; }
  if (kind === 'suggest') { $('ov-body').innerHTML = M(suggestion.html); wireSuggest(); return; }
  if (kind === 'roomMenu' || kind === 'settings') { $('ov-body').innerHTML = kind === 'settings' ? settingsHtml() : roomMenuHtml(); wireMenu(); return; }
  $('ov-body').innerHTML = kind === 'missions' ? missionsHtml() : kind === 'profile' ? profileHtml() : kind === 'help' ? helpHtml() : mapHtml();
  if (kind === 'missions') { wireMissions(); return; }
  if (kind === 'profile') { wireProfile(); return; }
  if (kind === 'help') return;
  const ex = $('exp'); if (ex) ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([store.exportJson()], { type: 'application/json' })); a.download = 'physics-rpg-progress.json'; a.click(); };
  const im = $('imp'); if (im) im.onchange = async () => { const f = im.files[0]; if (f && store.importJson(await f.text())) { refresh(); closeOverlay(); } else alert('Not a valid progress file.'); };
  wireMenu();
  document.querySelectorAll('[data-goto]').forEach((b) => (b.onclick = async () => { const [c, r] = b.dataset.goto.split('/'); if (lite) { await loadRoom(c, r, { silent: true }); openOverlay('roomMenu'); return; } loadRoom(c, r, { silent: false }); if (!player.enabled) player.enabled = true; }));
}
let stopExam = null;
// the ledger (the campaign overlay): its suits are the run, progress by topic, trophies and stats (today and this week at its top)
const LEDGER = { today: 'Today', progress: 'Progress by topic', trophies: 'Trophies', stats: 'Your log and stats' };
function openLedger(tab) { campaign?.setTab(tab); openOverlay('campaign'); }
function renderCampaign() { if (!campaign) { $('ov-body').innerHTML = '<p>The campaign could not be loaded.</p>'; return; } const b = $('ov-body'), y = b.scrollTop;
  b.innerHTML = M(campaign.html({ stats: () => `<div class="cp-stats" id="cp-stats">${statsHtml()}</div>`, trophies: trophiesHtml, next: nextTrophies, board: () => sideq?.board(sheetsByCourse, sheetDue) || [],
    log: () => `<div class="cp-log">${todayHtml()}<h3>${ic('list')} The last 7 days</h3>${weekHtml()}</div>` })); campaign.wire(b, renderCampaign); b.scrollTop = y;
  $('ov-title').textContent = LEDGER[campaign.tab()] || 'Today';
  if (campaign.tab() === 'stats') { wireToday(b); const wq = $('week-quick'); if (wq) wq.onclick = () => startQuick(); const wp = $('week-plan'); if (wp) wp.onclick = () => { campaign.setTab('today'); renderCampaign(); }; } }
function updateRunChips() {
  if (!campaign) return; // the run and campaign chips moved to the hub (Today card); the start screen still carries the plan
  const sp = $('st-plan'); if (sp) sp.textContent = campaign.startLine();
  try { if (hub?.isOpen()) hub.render(); } catch { /* hub not set up yet */ }
}
// the run summary must not tear the result of the last exercise away: show it when the panel is closed (or right away if none is open)
let pendingOverlay = null;
function openOverlayWhenFree(kind) { if (current) pendingOverlay = kind; else openOverlay(kind); }
function closeOverlay(silent) {
  if (stopExam) { stopExam(); stopExam = null; }
  tower?.hide(); hub?.hide();
  overlay = null; ovStack.length = 0; $('overlay').style.display = 'none'; $('overlay').classList.remove('dock');
  // (no automatic pointer lock: a click into the 3D view takes the mouse)
}
function mapHtml() {
  const rows = route.map((it, i) => { const [c, s] = it.key.split('/'), r = findRoom(c, s); if (!r) return ''; const p = roomProgress(r), done = routeDone(r); return { i, it, r, c, s, p, done }; }).filter(Boolean);
  const firstOpen = rows.findIndex((x) => !x.done);
  const routeHtml = `<h3>Your route (recommended order)</h3><div class="maplist">${rows.slice(0, 40).map((x, k) => `<button class="maprow${k === firstOpen ? ' here' : ''}" data-goto="${x.c}/${x.s}"><span class="mt">${k + 1}. ${x.r.title}${k === firstOpen ? ' &nbsp;← next' : ''}</span><span class="mp">${x.done ? 'done' : `${x.p.done} / ${x.p.total}`}</span><span class="md">${x.it.why}</span></button>`).join('')}</div>
    <p class="src">Progress and respawns are saved in <b>this browser</b> (this address). <button class="link" id="exp">export progress</button> <label class="link">import <input id="imp" type="file" accept="application/json" style="display:none"></label></p><h3>All rooms by course</h3>`;
  const places = `<div class="row wrap mapplaces">${lite ? '' : '<button class="chip btn" data-m="nexus">Fly to the Nexus (N)</button>'}${inNexus ? '' : '<button class="chip btn" data-m="connections">Connections of this room (K)</button>'}<button class="chip btn" data-m="allconn">All connections</button></div>`;
  return places + routeHtml + mapHtmlCourses();
}
function mapHtmlCourses() {
  return catalog.map((c) => {
    const rows = c.rooms.map((r) => {
      const p = roomProgress(r), here = r.slug === room.slug && c.id === course.id;
      const due = r.encounters.some((e) => store.hasReview(e.id));
      return `<button class="maprow${here ? ' here' : ''}" data-goto="${c.id}/${r.slug}"><span class="mt">${r.title}</span><span class="mp">${p.done} / ${p.total}${due ? ' <b class="due">respawn due</b>' : ''}</span><span class="md">${(r.topics || []).slice(0, 4).join(', ')}</span></button>`;
    }).join('');
    return `<h3>${c.region}</h3><div class="maplist">${rows}</div>`;
  }).join('');
}
// ---- formula drawer (left side, also while a problem is open) ----
let codexOpen = false, codexBuiltFor = null, codexPick = null;
// the course the formula drawer shows: the one picked in its header, else that of the open task (a card, a tower stop or bounty
// step, the tower floor), else the room's; in the Nexus or on a mixed task, the course last shown (never the empty Nexus sheet)
function codexCourse() {
  if (codexPick && findCourse(codexPick)) return findCourse(codexPick);
  const task = tower && (tower.modalOpen() || $('overlay').classList.contains('dock') || inTowerFloor) ? tower.taskCourse?.() : null; // a closed or abandoned stop does not count
  const id = (current?.enc && encIndex.get(current.enc.id)?.course) || task || null;
  const c = (id && findCourse(id)) || course;
  if (c && c.id !== 'nexus' && findCourse(c.id)) return c;
  return findCourse(store.val('codex-last', '')) || findCourse(COURSES[0].id) || c;
}
function codexSwitchHtml(cur) {
  const short = { qm: 'QM', 'solid-state': 'SS', astrophysics: 'Astro' };
  return COURSES.filter((c) => findCourse(c.id)).map((c) => `<button class="cx-pick${c.id === cur ? ' cur' : ''}" data-cxc="${c.id}" title="Formulas: ${c.name}">${short[c.id] || c.name}</button>`).join('');
}
function codexEntries(c = codexCourse()) {
  const cx = codexByCourse[c.id];
  if (cx) return cx.entries;
  // no hand-made codex: collect every displayed equation of the course's lessons
  const seen = new Set(), out = [];
  for (const r of c.rooms) for (const e of r.encounters) if (e.type === 'lesson') {
    const eqs = e.blocks.filter((b) => b.kind === 'eq' && !seen.has(b.tex)); let n = 0;
    for (const b of eqs) { seen.add(b.tex); n++; out.push({ group: r.title, title: eqs.length > 1 ? `${e.title} (${n})` : e.title, tex: b.tex, meaning: b.label || '', source: e.source?.[0]?.where || '' }); }
  }
  return out;
}
function buildCodex() {
  const cc = codexCourse(), entries = codexEntries(cc), by = {};
  for (const e of entries) (by[e.group] ??= []).push(e);
  const render = (tex) => { try { return katex.renderToString(tex, { displayMode: true, throwOnError: false, strict: 'ignore' }); } catch { return tex; } };
  $('cx-title').textContent = `Formulas: ${cc.name}`; store.setVal('codex-last', cc.id);
  const sw = $('cx-switch'); if (sw) { sw.innerHTML = codexSwitchHtml(cc.id); sw.querySelectorAll('[data-cxc]').forEach((b) => (b.onclick = () => { codexPick = b.dataset.cxc; buildCodex(); $('cx').scrollTop = 0; })); }
  $('cx-body').innerHTML = `<input id="cx-search" type="text" class="wide" placeholder="search (name, meaning, symbol)" autocomplete="off">` +
    Object.entries(by).map(([g, es]) => `<h3 class="cxg">${M(prettyText(g))}</h3>` + es.map((e) => {
      const q = (e.title + ' ' + (e.meaning || '') + ' ' + e.tex + ' ' + (e.when || '')).toLowerCase().replace(/"/g, '');
      return `<div class="cxe" data-q="${q}"><div class="cxt">${M(prettyText(e.title))}</div>${render(e.tex)}${e.meaning ? `<div class="cxm">${M(prettyText(e.meaning))}</div>` : ''}${M(whereHtml(e.tex, e.group + ' ' + e.title))}${e.when ? `<div class="cxm"><i>When:</i> ${M(e.when)}</div>` : ''}${e.source ? `<div class="src">${e.source}</div>` : ''}</div>`;
    }).join('')).join('');
  const s = $('cx-search'); s.onkeydown = (ev) => { if (ev.key === 'Escape') { closeCodex(); return; } ev.stopPropagation(); }; s.oninput = () => filterCodex(s.value);
  codexBuiltFor = cc.id;
}
function filterCodex(q) {
  q = q.trim().toLowerCase();
  document.querySelectorAll('.cxe').forEach((d) => (d.style.display = !q || d.dataset.q.includes(q) ? '' : 'none'));
  document.querySelectorAll('.cxg').forEach((h) => { let n = h.nextElementSibling, any = false; while (n && n.classList.contains('cxe')) { if (n.style.display !== 'none') any = true; n = n.nextElementSibling; } h.style.display = any ? '' : 'none'; });
}
function openCodex() {
  if (tower?.codexBlocked()) { toast('Exam assist: no formula sheet on this floor (switch the assist level in the tower).'); return; }
  codexOpen = true; if (codexBuiltFor !== codexCourse().id) buildCodex();
  $('cx').classList.remove('hidden'); $('cx').scrollLeft = 0; player.unlock();
}
function closeCodex() {
  codexOpen = false; codexPick = null; $('cx').classList.add('hidden');
  // (no automatic pointer lock: a click into the 3D view takes the mouse)
}
function toggleCodex() { codexOpen ? closeCodex() : openCodex(); }

// ================================================================ playback of the QM experiment
function setSpeed(s) { pb.speed = Math.max(0.25, Math.min(4, s)); updateBar(); }
function togglePause() { pb.paused = !pb.paused; updateBar(); }
function toggleLoop() { pb.loop = !pb.loop; updateBar(); }
function replay() {
  if (!view.variant) return;
  const sim = new TunnelSim(view.variant);
  runner = { sim, variant: view.variant, done: null, acc: 0, finished: false, finishedAt: 0 };
  view.sim = sim; world.setSim(sim); pb.paused = false;
  if (current && !tut) { $('side').classList.add('hidden'); }
  updateBar();
}
function stepRunner(dt, now) {
  if (!runner) return;
  const { sim } = runner;
  if (!sim.done && !pb.paused) {
    runner.acc += STEPS_PER_SECOND * pb.speed * dt;
    const n = Math.floor(runner.acc); runner.acc -= n;
    for (let i = 0; i < n && !sim.done; i++) sim.step();
    world.updateWave();
  }
  if (sim.done && !runner.finished) {
    runner.finished = true; runner.finishedAt = now;
    if (runner.done) { const cb = runner.done; runner.done = null; player.unlock(); $('side').classList.remove('hidden'); cb(sim); }
    updateBar();
  } else if (sim.done && pb.loop && now - runner.finishedAt > 600) replay();
  const t = $('pb-time'); if (t) t.textContent = `t = ${Math.min(sim.t, sim.tEnd).toFixed(0)} / ${sim.tEnd.toFixed(0)}`;
}
function wirePlaybackBar() {
  $('pb-play').onclick = togglePause; $('pb-replay').onclick = replay; $('pb-loop').onclick = toggleLoop;
  document.querySelectorAll('#pbar [data-sp]').forEach((b) => (b.onclick = () => setSpeed(+b.dataset.sp)));
  $('pb-panel').onclick = () => { if (current) { $('side').classList.remove('hidden'); player.unlock(); } };
}
function updateBar() {
  const bar = $('pbar'); bar.style.display = view.variant ? '' : 'none';
  $('pb-play').textContent = (pb.paused ? 'Play' : 'Pause') + (touch ? '' : ' (Space)');
  $('pb-loop').textContent = `Loop: ${pb.loop ? 'on' : 'off'}`; $('pb-loop').classList.toggle('on', pb.loop);
  document.querySelectorAll('#pbar [data-sp]').forEach((b) => b.classList.toggle('on', +b.dataset.sp === pb.speed));
  $('pb-panel').style.display = current ? '' : 'none';
}

// ================================================================ panel: group list and encounters
function statusOf(enc) { return isLocked(enc) ? 'locked' : store.hasReview(enc.id) ? 'respawn' : store.isPassed(enc.id) ? 'done' : store.isSolved(enc.id) ? 'retry' : 'new'; }
function openGroup(g) {
  closePanel(true); current = { group: g }; player.unlock();
  $('side').classList.remove('hidden');
  const rows = g.items.map((e) => {
    const st = statusOf(e);
    return `<button class="listrow ${st}" data-enc="${e.id}"${st === 'locked' ? ' disabled' : ''}><span class="lt">${e.title}</span><span class="ls">${st === 'locked' ? 'locked' : st}</span><span class="lx">${e.xp || ''}${e.xp ? ' XP' : ''}${e.fight === 'fermi' ? ' · quick' : ''}${e.minutes && e.type === 'boss' ? ` · ${e.minutes} min` : ''}</span></button>`;
  }).join('');
  $('panel').innerHTML = M(`<h2>${g.label}</h2><p class="src">${g.blurb}. Room: ${room.title}.</p>${g.items.some(isLocked) ? '<p class="src">Locked items need an earlier encounter first.</p>' : ''}<div class="list">${rows}</div>`);
  $('panel').querySelectorAll('[data-enc]').forEach((b) => (b.onclick = () => openEncounter(room.encounters.find((e) => e.id === b.dataset.enc), g)));
  updateBar();
}
// The guided-reading card that covers the script section an exercise cites (its source 'where': "Ch. 7.5", "Choudhuri §6.2",
// "4.2.5", ...): shown as a "read it first" strip on derivations and calculations. Section numbers compare as tuples.
const secTuple = (str) => String(str).split('.').map(Number);
const secCmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d; } return 0; };
function readingFor(enc) {
  const ref = encIndex.get(enc.id); if (!ref || enc.reading) return null;
  const srcs = Array.isArray(enc.source) ? enc.source : enc.source ? [enc.source] : [];
  const where = srcs.map((s) => s.where || '').join(' ');
  const m = where.match(/(?:Ch\.|§|Kap\.?|Choudhuri\s*§?|script\s*(?:Ch\.)?)\s*(\d+\.\d+(?:\.\d+)?)/i) || where.match(/^\s*(\d+\.\d+(?:\.\d+)?)/);
  if (!m) return null; const sec = secTuple(m[1]);
  for (const r of findCourse(ref.course)?.rooms || []) for (const e of r.encounters) {
    if (!e.reading) continue; const rng = String(e.source?.[0]?.where || '').match(/^(\d+(?:\.\d+)*)(?:–(\d+(?:\.\d+)*))?/); if (!rng) continue;
    const lo = secTuple(rng[1]), hi = secTuple(rng[2] || rng[1]);
    // a section belongs to the card if it lies between the card's first and last section (the last one with all its subsections)
    if (secCmp(sec, lo) >= 0 && (secCmp(sec, hi) <= 0 || secCmp(sec.slice(0, hi.length), hi) === 0)) return { id: e.id, title: e.title, pages: e.pages, sec: m[1] };
  }
  return null;
}
// fallback: the reading card of the topic the exercise belongs to, else the card of its room
const cardInfo = (e) => ({ fallback: true, id: e.id, title: e.title, pages: e.pages, sec: String(e.source?.[0]?.where || '').match(/^[\d.–]+/)?.[0] || '' });
function readingForAny(enc) {
  const direct = readingFor(enc); if (direct) return direct;
  const ref = encIndex.get(enc.id); if (!ref) return null;
  try { const id = campaign?.topicOf(enc.id)?.reading?.[0]; if (id && encIndex.get(id)) return cardInfo(encIndex.get(id).enc); } catch { /* no campaign */ }
  const room = findCourse(ref.course)?.rooms.find((r) => r.slug === ref.roomId), cards = (room?.encounters || []).filter((e) => e.reading).sort(cmpSec);
  return cards.length ? cardInfo(cards[0]) : null;
}
// out of focus with no guided reading behind the exercise: the theory card of its room is the recharge
function rechargeFor(enc) {
  const ref = encIndex.get(enc.id), rm = ref && findCourse(ref.course)?.rooms.find((r) => r.slug === ref.roomId);
  const t = (rm?.encounters || []).find((e) => e.type === 'lesson' && e.id !== enc.id);
  return t ? () => { closePanel(true); openById(t.id); } : null;
}
// ---- "I need more groundwork first": the earlier material a card builds on, earliest first (at most 3).
// Order of preference: what is not passed yet before what you passed (a re-read); the theory of the same topic before this card,
// the script section behind it, the two script sections right before it, the theory and reading of the topic before (script order).
function groundworkFor(enc) {
  const ref = encIndex.get(enc.id); if (!ref) return [];
  const ok = (id) => id && id !== enc.id && encIndex.has(id) && !isLocked(encIndex.get(id).enc) && !['sandbox', 'boss'].includes(encIndex.get(id).enc.type);
  const cand = [];
  const push = (id) => { if (ok(id) && !cand.includes(id)) cand.push(id); };
  let topics = []; try { topics = campaign?.topics?.().courses[ref.course] || []; } catch { /* no campaign */ }
  const wi = topics.findIndex((t) => t.ids.includes(enc.id));
  const w = topics[wi], prev = wi > 0 ? topics[wi - 1] : null;
  const rf = enc.reading ? null : readingForAny(enc);
  const cards = findCourse(ref.course).rooms.flatMap((r) => r.encounters.filter((e) => e.reading)).sort(cmpSec);
  const anchor = enc.reading ? enc : rf && encIndex.get(rf.id)?.enc, ai = anchor ? cards.indexOf(anchor) : -1;
  if (w) { const t = w.theory.filter((x) => encIndex.get(x)?.enc.type === 'lesson'), k = t.indexOf(enc.id); (k >= 0 ? t.slice(0, k) : enc.type === 'lesson' ? [] : t).forEach(push); }
  if (rf) push(rf.id);
  if (ai > 0) cards.slice(Math.max(0, ai - 2), ai).forEach((e) => push(e.id));
  if (prev) { [...(prev.reading || []), ...prev.theory.filter((x) => encIndex.get(x)?.enc.type === 'lesson')].forEach(push); }
  const open = cand.filter((id) => !store.isPassed(id)), again = cand.filter((id) => store.isPassed(id));
  const pick = [...open, ...again].slice(0, 3), order = new Map(cand.map((id, i) => [id, i]));
  // earliest first: the topic before, then earlier script sections, then the section itself, then this topic's earlier theory
  const rank = (id) => (prev && [...(prev.reading || []), ...prev.theory].includes(id) ? 0 : cards.some((e) => e.id === id) ? 1 + cards.findIndex((e) => e.id === id) / 1000 : 2) + order.get(id) / 1e6;
  return pick.sort((a, b) => rank(a) - rank(b));
}
function needGroundwork(enc, why, inRun) {
  const pre = groundworkFor(enc), title = String(enc.title || enc.id).replace(/<[^>]+>|\$[^$]*\$/g, '').trim() || enc.id;
  if (!pre.length) { toast('No earlier material found for this card in the game. Open the Script tab for the chapters before it.'); return; }
  if (campaign) campaign.groundwork(enc.id, pre, title, why);
  const names = pre.map((id) => String(encIndex.get(id).enc.title || id).replace(/<[^>]+>|\$[^$]*\$/g, '').trim()).join(', ');
  toast(`Parked \u201c${title}\u201d. Groundwork first: ${names}. It comes back once those are passed.`);
  closePanel(true);
  const first = pre.find((id) => !store.isPassed(id)) || pre[0];
  if (inRun) { queueLabel = 'Today\u2019s run'; pileQueue = campaign.runInfo().r.stops.filter((x) => !x.action && !x.optional).map((x) => x.id); openById(first); }
  else { queueLabel = 'Groundwork'; pileQueue = pre; openById(first); }
  refresh();
}
function openEncounter(enc, fromGroup) {
  closePanel(true);
  const grp = enc.synthetic ? null : fromGroup || groups.find((g) => g.items.includes(enc));
  current = { enc, group: grp }; player.unlock();
  const idx = room.encounters.indexOf(enc);
  const roomNext = idx < 0 ? null : room.encounters.slice(idx + 1).find((e) => !isLocked(e));
  // inside a queue (today's run, a quick session, the pile) "Next" follows the queue, not the room order
  const qi = pileQueue.indexOf(enc.id), inRun = qi >= 0 && queueLabel === 'Today\u2019s run' && campaign;
  const queueNext = qi >= 0 && !inRun ? pileQueue[qi + 1] : null;
  const next = inRun ? () => { closePanel(true); campaign.startRun(enc.id); } : queueNext ? () => openFromPile(queueNext, true) : roomNext ? () => openEncounter(roomNext) : null;
  const env = {
    readFirst: ['derive', 'calc', 'boss'].includes(enc.type) ? readingForAny(enc) : null,
    ...(sideq && (enc.sheet || enc.book) && !enc.synthetic ? { sideQuest: (host) => sideq.render(host, enc), bounty: (store.val('bounties', {}) || {})[enc.id] ? null : sideq.bounty(enc),
      freeHints: () => sideq.freeHints(enc.id), useFreeHint: () => sideq.useFreeHint(enc.id), noteHint: () => sideq.noteHint(enc.id) } : {}),
    groundwork: enc.synthetic || enc.type === 'sandbox' ? null : (why) => needGroundwork(enc, why, inRun),
    openRead: (id) => { closePanel(true); openById(id); },
    course: encIndex.get(enc.id)?.course, titleOf: (id) => encIndex.get(id)?.enc.title, home: deskFlow ? () => closePanel() : null, noTrainer: inTowerFloor,
    hasNext: !!next,
    next: () => next && next(),
    onChange: refresh,
    flash: (ok) => (ok ? world.successEffect() : world.failEffect()),
    preview: (variant) => {
      runner = null; pb.paused = false;
      const sim = new TunnelSim(variant); view = { variant, sim }; world.setSim(sim); updateBar(); return sim;
    },
    run: (variant, done) => {
      const sim = new TunnelSim(variant);
      view = { variant, sim }; world.setSim(sim);
      runner = { sim, variant, done, acc: 0, finished: false, finishedAt: 0 }; pb.paused = false;
      $('side').classList.add('hidden'); player.lock(); player.faceTarget(0, 0);
      updateBar();
    },
    previewSketch: (e) => {
      runner = null; view = { variant: null, sim: null };
      if (bridgeOn) {
        world.clearSim(); const v = e.vars || {};
        world.setBarrier({ L: v.L ?? 1, V: v.V ?? (v.phi ?? 2) * 2, E: v.E ?? v.phi ?? 1, widthMetres: 0.2 + (v.L ?? 0.3) * 2 });
      }
      updateBar();
    },
    previewBanner: () => { runner = null; view = { variant: null, sim: null }; if (bridgeOn) world.clearSim(); updateBar(); },
  };
  $('side').classList.remove('hidden'); if (deskFlow && !inTowerFloor) $('side').classList.add('max');
  unmountPanel = mount(enc, $('panel'), env) || null;
  if (grp) {
    const back = document.createElement('button'); back.className = 'link back'; back.textContent = `← ${grp.label} list`;
    back.onclick = () => openGroup(grp); $('panel').prepend(back);
  }
  const sl = sheetLinksHtml(enc); if (sl) { const box = document.createElement('div'); box.innerHTML = M(sl); wireSheetLinks(box); $('panel').prepend(box); }
  if ((store.val('settings', {}) || {}).fights !== 'off' && (inTowerFloor || !(deskFlow || (enc.type === 'boss' && enc.sol)))) { const cid = encIndex.get(enc.id)?.course || course?.id, shown = new Set(); battle.begin(enc, $('panel'), { course: cid, onChange: null, M, recharge: env.readFirst ? () => env.openRead(env.readFirst.id) : rechargeFor(enc), cards: enc.type === 'lesson' ? null : cid !== 'qm' ? { summary: true, list: () => pinned(cid, catalog, (id) => store.isPassed(id)).map((c) => ({ ...c, charge: 3, shown: true })), more: () => cards.deck(catalog, (id) => store.isPassed(id)).filter((c) => c.course === cid && !pinned(cid, catalog, (id) => store.isPassed(id)).some((p) => p.key === c.key)).slice(0, 40), pin: (k) => pin(cid, k, 5), play: () => true, recharge: () => {} } : { list: () => cards.deck(catalog, (id) => store.isPassed(id)).filter((c) => c.course === cid).sort((a, b) => (b.room === room?.slug) - (a.room === room?.slug)).slice(0, 30).map((c) => ({ ...c, shown: shown.has(c.key) })), play: (k) => { const ok = cards.play(k); if (ok) shown.add(k); return ok; }, recharge: (k) => cards.recharge(k) } }); } // fights with stakes: enemy, focus, combo
  if (!enc.synthetic) { $('panel').prepend(pileBar(enc)); const fp = formulaPickBox(enc); if (fp) $('panel').appendChild(fp); }
  const nb = navBackBar(enc); if (nb) $('panel').prepend(nb);
  updateBar();
}
// "Formulas for this exercise": tick a formula to put it on your summary sheet (Practice -> My summary) without leaving the exercise.
// Which formulas: a lesson's own; a sheet question's linked lessons; otherwise the lessons of the exercise's room.
function formulaPickBox(enc) {
  const ref = encIndex.get(enc.id), cid = ref?.course; if (!cid || !ref) return null;
  let ids = [];
  if (enc.type === 'lesson') ids = [enc.id];
  else if (enc.sheet) ids = (sheetRefs().find((x) => x.q.enc.id === enc.id)?.q.related || []).filter((id) => encIndex.get(id)?.enc.type === 'lesson');
  if (!ids.length) ids = (findRoom(cid, ref.roomId)?.encounters || []).filter((e) => e.type === 'lesson').map((e) => e.id);
  const want = new Set(ids), list = cards.deck(catalog, () => true).filter((c) => c.course === cid && want.has(c.key.split('#')[0]));
  if (!list.length) return null;
  const box = document.createElement('details'); box.className = 'callout fpick';
  const draw = () => {
    const pins = summaryOf(cid).pins, on = list.filter((c) => pins[c.key]).length;
    box.innerHTML = M(`<summary><b>${ic('book')} Formulas for this exercise</b> · tick to put them on your summary sheet (${on} of ${list.length} on it)</summary>
      <div class="fpick-list">${list.map((c) => `<label class="fpick-row${pins[c.key] ? ' on' : ''}"><input type="checkbox" data-fpin="${c.key}"${pins[c.key] ? ' checked' : ''}><span class="fpick-tex"><b>${c.label}</b>${pins[c.key] ? ` <span class="src">page ${pins[c.key]}</span>` : ''}<span>$$${c.tex}$$</span></span></label>`).join('')}</div>
      <p class="src">Pages and order: Practice → My summary.</p>`);
    box.querySelectorAll('[data-fpin]').forEach((cb) => (cb.onchange = () => {
      const k = cb.dataset.fpin, cur = summaryOf(cid).pins;
      // page: the one where formulas of the same room already sit, else page 1
      const room = list.find((c) => c.key === k)?.room, same = Object.entries(cur).filter(([kk]) => list.some((c) => c.key === kk && c.room === room)).map(([, pg]) => pg);
      pin(cid, k, cb.checked ? (same[0] || 1) : 0); box.open = true; draw();
    }));
  };
  draw(); return box;
}
function closePanel(silent) {
  battle.end();
  if (unmountPanel) { unmountPanel(); unmountPanel = null; }
  $('panel').innerHTML = ''; $('side').classList.add('hidden');
  if (runner && !runner.finished && !runner.done) { /* a replay keeps running */ }
  else if (runner && runner.done) runner = null; // a first run that was abandoned
  const had = !!current; current = null;
  if (inTowerFloor) setTimeout(() => tower?.onPanelClosed(), 0);
  if (pendingOverlay && !silent) { const k = pendingOverlay; pendingOverlay = null; setTimeout(() => openOverlay(k), 0); updateBar(); return; }
  if (deskFlow && had && !silent && !inTowerFloor) { $('side').classList.remove('max'); setTimeout(() => { if (!current && !overlay) openOverlay('desk'); }, 0); }
  updateBar();
}

// ================================================================ tutorial (room's own, or a generic intro)
const GENERIC_TUTORIAL = (r) => [
  { title: r.title, look: { x: 0, z: -2 }, html: `<p>${r.intro || ''}</p><p class="src">Behind the gallery you see this room's exhibit: a physical picture of the topic that animates while you stand here.</p>` },
  { title: 'How a room works', look: { x: 0, z: 6.3, pitch: -0.35 }, html: '<p>The consoles in front of you group the room by what you do:</p><ul><li><b>Library</b>: theory and intuition cards, each with check questions (read first).</li><li><b>Quiz hall</b>: exam-style multiple choice, like the first part of the exam.</li><li><b>Derivation desk</b>: "show that" problems you do on paper, then compare step by step.</li><li><b>Fights</b>: calculations with units; hints cost XP.</li><li><b>Boss gate</b>: a real old-exam problem under the timer.</li></ul><p>Wrong or abandoned encounters respawn through the portal (west) after 1, 3, 7, 16 days. <b>M</b> opens the map, <b>B</b> the formula codex.</p>' },
];
function startTutorial() {
  const steps = room.tutorial || GENERIC_TUTORIAL(room);
  closePanel(true); closeOverlay(true);
  tut = { i: 0, steps, savedLoop: pb.loop, savedSpeed: pb.speed, bridge: bridgeOn };
  player.enabled = true; player.unlock(); player.teleport(0, 8.2, 0, 0);
  if (bridgeOn) {
    world.setLabelsVisible(true); pb.loop = true; pb.speed = 1;
    const first = room.encounters.find((e) => e.type === 'predict-observe');
    if (first) { view = { variant: first.variant, sim: null }; replay(); }
  }
  $('tut').style.display = ''; showTutorialStep();
}
function showTutorialStep() {
  const s = tut.steps[tut.i];
  $('tut-title').textContent = s.title; $('tut-body').innerHTML = M(s.html) + (touch ? '<p class="src">On the phone: left stick moves, drag on the view to look, the big button at the bottom right is E, the top buttons replace the keys.</p>' : '');
  $('tut-count').textContent = `${tut.i + 1} / ${tut.steps.length}`;
  $('tut-back').disabled = tut.i === 0; $('tut-next').textContent = tut.i === tut.steps.length - 1 ? 'Start playing' : 'Next';
  if (s.look) player.faceTarget(s.look.x, s.look.z, s.look.pitch ?? 0.02);
  if (tut.bridge) world.focusLabel(s.focus || null);
}
function endTutorial() {
  $('tut').style.display = 'none';
  if (tut.bridge) { world.focusLabel(null); pb.loop = tut.savedLoop; pb.speed = tut.savedSpeed; runner = null; view = { variant: null, sim: null }; world.clearSim(); }
  tut = null; updateBar();
  store.setFlag(`tutorial:${room.id}`); if (inNexus) player.teleport(0, 22, 0, -0.04, 7); else player.teleport(0, 8.0, 0, 0); player.lock();
}
document.addEventListener('click', (e) => {
  if (!tut) return;
  if (e.target.id === 'tut-next') { if (tut.i === tut.steps.length - 1) endTutorial(); else { tut.i++; showTutorialStep(); } }
  if (e.target.id === 'tut-back' && tut.i > 0) { tut.i--; showTutorialStep(); }
  if (e.target.id === 'tut-skip') endTutorial();
});

// ================================================================ landscape (phones): lock the screen sideways, hint in portrait
// The lock only lasts for this visit (it is dropped by a reload) and is never re-applied by itself, so the screen can not get stuck.
async function lockLandscape() {
  try {
    if (!document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape'); toast('Screen locked to landscape. Menu > "Let the screen rotate" frees it again, a reload does too.');
  } catch { toast('This browser would not lock the screen. Turn the phone sideways and switch auto-rotate on.'); }
}
function unlockOrientation(quiet) {
  try { screen.orientation.unlock(); } catch { /* not locked or not supported */ }
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch { /* ignore */ }
  if (!quiet) toast('The screen rotates freely again.');
}
function setupRotateHint() {
  const el = $('rotate-hint'), key = 'physics-rpg-rot-hidden';
  const hidden = () => { try { return sessionStorage.getItem(key) === '1'; } catch { return false; } };
  const update = () => { el.style.display = matchMedia('(orientation: portrait)').matches && !hidden() && !lite ? '' : 'none'; };
  $('rot-lock').onclick = () => { lockLandscape(); };
  $('rot-x').onclick = () => { try { sessionStorage.setItem(key, '1'); } catch { /* ignore */ } update(); };
  addEventListener('resize', update); update();
}
// ================================================================ touch layout helpers
// Both side panels can be open at once: formulas (left / top) and the exercise (right / bottom). CSS lays them out from these body classes.
function watchPanels() {
  const sync = () => {
    for (const [id, cls] of [['side', 'p-side'], ['cx', 'p-cx']]) {
      const el = $(id), open = !el.classList.contains('hidden');
      document.body.classList.toggle(cls, open); if (open) el.scrollLeft = 0;
      if (!open && el.classList.contains('max')) el.classList.remove('max'); // only when set: remove() on an absent class still re-fires the observer
    }
  };
  for (const id of ['cx', 'side', 'nx-card']) $(id).addEventListener('scroll', () => { const e = $(id); if (e.scrollLeft) e.scrollLeft = 0; }, { passive: true }); // no sideways drift of a whole panel
  const mo = new MutationObserver(sync); for (const id of ['side', 'cx']) mo.observe($(id), { attributes: true, attributeFilter: ['class'] });
  for (const [btn, id] of [['side-max', 'side'], ['cx-max', 'cx']]) $(btn).onclick = () => $(id).classList.toggle('max');
  $('side-pause').innerHTML = ic('pause'); $('side-pause').onclick = () => offerBreak();
  $('ov-max').onclick = () => document.querySelector('.ov-card').classList.toggle('max');
  sync();
}
function toggleFullscreen() {
  try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* ignore */ }
}

// ================================================================ test hooks (used by test/e2e.mjs)
const testHooks = { failFrames: 0 };
function exposeTestApi() {
  window.__game = {
    teleport: (x, z, yaw, pitch) => player.teleport(x, z, yaw, pitch),
    open: (id) => openById(id), openGroup: (key) => openGroup(groups.find((g) => g.key === key)), overlay: (k) => openOverlay(k),
    loadRoom: (c, r) => loadRoom(c, r), close: () => closePanel(),
    activeBy: () => (store.snapshot.flags || {}).activeBy || {},
    syncState: () => ({ ...sync }), groundworkFor: (id) => groundworkFor(encIndex.get(id).enc), needGroundwork: (id, why) => needGroundwork(encIndex.get(id).enc, why, false), runStops: () => campaign?.runInfo().r.stops.map((s) => ({ id: s.id, kind: s.kind, mode: s.mode || null })) || [], parked: () => campaign?.parked() || {}, syncNow: () => pushNow(), solvedIds: () => Object.keys(store.snapshot.solved || {}),
    activeLog: () => (store.snapshot.flags || {}).activeLog || [],
    catalog: () => catalog.map((c) => ({ id: c.id, rooms: c.rooms.map((r) => ({ id: r.slug, encounters: r.encounters.map((e) => ({ id: e.id, type: e.type })) })) })),
    groups: () => groups.map((g) => ({ key: g.key, items: g.items.length })),
    nexusDebug: () => set.links.map((l) => ({ id: l.a.key + '>' + l.b.key, pts: l.curve.points.map((p) => p && [p.x, p.y, p.z]), pulses: l.pulses.map((p) => p.t) })),
    currentRoom: () => `${course.id}/${room.slug}`, enterNexus: () => loadNexus({ silent: true }), nexus: () => (inNexus && set ? { nodes: set.nodes.length, links: set.links.length, focus: set.focus ? (set.focus.node?.key || 'link') : null } : null), flyTo: (x, y, z, yaw = 0, pitch = 0) => player.teleport(x, z, yaw, pitch, y),
    interactNearest: () => { const t = player.target(); if (t) interact(t); return t ? t.id : null; },
    state: () => ({ codex: codexOpen, xp: store.xp, due: store.dueReviews(), running: !!(runner && !runner.finished), panelOpen: !!current, overlay, door: world.doorTarget, pos: player.pos.toArray(), yaw: player.yaw, pitch: player.pitch, prompt: $('prompt').textContent, pb: { ...pb }, tutorial: tut ? tut.i : null }),
    activeSeconds: () => studyToday() + Math.round(studyAcc),
    failFrames: (n) => { testHooks.failFrames = n; }, teleport: (...a) => player.teleport(...a), holoParams: () => holos?.params?.() || [], fov: () => world.camera.fov, view: () => ({ ...world.camera.view }), zoom: () => world.zoom, frames: () => world.renderer.info.render.frame,
    addXp: (n) => store.addXp(n), // tests: earn XP without a card (the +XP pop)
    finish: (id, ok, xp) => { finishEncounter(encIndex.get(id).enc, ok, xp); refresh(); }, reason: () => reasonLine(), previewRuns: (n, m) => campaign?.previewRuns(n, m), markStop: (id) => { campaign?.markStop(id); refresh(); }, quietPass: (id) => store.markSolved(id), setVal: (k, v) => store.setVal(k, v), val: (k, d) => store.val(k, d), // test hooks: a card finished by a path that sends no event renderState: () => ({ reading: lastReading, enc: current?.enc?.type || null, tut: !!tut, runner: !!runner, variant: view.variant || null, quality: quality?.info() }), reach: () => { const r = examReach(); return { reach: r.reach, bosses: r.bosses, next: r.next && { boss: r.next.boss.id, need: r.next.need.map((e) => e.id) } }; }, nextStep: () => { const n = nextRouteStep(); return n ? { key: n.key, enc: n.enc?.id || null } : null; }, quickIds: () => quickIds(), weekStats: () => weekStats(), goal: () => goalInfo(), streak: () => streakNow(),
    quality: () => quality?.info(), battle: () => battle.current(),
    setSpeed: (s) => setSpeed(s), sim: () => view.sim, world: () => world, set: () => set, scale: SCALE,
    tutorial: tutorial && { start: () => tutorial.start(), end: () => tutorial.end(true), on: () => tutorial.isOn(), step: () => tutorial.step(), index: () => tutorial.index(), steps: tutorial.steps, next: () => tutorial.next(), show: () => tutorial.show(), ready: () => tutorial.ready(), sandboxed: () => store.sandboxed },
    hub: hub && { open: (v) => { openOverlay('hub'); if (v) hub.setView(v); }, isOpen: () => hub.isOpen(), view: () => hub.view() },
    tower: tower && { ...tower.test, open: (cid) => { if (cid) tower.show(cid); openOverlay('tower'); }, enter: (key, mode, o) => tower.enter(key, mode, o), inFloor: () => inTowerFloor, end: (why) => tower.endRun(why || 'left'),
      interact: (id) => { const it = world.interactables.find((x) => x.id === id); if (it) tower.interact(it); return !!it; }, its: () => world.interactables.filter((x) => String(x.type).startsWith('tw-')).map((x) => ({ id: x.id, type: x.type, pos: [x.pos.x, x.pos.z] })) },
  };
}

boot().catch((e) => { document.body.insertAdjacentHTML('afterbegin', `<pre style="color:#ff6b6b;padding:16px;position:fixed;z-index:9">Failed to start: ${e.stack || e.message}</pre>`); });
