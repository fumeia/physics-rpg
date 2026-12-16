// Side quests and bounties around the hard exercises (sheet and textbook questions).
// Side quest: stuck on a sheet question, concentration gone? One click offers a few smaller related cards from the same course (same
// room first, then rooms a connection links, then the rooms of the same topic), says honestly how much the topic counts in old
// exams, and pays a reward: XP, plus a free hint waiting back on the sheet question. Flags: sideQuest {from, to, at}, freeHints {id: n}.
// Bounty: every sheet / book question carries a bounty paid once on its first pass, more for a clean kill (no hints, no guide).
// Flags: bounties {id: xp}. Stats: stats.sidequests, stats.bounties, stats.clean.
import { ic } from './icons.js';
import { isLowRelevance, isOutOfScope } from './topics.js';

const SIDE_TYPES = ['quiz', 'calc', 'lesson'];
const KIND = { quiz: 'Quick quiz', calc: 'Short calculation', lesson: 'Lesson' };
const SIDE_XP = 15, SIDE_XP_TRY = 8;
const esc = (s) => String(s).replace(/</g, '&lt;');
const plain = (s) => String(s || '').replace(/<[^>]+>/g, '');

export function createSideQuests(ctx) {
  // ctx: { store, encIndex, catalog, radar(), links(), topicRoomsOf(enc) -> [slug], isLocked(enc), isPassed(id), openQueue(ids, label, startId),
  //        toast(html, ms), M(html), courseName(id), offerBreak(), onChange() }
  const { store } = ctx;
  const ref = (enc) => ctx.encIndex.get(enc.id) || {};
  // how much the topic of this question counts in old exams (content/radar.json)
  function importance(enc) {
    const { course, roomId } = ref(enc); let best = null;
    // a card marked low (topics.js RELEVANCE: mostly maths) is never "core", whatever its topic's exam count
    if (isOutOfScope(enc.id)) return { level: 'rare', f: 0, text: '<b>Not in this year\u2019s exam</b>: the lecturer said so in the last lecture (16 Dec 2026). Only for interest.' };
    if (isLowRelevance(enc.id)) return { level: 'rare', f: 0.1, text: 'The topic is exam material, but <b>this question is mostly maths</b> (counting, algebra): the old exams rarely ask it like this. Worth doing once for the method; if it blocks you, park it and spend the energy on a core question instead.' };
    for (const t of ctx.radar()) if (t.course === course && (t.rooms || []).includes(roomId)) { const f = t.of ? t.count / t.of : 0; if (!best || f > best.f) best = { ...t, f }; }
    if (!best) return { level: 'unknown', f: 0.4, text: 'No old-exam data for this topic. It is on the sheet, so the lecturer thinks it is worth practising; but if it blocks you for long, it is fine to park it.' };
    const where = `<b>${esc(best.label)}</b> came up in <b>${best.count} of ${best.of}</b> old exams`;
    if (best.f >= 0.5) return { level: 'core', f: best.f, label: best.label, text: `${where}. This is core exam material: the method behind this question will be asked again. Worth coming back to after a breather.` };
    if (best.f >= 0.25) return { level: 'some', f: best.f, label: best.label, text: `${where}. It comes up now and then: good to understand, but not the topic to burn an evening on.` };
    return { level: 'rare', f: best.f, label: best.label, text: `${where}. Honestly: this is rare in exams. If it keeps blocking you, park it and spend the energy on a core topic instead.` };
  }
  function bounty(enc) {
    const n = Math.max(2, enc.steps?.length || 3), imp = importance(enc), xp = Math.round((20 + 10 * n) * (imp.level === 'core' ? 1.5 : 1));
    return { xp, clean: Math.round(xp / 2), level: imp.level };
  }
  function candidates(enc, k = 3) {
    const { course, roomId } = ref(enc), cat = ctx.catalog.find((c) => c.id === course); if (!cat) return [];
    const linked = ctx.links().flatMap((l) => [l.a, l.b].includes(`${course}/${roomId}`) ? [l.a, l.b] : []).filter((x) => x.startsWith(course + '/')).map((x) => x.split('/')[1]);
    const order = [...new Set([roomId, ...linked, ...(ctx.topicRoomsOf(enc) || [])])];
    const pool = [];
    order.forEach((slug, ri) => { const room = cat.rooms.find((r) => r.slug === slug); if (!room) return;
      for (const e of room.encounters) if (SIDE_TYPES.includes(e.type) && !e.sheet && !e.book && !e.synthetic && !e.sim && e.id !== enc.id && !ctx.isLocked(e)) {
        const done = ctx.isPassed(e.id);
        pool.push({ e, room, ri, done, score: ri * 10 + (done ? 5 : 0) + ({ quiz: 0, calc: 1, lesson: 2 })[e.type] }); } });
    pool.sort((a, b) => a.score - b.score);
    // variety: one of each kind first, then whatever is next
    const out = [], kinds = new Set();
    for (const x of pool) if (out.length < k && !kinds.has(x.e.type)) { out.push(x); kinds.add(x.e.type); }
    for (const x of pool) if (out.length < k && !out.includes(x)) out.push(x);
    return out;
  }
  function render(host, enc) {
    if (!host) return; const imp = importance(enc), cs = candidates(enc);
    const card = (x) => `<button class="sq-card" data-sq="${x.e.id}"><span class="sq-k">${KIND[x.e.type]}${x.done ? ' · review' : ' · new'}${x.ri ? '' : ' · same topic'}</span><b>${esc(plain(x.e.title || x.e.id))}</b><span class="src">${esc(x.room.title)}</span></button>`;
    host.innerHTML = ctx.M(`<div class="sidequest ${imp.level}"><div class="sq-head">${ic('compass')} <b>Side quest</b> <span class="src">a smaller step, then back with fresh eyes</span><button class="link sq-x" data-sqx>close</button></div>
      <p class="sq-why">${imp.level === 'core' ? ic('swords') : imp.level === 'rare' ? ic('coffee') : ic('target')} ${imp.text}</p>
      ${cs.length ? `<p class="src">Pick one (each pays <b>+${SIDE_XP} XP</b> and leaves you <b>a free hint</b> on this sheet question):</p><div class="sq-cards">${cs.map(card).join('')}</div>` : '<p class="src">No smaller card in this topic yet.</p>'}
      <div class="row"><button class="chip btn" data-sqbreak>${ic('timer')} Or take a real 5-minute break</button></div></div>`);
    host.querySelector('[data-sqx]').onclick = () => { host.innerHTML = ''; };
    host.querySelector('[data-sqbreak]').onclick = () => ctx.offerBreak();
    host.querySelectorAll('[data-sq]').forEach((b) => (b.onclick = () => start(enc, b.dataset.sq)));
    host.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }
  function start(enc, sideId) {
    store.setVal('sideQuest', { from: enc.id, to: sideId, at: Date.now() });
    ctx.openQueue([sideId, enc.id], 'Side quest', sideId);
    ctx.toast(`Side quest: one smaller step. <b>Next →</b> brings you back to the sheet question.`, 5000);
  }
  const freeMap = () => ({ ...(store.val('freeHints', {}) || {}) });
  const freeHints = (id) => freeMap()[id] || 0;
  function useFreeHint(id) { const m = freeMap(); if (!m[id]) return false; m[id]--; if (!m[id]) delete m[id]; store.setVal('freeHints', m); return true; }
  const bumpStat = (k, by = 1) => { const st = store.val('stats', {}) || {}; store.setVal('stats', { ...st, [k]: (st[k] || 0) + by }); };
  // per opened exercise: did the player use help (a hint or the guide)? Then no clean-kill bonus.
  const helped = new Set();
  const noteHint = (id) => helped.add(id);
  // after every finished card (main.js 'encounter-done'): pay side quests and bounties
  function onDone(id, ok) {
    const sq = store.val('sideQuest', null), enc = ctx.encIndex.get(id)?.enc; let msg = '';
    if (sq && sq.to === id && Date.now() - sq.at < 6 * 3600000) {
      const xp = ok ? SIDE_XP : SIDE_XP_TRY; store.addXp(xp); const m = freeMap(); m[sq.from] = (m[sq.from] || 0) + 1; store.setVal('freeHints', m);
      store.setVal('sideQuest', null); bumpStat('sidequests');
      msg = `${ic('compass')} <b>Side quest ${ok ? 'done' : 'tried'}: +${xp} XP</b> and a free hint waits on the sheet question. Press <b>Next →</b> to go back.`;
    }
    if (ok && enc && (enc.sheet || enc.book)) {
      const paid = { ...(store.val('bounties', {}) || {}) };
      if (!paid[id]) { const b = bounty(enc), clean = !helped.has(id), xp = b.xp + (clean ? b.clean : 0); paid[id] = xp; store.setVal('bounties', paid); store.addXp(xp); bumpStat('bounties'); if (clean) bumpStat('clean');
        msg = `${ic('swords')} <b>Bounty claimed: +${xp} XP</b>${clean ? ' (clean kill bonus included)' : ''}. ${b.level === 'core' ? 'Core exam topic: that one counts.' : ''}`; }
    }
    if (msg) { ctx.toast(msg, 7000); ctx.onChange(); }
    helped.delete(id);
  }
  // the open sheet / book questions as bounties, soonest due first (for the board on the campaign's Today tab)
  function board(sheetsByCourse, sheetDue, k = 6) {
    const out = [], now = Date.now();
    for (const [cid, s] of Object.entries(sheetsByCourse)) for (const sh of s.sheets) { const d = sheetDue(sh);
      for (const q of sh.questions) { const e = q.enc; if (!e || ctx.isPassed(e.id) || ctx.isLocked(e)) continue; out.push({ cid, sh: sh.n, q: q.q, enc: e, due: d ? +d : Infinity, b: bounty(e) }); } }
    // overdue and due soon first, then the core topics, then by sheet order
    out.sort((a, b) => ((a.due < now + 4 * 86400000 ? 0 : 1) - (b.due < now + 4 * 86400000 ? 0 : 1)) || (b.b.xp - a.b.xp) || (a.due - b.due) || (a.sh - b.sh));
    return out.slice(0, k);
  }
  return { importance, bounty, candidates, render, freeHints, useFreeHint, noteHint, onDone, board };
}
