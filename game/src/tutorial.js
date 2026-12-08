// The playable tutorial (Phase 5). A guided walk through the real game that you actually play: Camp -> a course tower -> a floor,
// a door and E, a card, a wrong answer costing a heart, a signboard lighting a torch (a free hint), the weakness rune, a quest stop,
// a bounty, the boss timer, the Codex and B, the Logbook, the assist levels and the T / J / H keys.
// It runs in a sandbox (store.sandbox): nothing is saved while it runs, and the real progress comes back untouched at the end.
// Each step: a short cream card with big text, a gold frame around the real UI element, "Show me" (does the step for you) and Next.
// Started by the Settings checkbox "Play the tutorial", on the first launch, or ?tour=1. main.js passes the hooks (ctx).
import { ic } from './icons.js';

export function createTutorial(ctx) {
  // ctx: { store, M, openHub(view), hubOpen(), overlay(), openTower(cid), tower (towerui API), inFloor(), enterFloor(key), floorKey(),
  //        openDoor(), panelOpen(), closePanel(), closeAll(), codexOpen(), openCodex(), closeCodex(), onEnd(), refresh() }
  let on = false, i = 0, card = null, hl = null, raf = 0, ok = false, okAt = 0, keysSeen = new Set(), stopSeen = false, mark = {};
  const $ = (sel) => (typeof sel === 'function' ? sel() : sel ? document.querySelector(sel) : null);
  const T = () => ctx.tower;
  const runNow = () => T()?.test?.run?.() || null;
  const STEPS = [
    { id: 'camp', title: 'The Camp', target: '#hub .hb-spread', setup: () => ctx.openHub('spread'),
      html: '<p>This is the <b>Camp</b>, where you come back between tower floors: the three course towers, <b>Today</b>, the <b>Codex</b> and your <b>Logbook</b>.</p><p class="tt-small">The tutorial is a sandbox: you play for real, but nothing is saved. Your progress comes back exactly as it was.</p>' },
    { id: 'tower', title: 'Climb a course tower', target: '#hub [data-hb="tower:qm"]', setup: () => ctx.openHub('spread'),
      html: '<p>Click the <b>Quantum</b> tower card (or press <b>T</b>).</p><p class="tt-small">Every floor is one topic of the course, in script order. A boss guards every third floor; the crown on top is a full old exam.</p>',
      wait: () => ctx.overlay() === 'tower', auto: () => ctx.openTower('qm') },
    { id: 'floor', title: 'Enter a floor', target: () => document.querySelector(`#tower [data-twgo="full"]`), setup: () => { if (ctx.overlay() !== 'tower') ctx.openTower('qm'); T()?.select?.(ctx.floorKey()); },
      html: '<p>This card is the floor: its doors, its quest stops, how often old exams asked it. Press <b>Full floor</b> to walk in.</p>',
      wait: () => ctx.inFloor(), auto: () => ctx.enterFloor(ctx.floorKey()) },
    { id: 'door', title: 'Walk to a door, press E', target: '#tw-hud .tw-htl',
      html: '<p>Walk with <b>W A S D</b> (the stick on a phone) up to a sealed door and press <b>E</b>, or click the door.</p><p class="tt-small">The scroll at the bottom says what the door in front of you is.</p>',
      wait: () => ctx.panelOpen(), auto: () => ctx.openDoor() },
    { id: 'card', title: 'A card', target: '#panel',
      html: '<p>Behind every door is a <b>card</b>: a lesson, a quiz, a calculation, a sheet question. Answer it; a right answer opens the door for good and pays XP.</p>',
      leave: () => ctx.closePanel() },
    { id: 'heart', title: 'A wrong answer costs a heart', target: '#tw-hud .tw-hearts', setup: () => { ctx.closePanel(); mark.h0 = runNow()?.hearts ?? 3; mark.answered = false; const q = T()?.sampleQuiz?.(); mark.q = q; if (q) T().quickFight(q, { costly: true, head: '<div class="tw-mhead tw-stophead tt-head" style="--sc:#9b2335"><span class="tw-stopic">' + ic('heart') + '</span><div><small>Tutorial · a swarm</small><b>Answer it. Try a wrong one!</b><span>In a floor run each wrong answer costs a heart.</span></div></div>', onEnd: () => { mark.answered = true; T().closeModal(); } }); else mark.answered = true; },
      html: '<p>You have <b>3 hearts</b> per floor. A wrong final answer costs one; at 0 you retreat to the tower, and the doors you opened stay open.</p><p class="tt-small">Answer the swarm: pick a wrong option on purpose and watch a heart go.</p>',
      wait: () => mark.answered || (runNow()?.hearts ?? 3) < mark.h0,
      auto: () => { const w = mark.q ? (mark.q.correct + 1) % mark.q.options.length : 1; document.querySelector(`.tw-modal [data-o="${w}"]`)?.click(); setTimeout(() => document.querySelector('.tw-modal [data-close]')?.click(), 900); }, leave: () => T()?.closeModal?.() },
    { id: 'sign', title: 'Signboards light torches', target: '#tw-hud .tw-hassist',
      html: '<p><b>Signboards</b> on the walls hold the theory. Reading one lights the torch beside it, and every lit torch is <b>one free hint</b> on this floor.</p>',
      setup: () => { mark.free0 = runNow()?.free || 0; }, wait: () => (runNow()?.free || 0) > mark.free0, auto: () => T()?.lightSign?.() },
    { id: 'rune', title: 'The weakness rune', target: '.tw-weak .tw-runes',
      html: '<p>Duels and bosses start with a <b>weakness pick</b>: which part of the script breaks this problem? The right rune is a <b>weakness hit</b> (+10 XP). It trains choosing the approach, the first step of every exam problem.</p><p class="tt-small">Pick the rune you think breaks this duel.</p>',
      setup: () => { ctx.closePanel(); T()?.closeModal?.(); if (!T()?.runePick?.()) mark.none = true; }, wait: () => mark.none || Object.keys(runNow()?.weak || {}).length > 0,
      auto: () => { const b = document.querySelector('.tw-modal [data-rune="0"]'); if (b) b.click(); else if (!T()?.runePick?.()) mark.none = true; }, leave: () => { T()?.closeModal?.(); ctx.closePanel(); } },
    { id: 'stop', title: 'Quest stops', target: () => document.querySelector('.tw-modal .tw-mcard'),
      html: '<p>Between the doors stand <b>quest stops</b>: the drill dummy, the units trap, the shrine, the rune stones, the oracle... each on <b>this floor\'s topic</b>. They count toward the floor like doors.</p><p class="tt-small">Play this units trap.</p>',
      setup: () => { stopSeen = false; T()?.closeModal?.(); ctx.closePanel(); T()?.runStop?.({ mode: 'units', n: 1, floor: ctx.floorKey(), label: 'Tutorial' }, () => { stopSeen = true; }); }, wait: () => stopSeen, auto: () => { const b = document.querySelector('.tw-modal [data-o="0"]'); b?.click(); setTimeout(() => document.querySelector('.tw-modal [data-close]')?.click(), 300); } },
    { id: 'bounty', title: 'Bounties', target: '#hub .hb-board', setup: () => { T()?.closeModal?.(); ctx.closePanel(); T()?.endRun?.('left', true); T()?.leaveFloor?.(); ctx.openHub('spread'); },
      html: '<p>Back at the Camp: the <b>bounty board</b>. Each bounty chains 2 or 3 practice modes across topics, like <i>Graveyard + Anvil</i> or <i>Oracle + Shrine</i>, for a big reward.</p><p class="tt-small">Below it, the free-practice places say which quest or bounty uses them.</p>' },
    { id: 'boss', title: 'The boss timer', target: '#tower .tw-card', setup: () => { ctx.openTower('qm'); const b = T()?.test?.towers?.().qm.find((f) => f.kind === 'boss'); if (b) T().select(b.key); },
      html: `<p>Every three floors: a <b>boss</b>. Real old-exam problems, on paper, final answers only. The clock gives <b>2 minutes per exam point</b>, like the real exam. Beat it for a <b>relic</b> (an extra heart, a free hint...).</p>` },
    { id: 'assist', title: 'Assist levels', target: '#tower .tw-assist',
      html: '<p><b>Training</b>: formula sheet open, hints cheap. <b>Standard</b>: the normal game. <b>Exam</b>: no formula sheet, a hint costs a heart, double XP.</p>' },
    { id: 'codex', title: 'The Codex and B', target: '#hub [data-hb="codex-spread"]', setup: () => ctx.openHub('spread'),
      html: '<p>The <b>Codex</b> holds the formulas, the glossary, your notes and the map. Anywhere in the game, <b>B</b> opens the formula drawer. Press <b>B</b> now.</p>',
      wait: () => ctx.codexOpen(), auto: () => ctx.openCodex(), leave: () => ctx.closeCodex() },
    { id: 'log', title: 'The Logbook', target: '#hub [data-hb="stats"]', setup: () => { ctx.closeCodex(); ctx.openHub('spread'); },
      html: '<p>The <b>Logbook</b>: your level, the streak, today\'s study time, hearts and relics. Click it for progress by topic, trophies and stats.</p>' },
    { id: 'keys', title: 'Three keys', target: '#btn-hub', setup: () => { keysSeen = new Set(); ctx.openHub('spread'); },
      html: '<p><b>T</b> the tower · <b>J</b> the daily missions (journal) · <b>H</b> back to the Camp. Press one of them now.</p>',
      wait: () => keysSeen.size > 0 },
    { id: 'end', title: 'Ready', target: null, setup: () => ctx.openHub('spread'),
      html: '<p>That is the game: climb the towers, clear the stops, take the bounties, come back to the Camp. Your real progress is back as it was.</p><p class="tt-small">Replay this any time: gear, <i>Play the tutorial</i>.</p>' },
  ];
  function onKey(e) { if (!on) return;
    // Esc closes what is open on top first (a popup, the card panel, an overlay); with nothing else open it ends the tutorial
    if (e.code === 'Escape' && !document.querySelector('.tw-modal') && document.getElementById('side')?.classList.contains('hidden') !== false && document.getElementById('overlay')?.style.display === 'none' && document.getElementById('cx')?.classList.contains('hidden') !== false) { e.preventDefault(); e.stopPropagation(); end(true); return; }
    if (['KeyT', 'KeyJ', 'KeyH'].includes(e.code) && !/INPUT|TEXTAREA/.test(e.target?.tagName || '')) keysSeen.add(e.code); }
  function build() {
    card = document.createElement('div'); card.id = 'tt'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
    hl = document.createElement('div'); hl.id = 'tt-hl'; document.body.append(hl, card);
    card.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tt === 'next') next(); else if (b.dataset.tt === 'show') STEPS[i].auto?.(); else if (b.dataset.tt === 'skip') end(true); else if (b.dataset.tt === 'back') go(i - 1); });
  }
  function render() {
    const s = STEPS[i], last = i === STEPS.length - 1, waiting = s.wait && !ok;
    card.innerHTML = ctx.M(`<div class="tt-top"><span class="tt-n">${i + 1} / ${STEPS.length}</span><span class="tt-tr"><button class="tt-skip" data-tt="skip">skip the tutorial</button><button class="tt-x" data-tt="skip" title="Close the tutorial (Esc)" aria-label="Close the tutorial">×</button></span></div>
      <h3>${s.title}</h3>${s.html}${ok && s.wait ? `<p class="tt-ok">${ic('check')} Done!</p>` : ''}
      <div class="tt-nav">${i > 0 && !last ? `<button class="tt-btn" data-tt="back">${ic('again')} Back</button>` : '<span></span>'}${s.auto && waiting ? `<button class="tt-btn" data-tt="show">${ic('play')} Show me</button>` : ''}<button class="tt-btn gold" data-tt="next" ${waiting ? 'disabled title="Do it first, or press Show me"' : ''}>${last ? 'Finish' : 'Next'} ${ic('play')}</button></div>`);
  }
  function go(k) {
    if (k < 0 || k >= STEPS.length) return; try { STEPS[i]?.leave?.(); } catch (e) { console.warn(e); }
    i = k; ok = false; okAt = 0; mark = {}; try { STEPS[i].setup?.(); } catch (e) { console.warn('tutorial step', e); }
    render();
  }
  function next() { if (STEPS[i].wait && !ok) return; if (i === STEPS.length - 1) { end(false); return; } go(i + 1); }
  function frame() {
    if (!on) return; raf = requestAnimationFrame(frame);
    const s = STEPS[i];
    if (s.wait && !ok) { let w = false; try { w = s.wait(); } catch { /* not yet */ } if (w) { ok = true; okAt = performance.now(); render(); } }
    else if (s.wait && ok && okAt && performance.now() - okAt > 1100) { okAt = 0; next(); return; }
    const el = $(s.target), r = el && el.getBoundingClientRect();
    if (r && r.width > 0 && getComputedStyle(el).visibility !== 'hidden') { hl.style.display = ''; Object.assign(hl.style, { left: `${r.left - 8}px`, top: `${r.top - 8}px`, width: `${r.width + 16}px`, height: `${r.height + 16}px` });
      // the card goes where it does not cover the highlighted element
      const below = r.top + r.height / 2 < innerHeight / 2, right = r.left + r.width / 2 < innerWidth / 2;
      card.classList.toggle('at-bottom', below); card.classList.toggle('at-right', right && r.width < innerWidth * 0.6); card.classList.toggle('at-left', !right && r.width < innerWidth * 0.6); }
    else { hl.style.display = 'none'; card.classList.remove('at-left', 'at-right'); card.classList.add('at-bottom'); }
    const md = !!document.querySelector('.tw-modal'); hl.classList.toggle('nodim', md); // a fight is open: no dimming over it
    if (document.querySelector('.tw-modal')) { card.classList.remove('at-left', 'at-right'); card.classList.add('at-bottom'); } // a fight or a stop is open: the card waits below it
  }
  function start() {
    if (on) return; on = true; ctx.store.sandbox(true); ctx.closeAll(); if (!card) build();
    card.style.display = ''; hl.style.display = ''; document.body.classList.add('tt-on'); addEventListener('keydown', onKey, true);
    i = 0; go(0); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function end(skipped) {
    if (!on) return; try { STEPS[i]?.leave?.(); } catch { /* ignore */ }
    on = false; cancelAnimationFrame(raf); removeEventListener('keydown', onKey, true);
    card.style.display = 'none'; hl.style.display = 'none'; document.body.classList.remove('tt-on');
    try { T()?.closeModal?.(); ctx.closePanel(); ctx.closeCodex(); if (ctx.inFloor()) { T()?.endRun?.('left', true); T()?.leaveFloor?.(); } } catch (e) { console.warn(e); }
    ctx.store.sandbox(false); ctx.store.setFlag('tutorial-done', Date.now()); const st = ctx.store.val('settings', {}) || {}; if (st.tutorial) ctx.store.setVal('settings', { ...st, tutorial: false });
    ctx.onEnd?.(skipped);
  }
  return { start, end, isOn: () => on, step: () => (on ? STEPS[i].id : null), index: () => i, steps: STEPS.map((s) => s.id), next, show: () => STEPS[i].auto?.(), ready: () => !STEPS[i].wait || ok };
}
