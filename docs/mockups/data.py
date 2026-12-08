import json, os, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
SPR = json.load(open(os.path.join(HERE, 'sprites.json')))
P = dict(lv=6, rank='Postdoc', xp=4932, to=48, streak=4, tro=20, of=80, days=39)
COURSES = [dict(cid='qm', name='Quantum Mechanics', short='QM', pct=67, kept=58, lv=7, spr='calc0'),
           dict(cid='ss', name='Solid State Physics', short='Solid', pct=52, kept=44, lv=5, spr='calc1'),
           dict(cid='astro', name='Astrophysics', short='Astro', pct=65, kept=61, lv=6, spr='calc2')]
RUN = [dict(cid='qm', short='QM', kind='sheet 7 Q3', title='Coherent states', bounty=120, done=True),
       dict(cid='ss', short='Solid', kind='theory, week 6', title='Bloch theorem and band gaps', done=False),
       dict(cid='qm', short='QM', kind='formula forge', title='16 formulas due', done=False),
       dict(cid='astro', short='Astro', kind='exam boss, HS24 winter', title='The constant-density star', done=False)]
BOUNTIES = [dict(title='Coherent states', where='QM sheet 7 Q3', xp=120), dict(title='Reciprocal lattice of BCC and FCC', where='Solid sheet 2 Q1', xp=105),
            dict(title='3D powder diffraction', where='Solid sheet 3 Q1', xp=105), dict(title='Phonons and elasticity', where='Solid sheet 4 Q1', xp=105),
            dict(title='Debye density of states', where='Solid sheet 5 Q1', xp=105), dict(title='Debye model in 2D', where='Solid sheet 5 Q2', xp=105)]
TABS = ['Today', 'Progress', 'Trophies', 'Dungeon', 'Extras', 'Stats']
def _svg(s): return urllib.parse.quote(s)
import random
_r = random.Random(4)
STARS_SVG = _svg('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800">' + ''.join(f'<rect x="{_r.randint(0,1279)}" y="{_r.randint(0,799)}" width="{_r.choice([2,2,2,4])}" height="{_r.choice([2,2,4])}" fill="#{_r.choice(["ffffff","9fd0ff","ffe08a"])}"/>' for _ in range(160)) + '</svg>')
HAND_SVG = _svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" shape-rendering="crispEdges"><path d="M0 3h6v1h2v1h1v3h-1v1H3V8H2V7H1V5H0z" fill="#fff" stroke="#000" stroke-width=".6"/></svg>')
