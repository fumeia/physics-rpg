# Campaign mockups 6-10.
import os, math
from data import *
from gen1 import page

ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI']
# ---------------------------------------------------------------- 6. Tarot spread
def c06():
    arch = ['The Warden', 'The Lattice', 'The Forge', 'The Star']
    sprk = ['sheet0', 'lesson1', 'quiz0', 'boss2']
    cards = ''.join(f'''<div class="card{' done' if s['done'] else ''}" style="--r:{(-6, -2, 2, 6)[i]}deg;--y:{(18, 0, 0, 18)[i]}px">
      <div class="in"><div class="num">{ROMAN[i]}</div><div class="art">{SPR[sprk[i]]}</div><div class="arc">{arch[i]}</div>
      <div class="tt">{s['title']}</div><div class="kd">{s['short']} · {s['kind']}</div>{f'<div class="rw">✦ {s["bounty"]} XP</div>' if s.get('bounty') else ''}</div>{'<div class="seal">PLAYED</div>' if s['done'] else ''}</div>''' for i, s in enumerate(RUN))
    suits = ''.join(f'<span{" class=cur" if i==0 else ""}><i>{g}</i>{t}</span>' for i, (g, t) in enumerate(zip('☉☽★⚔✧⚖', TABS)))
    css = '''body{background:#15301f;font-family:'Libre Caslon Text';color:#efe5c8}
body:before{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px);background-size:5px 5px}
.suits{position:absolute;left:0;right:0;top:26px;display:flex;justify-content:center;gap:34px;font-family:Cinzel;font-size:15px;letter-spacing:.16em;text-transform:uppercase;color:#bfae7c}
.suits span{display:flex;gap:8px;align-items:center;padding-bottom:6px}.suits i{font-style:normal;font-size:20px}.suits .cur{color:#f3d27a;border-bottom:1px solid #f3d27a}
.spread{position:absolute;left:250px;top:110px;display:flex;gap:26px}
.card{position:relative;width:180px;height:310px;background:#f2e8cc;color:#2a1d0e;padding:8px;transform:rotate(var(--r)) translateY(var(--y));box-shadow:0 10px 0 rgba(0,0,0,.25)}
.card .in{height:100%;border:2px solid #2a1d0e;outline:1px solid #2a1d0e;outline-offset:-6px;display:grid;justify-items:center;align-content:start;padding:14px 10px;text-align:center}
.num{font-family:Cinzel;font-weight:900;font-size:22px}.art{width:110px;height:110px;margin:6px 0;display:grid;place-items:center;border-top:1px solid #2a1d0e;border-bottom:1px solid #2a1d0e;width:100%}
.art svg{width:96px;height:96px;filter:grayscale(1) sepia(.9) contrast(1.4)}
.arc{font-family:Cinzel;font-weight:700;font-size:15px;letter-spacing:.12em;text-transform:uppercase}.tt{font-size:15px;font-style:italic;margin-top:6px;line-height:1.2}
.kd{font-size:11px;letter-spacing:.06em;text-transform:uppercase;margin-top:6px;color:#6b5636}.rw{margin-top:8px;font-family:Cinzel;font-weight:700;color:#8a1c12}
.card.done .in{opacity:.55}.seal{position:absolute;left:30px;top:130px;transform:rotate(-18deg);border:3px solid #8a1c12;color:#8a1c12;font-family:Cinzel;font-weight:900;padding:4px 14px;font-size:20px;letter-spacing:.12em}
.deck{position:absolute;left:46px;top:150px;width:150px;height:250px}
.deck i{position:absolute;inset:0;background:#5c1b17;border:6px solid #f2e8cc;outline:1px solid #2a1d0e}
.deck i:nth-child(1){transform:translate(8px,8px)}.deck i:nth-child(2){transform:translate(4px,4px)}
.deck i:nth-child(3):after{content:'✶';position:absolute;inset:0;display:grid;place-items:center;font-size:60px;color:#f3d27a}
.deck p{position:absolute;top:270px;width:190px;font-size:14px;color:#bfae7c;line-height:1.4}
.hero{position:absolute;right:40px;top:120px;width:190px;text-align:center}
.medal{width:130px;height:130px;margin:0 auto;border-radius:50%;border:3px double #f3d27a;display:grid;place-items:center;font-family:Cinzel;font-weight:900;font-size:56px;color:#f3d27a}
.hero b{display:block;font-family:Cinzel;font-size:20px;letter-spacing:.1em;margin-top:12px}.hero p{font-size:14px;color:#bfae7c;line-height:1.6;margin-top:6px}
.table{position:absolute;left:250px;right:250px;bottom:50px;display:flex;justify-content:space-between;border-top:1px solid #4d6b55;padding-top:14px;font-size:14px;color:#bfae7c}
.table b{font-family:Cinzel;color:#efe5c8;font-size:22px;margin-right:6px}
.minor{position:absolute;left:250px;right:250px;top:470px;display:grid;grid-template-columns:repeat(6,1fr);gap:12px}
.minor h4{grid-column:1/7;font-family:Cinzel;font-weight:400;letter-spacing:.16em;text-transform:uppercase;font-size:14px;color:#bfae7c}
.mc{border:1px solid #bfae7c;outline:1px solid #bfae7c;outline-offset:3px;padding:10px 8px;text-align:center;display:grid;gap:4px;font-size:13px;line-height:1.25}
.mc b{font-family:Cinzel;font-size:24px;color:#f3d27a}.mc em{font-size:11px;color:#bfae7c}
.label{position:absolute;left:40px;bottom:12px;font:12px Inter;color:#6f8f79}'''
    body = f'''<div class="suits">{suits}</div>
<div class="deck"><i></i><i></i><i></i><p>Deck of the week: <b style="color:#efe5c8">52 cards</b> left. Draw a bonus card when the spread is played.</p></div>
<div class="spread">{cards}</div>
<div class="hero"><div class="medal">VI</div><b>The Postdoc</b><p>{P['xp']} XP · {P['to']} to VII<br>Streak of {P['streak']} days<br>{P['tro']} of {P['of']} trophies<br><span style="color:#f3d27a">{P['days']} days to the exam</span></p></div>
<div class="minor"><h4>Bounties on the table</h4>{''.join(f'<div class="mc"><b>{b["xp"]}</b><span>{b["title"]}</span><em>{b["where"]}</em></div>' for b in BOUNTIES)}</div><div class="table">{''.join(f'<span><b>{c["pct"]}%</b>{c["name"]}</span>' for c in COURSES)}</div>
<div class="label">6 · Tarot spread: today's run as four cards on felt, the week's work as a deck, suits instead of tabs</div>'''
    page('c06.html', 'Tarot', css, body)

# ---------------------------------------------------------------- 7. Newspaper
def c07():
    itin = ''.join(f'<li><b>{s["title"]}.</b> {s["short"]}, {s["kind"]}.{" <em>(Done.)</em>" if s["done"] else ""}</li>' for s in RUN)
    ads = ''.join(f'<div class="ad"><b>WANTED</b>{b["title"]}<br><small>{b["where"]}. Reward {b["xp"]} XP. Clean kill pays half again.</small></div>' for b in BOUNTIES[1:5])
    css = '''body{background:#efe9da;color:#16130e;font-family:'Libre Caslon Text'}
.paper{position:absolute;inset:18px 34px}
.mast{text-align:center;border-bottom:4px double #16130e;padding-bottom:6px}
.mast h1{font-family:UnifrakturMaguntia;font-size:74px;font-weight:400;line-height:1}
.dl{display:flex;justify-content:space-between;border-top:1px solid #16130e;border-bottom:1px solid #16130e;margin-top:6px;padding:3px 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase}
.nav{display:flex;justify-content:center;gap:0;font-family:'Old Standard TT';font-size:14px;letter-spacing:.18em;text-transform:uppercase;padding:6px 0;border-bottom:1px solid #16130e}
.nav span{padding:0 18px;border-right:1px solid #16130e}.nav span:last-child{border:0}.nav .cur{font-weight:700;text-decoration:underline;text-underline-offset:4px}
.cols{display:grid;grid-template-columns:2.1fr 1fr 1fr;gap:0;margin-top:12px;height:560px}
.cols>div{padding:0 16px;border-right:1px solid #16130e}.cols>div:first-child{padding-left:0}.cols>div:last-child{border:0;padding-right:0}
h2{font-family:'Old Standard TT';font-weight:700;font-size:44px;line-height:1;text-transform:uppercase;letter-spacing:-.01em}
.deck{font-family:'Old Standard TT';font-style:italic;font-size:19px;margin:8px 0 10px;line-height:1.25;border-bottom:1px solid #16130e;padding-bottom:8px}
.lead{display:grid;grid-template-columns:200px 1fr;gap:14px}
.ill{border:1px solid #16130e;height:200px;display:grid;place-items:center;position:relative;overflow:hidden}
.ill svg{width:170px;height:170px;filter:grayscale(1) contrast(3) brightness(.9)}
.ill:after{content:'';position:absolute;inset:0;background-image:radial-gradient(#efe9da 32%,transparent 34%);background-size:4px 4px;mix-blend-mode:screen;opacity:.8}
.cap{font-size:11px;font-style:italic;margin-top:4px}
.body{columns:2;column-gap:16px;font-size:14px;line-height:1.45;text-align:justify;hyphens:auto}
.body p:first-child:first-letter{float:left;font-family:'Old Standard TT';font-size:54px;line-height:.8;padding:4px 6px 0 0}
h3{font-family:'Old Standard TT';font-size:17px;text-transform:uppercase;letter-spacing:.12em;border-bottom:2px solid #16130e;margin-bottom:8px}
ol{padding-left:20px;font-size:14px;line-height:1.45;display:grid;gap:6px}
.mk{width:100%;border-collapse:collapse;font-size:14px;margin-bottom:14px}.mk td{border-bottom:1px dotted #16130e;padding:4px 0}.mk td:last-child{text-align:right;font-weight:700}
.up{color:#16130e}.wx{border:1px solid #16130e;padding:8px;font-size:13px;line-height:1.4;margin-bottom:12px}
.ad{border:1px solid #16130e;padding:6px 8px;margin-bottom:8px;font-size:14px;line-height:1.3}.ad b{display:block;font-family:'Old Standard TT';letter-spacing:.2em;text-align:center;border-bottom:1px solid #16130e;margin-bottom:4px}
.ad small{font-size:12px;font-style:italic}
.label{position:absolute;left:40px;bottom:4px;font:12px Inter;color:#8a8170}'''
    body = f'''<div class="paper"><div class="mast"><h1>The Daily Eigenstate</h1>
<div class="dl"><span>Monday, December 7, 2026</span><span>Vol. VI (Level {P['lv']}) · No. {P['xp']}</span><span>{P['days']} days before the examinations</span><span>Price: nothing</span></div></div>
<div class="nav">{''.join(f'<span{" class=cur" if i==0 else ""}>{t}</span>' for i, t in enumerate(TABS))}</div>
<div class="cols"><div><h2>Coherent States Still at Large</h2><div class="deck">Sheet Warden holds Question 3 of Sheet 7; bounty raised to 120 XP. Residents urged to bring pen and paper.</div>
<div class="lead"><div><div class="ill">{SPR['sheet0']}</div><div class="cap">The Warden, as sketched by a witness.</div></div>
<div class="body"><p>The eigenstates of the annihilation operator, long suspected of hiding in the harmonic oscillator, have again evaded capture. Witnesses report the creature is easily subdued by expanding in number states and normalising, but most give up before the sum is done.</p><p>Officials note that the topic appeared in twelve of fourteen past examinations. "It will come again," one said. A clean kill, without hints, pays half the bounty again.</p></div></div></div>
<div><h3>Today's itinerary</h3><ol>{itin}</ol><h3 style="margin-top:16px">Our correspondent</h3><p style="font-size:14px;line-height:1.45">{P['rank']}, level {P['lv']}, {P['xp']} XP; {P['to']} XP short of promotion. {P['tro']} of {P['of']} decorations awarded.</p></div>
<div><h3>Markets</h3><table class="mk">{''.join(f'<tr><td>{c["name"]}</td><td>{c["pct"]}% ▲{(3,5,1)[i]}</td></tr>' for i, c in enumerate(COURSES))}</table>
<div class="wx"><b>WEATHER.</b> Streak of {P['streak']} days, set fair. One missed day a week forgiven.</div><h3>Classifieds</h3>{ads}</div></div></div>
<div class="label">7 · Newspaper front page: the lead story is the hardest open bounty, the run is the itinerary, progress is the market report, bounties are classifieds</div>'''
    page('c07.html', 'Newspaper', css, body)

# ---------------------------------------------------------------- 8. CRT terminal
def bar(p, n=30): k = round(n * p / 100); return '█' * k + '░' * (n - k)
def c08():
    run = '\n'.join(f'{"[x]" if s["done"] else "[ ]"} {i+1}. {s["title"]:<30} {s["short"]:<6} {s["kind"]}' for i, s in enumerate(RUN))
    bt = '\n'.join(f'{b["xp"]:>4} XP  {b["title"]:<36} {b["where"]}' for b in BOUNTIES[:5])
    prog = '\n'.join(f'{c["short"]:<6} [{bar(c["pct"])}] {c["pct"]:>3}%   kept [{bar(c["kept"], 14)}] {c["kept"]:>3}%' for c in COURSES)
    fk = ''.join(f'<span><b>F{i+1}</b>{t.upper()}</span>' for i, t in enumerate(TABS)) + '<span><b>F10</b>QUIT</span>'
    css = """body{background:#050805;color:#3dff7a;font-family:VT323;font-size:24px;line-height:1.08}
.scr{position:absolute;inset:0;padding:22px 34px;text-shadow:0 0 6px rgba(61,255,122,.55)}
.scr:after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 2px,transparent 2px 4px)}
pre{font:inherit;white-space:pre}.dim{color:#1f9c4a}.hi{color:#d8ffe4}.amber{color:#ffcc33;text-shadow:0 0 6px rgba(255,204,51,.6)}
.box{position:relative;border:2px solid #3dff7a;box-shadow:0 0 6px rgba(61,255,122,.5),inset 0 0 0 3px #050805,inset 0 0 0 4px #1f9c4a;padding:16px 18px 12px;margin:22px 0 4px;width:900px}
.box>i{position:absolute;left:16px;top:-13px;background:#050805;padding:0 8px;font-style:normal}
.fk{position:absolute;left:0;right:0;bottom:30px;display:flex;gap:0;padding:0 34px}.fk span{flex:1;display:flex;gap:6px}.fk b{color:#050805;background:#3dff7a;padding:0 4px;font-weight:400}
.cur{display:inline-block;width:12px;height:22px;background:#3dff7a;vertical-align:-3px;animation:bl 1s steps(2) infinite}@keyframes bl{50%{opacity:0}}
.label{position:absolute;left:40px;bottom:6px;font:12px Inter;color:#1f9c4a}"""
    body = f"""<div class="scr"><pre><span class="hi">PHYS-RPG CAMPAIGN SYSTEM 6.0</span>           <span class="dim">OPERATOR:</span> {P['rank'].upper()} LV{P['lv']}   <span class="amber">T-MINUS {P['days']} DAYS</span>
<span class="dim">XP {P['xp']} (+{P['to']} TO LV{P['lv']+1})   STREAK {P['streak']}D   TROPHIES {P['tro']}/{P['of']}   RUN 1/4</span></pre>
<div class="box"><i>TODAY'S RUN</i><pre>{run}</pre></div>
<div class="box"><i>OPEN BOUNTIES</i><pre>{bt}</pre></div>
<div class="box"><i>PROGRESS</i><pre>{prog}</pre></div>
<pre><span class="amber">&gt;</span> start 2<span class="cur"></span></pre></div>
<div class="fk">{fk}</div>
<div class="label">8 · Green-phosphor terminal: everything is text, function keys instead of tabs, typed commands as shortcuts</div>"""
    page('c08.html', 'Terminal', css, body)

# ---------------------------------------------------------------- 9. Celestial atlas
def c09():
    import random
    r = random.Random(7)
    groups = [('QUANTUM', 230, 300, 'qm'), ('SOLIDUM', 610, 470, 'ss'), ('ASTRA', 1000, 300, 'astro')]
    svg = ''
    for name, cx, cy, cid in groups:
        c = next(x for x in COURSES if x['cid'] == cid); pts = []
        for w in range(14):
            a = w / 14 * math.pi * 2 + r.random() * .3; rad = 70 + r.random() * 95
            pts.append((cx + math.cos(a) * rad * 1.25, cy + math.sin(a) * rad * .8, w < round(14 * c['pct'] / 100), 3 + r.random() * 5))
        order = sorted(range(14), key=lambda i: math.atan2(pts[i][1] - cy, pts[i][0] - cx))
        svg += f'<polyline points="{" ".join(f"{pts[i][0]:.0f},{pts[i][1]:.0f}" for i in order + order[:1])}" fill="none" stroke="#5a4528" stroke-width=".8" stroke-dasharray="2 3"/>'
        for i, (x, y, lit, s) in enumerate(pts):
            star = ' '.join(f'{x + math.cos(k * math.pi / 5 - math.pi / 2) * (s if k % 2 == 0 else s * .42):.1f},{y + math.sin(k * math.pi / 5 - math.pi / 2) * (s if k % 2 == 0 else s * .42):.1f}' for k in range(10))
            svg += f'<polygon points="{star}" fill="{"#2a1d0e" if lit else "none"}" stroke="#2a1d0e" stroke-width=".9"/>'
            if i % 4 == 0: svg += f'<text x="{x + 9:.0f}" y="{y - 6:.0f}" class="wk">Hebd. {i + 1}</text>'
        svg += f'<text x="{cx}" y="{cy + 8}" text-anchor="middle" class="cn">{name}</text><text x="{cx}" y="{cy + 30}" text-anchor="middle" class="cp">{c["pct"]} pars lucida</text>'
    voyage = 'M 300 250 C 420 200, 520 380, 640 430 S 880 300, 960 270'
    svg += f'<path d="{voyage}" fill="none" stroke="#8a1c12" stroke-width="2" stroke-dasharray="6 5"/>'
    for i, (x, y) in enumerate([(300, 250), (640, 430), (760, 390), (960, 270)]):
        svg += f'<circle cx="{x}" cy="{y}" r="13" fill="#ecdfc0" stroke="#8a1c12" stroke-width="2"/><text x="{x}" y="{y + 5}" text-anchor="middle" class="rn">{ROMAN[i]}</text>'
    rose = ''.join(f'<polygon points="0,-{60 if k%2==0 else 34} 7,0 0,{8} -7,0" transform="rotate({k*45})" fill="{"#2a1d0e" if k%2==0 else "#8a6b3c"}"/>' for k in range(8))
    css = '''body{background:#ecdfc0;color:#2a1d0e;font-family:'IM Fell English'}
.frame{position:absolute;inset:14px;border:2px solid #2a1d0e;outline:6px double #2a1d0e;outline-offset:-14px}
.cart{position:absolute;left:50%;top:30px;transform:translateX(-50%);text-align:center;border:1.5px solid #2a1d0e;padding:8px 40px;background:#ecdfc0}
.cart h1{font-family:'IM Fell English SC';font-size:34px;font-weight:400;letter-spacing:.08em}.cart p{font-style:italic;font-size:15px}
svg.map{position:absolute;left:0;top:0}.wk{font:italic 12px 'IM Fell English';fill:#5a4528}.cn{font:22px 'IM Fell English SC';letter-spacing:.3em;fill:#2a1d0e}.cp{font:italic 14px 'IM Fell English';fill:#5a4528}.rn{font:13px 'IM Fell English SC';fill:#8a1c12}
.legend{position:absolute;right:44px;bottom:44px;width:330px;border:1.5px solid #2a1d0e;padding:10px 14px;font-size:15px;line-height:1.45;background:#ecdfc0}
.legend b{font-family:'IM Fell English SC';font-weight:400;font-size:18px;letter-spacing:.08em;display:block;border-bottom:1px solid #2a1d0e;margin-bottom:4px}
.voy{position:absolute;left:44px;bottom:44px;width:400px;border:1.5px solid #2a1d0e;padding:10px 14px;font-size:15px;line-height:1.45;background:#ecdfc0}
.voy b{font-family:'IM Fell English SC';font-weight:400;font-size:18px;letter-spacing:.08em;display:block;border-bottom:1px solid #2a1d0e;margin-bottom:4px}
.voy span{color:#8a1c12;font-family:'IM Fell English SC'}
.tabs{position:absolute;left:44px;top:44px;font-family:'IM Fell English SC';font-size:16px;line-height:1.6;letter-spacing:.06em}.tabs .cur{color:#8a1c12}.tabs .cur:before{content:'☞ '}
.rose{position:absolute;right:60px;top:60px}
.label{position:absolute;left:40px;bottom:0;font:12px Inter;color:#8a7650}'''
    body = f'''<div class="frame"></div><svg class="map" width="1280" height="800">{svg}</svg>
<div class="cart"><h1>Atlas of the Three Heavens</h1><p>Tabula VI, drawn for the Postdoc, {P['days']} days before the examinations</p></div>
<div class="tabs">{''.join(f'<div{" class=cur" if i==0 else ""}>{["Hodie · Today", "Progressus · Progress", "Ornamenta · Trophies", "Carcer · Dungeon", "Varia · Extras", "Census · Stats"][i]}</div>' for i in range(6))}</div>
<svg class="rose" width="140" height="140" viewBox="-70 -70 140 140"><circle r="62" fill="none" stroke="#2a1d0e"/>{rose}<text y="-66" text-anchor="middle" font-family="IM Fell English SC" font-size="13">N</text></svg>
<div class="voy"><b>Today's voyage</b>{''.join(f'<div><span>{ROMAN[i]}.</span> {s["title"]} <i>({s["short"]}, {s["kind"]})</i></div>' for i, s in enumerate(RUN))}</div>
<div class="legend"><b>Legend</b>★ filled: a week mastered · ☆ hollow: not yet<br>Larger stars weigh more in the old exams<br>Level {P['lv']} · {P['xp']} XP · streak of {P['streak']} days · {P['tro']} decorations</div>
<div class="label">9 · Star atlas: each course a constellation, each lecture week a star that lights up, the run as a voyage line</div>'''
    page('c09.html', 'Atlas', css, body)

# ---------------------------------------------------------------- 10. Swiss grid
def c10():
    rows = ''.join(f'<tr><td class="n">0{i+1}</td><td><b>{s["title"]}</b></td><td>{s["short"]}</td><td>{s["kind"]}</td><td class="r">{(str(s["bounty"])+" XP") if s.get("bounty") else "—"}</td><td class="r">{"done" if s["done"] else ""}</td></tr>' for i, s in enumerate(RUN))
    bt = ''.join(f'<tr><td class="r">{b["xp"]}</td><td>{b["title"]}</td><td>{b["where"]}</td></tr>' for b in BOUNTIES[:6])
    css = '''body{background:#f3f2ee;color:#111;font-family:Archivo}
.g{position:absolute;inset:36px 48px;display:grid;grid-template-columns:repeat(12,1fr);column-gap:20px;align-content:start}
.nav{grid-column:1/13;display:flex;gap:32px;font-size:15px;font-weight:700;border-bottom:2px solid #111;padding-bottom:10px}
.nav span{color:#777}.nav .cur{color:#111;box-shadow:0 12px 0 -6px #e3000f}
.days{grid-column:1/5;margin-top:24px}.days b{display:block;font-weight:900;font-size:220px;line-height:.82;letter-spacing:-.06em;color:#e3000f}
.days span{display:block;font-size:16px;font-weight:700;margin-top:10px}
.who{grid-column:5/13;margin-top:30px;display:grid;grid-template-columns:repeat(4,1fr);column-gap:20px;border-top:1px solid #111}
.who div{padding-top:8px}.who b{display:block;font-size:44px;font-weight:900;letter-spacing:-.03em}.who span{font-size:13px}
.courses{grid-column:5/13;display:grid;grid-template-columns:repeat(3,1fr);column-gap:20px;margin-top:22px;border-top:1px solid #111}
.courses div{padding-top:8px}.courses span{display:block;font-size:14px}.courses b{font-size:44px;font-weight:900;letter-spacing:-.03em}.courses i{display:block;height:6px;background:#ddd;margin-top:6px}.courses i u{display:block;height:100%;background:#111}
h4{grid-column:1/13;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin-top:30px;border-top:2px solid #111;padding-top:6px}
table{border-collapse:collapse;font-size:15px;align-self:start}td{border-bottom:1px solid #bbb;padding:8px 10px 8px 0;vertical-align:top}.n{color:#e3000f;font-weight:900;width:44px}.r{text-align:right}
.run{grid-column:1/9}.bty{grid-column:9/13}
.label{position:absolute;left:48px;bottom:8px;font:12px Inter;color:#888}'''
    body = f'''<div class="g"><div class="nav">{''.join(f'<span{" class=cur" if i==0 else ""}>{t}</span>' for i, t in enumerate(TABS))}</div>
<div class="days"><b>{P['days']}</b><span>days to the first exam</span></div>
<div class="who"><div><b>{P['lv']}</b><span>level, {P['rank']}</span></div><div><b>{P['xp']}</b><span>XP, {P['to']} to level {P['lv']+1}</span></div><div><b>{P['streak']}</b><span>day streak</span></div><div><b>{P['tro']}</b><span>of {P['of']} trophies</span></div></div>
<div class="courses">{''.join(f'<div><b>{c["pct"]}%</b><span>{c["name"]}</span><i><u style="width:{c["pct"]}%"></u></i></div>' for c in COURSES)}</div>
<h4 style="grid-column:1/9">Today's run</h4><h4 style="grid-column:9/13">Bounties</h4>
<table class="run">{rows}</table><table class="bty">{bt}</table></div>
<div class="label">10 · Swiss grid: strict columns, rules instead of boxes, one red, type does all the work</div>'''
    page('c10.html', 'Swiss', css, body)

for f in (c06, c07, c08, c09, c10): f()
print('ok 6-10')
