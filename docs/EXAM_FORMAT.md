# Worked exam problems and worked sheet questions (the exam sprint, January 2027)

**Why:** the QM exam is at the end of January 2027. The user wants to do as many exam problems as possible, timed, and understand
them so well that they could do them "in their sleep". Lecturer's statement (16 Dec 2026): the exam orients itself on Gaberdiel's old
exams and the exercise sheets; the focus is on **application and computation**, with small derivations only. In scope and confirmed:
all of perturbation theory (non-degenerate, degenerate, time-dependent up to Fermi's golden rule), EPR and Bell's inequality.
**Out:** quantum teleportation. Exam conditions in the old papers: 180 minutes, 4 problems, about 80 points, one double-sided
handwritten A4 page, **no calculator** (so results should come out as closed forms like `1/2`, `sqrt(2/3)`, `960/pi^6`).

**Astrophysics** (written exam about 10 February 2027) uses the same format in `game/content/astrophysics/exams/`, `.../recipes.json`. The lecturer is Prof. Refregier
again, and his four papers (HS24 summer, HS24 winter, HS25 practice, HS25 winter) exist with official solutions. They repeat the same few problem types, which is why type drills pay off.
See "Astrophysics: what is different" at the end.

## Who reads this
A third-year physics student who is under time pressure, who follows the lecture but gets lost when a solution skips steps or uses
notation without saying what it means. Real example: the old card for $\sigma_j\sigma_k=\delta_{jk}I+i\varepsilon_{jkl}\sigma_l$ only said
"check $\sigma_j^2=I$, $\sigma_1\sigma_2=i\sigma_3$ (cyclic)", and the student did not know that $j,k$ are free indices, and summed over them.
So write solutions in which **every line follows from the one before it for somebody who is not fluent yet**:
- Say what each step does and why it is the natural thing to try, then do the algebra without gaps. Never "it is easy to see", "one finds", "straightforward".
- Say which quantities are fixed, which are summed or integrated, and what a new symbol means when it first appears.
- Show intermediate results of integrals and matrix products. Name the identity you use (completeness, product rule, Gaussian integral).
- Plain, short English sentences. No filler, no praise, no em dashes, no "Note that". Do not promise minutes.

## Notation: the lecturer's
Script: `notes/extracted/quantum-mechanics_scripts_QM25*.txt` (German, garbled maths, use for section/page/equation numbers), transcribed in
`notes/quantum-mechanics/ch*.md`. Keep $\hbar$, $\vec x$, $a^\dagger$, $|n\rangle$, $|j,m\rangle$ as in the exams. Exam texts and the official solutions
are in `notes/extracted/quantum-mechanics_old-exams_*.txt` and `..._solutions_*.txt` (pdftotext: maths is garbled, so reconstruct it
carefully and check that the reconstructed statement is consistent with the points, the hints and the official solution). The PDFs
themselves are not available. If a formula in a statement cannot be recovered with certainty, say so in `note` and use the version that is physically consistent.

## File format: `game/content/qm/exams/<file>.json`
```jsonc
{
 "about": "one line",
 "papers": [ { "id": "FS26", "label": "FS26 (25 August 2026)", "minutes": 180, "points": 80, "style": "gaberdiel" /* or "older" */, "problems": ["qm-am-b1", "..."] } ], // in the order of the paper
 "items": [ { "room": "perturbation-forge", "enc": { /* a NEW problem, see below */ } } ],
 "sol":   { "qm-am-b1": { /* the worked solution of a boss that already exists in a room file */ } }
}
```
A **new problem** (`enc`) is a normal boss plus `points`, `paper`, `q` and `sol`:
```jsonc
{ "type": "boss", "xp": 120, "id": "qm-ex-hs25q1", "title": "Circular well (HS25 Q1)",
  "source": { "file": "materials/quantum-mechanics/old-exams/HS25.pdf", "where": "Question 1 [Circular well, 18 points]" },
  "paper": "HS25", "q": 1, "points": 18, "minutes": 41,           // minutes = round(paper minutes * points / paper points)
  "instructions": "Solve on paper under the timer, then hand in.",
  "statement": ["paragraphs of the exam text in English; part labels (i), (ii) and [n points] as in the exam"],   // at least 4 entries
  "finalAnswers": [ { "id": "e1", "prompt": "(iv) ...", "answer": "sqrt(2/3)", "vars": {}, "tol": 0.01 } ],        // at least 2; JS expression, constants pi, no physics constants; the student types a number or an expression
  "keyPoints": ["(i) ..."],                                        // at least 4, one per part or more
  "sol": { ... } }
```
Ids match `^qm-[a-z]+-[A-Za-z0-9]+$`: real problems `qm-ex-fs24q1`, **variants** `qm-va-fs24q1` (a = first variant; a second one `qm-va-fs24q1b`), constructed
"expected" problems `qm-np-<short>`. A variant has `"variantOf": "<id of the original>"`, `"constructed": true`, no `paper`/`q`, and a source whose `where` says
`"Constructed variant of FS24 Question 1 (not an original exam problem)"`. Rooms: tunneling-bridge, harmonic-oscillator-elevator, angular-momentum-spin,
perturbation-forge, hydrogen-lamp, spin-addition-stern-gerlach, formalism-and-uncertainty, entanglement-lab, wave-mechanics-basics.

**`sol`** (both for new and for existing problems):
```jsonc
{ "topic": "ho-ladder",                     // one of TOPIC_ORDER.qm in game/src/topics.js: the main technique
  "intro": "<p>Text before the parts.</p>", // may be ""
  "idea": "The whole problem in two or three sentences: what it is really about and the one trick that carries it.",
  "parts": [ {
     "id": "i", "pts": 5,
     "q": "The statement of this part (complete and self-contained together with intro).",
     "plan": "The route in one or two sentences, the way you would say it from memory before writing anything.",
     "hints": ["nudge: a question that points to the right idea", "method: name the tool", "key step: the decisive line, not the final result"],   // 2 or 3
     "solution": "<p>...</p> the full worked solution, no gaps",
     "why": "<p>...</p> the concept behind it: why this tool, what it means physically, where else the same move appears",
     "lost": "Where points are usually lost here (one or two concrete slips).",
     "check": "A quick check you can do in the exam: units, limit, symmetry, normalisation.",
     "fa": ["p1"]                            // ids of finalAnswers that belong to this part, [] if none
  } ],
  "read": ["qm-wm-L2"],                     // 1 to 3 ids of existing lesson cards (type "lesson") that teach what is needed
  "script": "§3.1, pp. 26-28",              // real section and pages of the QM25 script
  "twins": ["qm-va-fs26q2", "qm-sheet-s3q2"] // problems that train the same technique (other exams, sheets, variants)
}
```
The `pts` of the parts must add up to the points of the problem. If the paper gives no points per part, split them sensibly and set `"ptsEstimated": true` in `sol`.

**What makes a good variant:** the same technique, a genuinely different calculation (other state, other perturbation, other spin, other observable, other
geometry), same length and level, solvable without a calculator, results in closed form. Not just new numbers. It must need the student to
recognise the method again, because recognising it is what the exam tests.

## Worked sheets: `game/content/qm/worked/<file>.json`
```jsonc
{ "about": "...",
  "worked": { "qm-sheet-s3q2": {
     "idea": "...", "exam": "Which old-exam problems use the same technique, e.g. FS26 Q2, HS23 Q2 (or why it is unlikely in the exam)",
     "steps": [ { "plan": "...", "worked": "<p>full worked solution of this step</p>", "why": "<p>...</p>", "lost": "...", "check": "..." } ]   // same number and order as enc.steps in sheets.json
  } } }
```

## Recipes: `game/content/<course>/recipes.json`
One recipe per exam problem type, the thing the student should be able to recite before opening a problem.
```jsonc
{ "about": "...", "recipes": [ { "id": "pt-degenerate", "title": "...", "topics": ["pt-degenerate"],
  "spot": "How you recognise this type from the wording of the question.",
  "steps": ["what you do first, second, ... (3 to 7 steps, as actions)"],
  "formulas": ["$...$ with every symbol named (2 to 6): what belongs on the handwritten A4 sheet"],
  "traps": ["the concrete slips that cost points (2 to 5)"],
  "mini": "<p>A very short worked example that runs through the steps once.</p>",
  "problems": ["ids of problems and sheet questions that are this type, best first (2 to 8)"] } ] }
```

(Paper `style`: `gaberdiel`, `renner` (HS23, FS24), `refregier`, `older`, `expected`.)

## Forecast: `game/content/<course>/forecast.json` and the expected papers
The student's own experience: the exams that went really well were prepared by drilling **what comes most often** until it was automatic. That left time in the exam for the unusual parts.
Lecturers rarely repeat last year's problem word for word; they ask the same type with a twist. The forecast turns the old papers into that plan.
```jsonc
{ "about": "...", "method": "How the ranking was made and what it cannot know (honest, two or three sentences).",
  "papers": ["HS18", "FS19", "..."],                       // the papers that were analysed, oldest first
  "types": [ { "id": "ho-ladder-pt", "title": "Oscillator with ladder operators, then a perturbation", "topics": ["ho-ladder", "pt-nondegenerate"],
     "asked": { "HS25": "Q3, 19 pt: linear and quadratic perturbation, first and second order", "FS24": "Q4, 30 pt: ..." },   // every appearance, real ones only
     "chance": "very likely",                               // "very likely" | "likely" | "possible" | "unlikely"
     "weight": 0.95,                                        // 0 to 1, used by the daily plan: how much practice this type deserves
     "pattern": "What stays the same every time: the parts you can have ready before the exam.",
     "twist": "What changed from paper to paper, what was asked in the last two papers (so probably not again like that), and which variation is the natural next one.",
     "problems": ["ids, best first"] } ] }
```
Expected papers live in `exams/forecast.json`: `papers` with `"style": "expected"`, ids `"E1"`, `"E2"`, label `"Expected paper 1 (our forecast, not a real exam)"`, and new problems `qm-fc-a1` ... `qm-fc-b4`, `astro-fc-a1` ...,
each a normal new problem with `"constructed": true`, `sol`, and `source.where` = `"Expected paper 1, Question 2 (our forecast, not an original exam problem)"`.

## LaTeX and HTML
`$...$` and `$$...$$`, KaTeX only. The panel on a phone is about 340 px wide: break long display equations with `\begin{aligned}...\end{aligned}`, at most about 45 rendered characters
per line. Allowed tags: p, b, i, em, ul, ol, li, br, table/tr/td/th. No inline styles, no colours, no headings. Inside `$...$` write `\lt` and `\gt` instead of `<` and `>`.

## Correctness
Every final answer and every formula that can be checked must be checked independently: matrices numerically with numpy, integrals and series with sympy or a numerical quadrature,
time evolution by matrix exponentials, perturbation theory against exact diagonalisation in a truncated basis. Use small Python scripts in your scratch directory (not in the repo).
If an official solution exists, compare; if it is wrong, say so in `note`. Report what you verified and what you only derived by hand.

Check a file with `node game/test/exam-content-check.mjs [file ...]` (run it from the repo root or from game/).

## Astrophysics: what is different
- Paper: 15 multiple-choice questions (3 points each, one correct answer out of four) and 6 or 7 open questions (64 to 68 points). Allowed: 4 A4 pages of notes and a **non-programmable calculator**;
  a table of constants is printed on the exam. So numerical results with units are normal. Put the unit into the prompt ("in $10^7$ yr") and the numbers into `vars`, e.g.
  `"answer": "eta/(1-eta)*c*sigT/(4*pi*G*mp)/yr/1e7"`. Constants known to the evaluator without `vars`: see `CONSTANTS` in `game/src/expr.js` (`kB, h, c, mp, G, Msun, Rsun, pc, AU, pi, hbar, e`).
- Ids: `astro-ex-hs25q1` (winter HS25), `astro-ex-pr25q1` (practice HS25), `astro-ex-ws24q5` (winter HS24), `astro-ex-ss24q1` (summer HS24); variants `astro-va-<same>`; expected problems `astro-np-<short>`;
  multiple-choice sets `astro-mc-<short>` (`"type": "quiz"`, `"room": "exam-hall"`, `"passMark": 0.7`, `questions: [{q, options (4), correct, explain, topic}]`).
- `minutes`: 2 per point (the pace the game already uses for astro). `topic`: one of `TOPIC_ORDER.astrophysics`. `script`: the section and pages in Choudhuri, e.g. `"Choudhuri §3.2.2, pp. 64-66"`.
- Papers: `"style": "refregier"`, `"mc": "astro-exam-MC-W25"` (existing sets: `astro-exam-MC-W25`, `-S24`, `-W24`, `-P25`), `problems` in order, `points` = the whole paper including the multiple choice.
- Notation: the exam papers and Choudhuri. Two official keys contain arithmetic errors (HS24 summer Q2b: 1.77 pW; HS25 practice Q6c: 2.2e11 solar masses). Trust a checked calculation.
- Rooms: photometry-radiation, radiative-transfer, stellar-forge, nuclear-furnace, degenerate-matter, interstellar-medium, galactic-dynamics, active-galaxies, expanding-universe, early-universe, exam-hall.
