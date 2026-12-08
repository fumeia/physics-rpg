# Campaign mockups 1-5. Shared data in data.py. Each page is 1280x800, its own art direction (no gradients, no pill buttons).
import json, os
from data import *

def page(name, title, css, body, extra_head=''):
    html = f'''<!doctype html><html><head><meta charset="utf-8"><title>{title}</title><link rel="stylesheet" href="fonts/fonts.css">{extra_head}
<style>*{{box-sizing:border-box;margin:0;padding:0}} html,body{{width:1280px;height:800px;overflow:hidden}} {css}</style></head><body>{body}</body></html>'''
    open(os.path.join(HERE, name), 'w').write(html)

# ---------------------------------------------------------------- 1. Lab notebook
def c01():
    checks = ''.join(f'''<li class="{ 'done' if s['done'] else ''}"><svg class="box" viewBox="0 0 30 30"><path d="M4 5 L26 4 L27 26 L5 27 Z" fill="none" stroke="#1d2a5a" stroke-width="2"/>{'<path d="M7 15 L13 22 L28 1" fill="none" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>' if s['done'] else ''}</svg>
      <span class="stamp {s['cid']}">{s['short']}</span><b>{s['title']}</b><em>{s['kind']}{(' · <u>bounty +'+str(s['bounty'])+' XP</u>') if s.get('bounty') else ''}</em></li>''' for s in RUN)
    tabs = ''.join(f'<div class="tab t{i}{" cur" if i==0 else ""}">{t}</div>' for i, t in enumerate(TABS))
    bounties = ''.join(f'<div class="wanted">WANTED<br><b>{b["title"]}</b><span>{b["where"]} · {b["xp"]} XP</span></div>' for b in BOUNTIES[:3])
    css = '''body{background:#3b3127;font-family:Kalam,cursive;color:#1d2a5a}
.book{position:absolute;left:40px;top:28px;width:1130px;height:744px;background:#f7f2e4;
 background-image:linear-gradient(#c9dbe8 1px,transparent 1px),linear-gradient(90deg,#c9dbe8 1px,transparent 1px);background-size:22px 22px;box-shadow:6px 8px 0 #251d16}
.book:before{content:'';position:absolute;left:92px;top:0;bottom:0;border-left:2px solid #d9706a}
.holes{position:absolute;left:18px;top:30px;display:grid;gap:42px}.holes i{display:block;width:22px;height:22px;border-radius:50%;background:#3b3127}
h1{position:absolute;left:120px;top:26px;font-family:Caveat;font-size:54px;font-weight:700;color:#1d2a5a}
h1 small{font-size:28px;font-weight:400;color:#6a5d4b;margin-left:12px}
.under{position:absolute;left:118px;top:92px}
.date{position:absolute;right:40px;top:40px;font-size:20px;color:#6a5d4b;text-align:right;line-height:1.2}
ol{position:absolute;left:120px;top:140px;width:600px;list-style:none;display:grid;gap:18px}
li{display:grid;grid-template-columns:36px auto 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;font-size:22px}
li .box{width:30px;height:30px;grid-row:span 2} li b{font-weight:700;font-size:23px} li em{grid-column:2/4;font-style:normal;font-size:17px;color:#6a5d4b}
li.done b{text-decoration:line-through;text-decoration-color:#c0392b;text-decoration-thickness:2px;color:#6a5d4b} li u{text-decoration-color:#c0392b;color:#a0281e}
.stamp{font-family:'Special Elite';font-size:13px;padding:1px 6px;border:2px solid;transform:rotate(-3deg);text-transform:uppercase;letter-spacing:.05em}
.stamp.qm{color:#2456a6}.stamp.ss{color:#1e7d55}.stamp.astro{color:#b0571a}
.margin{position:absolute;left:760px;top:140px;width:330px;font-size:19px;line-height:1.35}
.margin h3{font-family:Caveat;font-size:30px;font-weight:700;border-bottom:2px solid #1d2a5a;margin-bottom:6px}
.pencil{display:block;height:18px;width:280px;border:2px solid #1d2a5a;margin:6px 0 2px;background:repeating-linear-gradient(-45deg,#1d2a5a 0 2px,transparent 2px 7px) left/88% 100% no-repeat}
.tally{font-family:Caveat;font-size:34px;letter-spacing:2px}
.course{display:grid;grid-template-columns:60px 1fr 50px;gap:8px;align-items:center;margin:4px 0}
.course i{height:12px;border:1.5px solid #1d2a5a;display:block;background:repeating-linear-gradient(90deg,#1d2a5a 0 2px,transparent 2px 5px) left/var(--p) 100% no-repeat}
.wanteds{position:absolute;left:120px;bottom:40px;display:flex;gap:24px}
.wanted{font-family:'Special Elite';color:#a0281e;border:3px double #a0281e;padding:8px 12px;width:200px;font-size:14px;transform:rotate(var(--r,-2deg));line-height:1.3}
.wanted b{font-family:Kalam;font-size:18px;color:#1d2a5a;display:block;margin-top:2px}.wanted span{color:#6a5d4b}
.wanted:nth-child(2){--r:1.5deg}.wanted:nth-child(3){--r:-1deg}
.formula{position:absolute;right:46px;bottom:150px;font-size:24px;transform:rotate(-4deg);color:#2456a6}
.ring{position:absolute;right:60px;bottom:30px;width:140px;height:140px;border-radius:50%;border:7px solid rgba(120,80,40,.18);box-shadow:inset 0 0 0 3px rgba(120,80,40,.08)}
.tab{position:absolute;right:-118px;width:120px;height:62px;padding:8px 10px 0 18px;font-family:Caveat;font-size:24px;font-weight:700;color:#3b3127;box-shadow:3px 3px 0 #251d16}
.tab.cur{right:-132px;width:134px}
.t0{top:40px;background:#f5d76e}.t1{top:110px;background:#f2a7b8}.t2{top:180px;background:#a8dcb8}.t3{top:250px;background:#9fc7ee}.t4{top:320px;background:#d9c3f0}.t5{top:390px;background:#f4c08e}
.label{position:absolute;left:40px;bottom:4px;font:12px Inter;color:#cbb89c}'''
    body = f'''<div class="book"><div class="holes">{'<i></i>'*13}</div>
<h1>Today's run <small>Day −{P['days']} before the exams</small></h1>
<svg class="under" width="420" height="14"><path d="M2 8 C 80 2, 160 13, 240 6 S 380 4, 416 9" stroke="#c0392b" stroke-width="3" fill="none"/></svg>
<div class="date">Mon 7 Dec 2026<br>Lv {P['lv']} · {P['rank']}</div>
<ol>{checks}</ol>
<div class="margin"><h3>Me, so far</h3>Level {P['lv']} {P['rank']} · {P['xp']} XP<span class="pencil"></span><small>{P['to']} XP to level {P['lv']+1}</small>
<p style="margin-top:12px">Streak <span class="tally">{'|'*4}</span> days · {P['tro']} of {P['of']} trophies</p>
<h3 style="margin-top:14px">Done</h3>{''.join(f'<div class="course"><span>{c["short"]}</span><i style="--p:{c["pct"]}%"></i><b>{c["pct"]}%</b></div>' for c in COURSES)}</div>
<div class="formula">â |α⟩ = α |α⟩  ← use it!</div>
<div class="wanteds">{bounties}</div><div class="ring"></div>
{tabs}</div><div class="label">1 · Lab notebook: graph paper, ink checklist, sticky-note tabs, rubber-stamp bounties</div>'''
    page('c01.html', 'Lab notebook', css, body)

# ---------------------------------------------------------------- 2. 16-bit JRPG menu
def c02():
    win = 'background:#0b1a6b;border:4px solid #f4f4f4;outline:4px solid #000;box-shadow:inset 0 0 0 2px #000'
    party = ''.join(f'''<div class="mem"><div class="por">{SPR[c['spr']]}</div><div><b>{c['short'].upper()}</b><span>LV {c['lv']}</span>
      <div class="bar"><span>DONE</span><i><u style="width:{c['pct']}%"></u></i><em>{c['pct']}/100</em></div>
      <div class="bar mp"><span>KEPT</span><i><u style="width:{c['kept']}%"></u></i><em>{c['kept']}/100</em></div></div></div>''' for c in COURSES)
    menu = ''.join(f'<li{" class=cur" if i==0 else ""}>{t.upper()}</li>' for i, t in enumerate(['Run', 'Bounties', 'Status', 'Trophies', 'Dungeon', 'Extras', 'Stats']))
    css = f'''body{{background:#000;font-family:'Press Start 2P';color:#f4f4f4;image-rendering:pixelated}}
.bg{{position:absolute;inset:0;background:#000 url("data:image/svg+xml;utf8,{STARS_SVG}")}}
.w{{position:absolute;{win};padding:18px}}
.menu{{left:40px;top:40px;width:250px;height:420px}} .menu ul{{list-style:none;display:grid;gap:26px;margin-top:6px}} .menu li{{font-size:16px;padding-left:30px;position:relative}}
.menu li.cur:before{{content:'';position:absolute;left:0;top:-2px;width:20px;height:20px;background:url("data:image/svg+xml;utf8,{HAND_SVG}") no-repeat;background-size:contain;animation:b .6s steps(2) infinite}}
.party{{left:320px;top:40px;width:560px;height:420px;display:grid;gap:22px;align-content:start}}
.mem{{display:grid;grid-template-columns:90px 1fr;gap:16px;align-items:center}} .por{{width:84px;height:84px;background:#000;border:3px solid #f4f4f4;display:grid;place-items:center}}
.mem b{{font-size:14px}} .mem span{{font-size:10px;color:#9fe0ff;margin-left:14px}}
.bar{{display:grid;grid-template-columns:54px 1fr 90px;gap:8px;align-items:center;margin-top:10px;font-size:10px}} .bar span{{color:#ffd84a;margin:0}}
.bar i{{height:12px;background:#000;border:2px solid #f4f4f4;display:block}} .bar u{{display:block;height:100%;background:#43d35a}} .bar.mp u{{background:#4aa3ff}} .bar em{{font-style:normal}}
.gold{{left:910px;top:40px;width:330px;height:200px;font-size:12px;line-height:2.4}} .gold b{{color:#ffd84a}}
.lvl{{left:910px;top:270px;width:330px;height:190px;font-size:11px;line-height:2.2}} .lvl .xp{{height:14px;border:2px solid #f4f4f4;background:#000;margin:6px 0}} .lvl .xp i{{display:block;height:100%;width:94%;background:#ffd84a}}
.dia{{left:40px;top:500px;width:1200px;height:250px;font-size:15px;line-height:2.1;display:grid;grid-template-columns:120px 1fr;gap:24px}}
.dia .sp{{width:110px;height:110px;display:grid;place-items:center;border:3px solid #f4f4f4;background:#3a0b0b}} .dia .sp svg{{width:100px;height:100px}}
.dia p b{{color:#ffd84a}} .dia .opts{{display:flex;gap:46px;margin-top:10px;font-size:13px}} .dia .opts span:first-child:before{{content:'▶ ';color:#ffd84a}}
@keyframes b{{50%{{transform:translateX(4px)}}}}
.label{{position:absolute;left:40px;bottom:12px;font:12px Inter;color:#6a7bb8}}'''
    body = f'''<div class="bg"></div>
<div class="w menu"><ul>{menu}</ul></div>
<div class="w party">{party}</div>
<div class="w gold">DAYS LEFT <b>{P['days']}</b><br>XP <b>{P['xp']}</b><br>STREAK <b>{P['streak']}</b><br>TROPHIES <b>{P['tro']}/{P['of']}</b></div>
<div class="w lvl">{P['rank'].upper()} LV {P['lv']}<div class="xp"><i></i></div>NEXT LV: {P['to']} XP<br>RUN 1/4 · BOUNTIES 6</div>
<div class="w dia"><div class="sp">{SPR['sheet0']}</div><div><p>The <b>SHEET WARDEN</b> of COHERENT STATES blocks the way!<br>Sheet 7, question 3. Bounty: <b>120 XP</b>, +60 for a clean kill.</p>
<div class="opts"><span>FIGHT</span><span>SIDE QUEST</span><span>FLEE</span></div></div></div>
<div class="label">2 · 16-bit menu: framed windows, pointing hand, the three courses as your party (done = HP, still remembered = MP)</div>'''
    page('c02.html', '16-bit', css, body)

# ---------------------------------------------------------------- 3. Blueprint
def c03():
    rows = ''.join(f'''<g transform="translate(0,{i*92})"><text x="0" y="16" class="t">{c['name'].upper()}</text>
      <line x1="0" y1="40" x2="520" y2="40" class="l"/><rect x="0" y="30" width="{520*c['pct']/100}" height="20" class="f"/>
      <line x1="0" y1="64" x2="{520*c['pct']/100}" y2="64" class="d" marker-start="url(#a)" marker-end="url(#a)"/><text x="{260*c['pct']/100}" y="80" class="s" text-anchor="middle">{c['pct']} %</text>
      <line x1="{520*c['pct']/100}" y1="26" x2="{520*c['pct']/100}" y2="70" class="l"/></g>''' for i, c in enumerate(COURSES))
    callouts = ''.join(f'''<div class="co"><span class="bal">{i+1}</span><div><b>{s['title']}</b><em>{s['short']} · {s['kind']}{(' · bounty '+str(s['bounty'])+' XP') if s.get('bounty') else ''}</em></div></div>''' for i, s in enumerate(RUN))
    zones = ''.join(f'<span style="left:{40+i*200}px">{i+1}</span>' for i in range(6))
    css = '''body{background:#16477f;color:#eaf4ff;font-family:'Share Tech Mono'}
.sheet{position:absolute;inset:18px;border:2px solid #eaf4ff;background-image:linear-gradient(rgba(234,244,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(234,244,255,.09) 1px,transparent 1px);background-size:20px 20px}
.inner{position:absolute;inset:16px;border:1px solid #eaf4ff}
.zones span{position:absolute;top:-16px;font-size:11px}
.tabs{position:absolute;left:30px;top:26px;display:flex;gap:0;font-family:'Barlow Condensed';font-weight:600;font-size:17px;letter-spacing:.08em}
.tabs span{border:1px solid #eaf4ff;padding:4px 14px;margin-right:-1px}.tabs .cur{background:#eaf4ff;color:#16477f}
h1{position:absolute;left:30px;top:74px;font-family:'Barlow Condensed';font-weight:800;font-size:40px;letter-spacing:.06em}
.draw{position:absolute;left:30px;top:150px} .t{fill:#eaf4ff;font:600 15px 'Barlow Condensed';letter-spacing:.1em} .s{fill:#eaf4ff;font:14px 'Share Tech Mono'}
.l{stroke:#eaf4ff;stroke-width:1} .d{stroke:#eaf4ff;stroke-width:1} .f{fill:none;stroke:#eaf4ff;stroke-width:1.5;stroke-dasharray:0}
.f{fill:rgba(234,244,255,.18)}
.callouts{position:absolute;left:640px;top:140px;width:560px;display:grid;gap:16px}
.co{display:grid;grid-template-columns:44px 1fr;gap:12px;align-items:center;border-bottom:1px dashed rgba(234,244,255,.5);padding-bottom:10px}
.bal{width:38px;height:38px;border:1.5px solid #eaf4ff;border-radius:50%;display:grid;place-items:center;font-size:18px}
.co b{font-family:'Barlow Condensed';font-size:22px;font-weight:600;letter-spacing:.03em;display:block}.co em{font-style:normal;font-size:13px;opacity:.85}
.note{position:absolute;left:30px;top:460px;width:560px;font-size:13px;line-height:1.6;opacity:.9}
.tb{position:absolute;right:16px;bottom:16px;display:grid;grid-template-columns:130px 130px 130px 130px;border-left:1px solid #eaf4ff;border-top:1px solid #eaf4ff;font-size:11px}
.tb div{border-right:1px solid #eaf4ff;border-bottom:1px solid #eaf4ff;padding:5px 8px;min-height:44px}.tb b{display:block;font-family:'Barlow Condensed';font-size:20px;font-weight:600}
.tb .w2{grid-column:span 2}
.label{position:absolute;left:40px;bottom:2px;font:12px Inter;color:#8fb3dd}'''
    body = f'''<div class="sheet"><div class="inner"><div class="zones">{zones}</div>
<div class="tabs"><span class="cur">A1 TODAY</span><span>A2 PROGRESS</span><span>A3 TROPHIES</span><span>A4 DUNGEON</span><span>A5 EXTRAS</span><span>A6 STATS</span></div>
<h1>GENERAL ARRANGEMENT · EXAM PREPARATION</h1>
<svg class="draw" width="560" height="300"><defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 2 L10 5 L0 8" fill="none" stroke="#eaf4ff"/></marker></defs>{rows}</svg>
<div class="callouts">{callouts}</div>
<div class="note">NOTES:<br>1. ALL DIMENSIONS IN PER CENT OF CARDS PASSED.<br>2. ITEM 1 IS A SHEET QUESTION UNDER BOUNTY. A CLEAN KILL (NO HINTS) PAYS +50 %.<br>3. TOLERANCE ON EXAM DATE: NONE.</div>
<div class="tb"><div class="w2">PROJECT<b>EXAMS WS 26/27</b></div><div>SHEET<b>1 OF 6</b></div><div>SCALE<b>1:1</b></div>
<div>DRAWN BY<b>LV {P['lv']} {P['rank'].upper()}</b></div><div>DAYS TO EXAM<b>{P['days']}</b></div><div>XP<b>{P['xp']}</b></div><div>STREAK<b>{P['streak']} D</b></div></div>
</div></div><div class="label">3 · Blueprint: technical drawing, dimension lines for progress, numbered callouts for the run, title block for the player</div>'''
    page('c03.html', 'Blueprint', css, body)

# ---------------------------------------------------------------- 4. Instrument panel
def dial(label, v):
    import math
    a = -120 + 240 * v / 100; r = math.radians(a - 90)
    ticks = ''.join(f'<line x1="{80+60*math.cos(math.radians(-210+24*i))}" y1="{86+60*math.sin(math.radians(-210+24*i))}" x2="{80+(52 if i%5 else 46)*math.cos(math.radians(-210+24*i))}" y2="{86+(52 if i%5 else 46)*math.sin(math.radians(-210+24*i))}" stroke="#1a1a1a" stroke-width="{2 if i%5==0 else 1}"/>' for i in range(11))
    return f'''<div class="meter"><svg viewBox="0 0 160 120" width="200" height="150"><rect x="2" y="2" width="156" height="116" fill="#f3ecd6" stroke="#1a1a1a" stroke-width="3"/>
    <path d="M {80+60*math.cos(math.radians(-210))} {86+60*math.sin(math.radians(-210))} A 60 60 0 0 1 {80+60*math.cos(math.radians(30))} {86+60*math.sin(math.radians(30))}" fill="none" stroke="#1a1a1a"/>
    <path d="M {80+60*math.cos(math.radians(6))} {86+60*math.sin(math.radians(6))} A 60 60 0 0 1 {80+60*math.cos(math.radians(30))} {86+60*math.sin(math.radians(30))}" fill="none" stroke="#c1121f" stroke-width="5"/>
    {ticks}<text x="80" y="70" text-anchor="middle" font-family="Barlow Condensed" font-weight="600" font-size="13">{label}</text><text x="80" y="108" text-anchor="middle" font-family="Barlow Condensed" font-size="11">% DONE</text>
    <line x1="80" y1="86" x2="{80+56*math.cos(r)}" y2="{86+56*math.sin(r)}" stroke="#c1121f" stroke-width="2.5"/><circle cx="80" cy="86" r="6" fill="#1a1a1a"/></svg></div>'''
def c04():
    import math
    nix = lambda s: ''.join(f'<span class="nx"><b>{ch}</b></span>' for ch in s)
    sw = ''.join(f'''<div class="sw"><div class="lamp {'on' if s['done'] else ''}"></div><svg viewBox="0 0 40 70" width="40" height="70"><rect x="6" y="20" width="28" height="30" fill="#2a2a2a"/><circle cx="20" cy="35" r="9" fill="#bbb" stroke="#222" stroke-width="2"/><line x1="20" y1="35" x2="20" y2="{4 if s['done'] else 66}" stroke="#ddd" stroke-width="7" stroke-linecap="round"/></svg><div class="dymo">{s['title'].upper()}</div><small>{s['short']} · {s['kind']}</small></div>''' for s in RUN)
    pos = ['TODAY', 'PROGRESS', 'TROPHIES', 'DUNGEON', 'EXTRAS', 'STATS']
    knob_lbl = ''.join(f'<text x="{110+92*math.cos(math.radians(-150+60*i))}" y="{110+92*math.sin(math.radians(-150+60*i))+4}" text-anchor="middle" font-family="Barlow Condensed" font-weight="600" font-size="13" fill="#1a1a1a">{p}</text>' for i, p in enumerate(pos))
    css = '''body{background:#2b2622;font-family:'Barlow Condensed';color:#1a1a1a}
.panel{position:absolute;left:30px;top:24px;width:1220px;height:750px;background:#e4dcc4;border:3px solid #111;box-shadow:inset 0 0 0 10px #d4cbb0,inset 0 0 0 12px #111}
.screw{position:absolute;width:18px;height:18px;border-radius:50%;background:#b9b19a;border:2px solid #555}.screw:after{content:'';position:absolute;left:2px;top:6px;width:10px;height:2px;background:#555;transform:rotate(30deg)}
.title{position:absolute;left:50px;top:36px;font-weight:800;font-size:28px;letter-spacing:.2em}.title small{font-weight:400;font-size:14px;letter-spacing:.1em;margin-left:14px}
.meters{position:absolute;left:50px;top:90px;display:flex;gap:26px}
.nix{position:absolute;right:56px;top:90px;text-align:right}.nixrow{display:flex;gap:6px;justify-content:flex-end;margin-bottom:4px}
.nx{width:46px;height:74px;background:#141210;border:2px solid #111;display:grid;place-items:center}
.nx b{font:400 54px 'Share Tech Mono';color:#ff8a24;text-shadow:0 0 6px #ff6a00,0 0 14px #ff6a00}
.cap{font-weight:600;font-size:13px;letter-spacing:.14em;margin:2px 0 12px}
.knob{position:absolute;left:920px;top:330px}
.sws{position:absolute;left:50px;top:340px;display:flex;gap:22px}
.sw{width:180px;display:grid;justify-items:center;gap:8px;text-align:center}
.lamp{width:26px;height:26px;border-radius:50%;background:#5a1d1d;border:3px solid #222}.lamp.on{background:#4ade4a;box-shadow:0 0 12px #4ade4a}
.dymo{background:#111;color:#f2f2f2;font:600 13px 'Barlow Condensed';letter-spacing:.1em;padding:4px 8px;transform:rotate(-1deg);max-width:180px;line-height:1.25}
.sw small{font-size:13px;letter-spacing:.06em}
.bounty{position:absolute;left:50px;top:620px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;width:1100px}
.bounty .dymo{background:#b3121f}
.plate{position:absolute;left:50px;top:560px;font-weight:600;letter-spacing:.14em;font-size:14px}
.label{position:absolute;left:40px;bottom:0;font:12px Inter;color:#8a8070}'''
    body = f'''<div class="panel">{''.join(f'<i class="screw" style="left:{x}px;top:{y}px"></i>' for x in (14, 1180) for y in (14, 710))}
<div class="title">STUDY CONSOLE MK VI<small>{P['rank'].upper()} · LEVEL {P['lv']}</small></div>
<div class="meters">{''.join(dial(c['short'].upper(), c['pct']) for c in COURSES)}</div>
<div class="nix"><div class="nixrow">{nix(str(P['days']))}</div><div class="cap">DAYS TO FIRST EXAM</div><div class="nixrow">{nix(str(P['xp']))}</div><div class="cap">EXPERIENCE · {P['to']} TO NEXT LEVEL</div></div>
<div class="sws">{sw}</div>
<svg class="knob" width="230" height="230"><circle cx="110" cy="110" r="66" fill="#1a1a1a"/><circle cx="110" cy="110" r="56" fill="#2e2e2e" stroke="#111" stroke-width="3"/>
<line x1="110" y1="110" x2="{110+50*math.cos(math.radians(-150))}" y2="{110+50*math.sin(math.radians(-150))}" stroke="#eee" stroke-width="5"/>{knob_lbl}</svg>
<div class="plate">TODAY'S RUN · FLIP A SWITCH TO START A STOP</div>
<div class="bounty"><span class="dymo">BOUNTIES</span>{''.join(f'<span class="dymo" style="background:#f2f2f2;color:#111">{b["title"].upper()} · {b["xp"]}</span>' for b in BOUNTIES[:4])}</div>
</div><div class="label">4 · Instrument panel: enamel faceplate, meters per course, nixie tubes, a rotary selector instead of tabs, Dymo labels</div>'''
    page('c04.html', 'Console', css, body)

# ---------------------------------------------------------------- 5. Constructivist poster
def c05():
    stops = ''.join(f'<div class="st"><b>{i+1}</b><div><span>{s["short"]} · {s["kind"]}</span>{s["title"]}</div></div>' for i, s in enumerate(RUN))
    nav = ''.join(f'<div class="nv{" cur" if i==0 else ""}">{t}</div>' for i, t in enumerate(TABS))
    css = """body{background:#ece3cf;font-family:Oswald;color:#111;overflow:hidden}
.band{position:absolute;left:-60px;top:430px;width:1520px;height:150px;background:#c8102e;transform:rotate(-12deg);transform-origin:left top;display:flex;align-items:center;padding-left:150px}
.st{display:flex;gap:12px;align-items:center;width:290px;padding:0 16px;border-left:3px solid #ece3cf;font-size:21px;font-weight:700;text-transform:uppercase;line-height:1.05;color:#ece3cf}
.st b{font-family:Anton;font-size:80px;line-height:.8;color:#111}.st span{display:block;font-size:12px;letter-spacing:.14em;font-weight:400;margin-bottom:5px}
.circle{position:absolute;right:50px;bottom:40px;width:330px;height:330px;border-radius:50%;background:#111;display:grid;place-items:center;text-align:center;color:#ece3cf}
.circle b{font-family:Anton;font-size:190px;line-height:.9}.circle small{display:block;font-weight:700;font-size:18px;letter-spacing:.24em;margin-top:-6px}
.nav{position:absolute;left:40px;top:40px}
.nv{font-family:Anton;font-size:34px;line-height:1.08;text-transform:uppercase;color:#111}
.nv.cur{color:#c8102e}.nv.cur:after{content:'';display:inline-block;margin-left:12px;border-left:24px solid #111;border-top:14px solid transparent;border-bottom:14px solid transparent;vertical-align:4px}
.lv{position:absolute;left:300px;top:46px;background:#111;color:#ece3cf;padding:10px 22px;transform:rotate(-4deg);font-family:Anton;font-size:40px;letter-spacing:.04em}
.lv small{display:block;font-family:Oswald;font-size:16px;letter-spacing:.2em}
.courses{position:absolute;left:40px;bottom:46px;display:flex;gap:46px;align-items:flex-end}
.cs{font-family:Anton;font-size:96px;line-height:.85}.cs small{display:block;font-family:Oswald;font-size:16px;font-weight:700;letter-spacing:.2em}
.cs i{display:block;height:14px;background:#c8102e;margin-top:8px}
.slogan{position:absolute;right:40px;top:40px;width:440px;text-align:right;font-family:Anton;font-size:44px;line-height:1;text-transform:uppercase}
.slogan em{color:#c8102e;font-style:normal}
.label{position:absolute;left:40px;bottom:10px;font:12px Inter;color:#7a6e58}"""
    body = f"""<div class="band">{stops}</div><div class="circle"><div><b>{P['days']}</b><small>DAYS TO THE EXAM</small></div></div>
<div class="nav">{nav}</div><div class="lv">LEVEL {P['lv']} · {P['rank'].upper()}<small>{P['xp']} XP · STREAK {P['streak']} DAYS</small></div>
<div class="courses">{''.join(f'<div class="cs">{c["pct"]}<small>{c["short"].upper()} %</small><i style="width:{c["pct"]*1.6}px"></i></div>' for c in COURSES)}</div>
<div class="slogan">Six bounties <em>wanted.</em><br>Coherent states: 120 XP</div>
<div class="label">5 · Constructivist poster: red, black and paper; giant numbers; the run on a diagonal band; tabs as a stack of words</div>"""
    page('c05.html', 'Poster', css, body)

for f in (c01, c02, c03, c04, c05): f()
print('ok 1-5')
