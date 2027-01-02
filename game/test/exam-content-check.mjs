// Worked exam problems and worked sheets (docs/EXAM_FORMAT.md): structure, KaTeX, points, answers, references.
// Usage: node test/exam-content-check.mjs [file ...]   (default: every file in content/qm/exams and content/qm/worked, and recipes.json)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { basename } from 'node:path';
import katex from '../vendor/katex/katex.mjs';
import { evaluate } from '../src/expr.js';
import { TOPIC_ORDER } from '../src/topics.js';
const J = (u) => JSON.parse(readFileSync(u)), files = process.argv.slice(2).filter((a) => !a.startsWith('-'));
let fails = 0, n = 0, maths = 0, nFiles = 0; const ok = (name, c, x = '') => { n++; if (!c) { fails++; console.log(`FAIL ${name} ${String(x).slice(0, 220)}`); } };
const QUERY = (f, u) => u.pathname.endsWith(f.replace(/^.*content\//, '')) || (!f.includes('/') && basename(f) === basename(u.pathname)); // a file name or a path
for (const [course, pre] of [['qm', 'qm'], ['astrophysics', 'astro']]) {
const TOPICS = TOPIC_ORDER[course], ID = new RegExp(`^${pre}-[a-z]+-[A-Za-z0-9]+$`), dir = new URL(`../content/${course}/`, import.meta.url);
const all = ['exams', 'worked'].filter((d) => existsSync(new URL(`${d}/`, dir))).flatMap((d) => readdirSync(new URL(`${d}/`, dir)).filter((f) => f.endsWith('.json')).map((f) => new URL(`${d}/${f}`, dir)));
for (const f of ['recipes.json', 'forecast.json']) if (existsSync(new URL(f, dir))) all.push(new URL(f, dir));
const want = files.length ? all.filter((u) => files.some((f) => QUERY(f, u))) : all;
nFiles += want.length;
// every known card
const idx = J(new URL('index.json', dir)), rooms = Object.fromEntries(idx.rooms.map((r) => [r, J(new URL(`${r}.json`, dir))])), cards = new Map();
for (const r of Object.values(rooms)) for (const e of r.encounters) cards.set(e.id, e);
const sheets = J(new URL('sheets.json', dir)); for (const s of sheets.sheets) for (const q of s.questions) if (q.enc) cards.set(q.enc.id, q.enc);
for (const f of (idx.extras || []).filter((x) => x !== 'sheets.json')) for (const it of J(new URL(f, dir)).items || []) cards.set(it.enc.id, it.enc);
for (const u of all) for (const it of J(u).items || []) { ok(`${it.enc.id}: id is new`, !cards.has(it.enc.id)); cards.set(it.enc.id, it.enc); }
function tex(name, s) {
  if (typeof s !== 'string') return ok(`${name}: is text`, false, typeof s);
  ok(`${name}: $ balanced`, (s.replace(/\\\$/g, '').match(/\$/g) || []).length % 2 === 0, s.slice(0, 120));
  for (const m of s.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) { maths++; const t = m[1] ?? m[2]; ok(`${name}: no < or > inside maths`, !/[<>]/.test(t), t); try { katex.renderToString(t, { throwOnError: true, displayMode: !!m[1], strict: 'ignore' }); } catch (e) { ok(`${name}: KaTeX`, false, `${e.message} :: ${t}`); } }
  const rest = s.replace(/\$\$[\s\S]+?\$\$|\$[^$]+?\$/g, ''); for (const m of rest.matchAll(/<\/?([a-z0-9]+)([^>]*)>/gi)) ok(`${name}: allowed tag`, ['p', 'b', 'i', 'em', 'ul', 'ol', 'li', 'br', 'table', 'tr', 'td', 'th', 'sub', 'sup'].includes(m[1].toLowerCase()) && !m[2].trim(), m[0]);
  const open = (t) => (rest.match(new RegExp(`<${t}>`, 'g')) || []).length, close = (t) => (rest.match(new RegExp(`</${t}>`, 'g')) || []).length; for (const t of ['p', 'b', 'i', 'em', 'ul', 'ol', 'li', 'table', 'tr']) ok(`${name}: <${t}> closed`, open(t) === close(t));
  ok(`${name}: no stray backslash command outside maths`, !/\\[a-zA-Z]{2,}/.test(rest), (rest.match(/.{0,30}\\[a-zA-Z]{2,}.{0,20}/) || [])[0]);
  ok(`${name}: style (no "easy to see", "straightforward", "obviously", em dash)`, !/easy to see|easily seen|straightforward|obviously|trivially|\u2014/i.test(rest), (rest.match(/.{0,30}(easy to see|easily seen|straightforward|obviously|trivially|\u2014).{0,20}/i) || [])[0]);
}
function checkSol(id, s, enc) {
  ok(`${id}: topic`, TOPICS.includes(s.topic), s.topic); tex(`${id}.intro`, s.intro ?? ''); tex(`${id}.idea`, s.idea); ok(`${id}: idea`, s.idea?.length > 40);
  ok(`${id}: parts`, s.parts?.length >= 2); const fa = new Set((enc.finalAnswers || []).map((f) => f.id)), used = new Set();
  for (const p of s.parts || []) { const k = `${id}(${p.id})`;
    for (const f of ['q', 'plan', 'solution', 'why', 'lost', 'check']) { ok(`${k}.${f} present`, typeof p[f] === 'string' && p[f].length > 15); tex(`${k}.${f}`, p[f] || ''); }
    ok(`${k}: 2-3 hints`, p.hints?.length >= 2 && p.hints.length <= 3); (p.hints || []).forEach((h, i) => tex(`${k}.hint${i}`, h));
    ok(`${k}: pts > 0`, p.pts > 0); ok(`${k}: solution is worked out (> 200 characters)`, (p.solution || '').length > 200, (p.solution || '').length); ok(`${k}: fa known`, Array.isArray(p.fa) && p.fa.every((x) => fa.has(x)), p.fa); (p.fa || []).forEach((x) => used.add(x)); }
  ok(`${id}: part ids unique`, new Set((s.parts || []).map((p) => p.id)).size === (s.parts || []).length);
  ok(`${id}: every final answer belongs to a part`, [...fa].every((x) => used.has(x)), [...fa].filter((x) => !used.has(x)));
  const pts = (s.parts || []).reduce((a, p) => a + p.pts, 0), m = JSON.stringify(enc.source).match(/(\d+)\s*(?:pt|points)/), P = enc.points ?? (m ? +m[1] : null); if (P) ok(`${id}: points add up (${pts} / ${P})`, pts === P);
  ok(`${id}: read = lesson ids`, s.read?.length >= 1 && s.read.every((x) => cards.get(x)?.type === 'lesson'), s.read); ok(`${id}: script section`, /\u00a7|p\./.test(s.script || ''), s.script);
  ok(`${id}: twins exist`, Array.isArray(s.twins) && s.twins.every((x) => cards.has(x) && x !== id), (s.twins || []).filter((x) => !cards.has(x)));
}
for (const u of want) { const d = J(u), f = basename(u.pathname);
  for (const p of (d.types ? [] : d.papers || [])) { ok(`${f} ${p.id}: paper`, p.label && p.minutes > 0 && p.points > 0 && ['gaberdiel', 'renner', 'refregier', 'older', 'expected'].includes(p.style)); ok(`${f} ${p.id}: problems exist`, p.problems.length && p.problems.every((x) => cards.has(x)), p.problems.filter((x) => !cards.has(x))); if (p.mc) ok(`${f} ${p.id}: mc set exists`, cards.get(p.mc)?.type === 'quiz', p.mc); }
  for (const it of d.items || []) { const e = it.enc, id = e.id; ok(`${id}: room`, !!rooms[it.room], it.room); ok(`${id}: id`, ID.test(id));
    if (e.type === 'quiz') { // multiple-choice sets (astro papers have 15 questions)
      ok(`${id}: quiz`, e.title && e.source && e.passMark > 0 && e.questions?.length >= 8 && e.xp > 0);
      (e.questions || []).forEach((q, i) => { ok(`${id}#${i}: 4 different options, correct, explain, topic`, q.options?.length === 4 && new Set(q.options).size === 4 && q.correct >= 0 && q.correct < 4 && q.explain?.length > 30 && TOPICS.includes(q.topic), q.topic); [q.q, q.explain, ...(q.options || [])].forEach((t, j) => tex(`${id}#${i}.${j}`, t)); });
      continue; }
    ok(`${id}: boss`, e.type === 'boss' && e.title && e.source?.file && e.source?.where && e.xp > 0 && e.minutes >= 8 && e.points > 0 && e.instructions && e.statement?.length >= 3 && e.keyPoints?.length >= 3 && e.finalAnswers?.length >= 1);
    ok(`${id}: constructed problems say so`, !e.constructed || /constructed/i.test(e.source.where)); if (e.variantOf) ok(`${id}: variantOf exists`, cards.has(e.variantOf) && e.constructed === true);
    (e.statement || []).forEach((t, i) => tex(`${id}.statement${i}`, t)); (e.keyPoints || []).forEach((t, i) => tex(`${id}.key${i}`, t)); tex(`${id}.title`, e.title);
    for (const a of e.finalAnswers || []) { tex(`${id}.${a.id}`, a.prompt); let v = NaN; try { v = evaluate(a.answer, a.vars || {}); } catch { /* NaN */ } ok(`${id}.${a.id}: evaluates, tol`, Number.isFinite(v) && a.tol > 0 && a.tol <= 0.05 && v !== 0, `${a.answer} = ${v}`); }
    ok(`${id}: has sol`, !!e.sol); if (e.sol) checkSol(id, e.sol, e); }
  for (const [id, s] of Object.entries(d.sol || {})) { ok(`${id}: existing boss`, cards.get(id)?.type === 'boss'); if (cards.has(id)) checkSol(id, s, cards.get(id)); }
  for (const [id, w] of Object.entries(d.worked || {})) { const e = cards.get(id); ok(`${id}: existing sheet or book card`, !!(e?.sheet || e?.book)); if (!e) continue; ok(`${id}: ${e.steps.length} steps`, w.steps?.length === e.steps.length, w.steps?.length); tex(`${id}.idea`, w.idea); tex(`${id}.exam`, w.exam);
    (w.steps || []).forEach((p, i) => { for (const f of ['plan', 'worked', 'why', 'lost', 'check']) { ok(`${id}#${i}.${f} present`, typeof p[f] === 'string' && p[f].length > 15); tex(`${id}#${i}.${f}`, p[f] || ''); } ok(`${id}#${i}: worked out (> 200 characters)`, (p.worked || '').length > 200); }); }
  if (d.types) ok(`${f}: method, papers`, d.method?.length > 60 && d.papers?.length >= 4);
  for (const t of d.types || []) { const k = `forecast ${t.id}`; ok(`${k}: topics`, t.topics?.length && t.topics.every((x) => TOPICS.includes(x)), t.topics); ok(`${k}: chance, weight`, ['very likely', 'likely', 'possible', 'unlikely'].includes(t.chance) && t.weight >= 0 && t.weight <= 1);
    ok(`${k}: asked in analysed papers`, t.asked && Object.keys(t.asked).every((x) => d.papers.includes(x)), Object.keys(t.asked || {})); ok(`${k}: pattern, twist`, t.pattern?.length > 40 && t.twist?.length > 40); tex(`${k}.title`, t.title); tex(`${k}.pattern`, t.pattern); tex(`${k}.twist`, t.twist); Object.entries(t.asked || {}).forEach(([x, v]) => tex(`${k}.${x}`, v));
    ok(`${k}: problems exist`, t.problems?.length >= 1 && t.problems.every((x) => cards.has(x)), (t.problems || []).filter((x) => !cards.has(x))); }
  for (const r of d.recipes || []) { const k = `recipe ${r.id}`; ok(`${k}: topics`, r.topics?.length && r.topics.every((t) => TOPICS.includes(t)), r.topics); ok(`${k}: fields`, r.title && r.spot && r.steps?.length >= 3 && r.formulas?.length >= 2 && r.traps?.length >= 2 && r.problems?.length >= 2);
    tex(`${k}.title`, r.title); tex(`${k}.spot`, r.spot); [...(r.steps || []), ...(r.formulas || []), ...(r.traps || [])].forEach((t, i) => tex(`${k}.${i}`, t)); if (r.mini) tex(`${k}.mini`, r.mini); ok(`${k}: problems exist`, (r.problems || []).every((x) => cards.has(x)), (r.problems || []).filter((x) => !cards.has(x))); }
}
}
console.log(`${nFiles} files, ${n} checks, ${maths} formulas`); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
