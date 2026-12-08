# Exam dungeon concepts 1-4 (5 is a Three.js scene in d5.html). Real QM exam questions from content/qm.
import math, random
from data import *
from gen1 import page

EXAMS = [  # floor: exam, questions (title, points)
    ('FS16', [('Pair states and density matrices', 18)]),
    ('HS18', [('Heisenberg uncertainty relation', 18), ('Heisenberg picture, conservation laws', 22), ('Time-independent perturbation theory', 21)]),
    ('FS19', [('Particle in a 2d box', 21), ('Ehrenfest and the harmonic oscillator', 24), ('Spin-1 EPR pair', 18), ('Relativistic corrections', 21)]),
    ('HS21', [('EPR pair', 12)]),
    ('FS22', [('Wave mechanics at a step', 17), ('Angular momentum', 15), ('Degenerate perturbation theory', 15)]),
    ('HS22', [('QM in finite dimensions', 20)]),
    ('HS23', [('Harmonic oscillator, Heisenberg picture, 2D perturbation', 34)]),
    ('FS24', [('Spin systems', 25)]),
    ('HS25', [('Ground state of a hydrogenic atom', 20), ('Perturbation of the harmonic oscillator', 19), ('Spin-1 addition', 21)]),
    ('FS26', [('Angular momentum, measurements, uncertainty', 20), ('Particle in the box with reflection P', 20), ('Rotational symmetry', 19), ('Fine structure corrections', 21)]),
]
CLEARED = 4  # floors below this are cleared

# ---------------------------------------------------------------- D1. The Exam Tower (pixel art, side view)
def d1():
    W, FH, X0 = 380, 58, 120
    floors = ''; wins_all = []
    for i, (ex, qs) in enumerate(EXAMS):
        y = 720 - (i + 1) * FH; state = 'clr' if i < CLEARED else 'cur' if i == CLEARED else 'dark'
        wins = ''.join(f'<rect x="{X0 + 30 + k * (W - 60) / max(1, len(qs))}" y="{y + 16}" width="22" height="26" class="w {state}"/>' for k in range(len(qs)))
        floors += f'<rect x="{X0}" y="{y}" width="{W}" height="{FH}" class="fl"/><rect x="{X0}" y="{y}" width="{W}" height="6" class="ledge"/>'; wins_all.append(wins); floors += f'<text x="{X0 - 14}" y="{y + 36}" class="ex {state}" text-anchor="end">{ex}</text>'
        if i == CLEARED: floors += f'<g transform="translate({X0 + W - 70},{y + 6})">{SPR["calc0"].replace("<svg", "<svg width=\"46\" height=\"46\"")}</g>'
    top = 720 - len(EXAMS) * FH
    crown = f'<polygon points="{X0 - 20},{top} {X0 + W / 2},{top - 110} {X0 + W + 20},{top}" class="roof"/><rect x="{X0 + W / 2 - 26}" y="{top - 70}" width="52" height="40" class="w dark"/><text x="{X0 + W / 2}" y="{top - 120}" text-anchor="middle" class="ex">MOCK EXAM · 120 MIN</text>'
    bricks = ''.join(f'<rect x="{X0 + (k % 9) * 42 + (8 if (k // 9) % 2 else 0)}" y="{720 - (k // 9) * 12 - 12}" width="38" height="2" class="br"/>' for k in range(9 * 50) if 720 - (k // 9) * 12 > top)
    cur_ex, cur_q = EXAMS[CLEARED]
    rooms = ''.join(f'<div class="rm"><b>{"abc"[k] if False else k+1}</b><span>{t}</span><em>{p} PT · {2*p} MIN</em></div>' for k, (t, p) in enumerate(cur_q))
    css = f'''body{{background:#120b26;color:#f0e6c8;font-family:'Pixelify Sans';image-rendering:pixelated}}
.sky{{position:absolute;inset:0;background:#120b26 url("data:image/svg+xml;utf8,{STARS_SVG}")}}
.moon{{position:absolute;left:575px;top:96px;width:48px;height:48px;background:#f0e6c8;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)}}
svg.t{{position:absolute;left:40px;top:40px}} .fl{{fill:#3d3553}} .ledge{{fill:#5a5076}} .br{{fill:#2b2540}} .roof{{fill:#6b2236}}
.w.clr{{fill:#ffc93c}} .w.cur{{fill:#ff6b3c}} .w.dark{{fill:#0b0718}} .ex{{font:16px 'Silkscreen';fill:#7c7396}} .ex.clr{{fill:#ffc93c}} .ex.cur{{fill:#ff6b3c}}
.ground{{position:absolute;left:0;right:0;bottom:0;height:40px;background:#1f3a2a;border-top:6px solid #2f5a3c}}
.pan{{position:absolute;left:640px;top:170px;width:590px;background:#0b0718;border:4px solid #f0e6c8;box-shadow:6px 6px 0 #000;padding:18px 22px}}
.pan h2{{font-family:'Press Start 2P';font-size:18px;color:#ff6b3c;line-height:1.5}} .pan p{{font-size:18px;line-height:1.35;margin:8px 0}}
.rm{{display:grid;grid-template-columns:36px 1fr auto;gap:10px;align-items:center;border-top:2px dashed #3d3553;padding:8px 0;font-size:19px}}
.rm b{{font-family:'Press Start 2P';font-size:14px;color:#ffc93c}} .rm em{{font-style:normal;font-family:Silkscreen;font-size:13px;color:#9fd0ff}}
.hud{{position:absolute;left:640px;top:40px;display:flex;gap:26px;font-family:'Press Start 2P';font-size:13px;line-height:2}}
.hud i{{display:inline-block;width:20px;height:18px;background:#ff3c5a;clip-path:polygon(0 25%,25% 0,50% 25%,75% 0,100% 25%,100% 55%,50% 100%,0 55%);margin-right:4px;vertical-align:-3px}}
.rules{{font-family:Silkscreen;font-size:13px;color:#9a91b8;line-height:1.6;margin-top:10px}}
.btn{{display:inline-block;margin-top:14px;font-family:'Press Start 2P';font-size:14px;background:#ff6b3c;color:#0b0718;padding:12px 18px;box-shadow:4px 4px 0 #000}}
.label{{position:absolute;left:640px;bottom:10px;font:12px Inter;color:#9a91b8}}'''
    body = f'''<div class="sky"></div><div class="moon"></div><div class="ground"></div>
<svg class="t" width="560" height="740">{crown}{floors}{bricks}{''.join(wins_all)}</svg>
<div class="hud"><span>FLOOR {CLEARED + 1}/10</span><span><i></i><i></i><i></i></span><span>RELICS 2</span><span style="color:#ffc93c">GRADE SO FAR 4.8</span></div>
<div class="pan"><h2>FLOOR {CLEARED + 1}: {cur_ex}</h2><p>The real exam of {cur_ex}. Each lit window is one question. Clear the floor to climb; the top of the tower is a full mock exam.</p>{rooms}
<div class="rules">PEN AND PAPER · NO HINTS · TYPE ONLY THE FINAL ANSWERS<br>3 HEARTS: A WRONG FINAL ANSWER COSTS ONE · 2 MIN PER POINT, AS IN THE EXAM</div><span class="btn">▶ ENTER FLOOR</span></div>
<div class="label">Dungeon A · The Exam Tower: one floor per real old exam (QM: FS16 to FS26), climbed in order, pixel art</div>'''
    page('d1.html', 'Tower', css, body)

# ---------------------------------------------------------------- D2. Descent map (ink on parchment, branching)
ICON = {
    'fight': '<path d="M-9 9 L9 -9 M-9 -9 L9 9 M-11 5 L-5 11 M11 5 L5 11" stroke="#2a1d0e" stroke-width="2.2" fill="none"/>',
    'elite': '<path d="M-9 2 C -9 -12, 9 -12, 9 2 L 6 4 L 6 9 L -6 9 L -6 4 Z" fill="#2a1d0e"/><circle cx="-3.5" cy="-2" r="2.6" fill="#ecdfc0"/><circle cx="3.5" cy="-2" r="2.6" fill="#ecdfc0"/><path d="M-3 6 L-3 9 M0 6 L0 9 M3 6 L3 9" stroke="#ecdfc0" stroke-width="1.2"/>',
    'fire': '<path d="M0 -11 C 6 -4, 8 2, 0 9 C -8 2, -6 -4, 0 -11 Z" fill="#8a1c12"/><path d="M-10 10 L10 6 M-10 6 L10 10" stroke="#2a1d0e" stroke-width="2"/>',
    'relic': '<rect x="-9" y="-6" width="18" height="13" fill="none" stroke="#2a1d0e" stroke-width="2"/><path d="M-9 -1 L9 -1" stroke="#2a1d0e" stroke-width="2"/><circle r="2" cy="2" fill="#2a1d0e"/>',
    'event': '<text y="7" text-anchor="middle" font-family="IM Fell English" font-size="22" fill="#2a1d0e">?</text>',
}
def d2():
    r = random.Random(3)
    rows = [['fight', 'event', 'fight'], ['relic', 'fight', 'elite', 'fight'], ['fight', 'fire', 'fight'], ['fight', 'elite', 'event', 'fight'], ['fire', 'relic', 'fire']]
    nodes, svg = [], ''
    for ri, row in enumerate(rows):
        y = 120 + ri * 110; n = len(row)
        nodes.append([(140 + (k + .5) * 560 / n + r.randint(-20, 20), y + r.randint(-12, 12), t) for k, t in enumerate(row)])
    boss = (420, 700)
    path = [(0, 1), (1, 1), (2, 1), (3, 1)]
    for ri in range(len(nodes) - 1):
        for a, (x, y, _) in enumerate(nodes[ri]):
            for b, (x2, y2, _) in enumerate(nodes[ri + 1]):
                if abs(a / max(1, len(nodes[ri]) - 1) - b / max(1, len(nodes[ri + 1]) - 1)) < .45:
                    taken = (ri, a) in path and (ri + 1, b) in path
                    svg += f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x2:.0f}" y2="{y2:.0f}" stroke="{"#8a1c12" if taken else "#5a4528"}" stroke-width="{2.5 if taken else 1.2}" stroke-dasharray="{"0" if taken else "3 5"}"/>'
    for x, y, _ in nodes[-1]: svg += f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{boss[0]}" y2="{boss[1]}" stroke="#5a4528" stroke-width="1.2" stroke-dasharray="3 5"/>'
    for ri, row in enumerate(nodes):
        for k, (x, y, t) in enumerate(row):
            here = (ri, k) == (3, 1); done = (ri, k) in path and not here
            svg += f'<g transform="translate({x:.0f},{y:.0f})"><circle r="20" fill="#ecdfc0" stroke="{"#8a1c12" if here else "#2a1d0e"}" stroke-width="{3 if here else 1.2}"/>{ICON[t]}{"<circle r=\"24\" fill=\"none\" stroke=\"#8a1c12\" stroke-width=\"1\" stroke-dasharray=\"2 3\"/>" if done else ""}</g>'
    svg += f'<g transform="translate({boss[0]},{boss[1]})"><circle r="40" fill="#2a1d0e"/><g transform="translate(-30,-32)">{SPR["boss0"].replace("<svg", "<svg width=\"60\" height=\"60\"")}</g></g><text x="{boss[0] + 56}" y="{boss[1] + 6}" class="bn">The Examiner of FS26</text>'
    leg = [('fight', 'Exam sub-question (a, b, c…)'), ('elite', 'Elite: a whole question from the hardest exams'), ('fire', 'Campfire: look at your formula sheet, or win back a heart'), ('relic', 'Relic chest'), ('event', 'Shrine: explain a concept in plain words')]
    css = '''body{background:#ecdfc0;color:#2a1d0e;font-family:'IM Fell English'}
.frame{position:absolute;inset:14px;border:1.5px solid #2a1d0e}
svg{position:absolute;left:0;top:0}.bn{font:24px 'IM Fell English SC';fill:#2a1d0e}
h1{position:absolute;left:60px;top:40px;font-family:'IM Fell English SC';font-weight:400;font-size:30px;letter-spacing:.06em}
h1 small{display:block;font-family:'IM Fell English';font-style:italic;font-size:16px;letter-spacing:0}
.side{position:absolute;left:820px;top:40px;width:420px;font-size:16px;line-height:1.45}
.side h3{font-family:'IM Fell English SC';font-weight:400;font-size:20px;letter-spacing:.06em;border-bottom:1px solid #2a1d0e;margin:14px 0 6px}
.hearts{font-size:30px;color:#8a1c12;letter-spacing:4px}.hearts s{color:#b9a780;text-decoration:none}
.relic{display:grid;grid-template-columns:34px 1fr;gap:8px;margin:6px 0}.relic svg{position:static}
.leg{display:grid;grid-template-columns:34px 1fr;gap:4px 8px;align-items:center}.leg svg{position:static}
.now{border:1.5px solid #8a1c12;padding:8px 10px;color:#2a1d0e}.now b{color:#8a1c12;font-family:'IM Fell English SC';font-weight:400}
.label{position:absolute;left:60px;bottom:22px;font:12px Inter;color:#8a7650}'''
    def ico(t): return f'<svg width="30" height="30" viewBox="-15 -15 30 30">{ICON[t]}</svg>'
    body = f'''<div class="frame"></div><svg width="800" height="800">{svg}</svg>
<h1>The Descent<small>One run through the old exams of Quantum Mechanics. A new map every time.</small></h1>
<div class="side"><div class="hearts">♥ ♥ <s>♥</s></div>Two hearts left. A wrong final answer costs one; at none, the descent ends and the solutions open.
<div class="now"><b>You stand at:</b> Elite · <i>Spin-1 addition</i> (HS25 Q4, 21 points, 42 minutes on paper).</div>
<h3>Relics carried</h3><div class="relic">{ico('relic')}<span><b>Ladder of Operators.</b> Once per descent, look up one formula without losing the clean bonus.</span></div>
<div class="relic">{ico('relic')}<span><b>Second Wind.</b> The next wrong answer costs no heart.</span></div>
<h3>Legend</h3><div class="leg">{''.join(f'{ico(t)}<span>{d}</span>' for t, d in leg)}</div></div>
<div class="label">Dungeon B · The Descent: a branching map in ink, a new route each run, hearts, relics and campfires, a real exam question as the boss</div>'''
    page('d2.html', 'Descent', css, body)

# ---------------------------------------------------------------- D3. Old-school module map (blue graph paper, typewriter key)
def d3():
    rooms = [(1, 60, 520, 170, 140, 'Wave mechanics at a step', 'FS22 Q1', 17, True), (2, 230, 540, 140, 120, 'Particle in a 2d box', 'FS19 Q1', 21, True),
             (3, 60, 330, 220, 150, 'Hall of the Oscillator', 'HS23 Q4', 34, False), (4, 300, 360, 150, 130, 'Ehrenfest crypt', 'FS19 Q2', 24, False),
             (5, 460, 520, 160, 150, 'Angular momentum', 'FS22 Q2', 15, None), (6, 470, 300, 170, 170, 'Spin-1 addition', 'HS25 Q4', 21, None),
             (7, 230, 140, 200, 150, 'Fine structure', 'FS26 Q4', 21, None), (8, 460, 110, 180, 150, 'The Examiner (full FS26)', 'FS26', 80, None)]
    svg = ''
    for n, x, y, w, h, t, ex, pt, st in rooms:
        fog = st is None
        svg += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{"url(#hatch)" if fog else "#fff"}" stroke="#111" stroke-width="4"/>'
        if not fog: svg += f'<text x="{x + w / 2}" y="{y + h / 2 + 10}" text-anchor="middle" class="rn">{n}</text>'
        if st: svg += f'<path d="M{x + w - 30} {y + 14} l8 8 l14 -16" stroke="#c0392b" stroke-width="3" fill="none"/>'
    doors = [(230, 585), (160, 520), (300, 420), (460, 590), (470, 380), (330, 290), (460, 180)]
    svg += ''.join(f'<rect x="{x - 8}" y="{y - 8}" width="16" height="16" fill="#fff" stroke="#111" stroke-width="2"/>' for x, y in doors)
    svg += '<g transform="translate(110,600)">' + ''.join(f'<line x1="{k * 8}" y1="0" x2="{k * 8}" y2="40" stroke="#111" stroke-width="2"/>' for k in range(6)) + '</g><text x="100" y="660" class="sm">stairs down</text>'
    svg += f'<g transform="translate(80,450)">{SPR["calc0"].replace("<svg", "<svg width=\"40\" height=\"40\"")}</g><text x="122" y="478" class="sm">you</text>'
    key = ''.join(f'<p><b>{n}. {t.upper()}</b> ({ex}, {pt} points). {d}</p>' for n, t, ex, pt, d in [
        (1, 'Entry hall of the wave', 'FS22 Q1', 17, 'Cleared. The walls show the reflection coefficient R = ((k−q)/(k+q))². Loot taken: formula card.'),
        (3, 'Hall of the Oscillator', 'HS23 Q4', 34, 'The oscillator topic was in 12 of 14 old exams. Six sub-questions guard the hall; ladder operators open the east door.'),
        (4, 'Ehrenfest crypt', 'FS19 Q2', 24, 'Reached from 3. Expectation values move like classical particles here.'),
        (6, 'Spin-1 addition', 'HS25 Q4', 21, 'Unexplored. Needs the key from 5 (angular momentum).'),
        (8, 'Lair of the Examiner', 'FS26', 80, 'The full exam, 160 minutes, no hints. Opens when 3, 6 and 7 are cleared.')])
    css = '''body{background:#e9eef3;color:#111;font-family:'Special Elite'}
.sheet{position:absolute;left:30px;top:30px;width:700px;height:740px;background:#fff;background-image:linear-gradient(#9cc3e6 1px,transparent 1px),linear-gradient(90deg,#9cc3e6 1px,transparent 1px);background-size:20px 20px;border:1px solid #9cc3e6}
svg{position:absolute;left:0;top:0}.rn{font:700 34px 'Special Elite';fill:#111}.sm{font:13px 'Special Elite';fill:#111}
.title{position:absolute;left:50px;top:44px;background:#fff;border:2px solid #111;padding:6px 12px;font-size:15px;line-height:1.3}
.title b{font-size:20px;display:block}
.key{position:absolute;left:760px;top:30px;width:490px;height:740px;background:#f8f4e8;border:1px solid #c9bfa6;padding:22px 26px;font-size:14px;line-height:1.5}
.key h2{font-size:22px;border-bottom:2px solid #111;margin-bottom:10px;letter-spacing:.04em}
.key p{margin-bottom:10px}.key b{font-weight:400;text-decoration:underline}
.party{border-top:2px solid #111;margin-top:12px;padding-top:8px}
.label{position:absolute;left:30px;bottom:6px;font:12px Inter;color:#6a7f94}'''
    body = f'''<div class="sheet"><svg width="700" height="740"><defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#888" stroke-width="2"/></pattern></defs>{svg}</svg>
<div class="title"><b>MODULE QM-1: THE CRYPT OF THE OSCILLATOR</b>For characters of levels 5 to 8 · scale: one square = one point</div></div>
<div class="key"><h2>KEY TO THE CRYPT</h2>{key}
<div class="party">PARTY: {P['rank']}, level {P['lv']}. Hearts 3/3. Time: 2 minutes per point, as in the exam. Hatched rooms are not yet seen: a room shows itself when you open its door.</div></div>
<div class="label">Dungeon C · The Module: a hand-drawn dungeon of exam rooms on graph paper, fog of war, doors that open by topic, a typed key like an old adventure module</div>'''
    page('d3.html', 'Module', css, body)

# ---------------------------------------------------------------- D4. Bestiary (monster manual)
def d4():
    others = [('The Warden of the 2D Box', 'FS19 Q1', 21, True), ('The Ehrenfest Shade', 'FS19 Q2', 24, True), ('The EPR Twins', 'HS21 Q3', 12, True), ('The Step Wraith', 'FS22 Q1', 17, True),
              ('The Degenerate Rotor', 'FS22 Q4', 15, False), ('The Hydrogenic Lich', 'HS25 Q2', 20, False), ('The Spin-1 Hydra', 'HS25 Q4', 21, False), ('The Fine-Structure Djinn', 'FS26 Q4', 21, False)]
    lst = ''.join(f'<div class="o{" slain" if s else ""}"><span>{n}</span><em>{ex} · {p} HP</em>{"<i>SLAIN</i>" if s else ""}</div>' for n, ex, p, s in others)
    css = '''body{background:#d9cfb6;color:#1c140b;font-family:'Libre Caslon Text'}
.pg{position:absolute;left:30px;top:24px;width:1220px;height:752px;background:#f1e8d2;border:1px solid #b8aa88;padding:34px 44px;display:grid;grid-template-columns:1.25fr 1fr;gap:40px}
h1{font-family:Cinzel;font-weight:900;font-size:36px;color:#7c1a12;letter-spacing:.04em;line-height:1}
.sub{font-style:italic;font-size:16px;margin:4px 0 12px}
.stat{border-top:3px solid #7c1a12;border-bottom:3px solid #7c1a12;padding:8px 0;font-size:15px;line-height:1.55}
.stat b{color:#7c1a12}.row{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;border-top:1px solid #7c1a12;border-bottom:1px solid #7c1a12;margin:8px 0;padding:4px 0}
.row b{display:block;font-family:Cinzel;font-size:13px}
h3{font-family:Cinzel;color:#7c1a12;font-size:17px;border-bottom:1px solid #7c1a12;margin:12px 0 6px;letter-spacing:.06em}
.atk{font-size:15px;line-height:1.5}.atk p{margin-bottom:4px}.atk i{font-weight:700;font-style:italic}
.ill{float:right;width:190px;height:190px;margin:0 0 8px 14px;border:1px solid #7c1a12;display:grid;place-items:center;background:#ebe0c5}.ill svg{width:170px;height:170px;filter:grayscale(1) sepia(1) contrast(1.6) brightness(.8)}
.right h2{font-family:Cinzel;font-size:22px;color:#7c1a12;letter-spacing:.06em;border-bottom:3px double #7c1a12;padding-bottom:4px;margin-bottom:8px}
.o{display:grid;grid-template-columns:1fr auto;gap:2px 10px;border-bottom:1px dotted #8a7a5a;padding:7px 0;position:relative;font-size:16px}
.o em{font-size:13px;color:#6b5a3c}.o.slain span{text-decoration:line-through}.o i{position:absolute;left:250px;top:6px;font-style:normal;font-family:Cinzel;font-weight:900;color:#7c1a12;border:2px solid #7c1a12;padding:0 6px;transform:rotate(-8deg);font-size:13px}
.count{margin-top:12px;font-size:15px;line-height:1.5}.count b{font-family:Cinzel;color:#7c1a12;font-size:20px}
.btn{display:inline-block;margin-top:14px;font-family:Cinzel;font-weight:700;letter-spacing:.1em;border:2px solid #7c1a12;outline:1px solid #7c1a12;outline-offset:3px;padding:8px 18px;color:#7c1a12}
.label{position:absolute;left:30px;bottom:4px;font:12px Inter;color:#7a6c4e}'''
    body = f'''<div class="pg"><div><h1>The Perturbed Oscillator</h1><div class="sub">Examiner of HS25, Question 3. Large aberration, lawful evil.</div>
<div class="ill">{SPR['boss0']}</div>
<div class="stat"><b>Hit points</b> 19 (one per exam point) · <b>Time</b> 38 minutes<br><b>Seen</b> the oscillator turns up in 12 of 14 old exams: <i>very common</i><br><b>Lair</b> the exam of HS25 (four questions, 60 points)</div>
<div class="row"><span><b>DIFFICULTY</b>3 / 5</span><span><b>YOUR BEST</b>11 / 19</span><span><b>ATTEMPTS</b>2</span><span><b>LOOT</b>2 cards</span></div>
<h3>Attacks</h3><div class="atk"><p><i>(i) Factorise.</i> Show H₀ = ħω(a†a + ½) and find [a, a†]. 3 HP.</p><p><i>(ii) Climb the ladder.</i> Energies and eigenstates from a and a†. 6 HP.</p><p><i>(iii) The vacuum.</i> a|0⟩ = 0 gives the ground-state wave function. 4 HP.</p><p><i>(iv)–(v) The perturbation λħω(a² + a†²).</i> First order vanishes; the second-order shift and the first-order state are where most fall. 6 HP.</p></div>
<h3>Weaknesses</h3><div class="atk">Ladder operators: a²|n⟩ and a†²|n⟩ in one line each. <b>Resists</b> guessing and dimensional sloppiness.</div>
<span class="btn">CHALLENGE · NO HINTS · 38 MIN</span></div>
<div class="right"><h2>Bestiary of Quantum Mechanics</h2>{lst}
<div class="count"><b>4 of 25</b> examiners slain. Each one is a real question from an old exam, solved on paper with the final answers typed in. A slain examiner returns weeks later to check you still can.</div></div></div>
<div class="label">Dungeon D · The Bestiary: every old-exam question is a monster with a stat block (points = HP, sub-questions = attacks); hunt all 51 across the three courses</div>'''
    page('d4.html', 'Bestiary', css, body)

for f in (d1, d2, d3, d4): f()
print('ok d1-d4')
