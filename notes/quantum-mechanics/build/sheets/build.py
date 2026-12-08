"""Build game/content/qm/sheets.json from qm_sheets_*.py: every question of the QM I exercise sheets as an encounter
(derive type, flag sheet) in its room, with the related encounters of the game for the two-way links.
Run: python3 build.py"""
import os, glob, importlib, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from qm_sheet_lib import ROMAN, build
from qm_primers import PRIMERS
try: from qm_hints import HINTS
except ImportError: HINTS = {}
try: from qm_explain import EXPLAIN  # plain-words explanation of each reference step
except ImportError: EXPLAIN = {}
for f in sorted(glob.glob(os.path.join(HERE, 'qm_sheets_*.py'))):
    importlib.import_module(os.path.basename(f)[:-3])
build(os.path.join(HERE, '../../../../game/content/qm/sheets.json'), prefix='qm', title='QM I exercise sheets',
      note='The HS25 sheets of Prof. Gaberdiel, used again this year, with the HS26 changes (sheet 2 Q4, sheet 7 Q1 and sheet 9 Q2, Q3, Q5, Q6 are new; the numbering follows the HS26 sheets). Due dates are last year\'s Wednesday dates moved to this year\'s Monday hand-ins (+362 days); each question opens with links to the lessons and exercises of the game that belong to it.',
      source=lambda s, q: {'file': f"materials/quantum-mechanics/exercises/Exercises {s['n']}.pdf", 'where': f"Exercise sheet {ROMAN[s['n']]}, Question {q['q']}" + (f" of the HS25 file (it is Question {q['num']} on this year's HS26 sheet, which added new questions before it)" if q.get('num') and q['num'] != q['q'] else '') + f"; official solution: Solutions {s['n']}.pdf"},
      primers=PRIMERS, hints=HINTS, explain=EXPLAIN, due_shift_days=362)
