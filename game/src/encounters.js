import { mountProblem, clock } from './problem.js';
import { TunnelSim } from './sim.js';
import { ic } from './icons.js';
import { evaluate, parseNumber, withinTolerance, checkSymbolic } from './expr.js';
import { store } from './store.js';
import { M } from './math.js';
import { whereHtml } from './glossary.js';
import { mountLab } from './labs.js';
import { buildTargets, mountExplorer } from './explorer.js';
import { diagnose } from './diagnose.js';
import { logMistake } from './mistakes.js';
import { confBar, recordConf } from './confidence.js';
import { guideFor, mountGuide, sheetTextFor } from './guide.js';
import { readPartCount, readPagesOf, setReadParts } from './campaign.js';
import { isLowRelevance, LOW_RELEVANCE_TAG, isOutOfScope, OUT_TAG } from './topics.js';

export const STEP_HINT_COST = 2; // one graded hint on a sheet or book step
export const HINT_COST = 5, FIRST_TRY_BONUS = 3, PREDICT_XP = 10, BONUS_STEP_XP = 5;
export const fmt = (v) => (v !== 0 && (Math.abs(v) < 1e-2 || Math.abs(v) >= 1e4) ? v.toExponential(3) : Number(v.toPrecision(4)).toString());
const eligibleForXp = (enc) => !store.isSolved(enc.id) || store.hasReview(enc.id);

// Record the outcome of an encounter: XP, solved flag and spaced-repetition bookkeeping.
export function finish(enc, ok, xp) {
  const note = (gained, review) => store.logActivity({ id: enc.id, title: String(enc.title || enc.id).slice(0, 120), type: enc.type, ok: !!ok, xp: gained, review: !!review, mission: !!enc.synthetic });
  if (enc.synthetic) { // daily-mission quizzes: XP once, no respawn bookkeeping for ids that are not part of any room
    const gained = ok && xp && !store.isSolved(enc.id) ? xp : 0;
    if (gained) { store.addXp(xp); store.markSolved(enc.id); }
    note(gained, false);
    window.dispatchEvent(new CustomEvent('encounter-done', { detail: { id: enc.id, ok } })); return;
  }
  const wasReview = store.hasReview(enc.id), gained = eligibleForXp(enc) && xp ? xp : 0;
  if (gained) store.addXp(xp);
  if (ok) { if (wasReview) store.reviewPassed(enc.id); store.markSolved(enc.id); }
  else if (wasReview) store.reviewFailed(enc.id);
  else { store.fail(enc.id); store.markSolved(enc.id, { failed: true }); }
  note(gained, wasReview);
  window.dispatchEvent(new CustomEvent('encounter-done', { detail: { id: enc.id, ok } }));
}

/**
 * Mount the UI of one encounter into `el`.
 * env: { onChange(), flash(ok), preview(variant) -> sim, run(variant, onDone(sim)), previewSketch(enc),
 *        previewBanner(enc), next(), hasNext }.  The 3D world and the DOM panel only talk through this.
 */
// Reading packs (e.g. the lecturer's chapter 7 explainers): served from a git-ignored folder on the server; enc.read is set
// by main.js only when the pack was found there. Shown as a strip under the encounter title, opening in a new tab.
export function mount(enc, el, env) {
  const r = mountType(enc, el, env);
  if (isOutOfScope(enc.id)) { const h = el.querySelector('h2'); if (h) h.insertAdjacentHTML('beforeend', ` <span class="tag lowrel" title="The lecturer said in the last lecture (16 Dec 2026) that this is not exam material this year. Open it only out of interest: runs and mastery leave it out">${OUT_TAG}</span>`); }
  if (isLowRelevance(enc.id)) { const h = el.querySelector('h2'); if (h) h.insertAdjacentHTML('beforeend', ` <span class="tag lowrel" title="Still worth doing for the method, but the old exams rarely ask this: it comes after the other cards of its topic">${LOW_RELEVANCE_TAG}</span>`); }
  if (env.groundwork) { // stuck: the card builds on something you have not got yet, or it explains badly -> do the groundwork first
    const gw = document.createElement('div'); gw.className = 'gwstrip';
    gw.innerHTML = `<button class="link" type="button" data-gw>${ic('bricks')} Stuck? I need more groundwork first</button><div class="gw-ask" hidden><span>What is missing?</span><button class="chip btn" data-gwy="background">I lack the background (earlier sections, basics)</button><button class="chip btn" data-gwy="unclear">This card explains it too badly for me</button><span class="src">Either way the card is parked and the earlier material it builds on takes its place in today\u2019s run; the card comes back once that is done.</span></div>`;
    gw.querySelector('[data-gw]').onclick = () => { const a = gw.querySelector('.gw-ask'); a.hidden = !a.hidden; };
    gw.querySelectorAll('[data-gwy]').forEach((b) => (b.onclick = () => env.groundwork(b.dataset.gwy)));
    const h = el.querySelector('h2'); if (h) h.after(gw); else el.prepend(gw);
  }
  if (env.readFirst) { // the script section this exercise comes from, with its guided-reading card
    const rf = env.readFirst, strip = document.createElement('div'); strip.className = 'readstrip readfirst';
    strip.innerHTML = `<span class="rlab">${ic('book')} ${rf.fallback ? 'The script part behind this exercise' : 'From the script'}: \u00a7${rf.sec}${rf.pages ? `, pp. ${rf.pages}` : ''}.</span> <a href="#" data-readfirst>Read it first (guided)</a>`;
    strip.querySelector('[data-readfirst]').onclick = (ev) => { ev.preventDefault(); env.openRead(rf.id); };
    const h = el.querySelector('h2'); if (h) h.after(strip); else el.prepend(strip);
  }
  if (enc.read?.links?.length) {
    const strip = document.createElement('div'); strip.className = 'readstrip';
    strip.innerHTML = `<span class="rlab">${ic('book')} ${enc.read.label}:</span> ` + enc.read.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${l.label}</a>`).join(' · ');
    const h = el.querySelector('h2'); if (h) h.after(strip); else el.prepend(strip);
  }
  return r;
}
function mountType(enc, el, env) {
  if (enc.type === 'predict-observe') return mountPredict(enc, el, env);
  if (enc.type === 'calc') return mountCalc(enc, el, env);
  if (enc.type === 'sandbox') return mountSandbox(enc, el, env);
  if (enc.type === 'lab') return mountLab(enc, el, env, { finish, sourceHtml, nextBtn, wireNext });
  if (enc.type === 'lesson') return mountLesson(enc, el, env);
  if (enc.type === 'quiz') return mountQuiz(enc, el, env);
  if (enc.type === 'derive') return mountDerive(enc, el, env);
  return mountBoss(enc, el, env);
}

const nextBtn = (env) => (env.hasNext ? '<button class="go" id="next">Next encounter</button>' : '');
const wireNext = (env) => { const n = document.getElementById('next'); if (n) n.onclick = () => env.next(); };

// Structured derivation: [{title, html}] shown as open <details> blocks.
export function derivationHtml(sections) {
  if (!sections?.length) return '';
  return '<div class="deriv"><h3>Where the equation comes from</h3>' +
    sections.map((s, i) => `<details ${i < 2 ? 'open' : ''}><summary>${s.title}</summary><div class="dbody">${s.html}</div></details>`).join('') + '</div>';
}
export function symbolsHtml(symbols) {
  if (!symbols?.length) return '';
  return '<details class="symbols"><summary>Symbols used here</summary><table>' +
    symbols.map(([s, d]) => `<tr><td class="sym">${s}</td><td>${d}</td></tr>`).join('') + '</table></details>';
}

// ---------------------------------------------------------------- predict -> observe
function mountPredict(enc, el, env) {
  env.preview(enc.variant);
  el.innerHTML = M(`
    <h2>${enc.title}</h2>
    <p>${enc.setup}</p>
    ${symbolsHtml(enc.symbols)}
    <p><b>${enc.question}</b></p>
    <div id="opts">${enc.options.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div>
    <button class="go" id="lock" disabled>Lock in prediction</button>
    <button class="go" id="run" style="display:none">Run experiment (watch the bridge)</button>
    <div id="result"></div>`);
  let sel = null, locked = false;
  el.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
    if (locked) return;
    sel = +b.dataset.k;
    el.querySelectorAll('.opt').forEach((x) => x.classList.toggle('sel', x === b));
    el.querySelector('#lock').disabled = false;
  }));
  el.querySelector('#lock').onclick = () => { locked = true; el.querySelector('#lock').style.display = 'none'; el.querySelector('#run').style.display = ''; };
  el.querySelector('#run').onclick = () => {
    el.querySelector('#run').disabled = true;
    env.run(enc.variant, (sim) => conclude(enc, el, env, sim, sel));
  };
}

function conclude(enc, el, env, sim, sel) {
  const p = sim.probabilities();
  const plane = TunnelSim.transmission(sim.E, sim.V0, sim.L);
  const ok = sel === enc.correct;
  el.querySelectorAll('.opt').forEach((b) => {
    const k = +b.dataset.k;
    if (k === enc.correct) b.classList.add('right'); else if (k === sel) b.classList.add('wrong');
  });
  env.flash(ok);
  const why = enc.whyWrong?.[sel];
  el.querySelector('#result').innerHTML = M(`
    <p class="msg ${ok ? 'good' : 'bad'}">${ok ? `Correct prediction (+${PREDICT_XP} XP).` : 'Wrong prediction: the bridge cracks. This room respawns for review.'}</p>
    ${!ok && why ? `<p class="why"><b>Why that choice fails:</b> ${why}</p>` : ''}
    <p><b>Measured in the simulation:</b> transmitted <b>${(100 * p.T).toFixed(2)} %</b>, reflected ${(100 * p.R).toFixed(2)} %.
    The exact plane-wave formula at the packet's central energy gives ${(100 * plane).toFixed(2)} %; the packet contains a spread of energies, which is why the two differ slightly.</p>
    <p>${enc.explain}</p>
    ${derivationHtml(enc.derivation)}
    <p class="src">Use the bar at the bottom of the screen to watch the run again (pause, speed, loop).</p>
    ${nextBtn(env)}`);
  wireNext(env);
  finish(enc, ok, ok ? PREDICT_XP : 0);
  env.onChange();
}

// ---------------------------------------------------------------- calculation fights
const SYMBOL_HELP = 'Type with * for multiplication, ^ for powers; functions sqrt, exp, sinh, cosh, sin, cos, log.';

function mountCalc(enc, el, env) {
  env.previewSketch(enc);
  const required = enc.steps.filter((s) => !s.bonus);
  const per = Math.round(enc.xp / required.length);
  const scope = { ...(enc.vars || {}) }, answers = {};
  enc.steps.forEach((s) => { if (!s.kind || s.kind === 'numeric') { answers[s.id] = evaluate(s.answer, scope); scope[s.id] = answers[s.id]; } });
  const state = Object.fromEntries(enc.steps.map((s) => [s.id, { solved: false, tries: 0, hints: 0 }]));
  let earned = 0, gaveUp = false, completed = false;
  el.innerHTML = M(`<h2>${enc.title} <span class="src">${enc.fight === 'fermi' ? '(quick fight)' : '(normal fight)'}</span></h2>
    <p>${enc.problem}</p>${simHtml(enc.sim)}${symbolsHtml(enc.symbols)}<div id="steps-box"></div><div id="calc-result"></div>
    <button class="link" id="giveup">give up and show solution (no XP, problem respawns)</button>`);
  const q = (s) => el.querySelector(s);
  const box = q('#steps-box');
  wireSim(el);

  enc.steps.forEach((s, n) => {
    const d = document.createElement('div'); d.className = 'step'; d.dataset.step = s.id;
    const head = `<div><b>${n + 1}.</b> ${s.prompt}${s.bonus ? ' <span class="src">(bonus)</span>' : ''}</div>`;
    const foot = `<div class="msg" data-ms="${s.id}"></div><div data-hh="${s.id}"></div><div data-after="${s.id}"></div>`;
    const fifty = !s.hint && s.kind === 'choice' && s.options?.length > 2; // no written hint: a 50/50 that strikes out wrong options
    const hintBtn = s.hint || fifty ? `<button class="link" data-hn="${s.id}">${fifty ? '50/50 hint' : 'hint'} (−${HINT_COST} XP)</button>` : '';
    const unitSel = s.units ? `<select data-un="${s.id}"><option value="">${s.kind === 'symbolic' ? 'dimension of the result?' : 'unit?'}</option>${s.units.map((u) => `<option>${u}</option>`).join('')}</select>` : '';
    const kind = s.kind || 'numeric';
    let body = '';
    if (kind === 'choice') body = `<div class="opts">${s.options.map((o, k) => `<button class="opt" data-ch="${s.id}" data-k="${k}">${o}</button>`).join('')}</div><div class="row">${hintBtn}</div>`;
    else if (kind === 'symbolic') body = `<div class="row"><input type="text" class="wide" placeholder="expression, e.g. sqrt(2*m*(V0-E))/hbar" data-in="${s.id}" autocomplete="off" spellcheck="false">${unitSel}<button class="go" data-ck="${s.id}">Check</button>${hintBtn}</div>
      <div class="src">Symbols: ${Object.keys(s.symbols).join(', ')}. ${SYMBOL_HELP}</div>`;
    else if (kind === 'order') body = `<div class="order"><div class="src">Click the steps in the order you would do them.</div><div data-pool="${s.id}"></div><div class="chain" data-chain="${s.id}"></div></div><div class="row">${hintBtn}</div>`;
    else body = `<div class="row"><input type="text" placeholder="number" data-in="${s.id}" autocomplete="off">${unitSel}<button class="go" data-ck="${s.id}">Check</button>${hintBtn}</div>`;
    d.innerHTML = M(head + body + foot);
    box.appendChild(d);
    const get = (k) => d.querySelector(`[data-${k}="${s.id}"]`);
    const ms = get('ms');
    const bad = (t, tex) => { ms.className = 'msg bad'; if (tex) ms.innerHTML = M(`${t} <span class="diag">Likely slip: ${tex}</span>`); else ms.textContent = t; };
    const solved = (extra = '') => {
      const st = state[s.id]; if (st.solved) return;
      st.solved = true;
      const first = st.tries === 0;
      const gain = Math.max(1, (s.bonus ? BONUS_STEP_XP : per) + (first ? FIRST_TRY_BONUS : 0) - st.hints * HINT_COST);
      earned += gain;
      ms.className = 'msg good'; ms.innerHTML = M(`${extra}${first ? ` Clean answer bonus +${FIRST_TRY_BONUS}.` : ''} +${gain} XP`);
      if (s.after) get('after').innerHTML = M(`<div class="after">${s.after}</div>`);
      d.querySelectorAll('button.go, button.opt, input, select').forEach((x) => { x.disabled = true; });
      if (!completed && required.every((r) => state[r.id].solved)) complete();
    };
    const hn = get('hn');
    if (hn && fifty) hn.onclick = () => {
      if (!state[s.id].hints) { store.addXp(-HINT_COST); env.onChange(); } state[s.id].hints++;
      const wrong = [...d.querySelectorAll(`[data-ch="${s.id}"]`)].filter((b) => +b.dataset.k !== s.correct && !b.disabled);
      wrong.sort(() => Math.random() - 0.5).slice(0, s.options.length - 2).forEach((b) => { b.disabled = true; b.classList.add('struck'); });
      get('hh').innerHTML = M('<div class="hint">Struck out: options that are certainly wrong.</div>'); hn.remove();
    };
    if (hn && s.hint) hn.onclick = () => {
      if (!state[s.id].hints) { store.addXp(-HINT_COST); env.onChange(); }
      state[s.id].hints++;
      get('hh').innerHTML = M(`<div class="hint">${s.hint}</div>`);
    };
    if (kind === 'choice') {
      d.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
        const st = state[s.id]; if (st.solved || gaveUp) return;
        const k = +b.dataset.k;
        if (k === s.correct) { b.classList.add('right'); solved('Correct.'); }
        else { st.tries++; b.classList.add('wrong'); b.disabled = true; bad(s.why?.[k] ? `Not this one: ${s.why[k]}` : 'Not this one. Think about what each term means.'); ms.innerHTML = M(ms.textContent); }
      }));
    } else if (kind === 'symbolic') {
      const spec = { symbols: s.symbols, constraint: s.constraint ? new Function('v', `return (${s.constraint});`) : null };
      const input = get('in'); input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') get('ck').click(); };
      get('ck').onclick = () => {
        const st = state[s.id]; if (st.solved || gaveUp) return;
        const r = checkSymbolic(input.value, s.answer, spec);
        const unit = get('un')?.value;
        if (!r.ok) { st.tries++; bad(r.error); return; }
        if (s.units && !unit) { bad('Your expression is right. Now pick its dimension (that is the unit check).'); return; }
        if (s.units && unit !== s.unit) { st.tries++; bad('The expression matches, but the dimension you chose is wrong. What are the units of what you wrote?'); return; }
        solved(`Correct: $${s.latex}$.`);
      };
    } else if (kind === 'order') {
      const pool = get('pool'), chain = get('chain');
      const idx = s.items.map((_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      let nextIdx = 0;
      idx.forEach((orig) => {
        const b = document.createElement('button'); b.className = 'opt'; b.dataset.orig = orig; b.innerHTML = M(s.items[orig].text);
        b.onclick = () => {
          const st = state[s.id]; if (st.solved || gaveUp) return;
          if (orig === nextIdx) {
            b.disabled = true; b.classList.add('right');
            const li = document.createElement('div'); li.className = 'link-item'; li.innerHTML = M(`<b>${nextIdx + 1}.</b> ${s.items[orig].text}${s.items[orig].note ? `<div class="src">${s.items[orig].note}</div>` : ''}`);
            chain.appendChild(li); b.remove(); nextIdx++;
            ms.className = 'msg dim'; ms.textContent = '';
            if (nextIdx === s.items.length) solved('Derivation assembled.');
          } else { st.tries++; bad(s.items[orig].why ? `Not yet: ${s.items[orig].why}` : 'Not yet: another step has to come first.'); ms.innerHTML = M(ms.textContent); }
        };
        pool.appendChild(b);
      });
    } else {
      const input = get('in'); input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') get('ck').click(); };
      get('ck').onclick = () => {
        const st = state[s.id]; if (st.solved || gaveUp) return;
        const x = parseNumber(input.value), unit = get('un')?.value;
        if (Number.isNaN(x)) { bad('Enter a number (e.g. 5.4e-4).'); return; }
        if (!unit) { bad('Pick the unit or dimension first: that is the dimension check.'); return; }
        const numOk = withinTolerance(x, answers[s.id], s), unitOk = unit === s.unit;
        if (numOk && !unitOk) { st.tries++; bad('The number matches, but the unit/dimension is wrong. Think again about what this quantity is.'); return; }
        if (!numOk) { st.tries++; const d = diagnose(x, answers[s.id]); logMistake({ encId: enc.id, step: s.id, prompt: s.prompt, given: input.value, expected: fmt(answers[s.id]), diag: d }); bad(`Not within tolerance: your value is ${x > answers[s.id] ? 'too large' : 'too small'}.`, d); return; }
        solved(`Correct: ${fmt(answers[s.id])} ${s.unit === 'dimensionless' ? '' : s.unit}.`);
      };
    }
  });

  function complete() {
    completed = true;
    env.flash(true);
    q('#calc-result').innerHTML = M(`<p class="msg good"><b>Fight won.</b> ${enc.unlocks ? 'The door opens.' : ''} (+${earned} XP this fight.)</p>
      ${derivationHtml(enc.derivation)}<div class="ex-host"></div>${nextBtn(env)}`);
    mountExplorer(q('#calc-result .ex-host'), buildTargets(enc));
    wireNext(env);
    finish(enc, true, earned);
    env.onChange();
  }
  q('#giveup').onclick = () => {
    if (completed || gaveUp) return;
    gaveUp = true;
    enc.steps.forEach((s) => {
      const ms = el.querySelector(`[data-ms="${s.id}"]`); ms.className = 'msg dim';
      const kind = s.kind || 'numeric';
      if (kind === 'numeric') ms.textContent = `Solution: ${fmt(answers[s.id])} ${s.unit === 'dimensionless' ? '' : s.unit}`;
      else if (kind === 'symbolic') ms.innerHTML = M(`Solution: $${s.latex}$`);
      else if (kind === 'choice') ms.innerHTML = M(`Solution: ${s.options[s.correct]}`);
      else ms.innerHTML = M('Solution order: ' + s.items.map((it, i) => `${i + 1}. ${it.text}`).join('<br>'));
    });
    env.flash(false);
    q('#calc-result').innerHTML = M(`<p class="msg bad">You gave up; this problem respawns for review.</p>${derivationHtml(enc.derivation)}<div class="ex-host"></div>${nextBtn(env)}`);
    mountExplorer(q('#calc-result .ex-host'), buildTargets(enc));
    wireNext(env);
    finish(enc, false, 0);
    env.onChange();
  };
}

// ---------------------------------------------------------------- sandbox (free exploration)
function mountSandbox(enc, el, env) {
  env.previewBanner(enc);
  const d = enc.defaults || { EoverV0: 0.5, L: 2 };
  let last = null; // previous run {T, EoverV0, L}
  el.innerHTML = M(`<h2>${enc.title}</h2>
    <p>${enc.intro}</p>${symbolsHtml(enc.symbols)}
    <div class="row"><label>$E/V_0$ <b id="ev">${d.EoverV0}</b></label><input type="range" id="sl-e" min="0.1" max="2" step="0.05" value="${d.EoverV0}"></div>
    <div class="row"><label>width $L$ <b id="lv">${d.L}</b></label><input type="range" id="sl-l" min="0.4" max="8" step="0.2" value="${d.L}"></div>
    <div id="regime"></div>
    <div id="guess" style="display:none"><p><b>Before you run: compared with the previous run, will the transmitted fraction be...</b></p>
      <button class="opt" data-g="up">higher</button><button class="opt" data-g="same">about the same</button><button class="opt" data-g="down">lower</button></div>
    <button class="go" id="run">Run this experiment</button>
    <div id="result"></div>`);
  const q = (s) => el.querySelector(s);
  const params = () => ({ EoverV0: +q('#sl-e').value, L: Math.round(+q('#sl-l').value * 5) / 5 });
  let guess = null;
  function regime() {
    const { EoverV0: e, L } = params(); q('#ev').textContent = e.toFixed(2); q('#lv').textContent = L.toFixed(1);
    env.preview(params());
    const E = e, V0 = 1, T = TunnelSim.transmission(E, V0, L);
    let html;
    if (E < V0) {
      const kappa = Math.sqrt(2 * (V0 - E)), kL = kappa * L, approx = (16 * E * (V0 - E)) / V0 ** 2 * Math.exp(-2 * kL);
      html = `<p><b>Regime: tunnelling</b> ($E<V_0$). Inside the barrier $\\kappa=\\sqrt{2m(V_0-E)}/\\hbar=${kappa.toFixed(2)}$, so $\\kappa L=${kL.toFixed(2)}$.
        Exact $T=${(100 * T).toFixed(2)}\\,\\%$; thick-barrier estimate $\\frac{16E(V_0-E)}{V_0^2}e^{-2\\kappa L}=${(100 * approx).toFixed(2)}\\,\\%$ ${kL < 1.5 ? '(poor: the barrier is not thick enough, $\\kappa L\\not\\gg1$)' : ''}.</p>`;
    } else if (Math.abs(E - V0) < 1e-9) {
      html = '<p><b>Regime: $E=V_0$</b>, the borderline case: the wave inside is linear in $x$.</p>';
    } else {
      const l = Math.sqrt(2 * (E - V0)), lL = l * L, nres = lL / Math.PI;
      html = `<p><b>Regime: over the barrier</b> ($E>V_0$). Inside $l=\\sqrt{2m(E-V_0)}/\\hbar=${l.toFixed(2)}$, so $lL=${lL.toFixed(2)}=${nres.toFixed(2)}\\pi$.
        Exact $T=${(100 * T).toFixed(2)}\\,\\%$. $T=1$ exactly when $lL=n\\pi$ (resonances); here the nearest resonance is $n=${Math.round(nres)}$.</p>`;
    }
    q('#regime').innerHTML = M(html);
  }
  ['#sl-e', '#sl-l'].forEach((id) => (q(id).oninput = regime));
  regime();
  q('#guess').querySelectorAll('.opt').forEach((b) => (b.onclick = () => { guess = b.dataset.g; q('#guess').querySelectorAll('.opt').forEach((x) => x.classList.toggle('sel', x === b)); }));
  q('#run').onclick = () => {
    if (last && !guess) { q('#guess').style.display = ''; q('#result').innerHTML = '<p class="msg bad">Make a guess first (this is the point of the bench).</p>'; return; }
    const v = params();
    env.run(v, (sim) => {
      const p = sim.probabilities(), plane = TunnelSim.transmission(sim.E, sim.V0, sim.L);
      let verdict = '';
      if (last && guess) {
        const ratio = p.T / last.T, actual = ratio > 1.15 ? 'up' : ratio < 0.87 ? 'down' : 'same';
        verdict = `<p class="msg ${actual === guess ? 'good' : 'bad'}">You guessed <b>${guess === 'up' ? 'higher' : guess === 'down' ? 'lower' : 'about the same'}</b>; it went <b>${actual === 'up' ? 'higher' : actual === 'down' ? 'lower' : 'about the same'}</b> (${(100 * last.T).toFixed(2)} % → ${(100 * p.T).toFixed(2)} %). Ask yourself which factor in $T$ changed: $\\kappa L$ (or $lL$), or the prefactor $E(V_0-E)$.</p>`;
      }
      last = { T: p.T, ...v }; guess = null;
      q('#guess').style.display = ''; q('#guess').querySelectorAll('.opt').forEach((x) => x.classList.remove('sel'));
      q('#result').innerHTML = M(`${verdict}<p><b>Measured:</b> transmitted ${(100 * p.T).toFixed(2)} %, reflected ${(100 * p.R).toFixed(2)} % (exact plane-wave $T=${(100 * plane).toFixed(2)}\\,\\%$ at the central energy).</p>`);
      env.flash(true); env.onChange();
    });
  };
}

// ---------------------------------------------------------------- boss
function mountBoss(enc, el, env) {
  if (enc.sol && !env.noTrainer) { env.previewBanner(enc); return mountProblem(enc, el, env); }
  env.previewBanner(enc);
  let timer = null;
  el.innerHTML = M(`<h2>${enc.title}</h2>
    <p class="src">Source: ${enc.source.file.split('/').pop()}, ${enc.source.where}</p>
    <p>${enc.instructions}</p>
    <div class="timer" id="timer">${String(enc.minutes).padStart(2, '0')}:00</div>
    <button class="go" id="boss-start">Start the timer and reveal the problem</button>
    <div id="boss-body" style="display:none"></div>`);
  const q = (s) => el.querySelector(s);
  q('#boss-start').onclick = () => {
    q('#boss-start').style.display = 'none';
    const body = q('#boss-body'); body.style.display = '';
    body.innerHTML = M(enc.statement.map((l) => `<p>${l}</p>`).join('') + '<h3>Final answers</h3>' +
      enc.finalAnswers.map((f) => `<div class="step"><div>${f.prompt}</div><div class="row"><input type="text" data-fa="${f.id}" autocomplete="off" placeholder="number or e.g. sqrt(2/3)"><span data-fm="${f.id}" class="msg"></span></div></div>`).join('') +
      '<button class="go" id="submit">Submit final answers</button><div id="boss-result"></div>');
    body.querySelectorAll('input').forEach((i) => (i.onkeydown = (e) => e.stopPropagation()));
    const end = Date.now() + enc.minutes * 60000;
    timer = setInterval(() => {
      const left = Math.max(0, end - Date.now()), m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      const t = q('#timer'); if (!t || !t.isConnected) { clearInterval(timer); return; }
      t.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      t.classList.toggle('low', left < 5 * 60000);
      if (!left) { clearInterval(timer); t.textContent = '00:00 (time up)'; }
    }, 500);
    q('#submit').onclick = () => submit();
  };
  function submit() {
    clearInterval(timer);
    q('#submit').disabled = true;
    let right = 0;
    enc.finalAnswers.forEach((f) => {
      const exp = evaluate(f.answer, f.vars || {}), x = parseNumber(q(`[data-fa="${f.id}"]`).value), ok = withinTolerance(x, exp, f);
      if (ok) right++;
      const m = q(`[data-fm="${f.id}"]`); m.className = 'msg ' + (ok ? 'good' : 'bad'); const dg = ok ? null : diagnose(x, exp);
      if (!ok && !Number.isNaN(x)) logMistake({ encId: enc.id, step: f.id, prompt: f.prompt, given: q(`[data-fa="${f.id}"]`).value, expected: fmt(exp), diag: dg });
      if (dg) m.innerHTML = M(`Expected ${fmt(exp)}. <span class="diag">Likely slip: ${dg}</span>`); else m.textContent = ok ? `Correct (${fmt(exp)})` : `Expected ${fmt(exp)}`;
    });
    q('#boss-result').innerHTML = M(`<h3>Self-grade the written parts</h3><p class="src">Tick each key point you actually had on paper.</p>
      <ul class="key" style="list-style:none;padding:0">${enc.keyPoints.map((k) => `<li><label><input type="checkbox" class="kp"> ${k}</label></li>`).join('')}</ul>
      <button class="go" id="grade">Finish boss</button><div id="boss-final"></div>`);
    q('#grade').onclick = () => {
      const kp = [...el.querySelectorAll('.kp')].filter((c) => c.checked).length;
      const score = 0.5 * (right / enc.finalAnswers.length) + 0.5 * (kp / enc.keyPoints.length);
      const ok = score >= 0.6, xp = Math.round(score * enc.xp);
      q('#grade').disabled = true;
      env.flash(ok);
      q('#boss-final').innerHTML = `<p class="msg ${ok ? 'good' : 'bad'}">Score ${(100 * score).toFixed(0)} % (${right}/${enc.finalAnswers.length} numeric answers, ${kp}/${enc.keyPoints.length} key points). ${ok ? `Boss defeated, +${xp} XP.` : 'The boss survives; it respawns for review.'}</p><div class="ex-host"></div>`;
      mountExplorer(q('#boss-final .ex-host'), buildTargets(enc));
      finish(enc, ok, xp);
      env.onChange();
    };
  }
  return () => clearInterval(timer);
}

// ---------------------------------------------------------------- shared helpers for the text-based encounter types
const shuffled = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// An external simulation used by an exercise (e.g. PhET): open it in a new tab, or show it inside the panel (better on a PC).
// sim: {url, name, setup}: setup says which settings to use before answering.
export function simHtml(sim) {
  if (!sim) return '';
  return `<div class="callout sim"><div class="ctitle">Simulation: ${sim.name}</div>${sim.setup ? `<p>${sim.setup}</p>` : ''}
    <p><a class="go" href="${sim.url}" target="_blank" rel="noopener">Open ${sim.name} (new tab)</a> <button class="go" data-simshow>Show it here</button></p>
    <p class="src">${sim.credit || ''} ${sim.java ? 'It runs Java in the browser (CheerpJ): give it 10 to 20 s to start; on a phone it is slow, a PC works best.' : 'It runs in any browser, also on a phone.'} Your answers here were checked against the simulation itself.</p>
    <div data-simbox></div></div>`;
}
export function wireSim(el) {
  const b = el.querySelector('[data-simshow]'); if (!b) return;
  b.onclick = () => {
    const box = el.querySelector('[data-simbox]'), url = el.querySelector('.callout.sim a').href;
    if (box.firstChild) { box.innerHTML = ''; b.textContent = 'Show it here'; return; }
    box.innerHTML = `<iframe src="${url}" title="simulation" style="width:100%;height:min(70vh,560px);border:1px solid var(--line, #345);border-radius:8px;background:#fff" allow="fullscreen" loading="lazy"></iframe>`;
    b.textContent = 'Hide it';
  };
}

export function sourceHtml(src) {
  if (!src) return '';
  const arr = (Array.isArray(src) ? src : [src]).filter(Boolean); if (!arr.length) return '';
  return `<p class="src">Source: ${arr.map((s) => `${s.file.split('/').pop()} (${s.where})`).join('; ')}</p>`;
}
// One multiple-choice question with shuffled options. onAnswer(correct) is called on every click.
function mcQuestion(q, host, onAnswer, { reveal = true } = {}) {
  const order = shuffled(q.options.length);
  host.innerHTML = M(`<p><b>${q.q}</b></p><div class="opts">${order.map((orig) => `<button class="opt" data-orig="${orig}">${q.options[orig]}</button>`).join('')}</div><div class="msg"></div>`);
  host.dataset.correct = q.correct; // read by the browser tests
  const msg = host.querySelector('.msg'); let done = false, betDone = false; const bet = confBar(host); // optional confidence bet, recorded for the first click only
  host.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
    if (done) return;
    const orig = +b.dataset.orig, ok = orig === q.correct;
    if (!betDone) { betDone = true; recordConf(bet.get(), ok, null); bet.bar.querySelectorAll('button').forEach((x) => (x.disabled = true)); }
    if (ok) { done = true; b.classList.add('right'); host.querySelectorAll('.opt').forEach((x) => (x.disabled = true)); }
    else { b.classList.add('wrong'); b.disabled = true; }
    if (reveal || ok) { msg.className = 'msg ' + (ok ? 'good' : 'bad'); msg.innerHTML = M(ok ? `Correct. ${q.explain || ''}` : 'Not this one, try again.'); }
    onAnswer(ok, orig);
  }));
}
const BLOCK_LABEL = { intuition: 'Intuition', pitfall: 'Pitfall', figure: 'Figure (described in words)', exam: 'In the exam', before: 'Before you read: keep these questions in mind', read: 'Now read in the script (on paper or PDF)', think: 'After reading: answer on paper, then open', slip: 'Script note', asked: 'The lecturer\u2019s questions on these pages (answers in his explainers)' };
function blockHtml(b, ctx = '') {
  if (b.kind === 'eq') return `<div class="eqbox">$$${b.tex}$$${b.label ? `<div class="eqlabel">${b.label}</div>` : ''}${whereHtml(b.tex, ctx + ' ' + (b.label || ''))}</div>`;
  if (b.kind === 'text') return `<p>${b.html}</p>`;
  return `<div class="callout ${b.kind}"><div class="ctitle">${BLOCK_LABEL[b.kind] || b.kind}</div>${b.html}</div>`;
}

// ---------------------------------------------------------------- lesson (theory card with check questions)
function mountLesson(enc, el, env) {
  env.previewBanner(enc);
  if (enc.reading && readPartCount(enc) > 1 && !store.isPassed(enc.id)) return mountReadingParts(enc, el, env);
  const qs = enc.check || [];
  el.innerHTML = M(`<h2>${enc.title} <span class="src">(${enc.tier === 'intuition' ? 'intuition' : 'theory'})</span></h2>
    ${sourceHtml(enc.source)}
    <div class="lesson">${enc.blocks.map((b) => blockHtml(b, enc.title)).join('')}</div>
    <h3>Check yourself</h3><div id="checks"></div><div id="result"></div>`);
  const host = el.querySelector('#checks');
  let right = 0, mistakes = 0, finished = false;
  const finishLesson = () => {
    if (finished) return; finished = true;
    el.querySelector('#result').innerHTML = M(`<p class="msg good"><b>Lesson passed.</b> +${enc.xp} XP${mistakes ? `. You missed ${mistakes} check${mistakes > 1 ? 's' : ''} on the way, so this lesson comes back for review.` : '.'}</p>${nextBtn(env)}`);
    wireNext(env);
    env.flash(true);
    finish(enc, true, enc.xp);
    if (mistakes) store.fail(enc.id);
    env.onChange();
  };
  if (!qs.length) { host.innerHTML = '<button class="go" id="done">Mark as read</button>'; host.querySelector('#done').onclick = finishLesson; return; }
  const got = new Set(); // which checks were answered right (a set: a question can never count twice)
  qs.forEach((q, qi) => {
    const d = document.createElement('div'); d.className = 'step'; host.appendChild(d);
    let first = true;
    mcQuestion(q, d, (ok) => { if (!ok && first) mistakes++; first = false; if (ok) { got.add(qi); right = got.size; } if (got.size >= qs.length) finishLesson(); });
    if (q.source) d.insertAdjacentHTML('beforeend', sourceHtml(q.source));
  });
  // guided reading of the script: the reading is the work, the checks help. A direct way to mark it done, so a card never gets stuck
  if (enc.reading) {
    const w = document.createElement('div'); w.className = 'row'; w.style.marginTop = '10px';
    w.innerHTML = '<button class="chip btn" id="read-done">I have read it: mark as done</button><span class="src">Open checks you skip count as missed: the card comes back once for review.</span>';
    host.after(w);
    w.querySelector('#read-done').onclick = () => { mistakes += qs.length - got.size; finishLesson(); w.remove(); };
  }
}

// ---------------------------------------------------------------- guided reading in parts
// A long reading is split into parts of about 5 script pages; each part is a small round of its own: the questions to keep in mind,
// the pages and what to look for, then (script closed) write the key idea down, compare it with the list, the check questions and
// think questions of that part. A finished part counts as today's reading stop of the run; the next part comes in the next run.
function splitTop(t) { // split "a, b and c" at commas outside $...$ and brackets
  const out = []; let cur = '', dollar = false, depth = 0;
  for (const ch of t) { if (ch === '$') dollar = !dollar; if (!dollar && '([{'.includes(ch)) depth++; if (!dollar && ')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';') && !dollar && !depth) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) out.push(cur.trim()); return out.map((x) => x.replace(/^and\s+/, '').replace(/\.$/, ''));
}
const chunk = (arr, k, i) => arr.slice(Math.round(i * arr.length / k), Math.round((i + 1) * arr.length / k));
function mountReadingParts(enc, el, env) {
  const k = readPartCount(enc), [p0, p1] = readPagesOf(enc), np = p1 - p0 + 1;
  const pages = Array.from({ length: k }, (_, i) => [p0 + Math.round(i * np / k), p0 + Math.round((i + 1) * np / k) - 1]);
  const readB = enc.blocks.find((b) => b.kind === 'read'), beforeB = enc.blocks.find((b) => b.kind === 'before');
  const lf = readB ? (readB.html.split(/Look for:/i)[1] || '') : '', look = splitTop(lf.replace(/<[^>]+>/g, ' ').trim());
  const before = beforeB ? [...beforeB.html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]) : [];
  const thinks = enc.blocks.filter((b) => b.kind === 'think'), other = enc.blocks.filter((b) => !['read', 'before', 'think'].includes(b.kind));
  const qs = enc.check || [], head = readB ? readB.html.split(/Look for:/i)[0] : '';
  const parts = pages.map((pg, i) => ({ pg, look: chunk(look, k, i), before: chunk(before, k, i), think: chunk(thinks, k, i), checks: chunk(qs, k, i), other: i === k - 1 ? other : [] }));
  const saved = () => ({ ...(store.val('readParts', {}) || {}) });
  let done = Math.min(k - 1, saved()[enc.id] || 0), mistakes = 0;
  el.innerHTML = M(`<h2>${enc.title} <span class="src">(script reading in ${k} parts of about ${Math.round(np / k)} pages)</span></h2>${sourceHtml(enc.source)}
    <p class="src">${head} One part at a time: a part is a full session of its own, and finishing one counts as today's reading. The next part comes in your next run.</p>
    <div class="rp-bar">${parts.map((_, i) => `<span class="rp-dot ${i < done ? 'done' : i === done ? 'cur' : ''}">${i + 1}</span>`).join('')}</div><div id="rp"></div><div id="result"></div>`);
  const host = el.querySelector('#rp');
  function show() {
    const P = parts[done], last = done === k - 1;
    el.querySelectorAll('.rp-dot').forEach((d, i) => { d.className = `rp-dot ${i < done ? 'done' : i === done ? 'cur' : ''}`; });
    host.innerHTML = M(`<h3>Part ${done + 1} of ${k}: pp. ${P.pg[0]}–${P.pg[1]}</h3>
      ${P.before.length ? `<div class="callout before"><div class="ctitle">Keep in mind while reading</div><ul>${P.before.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : ''}
      <div class="callout read"><div class="ctitle">Read pp. ${P.pg[0]}–${P.pg[1]} in the script</div>${P.look.length ? `Look for: ${P.look.join(', ')}.` : 'Read these pages with a pen: copy the boxed equations.'}</div>
      <div class="step rp-recall"><p><b>Script closed:</b> write down the key idea or equation of these pages in your own words (2–3 lines, on paper or here).</p>
        <textarea class="rp-note" rows="3" placeholder="e.g. the lattice is the set of translations, the basis is what sits at each point…">${(store.val('readNotes', {}) || {})[`${enc.id}#${done}`] || ''}</textarea>
        <button class="chip btn" data-cmp>Compare with the list</button><div class="rp-cmp"></div></div>
      <div id="rp-checks"></div><div class="rp-think"></div>${P.other.map((b) => blockHtml(b, enc.title)).join('')}
      <div class="row" style="margin-top:10px"><button class="go" data-pdone>${last ? 'Finish the reading' : `Part ${done + 1} done`}</button><span class="src">Open checks you skip count as missed (the card comes back once for review).</span></div>`);
    const ta = host.querySelector('.rp-note');
    ta.oninput = () => { const n = { ...(store.val('readNotes', {}) || {}) }; n[`${enc.id}#${done}`] = ta.value.slice(0, 2000); store.setVal('readNotes', n); };
    host.querySelector('[data-cmp]').onclick = (ev) => {
      ev.target.remove();
      host.querySelector('.rp-cmp').innerHTML = M(`${P.look.length ? `<p class="src">Tick what your note (or your head) already had; the rest is worth one more look at the pages:</p>${P.look.map((x) => `<label class="rp-tick"><input type="checkbox"> ${x}</label>`).join('')}` : '<p class="src">Compare with the boxed equations of these pages.</p>'}`);
      host.querySelector('.rp-think').innerHTML = M(P.think.map((b) => blockHtml(b, enc.title)).join(''));
    };
    const ch = host.querySelector('#rp-checks'), got = new Set();
    if (P.checks.length) ch.insertAdjacentHTML('beforeend', '<h4>Check yourself on this part</h4>');
    P.checks.forEach((q, qi) => { const d = document.createElement('div'); d.className = 'step'; ch.appendChild(d); let first = true;
      mcQuestion(q, d, (ok) => { if (!ok && first) mistakes++; first = false; if (ok) got.add(qi); }); });
    host.querySelector('[data-pdone]').onclick = () => {
      mistakes += P.checks.length - got.size;
      if (last) return finishAll();
      done++; const sv = saved(); sv[enc.id] = done; store.setVal('readParts', sv); setReadParts(sv);
      store.logActivity({ id: enc.id, title: `${String(enc.title).slice(0, 100)} (part ${done} of ${k})`, type: 'lesson', ok: true, xp: 0, part: done });
      if (mistakes) store.fail(enc.id); mistakes = 0;
      env.flash(true); env.onChange();
      host.innerHTML = M(`<p class="msg good">${ic('check')} <b>Part ${done} of ${k} done.</b> That is today's reading: a good place to stop. Part ${done + 1} (pp. ${parts[done].pg[0]}–${parts[done].pg[1]}) comes in your next run.</p>
        <div class="row"><button class="chip btn" data-more>Go on with part ${done + 1} now</button></div>${nextBtn(env)}`);
      host.querySelector('[data-more]').onclick = show; wireNext(env);
    };
  }
  function finishAll() {
    const sv = saved(); delete sv[enc.id]; store.setVal('readParts', sv); setReadParts(sv);
    host.innerHTML = '';
    el.querySelector('#result').innerHTML = M(`<p class="msg good"><b>Reading done: all ${k} parts.</b> +${enc.xp} XP${mistakes ? '. Some checks were missed, so it comes back once for review.' : '.'}</p>${nextBtn(env)}`);
    wireNext(env); env.flash(true); finish(enc, true, enc.xp); if (mistakes) store.fail(enc.id); env.onChange();
  }
  show();
}

// ---------------------------------------------------------------- quiz (exam-style multiple choice, one question at a time)
function mountQuiz(enc, el, env) {
  env.previewBanner(enc);
  const qs = enc.questions, order = shuffled(qs.length);
  let i = 0, correct = 0; const missed = [];
  el.innerHTML = M(`<h2>${enc.title} <span class="src">(quick fight)</span></h2>${sourceHtml(enc.source)}
    <p class="src">${qs.length} questions, pass mark ${Math.round(100 * enc.passMark)} %. One attempt per question, like the exam.</p>
    <div id="qprog" class="src"></div><div id="qbox"></div><div id="qnav"></div><div id="result"></div>`);
  const q$ = (s) => el.querySelector(s);
  function show() {
    const q = qs[order[i]];
    q$('#qprog').textContent = `Question ${i + 1} of ${qs.length}`;
    q$('#qnav').innerHTML = '';
    let answered = false;
    mcQuestion({ ...q }, q$('#qbox'), (ok) => {
      // exam rule: the first click counts; reveal the key either way
      if (answered) return; answered = true;
      if (ok) correct++; else { missed.push(q); q$('#qbox').querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.orig === q.correct) x.classList.add('right'); }); q$('#qbox .msg').className = 'msg bad'; q$('#qbox .msg').innerHTML = M(`Wrong. ${q.explain || ''}`); }
      q$('#qnav').innerHTML = `<button class="go" id="qnext">${i === qs.length - 1 ? 'See result' : 'Next question'}</button>`;
      q$('#qnext').onclick = () => { if (i === qs.length - 1) end(); else { i++; show(); } };
    }, { reveal: false });
    if (q.source) q$('#qbox').insertAdjacentHTML('beforeend', sourceHtml(q.source));
  }
  function end() {
    const frac = correct / qs.length, ok = frac >= enc.passMark, xp = Math.round(enc.xp * frac);
    q$('#qbox').innerHTML = ''; q$('#qnav').innerHTML = ''; q$('#qprog').textContent = '';
    env.flash(ok);
    q$('#result').innerHTML = M(`<p class="msg ${ok ? 'good' : 'bad'}"><b>${correct} / ${qs.length} correct (${(100 * frac).toFixed(0)} %).</b> ${ok ? `Passed, +${xp} XP.` : 'Below the pass mark: the quiz respawns for review.'}</p>
      ${missed.length ? `<h3>What you missed</h3>${missed.map((m) => `<div class="step"><p><b>${m.q}</b></p><p class="after">Answer: ${m.options[m.correct]}<br>${m.explain || ''}</p></div>`).join('')}` : ''}${nextBtn(env)}`);
    wireNext(env);
    finish(enc, ok, xp); env.onChange();
  }
  show();
}

// ---------------------------------------------------------------- derive ("show that", written on paper, self-graded)
// the problem as on the sheet (full wording) when there is one, the condensed goal folded under it; else the goal as before
function sheetHtml(enc) {
  const t = sheetTextFor(enc.id);
  if (!t) return `<div class="callout exam"><div class="ctitle">Goal</div>${enc.goal}</div>`;
  const ps = Object.entries(t.parts || {});
  return `<div class="callout exam sheettext"><div class="ctitle">${enc.book ? 'The exercise, as in the book' : 'The problem, as on the sheet'}</div><div>${t.intro || ''}</div>${ps.length ? `<ol class="sheetparts">${ps.map(([k, v]) => `<li><b>${/^[ivx]+$/.test(k) && k !== 'i' || (k === 'i' && 'ii' in (t.parts || {})) ? `(${k})` : `${k})`}</b> ${v}</li>`).join('')}</ol>` : ''}</div>
    <details class="src"><summary>In short</summary>${enc.goal}</details>`;
}
// a step "(b) ..." shows subquestion (b) of the sheet under it, so the step's short prompt never loses the context
function sheetPart(enc, prompt) { const t = sheetTextFor(enc.id), m = String(prompt || '').match(/^\s*(?:<b>)?\(([a-h]|[ivx]+)\)/); return t && m ? t.parts?.[m[1]] || '' : ''; }
// the gap-free working of one sheet step (content/qm/worked, docs/EXAM_FORMAT.md)
const workedHtml = (w) => `<details class="psol" open><summary>Full solution</summary><p class="pl"><b>The plan:</b> ${w.plan}</p><div class="ps">${w.worked}</div><div class="pw"><div class="pwt">${ic('bulb')} Why it works</div>${w.why}</div><p class="pl"><b>Where points go missing:</b> ${w.lost}</p><p class="pl"><b>Check in the exam:</b> ${w.check}</p></details>`;
const sheetMin = (enc) => Math.max(12, Math.min(35, 8 * enc.steps.length)); // exam pace for a sheet question
function mountDerive(enc, el, env) {
  env.previewBanner(enc);
  el.innerHTML = M(`<h2>${enc.title} <span class="src">(${enc.sheet ? 'exercise sheet' : enc.book ? 'textbook exercise' : 'derivation practice'})</span></h2>${sourceHtml(enc.source)}
    ${sheetHtml(enc)}
    ${enc.given?.length ? `<h3>Given</h3><ul>${enc.given.map((g) => `<li>${g}</li>`).join('')}</ul>` : ''}
    <p class="src">Do each step on paper first, then reveal the reference step and compare. Never seen it before? Walk through the reference solution first, then try it on paper.</p>
    <div class="row">${guideFor(enc.id) ? `<button class="chip btn gbtn" id="dguide">${ic('speech')} Guide me: small questions, one at a time</button>` : ''}${enc.sheet ? `<button class="go" id="dclock">On the clock: ${sheetMin(enc)} minutes</button>` : ''}<button class="chip btn" id="dwalk">${ic('steps')} Walk me through it: open the next step</button>${env.sideQuest ? `<button class="chip btn sidebtn" id="dside" title="Concentration gone, nothing clicks? Take a smaller related question, see why this one matters, earn XP and a free hint for when you come back">${ic('compass')} Losing focus? Side quest</button>` : ''}</div>
    ${env.bounty ? `<div class="bountytag">${ic('swords')} Bounty <b>+${env.bounty.xp} XP</b> when you pass it${env.bounty.clean ? `, <b>+${env.bounty.clean}</b> more for a clean kill (no hints)` : ''}${env.freeHints?.() ? ` \u00b7 <span class="freeh">${env.freeHints()} free hint${env.freeHints() === 1 ? '' : 's'} from side quests</span>` : ''}</div>` : ''}
    <div id="dguidebox"></div><div id="dsteps"></div><div id="dkeys"></div><div id="result"></div>`);
  const host = el.querySelector('#dsteps'); let revealed = 0;
  // on the clock: the steps stay closed until you hand in, then the whole reference solution opens at once
  const cb = el.querySelector('#dclock'); if (cb) cb.onclick = () => { const end = Date.now() + sheetMin(enc) * 60000, bar = document.createElement('div'); bar.className = 'pb-clock'; bar.innerHTML = '<span class="timer"></span><button class="go">Hand in</button>'; cb.parentElement.replaceWith(bar); host.style.display = 'none';
    const tick = () => { const t = bar.querySelector('.timer'); if (!t.isConnected) return clearInterval(iv); const s = (end - Date.now()) / 1000; t.textContent = clock(s); t.classList.toggle('low', s < 180); }, iv = setInterval(tick, 500); tick();
    bar.querySelector('button').onclick = () => { clearInterval(iv); bar.querySelector('button').remove(); host.style.display = ''; host.querySelectorAll('[data-rv]').forEach((b) => { if (b.style.display !== 'none') b.click(); }); }; };
  enc.steps.forEach((s, n) => {
    const d = document.createElement('div'); d.className = 'step';
    // hints: only the step's own graded hints (never the explanation: that is shown after the reveal, the same text twice helps nobody);
    // a step without its own hints gets one nudge from the key points when it has no explanation either
    const hs = s.hints?.length ? s.hints : !s.explain && enc.keyPoints?.length ? [`The key idea of this step: ${enc.keyPoints[Math.min(n, enc.keyPoints.length - 1)]}`] : [];
    const sp = sheetPart(enc, s.prompt);
    d.innerHTML = M(`<div><b>${n + 1}.</b> ${s.prompt}</div>${sp ? `<div class="sheetpart">${sp}</div>` : ''}<div class="hintbox" data-hb></div><div class="row">${hs.length ? `<button class="chip btn hintbtn" data-hint>Hint 1 of ${hs.length} (\u2212${STEP_HINT_COST} XP)</button>` : ''}<button class="go" data-rv>Reveal reference step</button></div><div class="after" style="display:none">${s.reveal}${enc.worked?.steps[n] ? workedHtml(enc.worked.steps[n]) : ''}${s.explain ? `<details class="dexp"><summary>${ic('bulb')} Explain this step: why it is done this way</summary><div>${s.explain}</div></details>` : ''}</div>`);
    host.appendChild(d);
    // graded hints (nudge, method, key step): one at a time, each costs a little XP, none after the reference step is open
    const hb = d.querySelector('[data-hint]'); let shown = 0;
    const label = () => `Hint ${shown + 1} of ${hs.length} (${env.freeHints?.() ? 'free: side-quest reward' : `\u2212${STEP_HINT_COST} XP`})`;
    if (hb) { hb.textContent = label(); hb.onclick = () => {
      d.querySelector('[data-hb]').insertAdjacentHTML('beforeend', M(`<div class="hint"><b>Hint ${shown + 1}.</b> ${hs[shown]}</div>`));
      shown++; if (!env.useFreeHint?.()) store.addXp(-STEP_HINT_COST); env.noteHint?.(); env.onChange();
      if (shown === hs.length) hb.remove(); else hb.textContent = label();
    }; }
    d.querySelector('[data-rv]').onclick = () => {
      d.querySelector('.after').style.display = ''; d.querySelector('[data-rv]').style.display = 'none'; d.querySelector('[data-hint]')?.remove();
      if (++revealed === enc.steps.length) keys();
    };
  });
  // guide me: the Socratic path (guide.js), above the reference steps
  const gb = el.querySelector('#dguide'); if (gb) gb.onclick = () => { gb.remove(); env.noteHint?.(); mountGuide(el.querySelector('#dguidebox'), enc, M); };
  const sq = el.querySelector('#dside'); if (sq) sq.onclick = () => env.sideQuest(el.querySelector('#dguidebox'));
  // walk-through: open the reference steps one by one, in order (the same as pressing each step's reveal button)
  const walk = el.querySelector('#dwalk');
  if (walk) walk.onclick = () => { const nx = [...host.querySelectorAll('[data-rv]')].find((b) => b.style.display !== 'none'); if (!nx) { walk.remove(); return; } nx.click(); nx.closest('.step')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (![...host.querySelectorAll('[data-rv]')].some((b) => b.style.display !== 'none')) walk.remove(); };
  function keys() {
    el.querySelector('#dkeys').innerHTML = M(`${enc.worked ? `<p class="pb-big"><b>In a nutshell.</b> ${enc.worked.idea}</p><p class="pl"><b>In the exam:</b> ${enc.worked.exam}</p>` : ''}<h3>Key points of a full-marks solution</h3><p class="src">Tick each one you really had on paper.</p>
      <ul class="key" style="list-style:none;padding:0">${enc.keyPoints.map((k) => `<li><label><input type="checkbox" class="kp"> ${k}</label></li>`).join('')}</ul>
      <button class="go" id="dgrade">Finish</button>`);
    el.querySelector('#dgrade').onclick = () => {
      const got = [...el.querySelectorAll('.kp')].filter((c) => c.checked).length, score = got / enc.keyPoints.length, ok = score >= 0.6, xp = Math.round(score * enc.xp);
      el.querySelector('#dgrade').disabled = true; env.flash(ok);
      el.querySelector('#result').innerHTML = M(`<p class="msg ${ok ? 'good' : 'bad'}">${got} / ${enc.keyPoints.length} key points. ${ok ? `Derivation done, +${xp} XP.` : 'Not yet solid: it respawns for review. Redo it on paper from the given equations.'}</p>${nextBtn(env)}`);
      wireNext(env); finish(enc, ok, xp); env.onChange();
    };
  }
}
