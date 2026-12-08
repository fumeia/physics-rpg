// Small rewards for every right answer and every XP gain: a floating "+20 XP", a short tone and a tap of vibration.
// Sounds are off by default (Profile > settings). Nothing here changes the game logic.
let cfg = { sound: false, haptics: true };
let ctx = null;
export const configureFeedback = (c) => { cfg = { ...cfg, ...c }; };

function audio() {
  if (!cfg.sound) return null;
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; }
}
function tone(freq, start, dur, type = 'sine', vol = 0.07) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + start, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const buzz = (p) => { if (cfg.haptics) try { navigator.vibrate?.(p); } catch { /* not supported */ } };

export const sfx = {
  right() { tone(659, 0, 0.12); tone(880, 0.09, 0.18); buzz(18); },
  wrong() { tone(196, 0, 0.22, 'triangle', 0.06); buzz([12, 40, 12]); },
  xp() { tone(1175, 0, 0.07, 'sine', 0.04); },
  goal() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22)); buzz([25, 50, 25, 50, 60]); },
};

// floating "+N XP": it lands next to the level / XP readout of the screen you are on (hub title, tower top bar, room HUD) and
// never on a button or on the readout itself. Each candidate spot is checked with the pop's whole travel path against every
// visible control; the first free one wins, else the first free spot of a coarse scan of the upper screen.
const textBox = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }; // the text itself, not its block
const shown = (e) => { const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight ? r : null; };
function obstacles() {
  const out = [];
  for (const e of document.querySelectorAll('button, a[href], input, select, textarea, .hud-btn, #xp, .tw-lv, .hb-title b, .hb-title span, #reviews.review')) {
    let r = shown(e); if (!r) continue; if (e.closest('.hb-title')) r = textBox(e);
    const h = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
    if (h && !e.contains(h) && !h.contains(e)) continue; // covered by a panel: not visible, not in the way
    out.push(r);
  }
  return out;
}
export function floatXp(n) {
  if (!n) return;
  const el = document.createElement('div'); el.className = `xpfloat ${n > 0 ? 'up' : 'down'}`; el.textContent = `${n > 0 ? '+' : '−'}${Math.abs(n)} XP`;
  el.style.visibility = 'hidden'; el.style.left = '0px'; el.style.top = '0px'; document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight, $ = (q) => document.querySelector(q), c = [];
  const hub = $('#hub'), tower = $('#tower');
  if (hub && shown(hub)) { const sp = $('.hb-title span'), r = sp && shown(sp) && textBox(sp); if (r) c.push([r.right + 14, r.top + 1, 0], [r.left, r.bottom + 5, 0]); }
  else if (tower && shown(tower)) { const lv = $('.tw-lv'), r = lv && shown(lv); if (r) c.push([r.left, r.bottom + 14, 22], [r.right + 14, r.top, 0]); }
  else { const xp = $('#xp'), bar = $('#hud .tr'), r = xp && shown(xp), b = bar && shown(bar); if (r && b) c.push([r.left + r.width / 2 - w / 2, b.bottom + 10, 28], [b.left - w - 14, b.top + b.height / 2 - h / 2, 0]); }
  c.push([innerWidth / 2 - w / 2, innerHeight * 0.3, -30]);
  const obs = obstacles(), hit = (x, y, dy) => { const a = { l: x - 2, r: x + w + 2, t: Math.min(y, y + dy) - 2, b: Math.max(y, y + dy) + h + 2 };
    return a.l < 0 || a.t < 0 || a.r > innerWidth || a.b > innerHeight || obs.some((o) => a.l < o.right && o.left < a.r && a.t < o.bottom && o.top < a.b); };
  let pick = c.find(([x, y, dy]) => !hit(x, y, dy));
  for (let y = 70; !pick && y < innerHeight * 0.6; y += 24) for (let x = innerWidth / 2 - w / 2, k = 0; !pick && k < 12; k++) { const xx = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 60; if (!hit(xx, y, -20)) pick = [xx, y, -20]; }
  const [x, y, dy] = pick || c[c.length - 1];
  el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(y)}px`; el.style.setProperty('--dy', `${dy}px`); el.style.visibility = '';
  setTimeout(() => el.remove(), 1400);
  if (n > 0) sfx.xp();
}

// a soft ring around the screen for a right answer / a mission or goal being completed
export function pulse(kind = 'right') {
  const el = document.createElement('div'); el.className = `pulse ${kind}`; document.body.appendChild(el); setTimeout(() => el.remove(), 700);
}

// Watches the panels for answers being marked right or wrong, so the exercise code needs no change.
export function watchAnswers(roots) {
  let timer = 0, good = 0, bad = 0;
  const flush = () => { timer = 0; if (bad) { sfx.wrong(); pulse('wrong'); } else if (good) { sfx.right(); pulse('right'); } good = bad = 0; };
  const note = (isGood) => { if (isGood) good++; else bad++; if (!timer) timer = setTimeout(flush, 120); };
  const check = (el) => {
    if (!(el instanceof Element)) return;
    const cl = el.classList;
    if (cl.contains('msg') && cl.contains('good') || cl.contains('opt') && cl.contains('right')) note(true);
    else if (cl.contains('msg') && cl.contains('bad') || cl.contains('opt') && cl.contains('wrong')) note(false);
  };
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') { const was = (m.oldValue || '').split(' '); const cl = m.target.classList; if ((cl.contains('right') && !was.includes('right')) || (cl.contains('wrong') && !was.includes('wrong')) || (cl.contains('good') && !was.includes('good')) || (cl.contains('bad') && !was.includes('bad'))) check(m.target); }
      else for (const n of m.addedNodes) { check(n); if (n instanceof Element) n.querySelectorAll?.('.msg.good, .msg.bad').forEach(check); }
    }
  });
  for (const r of roots) if (r) mo.observe(r, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
}
