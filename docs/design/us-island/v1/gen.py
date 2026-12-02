# Concept sketch for the U.S. island: every floor is one filed event from data/global/us-corpus.json.
# Isometric SVG, site night palette. Nothing here is invented: shapes come from event types and dates.
import json, math, sys, hashlib

REPO = sys.argv[1]
OUT = sys.argv[2]
data = json.load(open(f'{REPO}/data/global/us-corpus.json', encoding='utf-8'))

NIGHT = '#05080f'; PAPER = '#efe6d2'; AMBER = '#ffb000'; RED = '#e0766b'; GREY = '#8a94a6'; CYAN = '#3ee8ff'
WALL_L = '#2a2721'; WALL_R = '#1f1d19'; ROOF = '#3a362e'
DARK_L = '#181a20'; DARK_R = '#121419'; DARK_ROOF = '#22252d'
LIT = '#f6dfae'; UNLIT = '#2c313b'

C30, S30 = math.cos(math.pi / 6), math.sin(math.pi / 6)

class Canvas:
    def __init__(self, scale, ox, oy):
        self.s, self.ox, self.oy, self.items = scale, ox, oy, []
    def p(self, x, y, z):
        return (self.ox + (x - z) * C30 * self.s, self.oy + (x + z) * S30 * self.s - y * self.s)
    def poly(self, pts, fill, stroke='none', sw=1, op=1, dash=None):
        d = ' '.join(f'{a:.1f},{b:.1f}' for a, b in (self.p(*q) for q in pts))
        da = f' stroke-dasharray="{dash}"' if dash else ''
        self.items.append(f'<polygon points="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{da} stroke-linejoin="round"/>')
    def line(self, a, b, stroke, sw=1, op=1, dash=None):
        (x1, y1), (x2, y2) = self.p(*a), self.p(*b)
        da = f' stroke-dasharray="{dash}"' if dash else ''
        self.items.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{da}/>')
    def raw(self, s): self.items.append(s)

def box(cv, x0, y0, z0, w, h, d, mode='lit', edge=PAPER, windows=True, band=None, ghost=False):
    x1, y1, z1 = x0 + w, y0 + h, z0 + d
    if ghost:
        # outline only: the record says the entity was wound up; nothing is drawn as standing
        for f in ([(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)], [(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)], [(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]):
            cv.poly(f, 'none', GREY, 1.2, 0.75, '4 3')
        return
    lit = mode == 'lit'
    L, R, T = (WALL_L, WALL_R, ROOF) if lit else (DARK_L, DARK_R, DARK_ROOF)
    cv.poly([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)], L, edge, 0.8, 0.95)
    cv.poly([(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)], R, edge, 0.8, 0.95)
    cv.poly([(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)], T, edge, 0.8, 0.95)
    if windows:
        col = LIT if lit else UNLIT
        nx, nz = max(2, round(w * 2)), max(2, round(d * 2))
        for row in range(max(1, round(h / 0.5))):
            yy0 = y0 + row * (h / max(1, round(h / 0.5))) + 0.14
            yy1 = yy0 + min(0.26, h * 0.4)
            for i in range(nx):
                a = x0 + (i + 0.22) * w / nx; b = x0 + (i + 0.78) * w / nx
                cv.poly([(a,yy0,z1),(b,yy0,z1),(b,yy1,z1),(a,yy1,z1)], col, op=0.9 if lit else 0.7)
            for i in range(nz):
                a = z0 + (i + 0.22) * d / nz; b = z0 + (i + 0.78) * d / nz
                cv.poly([(x1,yy0,a),(x1,yy0,b),(x1,yy1,b),(x1,yy1,a)], col, op=0.75 if lit else 0.6)
    if band:
        bh = 0.16
        cv.poly([(x0,y0,z1),(x1,y0,z1),(x1,y0+bh,z1),(x0,y0+bh,z1)], band)
        cv.poly([(x1,y0,z0),(x1,y0+bh,z0),(x1,y0+bh,z1),(x1,y0,z1)], band, op=0.8)

FLOOR = 1.0
FOOT = 2.0

def plan(company):
    """Turn the company's filed events into floors. Returns floors plus what sits on the roof."""
    ev = sorted(company['events'], key=lambda e: e['date'])
    cur = [e for e in ev if e['type'] == 'current_state']
    ev = [e for e in ev if e['type'] != 'current_state']
    outcome_merger = company.get('fate') == 'merged'
    floors, lit, ghost = [], True, False
    for i, e in enumerate(ev):
        t = e['type']
        f = {'type': t, 'date': e['date'], 'w': FOOT, 'd': FOOT, 'dx': 0, 'dz': 0, 'band': None, 'annex': False, 'bridge': False}
        if i == 0:
            f.update(w=FOOT + 0.8, d=FOOT + 0.8, dx=-0.4, dz=-0.4)           # 1998 podium
            if t == 'merger':
                f.update(w=FOOT + 1.8)                                         # 1998 merger: a fused second wing
        elif t == 'chapter11':
            lit = False; f['band'] = RED
        elif t == 'emergence':
            lit = True; f.update(w=FOOT - 0.5, d=FOOT - 0.5, dx=0.25, dz=0.25)  # a new, narrower start
        elif t == 'asset_sale':
            f.update(w=FOOT - 0.8)                                             # a piece sold: notch
        elif t == 'split_off':
            f.update(dx=0.45)                                                  # owner left: the floor shifts
        elif t == 'acquisition':
            f['annex'] = True
        elif t == 'rename':
            f['band'] = AMBER
        elif t == 'merger' and outcome_merger:
            f['bridge'] = True
        elif t in ('plan_effective', 'liquidation'):
            ghost = True
        # same-day events after an emergence keep the narrower body
        prev = floors[-1] if floors else None
        if prev and prev['type'] == 'emergence' and t != 'emergence':
            f.update(w=min(f['w'], prev['w']), d=prev['d'], dx=max(f['dx'], prev['dx']), dz=prev['dz'])
        f['lit'], f['ghost'] = lit, ghost
        floors.append(f)
    return floors, (cur[-1] if cur else None)

def building(cv, company, X, Z, label_side=1, short=None, tag=None):
    floors, crown = plan(company)
    y = 0.0
    annex_side = 0
    for f in floors:
        h = 0.7 if f is floors[0] else FLOOR
        x0, z0 = X + f['dx'], Z + f['dz']
        box(cv, x0, y, z0, f['w'], h, f['d'], mode='lit' if f['lit'] else 'dark', edge=PAPER if f['lit'] else '#56505f', band=f['band'], ghost=f['ghost'])
        if f['annex'] and not f['ghost']:
            # acquisition: a small block joined to that floor, alternating sides
            if annex_side % 2 == 0: box(cv, x0 + f['w'], y, z0 + 0.5, 0.9, h * 0.85, 1.0, mode='lit', edge=CYAN)
            else: box(cv, x0 + 0.5, y, z0 + f['d'], 1.0, h * 0.85, 0.9, mode='lit', edge=CYAN)
            annex_side += 1
        if f['bridge']:
            a = (x0 + f['w'] / 2, y + h * 0.6, z0 + f['d']); b = (x0 + f['w'] / 2, y + h * 0.6, z0 + f['d'] + 2.8)
            cv.line(a, b, PAPER, 3, 0.9)
            bx, by = cv.p(*b)
            cv.raw(f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="4" fill="none" stroke="{PAPER}" stroke-width="1.5"/>')
        y += h
    top = floors[-1]
    if crown:
        # latest filing: a lit crown on the roof
        x0, z0 = X + top['dx'] + 0.3, Z + top['dz'] + 0.3
        box(cv, x0, y, z0, top['w'] - 0.6, 0.35, top['d'] - 0.6, mode='lit', edge=AMBER, windows=False)
        cx, cy = cv.p(x0 + (top['w'] - 0.6) / 2, y + 0.35, z0 + (top['d'] - 0.6) / 2)
        cv.raw(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{cv.s*0.9:.1f}" ry="{cv.s*0.45:.1f}" fill="url(#glow)"/>')
        y += 0.35
    if tag and label_side > 0:
        ax, ay = cv.p(X + FOOT / 2, y, Z + FOOT / 2)
        tx, ty = ax + 30, ay - 26
    elif tag:
        ax, ay = cv.p(X + FOOT / 2 - 0.4, 0, Z + FOOT + 0.6)
        tx, ty = ax - 30, ay + 30
    if tag:
        anchor = 'start' if label_side > 0 else 'end'
        cv.raw(f'<line x1="{ax:.1f}" y1="{ay-2:.1f}" x2="{tx:.1f}" y2="{ty+4:.1f}" stroke="{PAPER}" stroke-width="0.8" opacity="0.6"/>')
        cv.raw(f'<text x="{tx + label_side*4:.1f}" y="{ty:.1f}" text-anchor="{anchor}" class="t"><tspan class="b">{tag[0]}</tspan><tspan class="s" x="{tx + label_side*4:.1f}" dy="15">{tag[1]}</tspan></text>')
    return y

def outcome(c):
    ev = sorted(c['events'], key=lambda e: e['date'])
    last = lambda ts: next((e for e in reversed(ev) if e['type'] in ts), None)
    first = lambda ts: next((e for e in ev if e['type'] in ts), None)
    if c['cohort'] == 'thrived': return last(['current_state'])
    if c['fate'] == 'merged': return last(['merger'])
    if c['fate'] == 'alive': return last(['emergence']) or first(['chapter11'])
    return first(['chapter11']) or last(['liquidation'])

def short(c):
    import re
    s = re.sub(r',? (Inc\.|Corp\.|Corporation|Company|Holdings Inc\.)$', '', c['name'])
    return re.sub(r' Holdings$', '', s)

def head(t): return t.split(';')[0].split(':')[0].strip()
def tagline(c):
    o = outcome(c)
    ev = 'Latest filing' if o['type'] == 'current_state' else head(o['title']['en'])
    return (short(c), f"{ev} · {o['date']}")

cos = data['companies']
still = [c for c in cos if any(e['type'] == 'current_state' for e in c['events'])]
ended = [c for c in cos if c not in still]
key = lambda c: (outcome(c)['date'], c['name'])
still.sort(key=key); ended.sort(key=key)

def island(cv):
    # slab, with a cross street between the two blocks
    cv.poly([(-2, 0, -2), (29, 0, -2), (29, 0, 10), (-2, 0, 10)], '#0c1321', '#a59d88', 1, 0.9)
    cv.poly([(16.2, 0, -2), (18.6, 0, -2), (18.6, 0, 10), (16.2, 0, 10)], '#111c30', 'none')
    for z in range(-1, 10, 2): cv.line((17.4, 0.01, z), (17.4, 0.01, z + 1), '#a59d88', 1, 0.5)

def scene(scale=25, ox=430, oy=300):
    cv = Canvas(scale, ox, oy)
    island(cv)
    # date order along the island; back row tags go up-right, front row tags down-left
    spots_still = [(0.4, 0.2), (0.9, 5.6), (5.9, 0.6), (6.3, 5.9), (11.2, 0.1), (11.7, 5.5)]
    spots_ended = [(19.6, 0.4), (20.2, 5.6), (24.8, 0.2), (25.3, 5.8)]
    items = [(c, *spots_still[i], 1 if i % 2 == 0 else -1) for i, c in enumerate(still)] + [(c, *spots_ended[i], 1 if i % 2 == 0 else -1) for i, c in enumerate(ended)]
    items.sort(key=lambda t: t[1] + t[2])  # painter: far first
    for c, x, z, side in items:
        building(cv, c, x, z, label_side=side, tag=tagline(c))
    lx, ly = cv.p(-2, 0, 10)
    cv.raw(f'<text x="250" y="670" text-anchor="middle" class="t k">STILL FILING IN 2026 · {len(still)}</text>')
    lx, ly = cv.p(29, 0, -2)
    cv.raw(f'<text x="{lx-10:.1f}" y="{ly+40:.1f}" text-anchor="middle" class="t k">FILINGS ENDED · {len(ended)}</text>')
    return cv

def enron_strip(scale=20):
    """Enron at three points of its own record: 1998, after the 2001 Chapter 11, after the 2004 plan."""
    c = next(x for x in cos if x['id'] == 'us-enron')
    frames = [('1998', '1999'), ('2001-12-02 · Chapter 11', '2002'), ('2004-11-17 · plan effective', '2026')]
    out = []
    for i, (cap, until) in enumerate(frames):
        cv = Canvas(scale, 120 + i * 250, 150)
        cc = dict(c); cc['events'] = [e for e in c['events'] if e['date'] < until]
        cv.poly([(-1, 0, -1), (4, 0, -1), (4, 0, 4), (-1, 0, 4)], '#0c1321', '#a59d88', 1, 0.9)
        building(cv, cc, 0.5, 0.5)
        out.append(f'<g>{"".join(cv.items)}<text x="{120 + i*250:.0f}" y="262" text-anchor="middle" class="t s">{cap}</text></g>')
    return ''.join(out)

def legend_item(kind, x, y, scale=13):
    cv = Canvas(scale, x, y)
    f = dict(w=1.6, h=0.9, d=1.6)
    if kind == 'podium': box(cv, 0, 0, 0, 2.2, 0.6, 2.2)
    elif kind == 'acq': box(cv, 0, 0, 0, 1.6, 0.9, 1.6); box(cv, 1.6, 0, 0.4, 0.8, 0.75, 0.8, edge=CYAN)
    elif kind == 'rename': box(cv, 0, 0, 0, 1.6, 0.9, 1.6, band=AMBER)
    elif kind == 'sale': box(cv, 0, 0, 0, 0.9, 0.9, 1.6)
    elif kind == 'ch11': box(cv, 0, 0, 0, 1.6, 0.9, 1.6, mode='dark', edge='#56505f', band=RED)
    elif kind == 'emerge': box(cv, 0.25, 0, 0.25, 1.1, 0.9, 1.1)
    elif kind == 'ghost': box(cv, 0, 0, 0, 1.6, 0.9, 1.6, ghost=True)
    elif kind == 'crown': box(cv, 0, 0, 0, 1.6, 0.5, 1.6); box(cv, 0.3, 0.5, 0.3, 1.0, 0.3, 1.0, edge=AMBER, windows=False)
    elif kind == 'merge': box(cv, 0, 0, 0, 1.6, 0.9, 1.6); cv.line((1.6, 0.5, 0.8), (3.0, 0.5, 0.8), PAPER, 3, 0.9)
    return ''.join(cv.items)

LEGEND = [
    ('podium', '1998 baseline', '1998 기준 기록: 넓은 1층'),
    ('acq', 'Acquisition', '인수: 옆에 붙는 별관'),
    ('rename', 'Rename', '사명 변경: 호박색 띠'),
    ('sale', 'Asset sale / split-off', '자산 매각: 한쪽이 깎인 층'),
    ('ch11', 'Chapter 11', '파산보호 신청: 불이 꺼지고 붉은 띠'),
    ('emerge', 'Emergence', '회생: 좁아진 새 층, 불이 다시 켜짐'),
    ('merge', 'Merged into', '흡수 합병: 상대 회사로 가는 다리'),
    ('ghost', 'Plan effective / liquidation', '청산: 점선 윤곽만 남음'),
    ('crown', 'Latest filing (2025–2026)', '최근 공시: 지붕의 불빛'),
]

defs = f'''<defs><radialGradient id="glow"><stop offset="0" stop-color="{AMBER}" stop-opacity=".55"/><stop offset="1" stop-color="{AMBER}" stop-opacity="0"/></radialGradient>
<style>.t{{font-family:"JetBrains Mono",ui-monospace,Menlo,monospace;fill:{PAPER};font-size:12px}} .b{{font-weight:600;font-size:13px}} .s{{fill:#a9b5c8;font-size:11.5px}} .k{{fill:{AMBER};font-size:12px;letter-spacing:.12em;font-weight:600}}</style></defs>'''

main = scene()
svg_main = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" width="1440" height="900" style="background:{NIGHT}">{defs}{"".join(main.items)}' \
    f'<text x="40" y="860" class="t s">Each floor is one filed event in this archive (SEC filings). Floors, shapes and positions do not encode revenue, rank or value.</text></svg>'
open(f'{OUT}/concept-island.svg', 'w', encoding='utf-8').write(svg_main)

svg_strip = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 280" width="740" height="280" style="background:{NIGHT}">{defs}{enron_strip()}</svg>'
open(f'{OUT}/concept-enron-time.svg', 'w', encoding='utf-8').write(svg_strip)

rows = []
for i, (k, en, ko) in enumerate(LEGEND):
    col, row = i % 3, i // 3
    x, y = 60 + col * 300, 70 + row * 90
    rows.append(legend_item(k, x, y) + f'<text x="{x+50}" y="{y-14}" class="t b">{en}</text><text x="{x+50}" y="{y+4}" class="t s" style="font-family:Inter,\'Noto Sans KR\',sans-serif">{ko}</text>')
svg_leg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 300" width="940" height="300" style="background:{NIGHT}">{defs}{"".join(rows)}</svg>'
open(f'{OUT}/concept-grammar.svg', 'w', encoding='utf-8').write(svg_leg)

for c in still + ended:
    fl, cr = plan(c)
    print(f"{short(c):<18} floors={len(fl)} crown={'y' if cr else 'n'} types={[f['type'] for f in fl]}")
