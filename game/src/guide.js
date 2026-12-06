// "Guide me": a Socratic path through a hard exercise. Instead of the reference steps, small questions one at a time; the student
// answers on paper (or picks an option), then sees the answer with a short why, and only then the next question.
// Content: content/<course>/guides.json { encId: { intro?, steps: [node] } }, built by notes/<course>/build/sheets/*_guides.py.
// node: { q, choices?: [..], correct?: i, why?: html (shown after a wrong pick), a: html (answer + reason), tip?: html (a nudge before answering) }
import { store } from './store.js';
import { ic } from './icons.js';

const GUIDES = {};
export function addGuides(map) { if (map && typeof map === 'object') Object.assign(GUIDES, map); }
export const guideFor = (id) => GUIDES[id] || null;
// the full wording of a sheet question as on the sheet: content/<course>/sheettext.json { encId: { intro, parts: { a: html } } }
const SHEETTEXT = {};
export function addSheetText(map) { if (map && typeof map === 'object') Object.assign(SHEETTEXT, map); }
export const sheetTextFor = (id) => SHEETTEXT[id] || null;

// draws the guide into host; M renders the math; onDone() when the last question is answered
export function mountGuide(host, enc, M, onDone) {
  const g = guideFor(enc.id); if (!g) return false;
  const key = `guide:${enc.id}`, saved = store.val('guidePos', {})?.[enc.id] || 0;
  let i = Math.min(saved, g.steps.length);
  const save = () => { const all = { ...(store.val('guidePos', {}) || {}) }; all[enc.id] = i; store.setVal('guidePos', all); };
  host.innerHTML = '';
  const box = document.createElement('div'); box.className = 'guide'; host.append(box);
  const past = document.createElement('div'); past.className = 'guide-past'; box.append(past);
  const cur = document.createElement('div'); cur.className = 'guide-cur'; box.append(cur);
  if (g.intro) past.insertAdjacentHTML('beforeend', M(`<p class="src">${g.intro}</p>`));
  const answered = (n) => `<div class="guide-q done"><div class="gq"><b>${n + 1}.</b> ${g.steps[n].q}</div><div class="ga">${g.steps[n].a}</div></div>`;
  for (let n = 0; n < i; n++) past.insertAdjacentHTML('beforeend', M(answered(n)));
  function show() {
    if (i >= g.steps.length) { cur.innerHTML = M(`<p class="msg good">${ic('check')} Guided through. Now write the whole solution on paper in one go, then compare with the reference steps below.</p><button class="chip btn" data-gre>Start the guide again</button>`);
      cur.querySelector('[data-gre]').onclick = () => { i = 0; save(); past.innerHTML = g.intro ? M(`<p class="src">${g.intro}</p>`) : ''; show(); }; onDone?.(); return; }
    const s = g.steps[i];
    cur.innerHTML = M(`<div class="guide-q"><div class="gq"><b>${i + 1} of ${g.steps.length}.</b> ${s.q}</div>
      ${s.choices ? `<div class="opts">${s.choices.map((c, k) => `<button class="opt" data-gc="${k}">${c}</button>`).join('')}</div>` : '<p class="src">Think it through, write it on paper, then check.</p>'}
      <div class="gfb"></div><div class="row">${s.tip ? '<button class="link" data-gtip>a nudge</button>' : ''}${s.choices ? '' : '<button class="go" data-gshow>Show the answer</button>'}</div></div>`);
    const fb = cur.querySelector('.gfb');
    const reveal = (good) => {
      fb.innerHTML = M(`<div class="ga ${good === false ? 'bad' : ''}">${s.a}</div><button class="go" data-gnext>${i === g.steps.length - 1 ? 'Finish' : 'Next question'} →</button>`);
      cur.querySelectorAll('[data-gshow],[data-gtip]').forEach((b) => b.remove());
      fb.querySelector('[data-gnext]').onclick = () => { past.insertAdjacentHTML('beforeend', M(answered(i))); i++; save(); show(); cur.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); };
    };
    cur.querySelector('[data-gtip]')?.addEventListener('click', (ev) => { ev.target.insertAdjacentHTML('afterend', M(`<div class="hint">${s.tip}</div>`)); ev.target.remove(); });
    cur.querySelector('[data-gshow]')?.addEventListener('click', () => reveal(null));
    cur.querySelectorAll('[data-gc]').forEach((b) => (b.onclick = () => {
      const k = +b.dataset.gc;
      if (k === s.correct) { b.classList.add('right'); cur.querySelectorAll('[data-gc]').forEach((x) => (x.disabled = true)); reveal(true); }
      else { b.classList.add('wrong'); b.disabled = true; fb.innerHTML = M(`<div class="hint">Not quite. ${s.why || 'Try another option.'}</div>`); }
    }));
  }
  show();
  return true;
}
