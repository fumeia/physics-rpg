#!/usr/bin/env python3
"""Study notifications through ntfy (https://ntfy.sh or your own ntfy server).

Reads the saved profile and the game's content on the server, works out what is worth doing next (due respawns, the guided route,
the daily goal, the streak, the exam countdown) and sends a short message that names the exact exercise. Tapping it opens that
exercise in the game (?open=<id>, ?quick=1).

  notify.py --slot auto          # what the timer runs: morning / midday / evening (Sunday evening = week in review)
  notify.py --slot morning --dry-run      # print instead of sending
  notify.py --test               # send a test message
  notify.py --json               # the facts and every slot's message as JSON (used by the tests)

Settings come from environment variables (deploy/notify-setup.sh writes /etc/physics-rpg/notify.env):
  NTFY_TOPIC (required), NTFY_URL (default https://ntfy.sh), NTFY_TOKEN (optional access token), GAME_URL (for the tap links),
  PHYSICS_RPG_PROFILES (folder with the profile files), PHYSICS_RPG_PROFILE (default "default"), NOTIFY_TZ (default Europe/Zurich),
  NOTIFY_STATE (file that remembers what was sent today), NOTIFY_QUIET_MINUTES (optional, default 0: stay silent this long after you last used the game).

The logic mirrors game/src/main.js (nextRouteStep, routeDone, quickIds), game/src/store.js (streak, freeze) and missions.js
(examPlan); test/notify-parity.mjs checks that the browser and this script agree.
"""
import argparse, datetime as dt, json, math, os, random, re, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '..', 'game')
CONTENT = os.path.join(GAME, 'content')
COURSES = [('qm', 'Quantum Mechanics'), ('solid-state', 'Solid State'), ('astrophysics', 'Astrophysics')]
TYPE_NAME = {'lesson': 'Lesson', 'quiz': 'Quiz', 'derive': 'Derivation', 'calc': 'Calculation fight', 'lab': 'Experiment', 'predict-observe': 'Station', 'boss': 'Exam problem'}
EST = {'lesson': 10, 'quiz': 8, 'derive': 15, 'calc': 15, 'lab': 12, 'predict-observe': 10, 'boss': 30, 'sandbox': 5}
GOALS = {'light': 10, 'normal': 20, 'intense': 40}
GOAL_EXERCISES = {'light': 2, 'normal': 4, 'intense': 8}   # the daily goal is reached by minutes on exercises OR by this many finished exercises
GUIDE_SKIP = ('sandbox', 'boss')


# ------------------------------------------------------------------ content (same shape the game builds in boot())
def core(e):
    """The core of a room (main.js core): opens doors, fills progress; book exercises are optional extra practice."""
    return e['type'] != 'sandbox' and not e.get('book') and not e.get('sim') and not e.get('sheet')


def load_content():
    jl = lambda *p: json.load(open(os.path.join(CONTENT, *p), encoding='utf-8'))
    labs = []
    for f in ('labs', 'labs-qm', 'labs-solid-state', 'labs-astrophysics'):
        try: labs += jl(f + '.json')['labs']
        except (OSError, ValueError, KeyError): pass
    catalog = []
    for cid, _ in COURSES:
        idx = jl(cid, 'index.json')
        rooms = []
        for slug in idx['rooms']:
            r = jl(cid, slug + '.json'); r['slug'] = slug; rooms.append(r)
        for l in labs:
            lc, ls = l['room'].split('/')
            if lc != cid: continue
            r = next((x for x in rooms if x['slug'] == ls), None)
            if not r: continue
            at = 0
            for i, e in enumerate(r['encounters']):
                if e['type'] == 'lesson': at = i + 1
            r['encounters'].insert(at, l['enc'])
        sheet_files = []
        for f in idx.get('extras', []):  # collections placed into rooms, e.g. the textbook exercises (main.js boot)
            try:
                x = jl(cid, f)
                for it in x.get('items', []) + [{'room': q['room'], 'enc': q['enc']} for sh in x.get('sheets', []) for q in sh['questions'] if 'enc' in q]:
                    r = next((y for y in rooms if y['slug'] == it['room']), None)
                    if r: r['encounters'].append(it['enc'])
                if x.get('sheets'): sheet_files.append(x)
            except (OSError, ValueError, KeyError): pass
        # sheets that reuse existing exercises ("ref", the astro Choudhuri plan): point them at the encounter, as main.js does
        known = {e['id']: e for r in rooms for e in r['encounters']}
        for x in sheet_files:
            for sh in x['sheets']:
                sh['questions'] = [q for q in sh['questions'] if 'enc' in q or q.get('ref') in known]
                for q in sh['questions']:
                    if 'enc' not in q: q['enc'] = known[q['ref']]; q['enc']['sheet'] = True
        catalog.append({'id': cid, 'region': idx.get('region', cid), 'rooms': rooms})
    index = {}
    for c in catalog:
        for r in c['rooms']:
            for e in r['encounters']: index[e['id']] = {'course': c['id'], 'room': r, 'enc': e}
    route = jl('path.json')['route']
    return {'catalog': catalog, 'index': index, 'route': route}


def exam_date():
    try: return re.search(r"EXAM_DATE\s*=\s*'(\d{4}-\d{2}-\d{2})'", open(os.path.join(GAME, 'src', 'missions.js'), encoding='utf-8').read()).group(1)
    except (OSError, AttributeError): return '2027-01-15'


# ------------------------------------------------------------------ progress (mirrors store.js)
def week_key(date):
    y, m, d = map(int, date.split('-'))
    t = dt.date(y, m, d); t = t - dt.timedelta(days=t.weekday()) + dt.timedelta(days=3)  # the Thursday of this week decides the year
    first = dt.date(t.year, 1, 4)
    wk = 1 + round(((t - first).days - 3 + first.weekday()) / 7)
    return f'{t.year}-W{wk:02d}'


class Progress:
    def __init__(self, state, content, now):
        self.s, self.c, self.now = state or {}, content, now
        self.today = now.date().isoformat()
        self.yesterday = (now.date() - dt.timedelta(days=1)).isoformat()
        self.before = (now.date() - dt.timedelta(days=2)).isoformat()

    flags = property(lambda self: self.s.get('flags') or {})
    def solved(self, id): return bool((self.s.get('solved') or {}).get(id))
    def passed(self, id): x = (self.s.get('solved') or {}).get(id); return bool(x) and not x.get('failed')
    def locked(self, e): return bool(e.get('requires')) and not self.passed(e['requires'])
    def settings(self): return self.flags.get('settings') or {}
    def goal_min(self): return GOALS.get(self.settings().get('goal'), GOALS['normal'])
    def goal_ex(self): return GOAL_EXERCISES.get(self.settings().get('goal'), GOAL_EXERCISES['normal'])
    def active_sec(self, date):  # seconds actively working on exercises (the game's active study time); days before the first measurement use the older numbers
        f = self.flags; since = f.get('active-since')
        return ((f.get('active') or {}).get(date) or 0) if since and date >= since else ((f.get('study') or {}).get(date) or 0)
    def study_min(self, date): return int(self.active_sec(date) / 60 + 0.5)          # the week view rounds half up, like JavaScript's Math.round
    def minutes_today(self): return int(self.active_sec(self.today) // 60)           # the daily goal counts whole minutes
    def _day(self, ms): return dt.datetime.fromtimestamp(ms / 1000, self.now.tzinfo).date().isoformat()
    def finished_today(self):  # distinct exercises finished today, passed or not (the game's Today list without missions)
        log = [e for e in (self.flags.get('activity') or []) if self._day(e.get('t', 0)) == self.today]
        seen_all = {e.get('id') for e in log}; ids = {e['id'] for e in log if not e.get('mission')}
        for id, v in (self.s.get('solved') or {}).items():
            at = v.get('at') or 0
            if id not in seen_all and id in self.c['index'] and at and self._day(at) == self.today: ids.add(id)
        return len(ids)
    def goal_reached(self): return self.minutes_today() >= self.goal_min() or self.finished_today() >= self.goal_ex()
    def missions_done(self, date): return len(((self.s.get('missions') or {}).get(date) or {}).get('done') or {})
    def updated(self): return (self.s.get('updated') or 0) / 1000

    def due(self):
        ms = self.now.timestamp() * 1000
        rows = [(r.get('due', 0), id) for id, r in (self.s.get('reviews') or {}).items() if r.get('due', 0) <= ms and id in self.c['index']]
        return [id for _, id in sorted(rows, key=lambda r: r[0])]  # most overdue first (stable: ties keep the saved order, like the game)

    def freeze_available(self, date): return ((self.s.get('freeze') or {}).get('week') or '') != week_key(date)

    def streak(self):
        st = self.s.get('streak') or {'last': None, 'count': 0}
        if st.get('last') in (self.today, self.yesterday): return {'count': st['count'], 'alive': True, 'saved': False, 'today': st['last'] == self.today}
        if st.get('last') == self.before and self.freeze_available(self.today): return {'count': st['count'], 'alive': True, 'saved': True, 'today': False}
        return {'count': 0, 'alive': False, 'saved': False, 'today': False}

    # ---- the guided route (main.js nextRouteStep / routeDone)
    def route_done(self, room):
        es = [e for e in room['encounters'] if e['type'] not in ('sandbox', 'boss', 'lab') and core(e)]
        return not es or sum(1 for e in es if self.passed(e['id'])) / len(es) >= 0.75

    def find_room(self, key):
        c, slug = key.split('/')
        for course in self.c['catalog']:
            if course['id'] == c:
                for r in course['rooms']:
                    if r['slug'] == slug: return course, r
        return None, None

    def next_step(self):
        for item in self.c['route']:
            course, room = self.find_room(item['key'])
            if not room or self.route_done(room): continue
            enc = next((e for e in room['encounters'] if e['type'] not in GUIDE_SKIP and core(e) and not self.solved(e['id']) and not self.locked(e)), None) \
                or next((e for e in room['encounters'] if core(e) and not self.passed(e['id']) and not self.locked(e)), None)
            return {'key': item['key'], 'course': course['id'], 'room': room, 'enc': enc}
        return None

    def exam_plan(self):
        total = done = 0
        for c in self.c['catalog']:
            for r in c['rooms']:
                for e in r['encounters']:
                    if core(e):
                        total += 1; done += self.passed(e['id'])
        # per-course exam dates from the game's settings (flags.examDates); the first one still ahead counts, else the fallback date
        dates = [v for v in (self.flags.get('examDates') or {}).values() if isinstance(v, str) and re.match(r'^\d{4}-\d{2}-\d{2}$', v)] or [exam_date()]
        ahead = [x for x in ((dt.date(*map(int, v.split('-'))) - self.now.date()).days for v in dates) if x >= 0]
        days = min(ahead) if ahead else 0; left = total - done
        return {'days': days, 'total': total, 'done': done, 'left': left, 'perDay': math.ceil(left / days) if days > 0 else left}

    def weak_rooms(self, limit=2):
        score = {}
        idx = self.c['index']; nowms = self.now.timestamp() * 1000
        for m in self.flags.get('errlog') or []:
            ref = idx.get(m.get('encId'))
            if ref and m.get('open'): k = f"{ref['course']}/{ref['room']['slug']}"; score[k] = score.get(k, 0) + max(0.3, 1 - (nowms - m.get('t', 0)) / (60 * 86400000))
        for id, r in (self.s.get('reviews') or {}).items():
            ref = idx.get(id)
            if ref: k = f"{ref['course']}/{ref['room']['slug']}"; score[k] = score.get(k, 0) + 1 + 0.5 * (r.get('fails') or 1)
        return [k for k, _ in sorted(score.items(), key=lambda kv: -kv[1])[:limit]]

    def week(self):
        days = [(self.now.date() - dt.timedelta(days=6 - i)).isoformat() for i in range(7)]
        minutes = [self.study_min(d) for d in days]; cutoff = (self.now.timestamp() - 7 * 86400) * 1000; idx = self.c['index']
        ex = sum(1 for id, v in (self.s.get('solved') or {}).items() if id in idx and v.get('at', 0) >= cutoff and not v.get('failed'))
        courses = []
        for c in self.c['catalog']:
            allx = [e for r in c['rooms'] for e in r['encounters'] if core(e)]
            courses.append({'id': c['id'], 'passed': sum(1 for e in allx if self.passed(e['id'])), 'total': len(allx)})
        return {'minutes': sum(minutes), 'studied': sum(1 for x in minutes if x > 0), 'exercises': ex, 'missions': sum(self.missions_done(d) for d in days), 'courses': courses}

    def quick_ids(self):
        out = []
        est = lambda id: EST.get(self.c['index'][id]['enc']['type'], 10)
        mins = lambda: sum(est(i) for i in out)
        for id in self.due()[:2]:
            if id not in out: out.append(id)
        n = self.next_step()
        if n:
            if n['enc'] and n['enc']['id'] not in out: out.append(n['enc']['id'])
            for e in n['room']['encounters']:
                if mins() >= 10 or len(out) >= 3: break
                if e['type'] not in ('sandbox', 'boss') and core(e) and not self.passed(e['id']) and not self.locked(e) and EST.get(e['type'], 10) + mins() <= 14 and e['id'] not in out: out.append(e['id'])
        return out[:3]


# ------------------------------------------------------------------ wording
def plain(t, n=64):
    t = re.sub(r'\\[A-Za-z]+', '', str(t or '').replace('$', '')); t = re.sub(r'\s+', ' ', t).strip()
    if len(t) <= n: return t
    cut = t[:n].rsplit(' ', 1)[0].rstrip(',;:-')
    return cut + '…'

def plural(n, w): return f'{n} {w}' + ('' if n == 1 else 's')

def short_course(cid): return dict(COURSES).get(cid, cid)


def step_line(P, step):
    if not step: return None
    e = step['enc']
    if not e: return f"Next room: {plain(step['room']['title'])}"
    return f"{TYPE_NAME.get(e['type'], e['type'])} \u201c{plain(e.get('title') or e['id'])}\u201d in {plain(step['room']['title'], 40)}, ~{EST.get(e['type'], 10)} min"


def link(base, **q):
    if not base: return None
    qs = '&'.join(f'{k}={v}' for k, v in q.items())
    return base.rstrip('/') + '/' + (f'?{qs}' if qs else '')


def suggest_spec(kind, id=None): return kind if kind in ('quick', 'run') else f'open:{id}'

def spec_links(base, spec):
    """(start-now link, chooser link) for a suggestion: 'quick' or 'open:<exercise id>'"""
    if spec == 'quick': return link(base, quick=1), link(base, suggest='quick')
    if spec == 'run': return link(base, run=1), link(base, suggest='run')
    return link(base, open=spec.split(':', 1)[1]), link(base, suggest=spec)

def snooze_payload(what, spec, base, cfg, delay):
    """The ntfy message that comes back later. delay: '10m' or a unix timestamp string. Its own buttons: Start now and Later (no second snooze button)."""
    now_url, choose_url = spec_links(base, spec)
    msg = {'topic': cfg['topic'], 'title': 'Reminder: ' + plain(what, 60), 'message': 'You moved this to now. Start it, or move it again.\n' + what, 'priority': 3, 'tags': ['alarm_clock'], 'delay': str(delay)}
    if choose_url: msg['click'] = choose_url
    acts = [{'action': 'view', 'label': l, 'url': u} for l, u in (('Start now', now_url), ('Later\u2026', choose_url)) if u]
    if acts: msg['actions'] = acts
    return msg

def suggestion_actions(what, spec, base, cfg):
    """Start now / In 10 min (one tap, no app opens; only on an open topic) / Later... (opens the chooser: 5, 10, 30, 60 minutes or a time)"""
    now_url, choose_url = spec_links(base, spec); acts = []
    if now_url: acts.append({'action': 'view', 'label': 'Start now', 'url': now_url})
    if cfg and cfg.get('topic') and not cfg.get('token'):
        acts.append({'action': 'http', 'label': 'In 10 min', 'url': (cfg.get('url') or 'https://ntfy.sh').rstrip('/') + '/', 'method': 'POST', 'headers': {'Content-Type': 'application/json'},
                     'body': json.dumps(snooze_payload(what, spec, base, cfg, '10m'), ensure_ascii=False), 'clear': True})
    if choose_url: acts.append({'action': 'view', 'label': 'Later\u2026', 'url': choose_url})
    return acts[:3]

def campaign_stat(P):
    """The campaign summary the game saves with the progress (campaignui.js stat()), if the campaign is set up and the summary
    is at most three days old. Older profiles have none: they keep the earlier messages."""
    cs = P.flags.get('campaignStat') or {}
    if not cs.get('setup') or not cs.get('date'): return None
    try: age = (dt.date.fromisoformat(P.today) - dt.date.fromisoformat(cs['date'])).days
    except ValueError: return None
    return dict(cs, age=age) if 0 <= age <= 3 else None

def campaign_message(P, slot, cs, base, cfg):
    """Messages for the campaign: today's run, the weekly boss, the ghost (lecture pace), what is fading, the run streak and chest."""
    rnd = random.Random(f'{P.today}:{slot}:c'); pick = lambda xs: xs[rnd.randrange(len(xs))]
    fresh = cs['age'] == 0; run = cs.get('run') or {}
    # a run finished earlier today counts even when another run was planned afterwards (stat().today, game >= 2026-11-17)
    day = cs.get('today') or {}; runs_done = day.get('runsDone', 1 if run.get('complete') else 0) if fresh else 0
    done_run = fresh and (run.get('complete') or runs_done > 0)
    bonus_open = fresh and runs_done > 0 and not run.get('complete') and run.get('stops', 0) > run.get('done', 0)
    behind = cs.get('behind') or {}; worst = max(behind.items(), key=lambda kv: kv[1]) if behind else None
    boss = cs.get('boss'); bdays = None
    if boss and boss.get('hp'):
        try: bdays = (dt.date.fromisoformat(boss['due']) - dt.date.fromisoformat(P.today)).days
        except ValueError: bdays = None
    plan = P.exam_plan(); lines, tags, prio = [], [], 3
    run_line = (f"{run['stops'] - run.get('done', 0)} stops left, about {max(5, run.get('min', 20))} min." if fresh and run.get('stops') and not done_run
                else 'A new run is ready: the next part of the script, its theory card and exercise; reviews come at the end.')
    if bonus_open: run_line = f"Today's run is done ({plural(runs_done, 'run')}). Bonus run #{run.get('n', 2)}: {run['stops'] - run.get('done', 0)} stops left, about {max(5, run.get('min', 20))} min."

    def boss_line():
        if bdays is None or bdays < 0 or bdays > 3: return None
        when = 'arrives today' if bdays == 0 else 'arrives tomorrow' if bdays == 1 else f'arrives in {bdays} days'
        arm = f" Read {plural(boss['armour'], 'theory card')} first to strip its armour." if boss.get('armour') else ''
        return f"Weekly boss: the Warden of {short_course(boss['course'])} sheet {boss['n']} {when}, {plural(boss['hp'], 'question')} open (+{boss.get('reward', 0)} XP in time).{arm}"
    pct = cs.get('pct') or {}
    ghost = ('Progress: ' + ' \u00b7 '.join(f"{short_course(c)} {v}%" for c, v in pct.items()) + '. Every finished stop moves these.') if pct else 'Every finished stop moves your progress.'  # (kept the name: the progress line)
    fading = f"{plural(cs['fading'], 'thing')} you passed {'is' if cs['fading'] == 1 else 'are'} fading: the run defends one." if cs.get('fading') else None
    streak, days, chest = cs.get('runStreak', 0), cs.get('runDays', 0), cs.get('chestAt')
    chest_line = f"{plural(days, 'run day')} this week, chest at {chest}." if chest else f"{plural(days, 'run day')} this week: the gold chest is open."
    if slot == 'morning':
        title = "Today's run" + (f": {run['stops'] - run.get('done', 0)} stops, about {max(5, run.get('min', 20))} min" if fresh and run.get('stops') and not done_run else ' is ready')
        lines.append(pick(['Fresh head, best time for the run.', 'One run today, before anything else gets in the way.', 'Start the run now: the first stop is the easy one.']))
        for x in (boss_line(), ghost, fading): 
            if x: lines.append(x)
        lines.append(f"{plan['days']} days to the exams.")
        if bdays is not None and bdays <= 1: prio = 4
        tags = ['crossed_swords']
    elif slot == 'midday':
        if done_run or P.minutes_today() >= 5 or P.finished_today() >= 1: return None, 'already studied today'
        title = pick(['The run has not started yet', 'Twenty minutes: the short run', 'Start with the first stop: it is the easy one'])
        lines.append(run_line)
        for x in (boss_line(), ghost): 
            if x: lines.append(x)
        tags = ['hourglass_flowing_sand']
    elif slot == 'evening':
        if done_run: return None, 'run done today'
        title = f'Keep your {streak}-day run streak' if streak else pick(['One short run tonight', 'A 20-minute run still counts'])
        lines.append('Only a finished run counts for the streak. One missed day a week is forgiven.' if streak else 'A finished run starts the streak; the short one takes about 20 minutes.')
        lines.append(run_line if fresh and run.get('started') else 'Pick the short run (20 min) on the campaign screen if the day was long.')
        lines.append(chest_line); b = boss_line()
        if b: lines.append(b)
        prio = 4 if streak or (bdays is not None and bdays <= 1) else 3; tags = ['fire'] if streak else ['seedling']
    elif slot == 'afternoon':  # the run was started but stalled, or never started: a short nudge with what is left
        if done_run: return None, 'run done today'
        left = run.get('stops', 0) - run.get('done', 0)
        if fresh and run.get('started') and run.get('done', 0) > 0:
            title = pick([f"{plural(left, 'stop')} left in today's run", 'Half-way there: finish the run', 'You started well: finish today\u2019s run'])
            lines.append(f"{run.get('done', 0)} of {run.get('stops', 0)} stops done. {plural(left, 'stop')} left, about {max(5, run.get('min', 20))} min.")
        else:
            title = pick(['No stop done yet today', 'The afternoon is still yours', 'One stop now, the rest follows'])
            lines.append(run_line + ' Open the game and do just the first stop.')
        lines.append(ghost); tags = ['runner']
    elif slot == 'nudge':  # short extra reminders between the main ones (10:30, 15:00, 18:15): only while the run is unfinished
        if done_run: return None, 'run done today'
        left = run.get('stops', 0) - run.get('done', 0) if fresh and run.get('stops') else 0
        done = run.get('done', 0) if fresh else 0
        hour = dt.datetime.now().hour
        if done and left:
            title = pick([f'{done} done, {left} to go', 'Keep the momentum: next stop', f"{plural(left, 'stop')} between you and a finished run", 'Back to it: one more stop'])
            lines.append(pick([f'You already did {plural(done, "stop")} today. The next one takes about {max(5, round(run.get("min", 20) / max(1, left)))} min.',
                               'Momentum is easier to keep than to restart: do the next stop now.', 'A finished run is what counts. You are on the way.']))
        else:
            title = pick(['Your run is waiting', 'Five minutes: just open the first stop', 'Start small: one stop', 'Today counts too'] if hour < 17 else
                         ['Still time for the short run', 'One stop before dinner', 'The evening is long enough for a run'])
            lines.append(pick(['The first stop is the easiest. Everything after it is downhill.', 'Do not plan the whole run: open the game and do one stop.',
                               'Small steps every day beat a big push before the exam.', 'Pick the Short run on the campaign screen if time is tight.']))
        lines.append(ghost)
        if bdays is not None and bdays <= 1:
            b = boss_line()
            if b: lines.append(b)
        tags = ['bell']
    elif slot == 'late':  # last call: only when the run is not finished, and gentle
        if done_run: return None, 'run done today'
        left = run.get('stops', 0) - run.get('done', 0)
        title = f'Last call: {plural(left, "stop")} left' if fresh and run.get('stops') else 'Last call for today'
        lines.append('Do one more stop before bed: it keeps what you learned today from fading.' if left > 1 else 'One stop and today\u2019s run is done.')
        if streak: lines.append(f'Your {streak}-day run streak is on the line.')
        prio = 4 if streak else 3; tags = ['crescent_moon']
    elif slot == 'weekly':
        w = P.week(); g = cs.get('grades') or {}
        title = f"Week in review: {plural(days, 'run day')}, {w['exercises']} exercises"
        lines.append(ghost)
        if g: lines.append('Grade forecast (rough): ' + ', '.join(f"{short_course(c)} {v:g}" for c, v in g.items()) + '.')
        if fading: lines.append(fading)
        lines.append(f"{plan['days']} days to the exams. Start the week with a run.")
        tags = ['bar_chart']
    else:
        return None, f'unknown slot {slot}'
    msg = {'title': title, 'message': '\n'.join(lines), 'priority': prio, 'tags': tags}
    if base:
        msg['click'] = spec_links(base, 'run')[1]
        acts = suggestion_actions("Today's run", 'run', base, cfg)
        if acts: msg['actions'] = acts
    return msg, 'ok'

def message(P, slot, base, cfg=None):
    """-> (message dict | None, reason). Plain text, a few short lines, specific to the current state."""
    cs = campaign_stat(P)
    if cs: return campaign_message(P, slot, cs, base, cfg)
    rnd = random.Random(f'{P.today}:{slot}'); pick = lambda xs: xs[rnd.randrange(len(xs))]
    step, due, st, plan = P.next_step(), P.due(), P.streak(), P.exam_plan()
    today_min, goal, ex, ex_goal = P.minutes_today(), P.goal_min(), P.finished_today(), P.goal_ex()
    done_today = P.goal_reached()
    lines, tags, prio = [], [], 3
    nxt = step_line(P, step); qids = P.quick_ids(); quick = len(qids); qmin = max(5, round(sum(EST.get(P.c['index'][i]['enc']['type'], 10) for i in qids) / 5) * 5)

    if slot == 'morning':
        title = f"{short_course(step['course'])}: {plain(step['enc']['title'], 42)}" if step and step['enc'] else 'Exam training day'
        lines.append(pick(['Fresh head, best time to learn. Start with this one.', 'Ten focused minutes now make the rest of the day easier.',
                           'Do the first exercise before anything else. Momentum does the rest.', 'Small and steady beats big and rare. Here is your first step.']))
        if due: lines.append(f"{plural(len(due), 'respawn')} due ({plain(P.c['index'][due[0]]['enc'].get('title') or due[0], 40)}{', ...' if len(due) > 1 else ''}): clear them first, they lock in what you already learned.")
        lines.append(f'Then: {nxt}' if due and nxt else (nxt or 'The guided route is finished: do a mock exam in the Exam hall today.'))
        lines.append(pick([f"{plan['days']} days to the exam. {plan['perDay']} a day keeps you on pace.", f"Exam in {plan['days']} days: {plan['left']} items to go, about {plan['perDay']} a day."]))
        if st['alive'] and not st['today']: lines.append(f"Streak: {st['count']} days. One mission keeps it.")
        tags = ['books']; spec = suggest_spec('quick') if due else (suggest_spec('open', step['enc']['id']) if step and step['enc'] else None)
        what = (f"Quick session: {plural(quick, 'exercise')}" if due else nxt) or 'Mock exam'; actions = None
    elif slot == 'midday':
        if today_min >= 5 or ex >= 1 or P.missions_done(P.today): return None, 'already studied today'
        title = pick(['Ten minutes, right now', 'A quick win before the afternoon', 'Nothing studied yet today'])
        lines.append(f"Quick session: {plural(quick, 'exercise')}, about {qmin} minutes." if quick else 'Nothing is due. One new exercise is enough.')
        if due: lines.append(f"{plural(len(due), 'respawn')} due. They are the cheapest points you can collect.")
        if nxt: lines.append(f'Next: {nxt}')
        if st['alive'] and not st['today']: lines.append(f"Streak: {st['count']} days. Do not let it end today.")
        tags = ['hourglass_flowing_sand']; spec = suggest_spec('quick'); what = f"Quick session: {plural(quick, 'exercise')}" if quick else (nxt or 'Quick session'); actions = None
    elif slot == 'evening':
        if done_today: return None, 'daily goal reached'
        left = max(1, goal - today_min)
        if st['saved']: title = f"Your {st['count']}-day streak needs one mission today"
        elif st['alive'] and not st['today']: title = f"Protect your {st['count']}-day streak"
        elif st['today']: title = f'{left} min to your daily goal'
        else: title = pick(['Start a streak tonight', 'One mission tonight'])
        if st['saved']: lines.append('Your weekly freeze is covering yesterday. Do one mission today and the streak survives.')
        elif st['alive'] and not st['today']: lines.append('One mission is enough to keep it.')
        elif st['today']: lines.append('The streak is safe for today. The rest is a bonus.')
        else: lines.append('One mission today starts a new streak.')
        lines.append(f"Today: {today_min} of {goal} min on exercises, {ex} of {ex_goal} exercises (either one counts).")
        lines.append(f'Easiest start: {nxt}' if nxt else 'The route is finished: a mock exam is the best use of time.')
        prio = 4 if st['alive'] and not st['today'] else 3; tags = ['fire'] if st['alive'] else ['seedling']; spec = suggest_spec('quick'); what = f"Quick session: {plural(quick, 'exercise')}" if quick else (nxt or 'Quick session'); actions = None
    elif slot == 'weekly':
        w = P.week(); best = max(w['courses'], key=lambda c: c['passed'] / max(1, c['total'])); weak = P.weak_rooms(1)
        title = f"Week in review: {w['minutes']} min, {w['exercises']} exercises"
        lines.append(f"You studied on {w['studied']} of the last 7 days and finished {plural(w['missions'], 'mission')}.")
        lines.append(f"Strongest: {short_course(best['id'])} ({best['passed']}/{best['total']})." + (f" Needs work: {plain(P.find_room(weak[0])[1]['title'], 40)}." if weak else ''))
        lines.append(f"{plan['days']} days to the exam, {plan['left']} items to go: about {plan['perDay']} a day.")
        if nxt: lines.append(f'Start next week with: {nxt}')
        tags = ['bar_chart']; spec = suggest_spec('open', step['enc']['id']) if step and step['enc'] else suggest_spec('quick'); what = nxt or 'Quick session'; actions = None
    else:
        return None, f'unknown slot {slot}'
    msg = {'title': title, 'message': '\n'.join(lines), 'priority': prio, 'tags': tags}
    if spec and base:
        msg['click'] = spec_links(base, spec)[1]            # tapping the notification opens the chooser: start now or remind me later
        acts = suggestion_actions(what, spec, base, cfg)
        if acts: msg['actions'] = acts
    return msg, 'ok'


def auto_slot(now):
    # the timer fires at 08:15, 10:30, 13:15, 15:00, 16:30, 18:15, 19:45 and 21:45 (deploy/notify-setup.sh)
    m = now.hour * 60 + now.minute
    if m < 600: return 'morning'
    if m < 720: return 'nudge'
    if m < 840: return 'midday'
    if m < 960: return 'nudge'
    if m < 1050: return 'afternoon'
    if m < 1140: return 'nudge'
    if m < 1290: return 'weekly' if now.weekday() == 6 else 'evening'
    return 'late'


# ------------------------------------------------------------------ sending
def send(msg, topic, url='https://ntfy.sh', token=None):
    body = dict(msg, topic=topic)
    req = urllib.request.Request(url.rstrip('/') + '/', data=json.dumps(body).encode('utf-8'), method='POST', headers={'Content-Type': 'application/json'})
    if token: req.add_header('Authorization', f'Bearer {token}')
    with urllib.request.urlopen(req, timeout=20) as r: return r.status


def now_in(tzname, iso=None):
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo(tzname)
    except Exception:
        tz = None
    n = dt.datetime.fromisoformat(iso) if iso else dt.datetime.now(dt.timezone.utc)
    if n.tzinfo is None: n = n.replace(tzinfo=tz) if tz else n
    return n.astimezone(tz) if tz else n


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--slot', default='auto', choices=['auto', 'morning', 'nudge', 'midday', 'afternoon', 'evening', 'late', 'weekly'])
    ap.add_argument('--dry-run', action='store_true'); ap.add_argument('--force', action='store_true', help='ignore the skip rules and the sent-today memory')
    ap.add_argument('--test', action='store_true'); ap.add_argument('--json', action='store_true')
    ap.add_argument('--profile-file'); ap.add_argument('--now', help='ISO time, for tests')
    a = ap.parse_args(argv); env = os.environ.get
    now = now_in(env('NOTIFY_TZ', 'Europe/Zurich'), a.now)
    topic, url, token, base = env('NTFY_TOPIC'), env('NTFY_URL', 'https://ntfy.sh'), env('NTFY_TOKEN'), env('GAME_URL', '')
    if a.test:
        msg = {'title': 'Physics RPG: notifications work', 'message': 'This is a test. Study reminders will arrive here, each naming the exact exercise to do next.', 'priority': 3, 'tags': ['white_check_mark']}
        if base: msg['click'] = base
        if not topic: print('NTFY_TOPIC is not set', file=sys.stderr); return 2
        print('sent' if send(msg, topic, url, token) == 200 else 'failed'); return 0
    pdir = env('PHYSICS_RPG_PROFILES', os.path.join(GAME, 'profiles')); pfile = a.profile_file or os.path.join(pdir, env('PHYSICS_RPG_PROFILE', 'default') + '.json')
    try: state = json.load(open(pfile, encoding='utf-8')).get('state') or {}
    except (OSError, ValueError): print(f'no readable profile at {pfile}', file=sys.stderr); return 1
    P = Progress(state, load_content(), now); cfg = {'topic': topic, 'url': url, 'token': token}
    if a.json:
        step = P.next_step(); week = P.week()
        out = {'today': P.today, 'next': {'key': step['key'], 'enc': step['enc']['id'] if step['enc'] else None} if step else None, 'due': P.due(), 'quick': P.quick_ids(), 'streak': P.streak(),
               'minutesToday': P.minutes_today(), 'goal': P.goal_min(), 'exercisesToday': P.finished_today(), 'goalExercises': P.goal_ex(), 'goalReached': P.goal_reached(), 'plan': P.exam_plan(), 'week': week, 'weak': P.weak_rooms(2),
               'messages': {s: dict(zip(('message', 'reason'), message(P, s, base, cfg))) for s in ('morning', 'midday', 'evening', 'weekly')}}
        print(json.dumps(out, indent=1, ensure_ascii=False)); return 0
    slot = auto_slot(now) if a.slot == 'auto' else a.slot
    skey = f'{P.today}:{slot}'; sfile = env('NOTIFY_STATE', '/var/lib/physics-rpg/notify-state.json')
    try: memo = json.load(open(sfile))
    except (OSError, ValueError): memo = {}
    if not a.force and skey in memo.get('sent', {}): print(f'{slot}: already sent today'); return 0
    quiet = int(env('NOTIFY_QUIET_MINUTES') or 0)   # optional: stay silent for this many minutes after you last used the game (0 = never, the default)
    if quiet and not a.force and slot != 'weekly' and now.timestamp() - P.updated() < quiet * 60: print(f'{slot}: skipped, you were studying a moment ago'); return 0
    msg, why = message(P, slot, base, cfg)
    if not msg: print(f'{slot}: skipped ({why})'); return 0
    if a.dry_run or not topic:
        print(f"[{slot}] {msg['title']}\n{msg['message']}\n-> tap: {msg.get('click', '')}  priority {msg['priority']}  tags {msg['tags']}  buttons {[x['label'] for x in msg.get('actions', [])]}" + ('' if topic or a.dry_run else '\n(NTFY_TOPIC is not set: nothing sent)')); return 0
    status = send(msg, topic, url, token); print(f'{slot}: sent ({status})')
    memo.setdefault('sent', {})[skey] = int(now.timestamp()); memo['sent'] = dict(sorted(memo['sent'].items())[-30:])
    try:
        os.makedirs(os.path.dirname(sfile), exist_ok=True); json.dump(memo, open(sfile, 'w'))
    except OSError as e: print(f'could not save {sfile}: {e}', file=sys.stderr)
    return 0


if __name__ == '__main__':
    sys.exit(main())
