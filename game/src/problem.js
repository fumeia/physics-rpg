// The exam problem trainer. One problem (mountProblem, in the card panel), a whole paper (mountPaper) or a round of plans from memory
// (mountPlans). The way through a problem:
//   1. on the clock, on paper, like the exam (hints cost points, one at a time)
//   2. hand in: the final answers are checked, every part is corrected against the full worked solution, you give yourself the points
//   3. the parts you lost come back alone ("repair") the next day, the whole problem after 3, 7 and 14 days, until it is automatic
// Ways without the clock: say the plan of every part from memory, or work through it step by step.
// Content: enc.sol (docs/EXAM_FORMAT.md). Attempts are kept in the flag ex-log (sprint.js reads them).
import { M } from './math.js';
import { ic } from './icons.js';
import { store } from './store.js';
import { evaluate, parseNumber, withinTolerance } from './expr.js';
import { finish, fmt } from './encounters.js';
import { diagnose } from './diagnose.js';
import { logMistake } from './mistakes.js';
import { swissGrade, DEFAULT_SCALE } from './examgrade.js';
import { LEVELS, levelOf, lostParts, lastFull, dueAt, DAY } from './sprint.js';
import { todayStr, examDateOf } from './missions.js';

const LIVE = 'prpg-live', HINT = 0.1; // share of a part's points per hint
const two = (n) => String(n).padStart(2, '0');
export const clock = (s) => { const a = Math.abs(Math.round(s)), h = Math.floor(a / 3600); return `${s < 0 ? '+' : ''}${h ? `${h}:` : ''}${two(Math.floor((a % 3600) / 60))}:${two(a % 60)}`; };
const logAll = () => store.val('ex-log', {}) || {};
export const logOf = (id) => logAll()[id] || [];
export const solvedAt = (id) => (store.isPassed(id) ? store.snapshot.solved?.[id]?.at || 1 : 0);
export const examTime = (cid) => Date.parse(examDateOf(cid) + 'T09:00:00');
function note(id, a) { const all = { ...logAll() }; all[id] = [...(all[id] || []), { t: Date.now(), ...a }].slice(-24); store.setVal('ex-log', all); }
const live = { get: () => { try { return JSON.parse(localStorage.getItem(LIVE) || 'null'); } catch { return null; } }, set: (x) => { try { if (x) localStorage.setItem(LIVE, JSON.stringify(x)); else localStorage.removeItem(LIVE); } catch { /* private mode */ } } };
export const liveExam = () => { const l = live.get(); return l && Date.now() - l.t0 < (l.lim + 3600) * 1000 ? l : null; }; // an exam that was running when the page closed
const srcName = (enc) => `${enc.source.file.split('/').pop().replace(/_/g, ' ')}, ${enc.source.where}`;
export const levelChip = (l) => `<span class="lvl l${l}" title="${LEVELS[l].line}"><i></i><i></i><i></i><i></i> ${LEVELS[l].label}</span>`;
const roman = (id) => (/^[ivx]+$|^[a-h]$/.test(id) ? `(${id})` : id);
const ptsWord = (n) => `${n} point${n === 1 ? '' : 's'}`;
const inDays = (t) => { const d = Math.round((t - Date.now()) / DAY); return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`; };

// ---- shared pieces: the statement with its answer fields, and the correction
function sheetHtml(enc, only) {
  const s = enc.sol, parts = s.parts.filter((p) => !only || only.includes(p.id)), fas = new Set(parts.flatMap((p) => p.fa));
  const text = only ? `${s.intro || ''}${enc.statement[0] && !s.intro ? `<p>${enc.statement[0]}</p>` : ''}${parts.map((p) => `<div class="pq"><b>${roman(p.id)}</b> <span>${p.q}</span> <em>[${ptsWord(p.pts)}]</em></div>`).join('')}` : enc.statement.map((l) => `<p>${l}</p>`).join('');
  const list = enc.finalAnswers.filter((f) => !only || fas.has(f.id));
  return `<div class="pb-text">${text}</div>
    ${list.length ? `<div class="pb-ans"><h3>Final answers</h3><p class="src">A number or a calculation: 1/2, sqrt(2/3), 960/pi^6.</p>${list.map((f) => `<label class="pa"><span>${f.prompt}</span><input type="text" data-fa="${f.id}" autocomplete="off" spellcheck="false" placeholder="number or calculation"></label>`).join('')}</div>` : ''}
    <details class="pb-hints"><summary>${ic('bulb')} Hints: each one costs ${Math.round(HINT * 100)} % of that part</summary>${parts.map((p) => `<div class="ph" data-ph="${p.id}"><button class="chip btn" data-hint="${p.id}">${roman(p.id)} hint 1 of ${p.hints.length}</button><div class="ph-out"></div></div>`).join('')}</details>`;
}
function wireHints(host, enc, used) {
  host.querySelectorAll('[data-hint]').forEach((b) => (b.onclick = () => { const p = enc.sol.parts.find((x) => x.id === b.dataset.hint), n = used[p.id] || 0; if (n >= p.hints.length) return;
    b.nextElementSibling.insertAdjacentHTML('beforeend', M(`<div class="hint"><b>${n + 1}.</b> ${p.hints[n]}</div>`)); used[p.id] = n + 1;
    if (n + 1 >= p.hints.length) { b.disabled = true; b.textContent = `${roman(p.id)} no more hints`; } else b.textContent = `${roman(p.id)} hint ${n + 2} of ${p.hints.length}`; }));
}
const readAns = (host) => Object.fromEntries([...host.querySelectorAll('[data-fa]')].map((i) => [i.dataset.fa, i.value]));
const fillAns = (host, a) => { for (const i of host.querySelectorAll('[data-fa]')) if (a?.[i.dataset.fa]) i.value = a[i.dataset.fa]; };
function checkAns(enc, got) { const out = {}; for (const f of enc.finalAnswers) { if (!(f.id in got)) continue; const exp = evaluate(f.answer, f.vars || {}), x = parseNumber(got[f.id]), ok = withinTolerance(x, exp, f), empty = !String(got[f.id]).trim(); let dg = null; if (!ok && !Number.isNaN(x)) { dg = diagnose(x, exp); logMistake({ encId: enc.id, step: f.id, prompt: f.prompt, given: got[f.id], expected: fmt(exp), diag: dg }); } out[f.id] = { f, ok, exp, given: got[f.id], empty, dg }; } return out; }
// the points of a part as buttons: every whole point up to 6, otherwise quarters
const ptSteps = (n) => (n <= 6 ? Array.from({ length: n + 1 }, (_, i) => i) : [0, 0.25, 0.5, 0.75, 1].map((x) => Math.round(x * n)));
function solutionHtml(p) {
  return `<div class="ps">${p.solution}</div>
    <div class="pw"><div class="pwt">${ic('bulb')} Why it works</div>${p.why}</div>
    <p class="pl"><b>Where points go missing:</b> ${p.lost}</p><p class="pl"><b>Check in the exam:</b> ${p.check}</p>`;
}
function correctionHtml(enc, chk, used, only) {
  const parts = enc.sol.parts.filter((p) => !only || only.includes(p.id));
  return parts.map((p) => { const fa = p.fa.map((id) => chk[id]).filter(Boolean), ok = fa.length && fa.every((x) => x.ok), h = used[p.id] || 0, steps = ptSteps(p.pts);
    return `<section class="pc" data-pc="${p.id}"><header><b>${roman(p.id)}</b><span>${ptsWord(p.pts)}${h ? `, ${h} hint${h > 1 ? 's' : ''}: at most ${+(p.pts * (1 - HINT * h)).toFixed(1)}` : ''}</span></header>
      <div class="pc-q">${p.q}</div>
      ${fa.map((x) => `<p class="pf ${x.ok ? 'good' : 'bad'}">${ic(x.ok ? 'check' : 'x')} <span>${x.f.prompt} ${x.ok ? `<b>${fmt(x.exp)}</b>` : `You: <b>${x.empty ? 'nothing' : String(x.given).replace(/</g, '&lt;')}</b>, correct: <b>${fmt(x.exp)}</b>${x.dg ? ` <em>(likely slip: ${x.dg})</em>` : ''}`}</span></p>`).join('')}
      <details class="psol"${ok ? '' : ' open'}><summary>Full solution</summary>${solutionHtml(p)}</details>
      <div class="pg" role="group" aria-label="Your points"><span>Your points on paper:</span>${steps.map((v) => `<button type="button" data-pt="${v}">${v}</button>`).join('')}</div></section>`; }).join('');
}
// grading: every part needs a click; returns the sum when all are graded
function wireCorrection(host, enc, used, only, onChange) {
  const parts = enc.sol.parts.filter((p) => !only || only.includes(p.id)), pts = {};
  const sum = () => parts.reduce((a, p) => a + Math.min(pts[p.id] ?? 0, p.pts * (1 - HINT * (used[p.id] || 0))), 0);
  for (const p of parts) { const sec = host.querySelector(`[data-pc="${p.id}"]`); sec.querySelectorAll('[data-pt]').forEach((b) => (b.onclick = () => { pts[p.id] = +b.dataset.pt; sec.querySelectorAll('[data-pt]').forEach((x) => x.classList.toggle('on', x === b)); sec.classList.add('done'); onChange(); })); }
  return { complete: () => parts.every((p) => p.id in pts), max: parts.reduce((a, p) => a + p.pts, 0), sum, lost: () => parts.filter((p) => (pts[p.id] ?? 0) < 0.7 * p.pts).map((p) => p.id), pts, open: () => parts.find((p) => !(p.id in pts)) };
}
const gradeOf = (pct) => swissGrade(pct, { ...DEFAULT_SCALE, ...(store.val('exam-scale', {}) || {}) });
function lessonsHtml(enc, env) { const ids = (enc.sol.read || []).map((id) => [id, env.titleOf?.(id)]).filter(([, t]) => t); return `<p class="pb-read">${ic('book')} Theory for this: ${ids.map(([id, t]) => `<button class="link" data-openid="${id}">${t}</button>`).join(', ')}${enc.sol.script ? `${ids.length ? ' · ' : ''}${enc.sol.script.includes('Choudhuri') ? '' : 'script '}${enc.sol.script}` : ''}</p>`; }

// ================================================================ one problem
export function mountProblem(enc, el, env) {
  const s = enc.sol, P = enc.points ?? s.parts.reduce((a, p) => a + p.pts, 0); let timer = null;
  const stop = () => { clearInterval(timer); timer = null; };
  const head = (extra = '') => `<div class="pb-head"><span class="pb-where">${enc.paper ? `${enc.paper} · Question ${enc.q}` : enc.variantOf ? 'Variant' : enc.constructed ? 'Expected problem' : 'Exam problem'}</span><h2>${enc.title}</h2><p class="src">${srcName(enc)}</p>${extra}</div>`;
  const wireOpen = () => el.querySelectorAll('[data-openid]').forEach((b) => (b.onclick = () => env.openRead?.(b.dataset.openid)));
  const top = () => el.closest('#side')?.scrollTo?.({ top: 0 });

  function cover() {
    stop(); const log = logOf(enc.id), lv = levelOf(log, !!solvedAt(enc.id)), lost = lostParts(log), lastF = lastFull(log), lp = s.parts.filter((p) => lost.includes(p.id)), lpts = lp.reduce((a, p) => a + p.pts, 0), lmin = Math.max(8, Math.round(enc.minutes * lpts / P));
    const due = dueAt(log, { solvedAt: solvedAt(enc.id), examT: examTime(env.course) }), run = liveExam(), mine = run && run.kind === 'problem' && run.id === enc.id;
    el.innerHTML = M(`<div class="pb">${head(`<div class="pb-state">${levelChip(lv)}${due ? `<span class="src">comes back ${inDays(due)}</span>` : ''}</div>`)}
      ${mine ? `<button class="go big" data-go="resume">Go on: the clock is still running</button>` : ''}
      <div class="pb-ways">
        ${lp.length && !mine ? `<button class="pb-way main" data-go="repair"><b>Only the parts you lost</b><span>${lp.map((p) => roman(p.id)).join(', ')} · ${ptsWord(lpts)} · ${lmin} minutes</span></button>` : ''}
        <button class="pb-way${lp.length || mine ? '' : ' main'}" id="boss-start" data-go="timed"><b>Start the clock</b><span>${ptsWord(P)} · ${enc.minutes} minutes · on paper, like the exam</span></button>
        <button class="pb-way" data-go="plan"><b>Say the plan</b><span>Name the route for every part from memory, no algebra. Best for a problem you have met before</span></button>
        <button class="pb-way" data-go="learn"><b>Work through it</b><span>Part by part with hints and the full solution, no clock. For a type you cannot start yet</span></button>
      </div>
      ${lessonsHtml(enc, env)}
      ${log.length ? `<h3>Your attempts</h3><ul class="pb-log">${[...log].reverse().slice(0, 6).map((a) => `<li><span>${new Date(a.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span><span>${{ timed: 'on the clock', paper: 'in a whole paper', repair: 'repair', learn: 'worked through', plan: 'plan from memory' }[a.m]}</span><b>${a.m === 'learn' ? '' : `${Math.round(100 * a.p)} %`}</b><span>${a.s && a.lim ? `${Math.round(a.s / 60)} of ${Math.round(a.lim / 60)} min` : ''}</span></li>`).join('')}</ul>` : ''}</div>`);
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const g = b.dataset.go; if (g === 'timed') work(null, enc.minutes); else if (g === 'repair') work(lost, lmin); else if (g === 'resume') work(run.only, run.lim / 60, run); else if (g === 'plan') plan(); else learn(); }));
    wireOpen(); void lastF;
  }

  function work(only, minutes, saved = null) {
    const used = { ...(saved?.used || {}) }, t0 = saved?.t0 || Date.now(), lim = Math.round(minutes * 60), parts = s.parts.filter((p) => !only || only.includes(p.id)), max = parts.reduce((a, p) => a + p.pts, 0);
    const save = () => live.set({ kind: 'problem', id: enc.id, only, t0, lim, used, ans: readAns(el) });
    let acc = 0; const marks = parts.map((p) => { acc += p.pts; return { id: p.id, until: (acc / max) * lim }; });
    el.innerHTML = M(`<div class="pb work"><div class="pb-clock"><span class="timer" id="timer"></span><span class="pb-pace">${marks.map((m) => `<i data-pm="${m.id}" style="flex:${parts.find((p) => p.id === m.id).pts}" title="part ${m.id}: done by ${clock(m.until)}">${roman(m.id)}</i>`).join('')}</span><button class="go" id="submit">Hand in</button></div>
      ${head()}${sheetHtml(enc, only)}<div class="row"><button class="go" data-hand>Hand in</button><button class="link" data-stuck>I am stuck: show me the solution</button></div></div>`);
    fillAns(el, saved?.ans); wireHints(el, enc, used);
    el.querySelectorAll('[data-hint]').forEach((b) => b.addEventListener('click', save)); el.querySelectorAll('input').forEach((i) => { i.onkeydown = (e) => e.stopPropagation(); i.oninput = save; }); save();
    const tick = () => { const tEl = el.querySelector('#timer'); if (!tEl) return stop(); const gone = (Date.now() - t0) / 1000, left = lim - gone; tEl.textContent = clock(left); tEl.classList.toggle('low', left < 300); tEl.classList.toggle('over', left < 0);
      for (const m of marks) { const i = el.querySelector(`[data-pm="${m.id}"]`), from = marks[marks.indexOf(m) - 1]?.until || 0; i.classList.toggle('past', gone >= m.until); i.classList.toggle('now', gone >= from && gone < m.until); } };
    stop(); timer = setInterval(tick, 500); tick(); top();
    const hand = (stuck) => { const got = readAns(el), sec = Math.round((Date.now() - t0) / 1000); stop(); live.set(null); correct(got, used, only, sec, lim, stuck); };
    el.querySelectorAll('#submit, [data-hand]').forEach((b) => (b.onclick = () => hand(false))); el.querySelector('[data-stuck]').onclick = () => hand(true);
  }

  function correct(got, used, only, sec, lim, stuck) {
    const chk = checkAns(enc, got), n = Object.values(chk).length, right = Object.values(chk).filter((x) => x.ok).length;
    el.innerHTML = M(`<div class="pb fix">${head()}<p class="pb-sum"><b>${clock(sec)}</b> of ${clock(lim)}${sec > lim ? ', over time' : ''}${n ? ` · ${right} of ${n} final answers right` : ''}. Compare your paper with the solution and give yourself the points an examiner would.${stuck ? ' Read each solution, close it, and write it once from memory.' : ''}</p>
      <p class="pb-big"><b>The whole problem in a nutshell.</b> ${s.idea}</p>${correctionHtml(enc, chk, used, only)}
      <div class="pb-foot"><span id="pb-run"></span><button class="go" id="grade" disabled>Count my points</button></div><div id="boss-final"></div></div>`);
    const g = wireCorrection(el, enc, used, only, () => { const c = g.complete(); el.querySelector('#pb-run').textContent = `${+g.sum().toFixed(1)} of ${ptsWord(g.max)}`; el.querySelector('#grade').disabled = !c; if (!c) el.querySelector(`[data-pc="${g.open().id}"]`); });
    el.querySelector('#grade').onclick = () => { el.querySelector('#grade').disabled = true; done(g, only, sec, lim); }; top();
  }

  function done(g, only, sec, lim) {
    const before = levelOf(logOf(enc.id), !!solvedAt(enc.id)), p = g.max ? g.sum() / g.max : 0, lost = g.lost();
    note(enc.id, { m: only ? 'repair' : 'timed', p: +p.toFixed(3), s: sec, lim, ...(only ? {} : { lost }) });
    const ok = p >= 0.6 && !(only && p < 0.8), xp = Math.round(p * (enc.xp || 60) * (only ? 0.4 : 1)); env.flash?.(ok); finish(enc, ok, xp);
    const lv = levelOf(logOf(enc.id), !!solvedAt(enc.id)), due = dueAt(logOf(enc.id), { solvedAt: solvedAt(enc.id), examT: examTime(env.course) }), gr = gradeOf(100 * p);
    const tw = (s.twins || []).map((id) => [id, env.titleOf?.(id)]).filter(([, t]) => t).slice(0, 3);
    el.querySelector('#boss-final').innerHTML = M(`<div class="pb-res ${ok ? 'good' : 'bad'}"><div class="bigg">${+g.sum().toFixed(1)}<small>/${g.max}</small></div><div><b>${Math.round(100 * p)} %${only ? '' : ` = grade ${gr.rounded.toFixed(2).replace(/0$/, '')}`}</b>${sec > lim * 1.05 ? ', but over time' : ''}<div>${levelChip(lv)}${lv > before ? ' <b>up</b>' : ''}</div>
      <div class="src">${!only && lost.length ? `Lost: ${lost.map(roman).join(', ')}. Only these parts come back ${due ? inDays(due) : 'next'}.` : due ? `Comes back ${inDays(due)}.` : 'Not needed again before the exam.'}${ok ? ` +${xp} XP` : ''}</div></div></div>
      ${tw.length ? `<h3>Same technique, other problems</h3><div class="pb-twins">${tw.map(([id, t]) => `<button class="link" data-openid="${id}">${t}</button>`).join('')}</div>` : ''}
      <div class="row">${env.hasNext ? '<button class="go" id="next">Next</button>' : ''}<button class="chip btn" data-cover>Back to the problem</button>${env.home ? '<button class="chip btn" data-home>Exam desk</button>' : ''}</div>`);
    wireOpen(); const nx = el.querySelector('#next'); if (nx) nx.onclick = () => env.next(); el.querySelector('[data-cover]').onclick = () => { cover(); top(); }; const hm = el.querySelector('[data-home]'); if (hm) hm.onclick = () => env.home();
    el.querySelector('#boss-final').scrollIntoView({ block: 'nearest' }); env.onChange?.();
  }

  // the plan of every part from memory: two lines per part, no algebra
  function plan() { stop(); mountPlans(el, [{ enc }], { back: cover, next: env.hasNext ? env.next : null, onDone: () => env.onChange?.() }); top(); }

  function learn() {
    stop(); let i = 0;
    el.innerHTML = M(`<div class="pb learn">${head()}<p class="pb-big"><b>In a nutshell.</b> ${s.idea}</p>${s.intro ? `<div class="pb-text">${s.intro}</div>` : ''}<div id="lp"></div><div id="boss-final"></div></div>`);
    const show = () => { const p = s.parts[i], box = document.createElement('section'); box.className = 'pc'; let h = 0;
      box.innerHTML = M(`<header><b>${roman(p.id)}</b><span>${ptsWord(p.pts)}</span></header><div class="pc-q">${p.q}</div><div class="ph-out"></div><div class="row"><button class="chip btn" data-h>Hint 1 of ${p.hints.length}</button><button class="go" data-s>Show the solution</button></div>`);
      el.querySelector('#lp').appendChild(box);
      const hb = box.querySelector('[data-h]'); hb.onclick = () => { box.querySelector('.ph-out').insertAdjacentHTML('beforeend', M(`<div class="hint"><b>${h + 1}.</b> ${p.hints[h]}</div>`)); h++; if (h >= p.hints.length) hb.remove(); else hb.textContent = `Hint ${h + 1} of ${p.hints.length}`; };
      box.querySelector('[data-s]').onclick = (ev) => { ev.target.parentElement.remove(); box.insertAdjacentHTML('beforeend', M(`<p class="pl"><b>The plan:</b> ${p.plan}</p>${solutionHtml(p)}<div class="row"><button class="go" data-n>${i + 1 < s.parts.length ? 'I can write this without looking: next part' : 'Done'}</button></div>`));
        box.querySelector('[data-n]').onclick = (e2) => { e2.target.parentElement.remove(); if (++i < s.parts.length) { show(); el.querySelector('#lp').lastElementChild.scrollIntoView({ block: 'start', behavior: 'smooth' }); } else end(); }; }; };
    const end = () => { note(enc.id, { m: 'learn', p: 0 }); store.logActivity({ id: enc.id, title: String(enc.title).slice(0, 120), type: 'boss', ok: false, xp: 0, learn: true }); window.dispatchEvent(new CustomEvent('encounter-done', { detail: { id: enc.id, ok: false } }));
      el.querySelector('#boss-final').innerHTML = M(`<div class="pb-res"><div><b>Worked through.</b> Reading is not solving yet: it comes back tomorrow, on the clock.</div></div><div class="row">${env.hasNext ? '<button class="go" id="next">Next</button>' : ''}<button class="chip btn" data-cover>Back to the problem</button></div>`);
      const nx = el.querySelector('#next'); if (nx) nx.onclick = () => env.next(); el.querySelector('[data-cover]').onclick = () => { cover(); top(); }; env.onChange?.(); };
    show(); top();
  }
  const l = liveExam(); // reloaded in the middle of a problem: straight back to it
  if (l && l.kind === 'problem' && l.id === enc.id) work(l.only, l.lim / 60, l); else if (env.startMode === 'repair' && lostParts(logOf(enc.id)).length) cover(); else cover();
  return stop;
}

// ================================================================ plans from memory: [{enc}], one part after the other
export function mountPlans(el, items, { back = null, next = null, onDone = null } = {}) {
  const q = items.flatMap(({ enc }) => enc.sol.parts.map((p, i) => ({ enc, p, first: i === 0 }))), score = {}; let i = 0;
  const draw = () => {
    if (i >= q.length) return end(); const { enc, p } = q[i], sc = enc.sol;
    el.innerHTML = M(`<div class="pb plan"><div class="pb-head"><span class="pb-where">Plan from memory · ${i + 1} of ${q.length}</span><h2>${enc.title}</h2></div>${sc.intro ? `<div class="pb-text">${sc.intro}</div>` : p !== sc.parts[0] || !enc.statement[0] ? '' : `<div class="pb-text"><p>${enc.statement[0]}</p></div>`}
      <section class="pc"><header><b>${roman(p.id)}</b><span>${ptsWord(p.pts)}</span></header><div class="pc-q">${p.q}</div><p class="src">Say or jot down: which formula, which trick, in which order. No algebra.</p><div class="row"><button class="go" data-r>Show the plan</button></div></section></div>`);
    el.querySelector('[data-r]').onclick = (ev) => { ev.target.parentElement.remove(); el.querySelector('.pc').insertAdjacentHTML('beforeend', M(`<div class="pw"><div class="pwt">The plan</div><p>${p.plan}</p><p><b>Key line:</b> ${p.hints[p.hints.length - 1]}</p></div><div class="pg"><span>Did you have it?</span><button data-k="1">Yes</button><button data-k="0.5">Half</button><button data-k="0">No</button></div><details class="psol"><summary>Full solution</summary>${solutionHtml(p)}</details>`));
      el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { (score[enc.id] ||= []).push(+b.dataset.k * p.pts); i++; draw(); el.closest('#side')?.scrollTo?.({ top: 0 }); })); };
  };
  function end() {
    const rows = items.map(({ enc }) => { const max = enc.sol.parts.reduce((a, p) => a + p.pts, 0), p = (score[enc.id] || []).reduce((a, x) => a + x, 0) / max; note(enc.id, { m: 'plan', p: +p.toFixed(3) }); return { enc, p }; });
    onDone?.(rows);
    el.innerHTML = M(`<div class="pb plan"><div class="pb-head"><h2>Plans from memory: done</h2></div><ul class="pb-log">${rows.map((r) => `<li><span class="t">${r.enc.title}</span><b>${Math.round(100 * r.p)} %</b></li>`).join('')}</ul><p>${rows.every((r) => r.p >= 0.8) ? 'You have the routes. What decides now is clean algebra on the clock.' : 'Where the route did not come: open the problem and work through that part once.'}</p>${rows.map((r) => `<p class="pb-big"><b>${r.enc.title}.</b> ${r.enc.sol.idea}</p>`).join('')}
      <div class="row">${next ? '<button class="go" data-x>Next</button>' : ''}${back ? '<button class="chip btn" data-b>Back to the problem</button>' : ''}</div></div>`);
    const x = el.querySelector('[data-x]'); if (x) x.onclick = () => next(); const b = el.querySelector('[data-b]'); if (b) b.onclick = () => back();
  }
  draw();
}

// ================================================================ a whole paper on one clock
// paper: {id, label, minutes, points, problems: [ids], mc?}; env: {course, encOf(id), onExit(), onDone(entry), titleOf}
export function mountPaper(el, paper, env) {
  const encs = paper.problems.map((id) => env.encOf(id)).filter((e) => e?.sol), mc = paper.mc ? env.encOf(paper.mc) : null; let timer = null;
  const P = (e) => e.points ?? e.sol.parts.reduce((a, p) => a + p.pts, 0), MCP = 3, max = encs.reduce((a, e) => a + P(e), 0) + (mc ? mc.questions.length * MCP : 0), stop = () => { clearInterval(timer); timer = null; };
  const tabs = [...(mc ? [{ k: 'mc', t: 'Multiple choice' }] : []), ...encs.map((e, i) => ({ k: e.id, t: `Question ${i + 1}`, e }))];
  const name = `${paper.label}`;
  function cover() {
    const l = liveExam(), mine = l?.kind === 'paper' && l.id === paper.id && l.course === env.course;
    el.innerHTML = M(`<div class="pb"><div class="pb-head"><span class="pb-where">Whole paper</span><h2>${name}</h2></div>
      <ul class="pb-log">${mc ? `<li><span class="t">Multiple choice, ${mc.questions.length} questions</span><b>${mc.questions.length * MCP}</b></li>` : ''}${encs.map((e, i) => `<li><span class="t">Question ${i + 1}</span><b>${P(e)}</b></li>`).join('')}<li><span class="t">Together</span><b>${ptsWord(max)}</b></li></ul>
      <p>One clock of <b>${paper.minutes} minutes</b> for everything. Use what the real exam allows: ${env.course === 'qm' ? 'pens and paper, no calculator, your own handwritten summary sheet only if it is allowed this year.' : 'a simple calculator and your four A4 pages of notes.'} Put the phone away, and start with the question you can do best.</p>
      <p class="src">Close the page if you must: the clock runs on and your answers are kept. At the end you correct every part against the full solution and get a grade.</p>
      <div class="row"><button class="go big" data-go>${mine ? 'Go on: the clock is still running' : `Start the clock: ${paper.minutes} minutes`}</button><button class="link" data-x>Not now</button></div></div>`);
    el.querySelector('[data-go]').onclick = () => work(mine ? l : null); el.querySelector('[data-x]').onclick = () => env.onExit();
  }
  function work(saved) {
    const t0 = saved?.t0 || Date.now(), lim = paper.minutes * 60, used = saved?.used || Object.fromEntries(encs.map((e) => [e.id, {}])); let cur = saved?.cur || tabs[0].k;
    el.innerHTML = M(`<div class="pb work"><div class="pb-clock"><span class="timer" id="timer"></span><span class="pb-tabs">${tabs.map((t) => `<button type="button" data-tab="${t.k}">${t.k === 'mc' ? 'MC' : t.t.replace('Question ', 'Q')}</button>`).join('')}</span><button class="go" data-hand>Hand in</button></div>
      ${mc ? `<div data-pane="mc"><h2>Multiple choice</h2><p class="src">${MCP} points each, one answer is right.</p>${mc.questions.map((q, i) => `<div class="exq" data-q="${i}"><p><b>${i + 1}.</b> ${q.q}</p><div class="opts">${q.options.map((o, k) => `<button type="button" class="opt" data-o="${k}">${o}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
      ${encs.map((e, i) => `<div data-pane="${e.id}"><h2>Question ${i + 1} <span class="src">${ptsWord(P(e))}</span></h2>${sheetHtml(e, null)}</div>`).join('')}</div>`);
    const pane = (k) => el.querySelector(`[data-pane="${k}"]`), go = (k) => { cur = k; el.querySelectorAll('[data-pane]').forEach((p) => (p.style.display = p.dataset.pane === k ? '' : 'none')); el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === k)); save(); };
    const ans = () => ({ ...Object.fromEntries(encs.map((e) => [e.id, readAns(pane(e.id))])), ...(mc ? { mc: [...pane('mc').querySelectorAll('.exq')].map((b) => { const s = b.querySelector('.opt.sel'); return s ? +s.dataset.o : null; }) } : {}) });
    const save = () => live.set({ kind: 'paper', id: paper.id, course: env.course, t0, lim, used, cur, ans: ans() });
    for (const e of encs) { fillAns(pane(e.id), saved?.ans?.[e.id]); wireHints(pane(e.id), e, used[e.id]); }
    el.querySelectorAll('input').forEach((i) => { i.onkeydown = (e) => e.stopPropagation(); i.oninput = save; }); el.querySelectorAll('[data-hint]').forEach((b) => b.addEventListener('click', save));
    if (mc) pane('mc').querySelectorAll('.exq').forEach((b, i) => { const pickO = (x) => { b.querySelectorAll('.opt').forEach((y) => y.classList.toggle('sel', y === x)); }; const s0 = saved?.ans?.mc?.[i]; if (Number.isFinite(s0)) pickO(b.querySelector(`[data-o="${s0}"]`)); b.querySelectorAll('.opt').forEach((x) => (x.onclick = () => { pickO(x); save(); })); });
    el.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { go(b.dataset.tab); el.scrollIntoView({ block: 'start' }); })); go(cur);
    const tick = () => { const tEl = el.querySelector('#timer'); if (!tEl) return stop(); const left = lim - (Date.now() - t0) / 1000; tEl.textContent = clock(left); tEl.classList.toggle('low', left < 900); tEl.classList.toggle('over', left < 0); };
    stop(); timer = setInterval(tick, 500); tick();
    let sure = false; el.querySelector('[data-hand]').onclick = (ev) => { if (!sure) { sure = true; ev.target.textContent = 'Hand in now?'; setTimeout(() => { sure = false; if (ev.target.isConnected) ev.target.textContent = 'Hand in'; }, 4000); return; } const a = ans(), sec = Math.round((Date.now() - t0) / 1000); stop(); live.set(null); fix(a, used, sec, lim); };
  }
  function fix(a, used, sec, lim) {
    const mcRight = mc ? mc.questions.filter((q, i) => a.mc[i] === q.correct).length : 0;
    el.innerHTML = M(`<div class="pb fix"><div class="pb-head"><span class="pb-where">Correction</span><h2>${name}</h2></div><p class="pb-sum"><b>${clock(sec)}</b> of ${clock(lim)}. Give yourself the points part by part. This hour teaches more than the three before it.</p><div class="pb-tabs still">${tabs.map((t) => `<button type="button" data-tab="${t.k}">${t.t}</button>`).join('')}</div>
      ${mc ? `<div data-pane="mc"><p><b>${mcRight} of ${mc.questions.length} right: ${ptsWord(mcRight * MCP)}.</b></p>${mc.questions.map((q, i) => { const ok = a.mc[i] === q.correct; return `<div class="exq"><p class="pf ${ok ? 'good' : 'bad'}">${ic(ok ? 'check' : 'x')} <span><b>${i + 1}.</b> ${q.q}</span></p>${ok ? '' : `<p>You: ${Number.isFinite(a.mc[i]) ? q.options[a.mc[i]] : 'nothing'}</p>`}<p>Right: <b>${q.options[q.correct]}</b></p><p class="src">${q.explain}</p></div>`; }).join('')}</div>` : ''}
      ${encs.map((e) => { const chk = checkAns(e, a[e.id] || {}); return `<div data-pane="${e.id}"><h2>${e.title}</h2><p class="pb-big"><b>In a nutshell.</b> ${e.sol.idea}</p>${correctionHtml(e, chk, used[e.id], null)}</div>`; }).join('')}
      <div class="pb-foot"><span id="pb-run"></span><button class="go" id="grade" disabled>Count my points</button></div><div id="boss-final"></div></div>`);
    const g = {}, upd = () => { const all = encs.every((e) => g[e.id].complete()), sum = encs.reduce((x, e) => x + g[e.id].sum(), 0) + mcRight * MCP; el.querySelector('#pb-run').textContent = `${+sum.toFixed(1)} of ${ptsWord(max)}`; el.querySelector('#grade').disabled = !all; encs.forEach((e) => el.querySelector(`[data-tab="${e.id}"]`).classList.toggle('ok', g[e.id].complete())); };
    for (const e of encs) g[e.id] = wireCorrection(el.querySelector(`[data-pane="${e.id}"]`), e, used[e.id], null, upd); upd();
    const go = (k) => { el.querySelectorAll('[data-pane]').forEach((p) => (p.style.display = p.dataset.pane === k ? '' : 'none')); el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === k)); };
    el.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => go(b.dataset.tab))); go(tabs[0].k);
    el.querySelector('#grade').onclick = () => {
      el.querySelector('#grade').disabled = true; const pts = encs.reduce((x, e) => x + g[e.id].sum(), 0) + mcRight * MCP, pct = 100 * pts / max, gr = gradeOf(pct), tot = encs.reduce((x, e) => x + e.minutes, 0) || 1;
      for (const e of encs) { const p = g[e.id].sum() / g[e.id].max, share = e.minutes / tot; note(e.id, { m: 'paper', p: +p.toFixed(3), s: Math.round(sec * share), lim: Math.round(lim * share), lost: g[e.id].lost() }); finish(e, p >= 0.6, Math.round(p * (e.xp || 60))); }
      if (mc) finish(mc, mcRight / mc.questions.length >= (mc.passMark || 0.6), Math.round((mc.xp || 40) * mcRight / mc.questions.length));
      const entry = { t: Date.now(), date: todayStr(), course: env.course, mode: 'paper', paper: paper.id, minutes: paper.minutes, used: sec, pts, max, pct, grade: gr.rounded, hints: Object.values(used).flatMap((x) => Object.values(x)).reduce((x, y) => x + y, 0), parts: [...(mc ? [{ id: 'mc', title: 'Multiple choice', pts: mcRight * MCP, max: mc.questions.length * MCP }] : []), ...encs.map((e) => ({ id: e.id, title: e.title, pts: +g[e.id].sum().toFixed(2), max: g[e.id].max }))] };
      store.setVal('exam-hist', [...(store.val('exam-hist', []) || []), entry].slice(-200)); env.onDone?.(entry);
      el.querySelector('#boss-final').innerHTML = M(`<div class="pb-res ${gr.exact >= 4 ? 'good' : 'bad'}"><div class="bigg">${gr.rounded.toFixed(2).replace(/0$/, '')}</div><div><b>${pts.toFixed(1)} of ${max} points = ${Math.round(pct)} %</b><div class="src">${clock(sec)} of ${clock(lim)}${sec > lim * 1.05 ? ', over time' : ''}. The parts you lost come back alone from tomorrow on.</div></div></div><ul class="pb-log">${entry.parts.map((p) => `<li><span class="t">${p.title}</span><b>${+p.pts.toFixed(1)}/${p.max}</b></li>`).join('')}</ul><div class="row"><button class="go" data-x>Exam desk</button></div>`);
      el.querySelector('[data-x]').onclick = () => env.onExit(); el.querySelector('#boss-final').scrollIntoView({ block: 'start' });
    };
  }
  const l = liveExam(); if (l?.kind === 'paper' && l.id === paper.id && l.course === env.course) work(l); else cover();
  return stop;
}
