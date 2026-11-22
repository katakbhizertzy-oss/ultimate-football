#!/usr/bin/env python3
"""Rebuilds data/clubs.json ratings + kits and data/league-meta.json, player stats scaled by club strength.
Kit colours are read from each club's badge image (dominant saturated colours); stripe/hoop/half styles are set per club below."""
import json, os, colorsys, hashlib, warnings
warnings.filterwarnings('ignore')
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
clubs = json.load(open(os.path.join(ROOT, 'data/clubs.json')))
players = json.load(open(os.path.join(ROOT, 'data/players.json')))

BASE = {'England':72,'Spain':70,'Germany':70,'Italy':70,'France':68,'Portugal':66,'Netherlands':66,'Belgium':68,'Turkey':66,'Austria':66,'Russia':65,'Greece':65,'Czech':65,'Denmark':65,'Croatia':64,'Poland':64,'Switzerland':64,'Ukraine':63,'Norway':63,'Sweden':63,'Scotland':62,'Serbia':62,'Romania':62,'Bulgaria':62,'Israel':62}
R = {  # real-world strength (OVR), matched by name fragment
 'Manchester City':90,'Arsenal':89,'Liverpool':89,'Chelsea':85,'Manchester United':83,'Newcastle':83,'Tottenham':83,'Aston Villa':82,'Brighton':79,'Crystal Palace':79,'Brentford':78,'Bournemouth':78,'Fulham':77,'Everton':77,'Nottingham':77,'Leeds':75,'Sunderland':74,'Coventry':71,'Ipswich':71,'Hull':69,
 'Real Madrid':90,'FC Barcelona':90,'Atlético':86,'Athletic':82,'Villarreal':80,'Real Sociedad':80,'Betis':80,'Sevilla':77,'Valencia':76,'Osasuna':75,'Celta':75,'Getafe':74,'Rayo':74,'Alavés':73,'Espanyol':72,'Elche':70,'Levante':70,'Deportivo A':67,'Málaga':66,'Racing':66,
 'Bayern':89,'Leverkusen':85,'Dortmund':85,'Leipzig':84,'Stuttgart':81,'Frankfurt':80,'Freiburg':77,'Hoffenheim':76,'Mainz':75,'Gladbach':75,'Mönchengladbach':75,'Werder':75,'Union Berlin':74,'Augsburg':72,'Köln':72,'Hamburger':71,'Schalke':70,'Paderborn':68,'Elversberg':66,
 'Inter Milan':87,'Napoli':85,'Juventus':85,'AC Milan':84,'Atalanta':84,'AS Roma':82,'Lazio':80,'Fiorentina':79,'Bologna':78,'Torino':75,'Como':74,'Udinese':73,'Genoa':73,'Sassuolo':72,'Cagliari':71,'Parma':71,'Lecce':70,'Monza':69,'Venezia':68,'Frosinone':67,
 'Paris Saint-Germain':88,'Monaco':80,'Marseille':80,'Lille':79,'Lyon':79,'OGC Nice':77,'RC Lens':77,'Rennes':76,'Brestois':74,'Strasbourg':73,'Toulouse':72,'Auxerre':70,'Lorient':69,'Paris FC':69,'Angers':68,'Le Havre':67,'Troyes':66,'Le Mans':64,
 'Sporting CP':83,'Benfica':82,'FC Porto':82,'Braga':78,'Guimarães':73,'Famalicão':72,'Gil Vicente':70,'Casa Pia':69,'Estoril':69,'Moreirense':68,'Rio Ave':68,'Santa Clara':68,'Arouca':67,'Nacional':66,'Estrela':65,'Alverca':63,'Marítimo':63,'Viseu':62,
 'PSV':82,'Feyenoord':80,'Ajax':79,'AZ Alkmaar':76,'Twente':76,'Utrecht':72,'Go Ahead':70,'Heerenveen':70,'NEC':70,'Sparta Rotterdam':68,'Groningen':66,'Fortuna':66,'Zwolle':64,'Willem II':64,'Excelsior':63,'Telstar':62,'ADO':62,'Cambuur':61,
 'Club Brugge':78,'Union Saint':76,'Anderlecht':75,'Genk':74,'Gent':73,'Antwerp':72,'Standard':68,'Cercle':68,'Westerlo':66,'Leuven':65,
 'Galatasaray':80,'Fenerbahce':80,'Besiktas':76,'Trabzonspor':75,'Basaksehir':72,'Samsunspor':70,'Göztepe':69,
 'Celtic':76,'Rangers':74,'Heart of Midlothian':70,'Aberdeen':68,'Hibernian':68,
 'Olympiacos':76,'PAOK':74,'AEK Athens':74,'Panathinaikos':73,'Aris':68,
 'Red Bull Salzburg':74,'Sturm Graz':70,'Rapid Vienna':69,'LASK':68,'Austria Vienna':67,
 'Dinamo Zagreb':72,'Hajduk':68,'Slavia Prague':73,'Sparta Prague':72,'Viktoria Plzen':69,'Copenhagen':71,'Midtjylland':70,'Bröndby':68,'BodøGlimt':71,'Molde':68,
 'Shakhtar':74,'Dynamo Kyiv':72,'Zenit':74,'Krasnodar':72,'Spartak Moscow':70,'CSKA Moscow':70,'Dynamo Moscow':70,'Lokomotiv Moscow':69,
 'Red Star':71,'Partizan':68,'Ludogorets':69,'Young Boys':70,'Basel':68,'Malmö':69,'FCSB':68,'CFR Cluj':66,'Lech Poznan':70,'Legia':69,'Jagiellonia':69,'Rak':68,'Maccabi Tel Aviv':66,'Beer Sheva':65}
STYLE = {  # (fragment, style)  stripes = vertical, hoops = horizontal, halves = split
 'FC Barcelona':'stripes','Juventus':'stripes','AC Milan':'stripes','Inter Milan':'stripes','Newcastle':'stripes','Atlético':'stripes','Athletic':'stripes','Real Sociedad':'stripes','Deportivo':'stripes','Alavés':'stripes','Brentford':'stripes','Sunderland':'stripes','Udinese':'stripes','Bologna':'stripes','Genoa':'halves','Auxerre':'stripes','OGC Nice':'stripes','RC Lens':'stripes','FC Porto':'stripes','PSV':'stripes','Heerenveen':'stripes','Club Brugge':'stripes','Red Bull Salzburg':'halves','Sturm Graz':'stripes','Red Star':'stripes','Partizan':'stripes','Besiktas':'stripes','Fenerbahce':'stripes','Galatasaray':'halves','Olympiacos':'stripes','PAOK':'stripes','Celtic':'hoops','Sporting CP':'hoops','Hibernian':'hoops','Feyenoord':'halves','Slavia Prague':'halves','Basel':'halves','Monaco':'halves','Bayer 04':'stripes','Dortmund':'solid','Frankfurt':'solid','Eintracht':'solid','Troyes':'stripes','Hammarby':'stripes','Djurg':'stripes','Brann':'solid','Maccabi Tel Aviv':'solid','Hajduk':'solid','Shakhtar':'stripes','Spartak Moscow':'stripes','AZ':'stripes','Utrecht':'stripes','Sevilla':'solid','Levante':'halves','Sassuolo':'stripes','Cagliari':'halves','Torino':'solid','Lecce':'stripes','Venezia':'solid','Monza':'stripes'}


KIT = {  # hand-made kits for the big clubs: (primary, secondary, style)
 'FC Barcelona':('#a50044','#004d98','stripes'),'Real Madrid':('#f4f4f4','#febe10','solid'),'Atlético':('#cb3524','#f4f4f4','stripes'),'Manchester City':('#6cabdd','#f4f4f4','solid'),'Manchester United':('#da291c','#f4f4f4','solid'),
 'Liverpool':('#c8102e','#f4f4f4','solid'),'Arsenal':('#ef0107','#f4f4f4','solid'),'Chelsea':('#034694','#f4f4f4','solid'),'Tottenham':('#f4f4f4','#132257','solid'),'Newcastle':('#202020','#f4f4f4','stripes'),
 'Aston Villa':('#670e36','#95bfe5','solid'),'Brighton':('#0057b8','#f4f4f4','stripes'),'Bayern':('#dc052d','#f4f4f4','solid'),'Dortmund':('#fde100','#111111','solid'),'Leverkusen':('#e32221','#111111','stripes'),
 'Leipzig':('#f4f4f4','#dd0741','solid'),'Juventus':('#f4f4f4','#111111','stripes'),'AC Milan':('#fb090b','#111111','stripes'),'Inter Milan':('#0068a8','#111111','stripes'),'Napoli':('#12a0d7','#f4f4f4','solid'),
 'AS Roma':('#8e1f2f','#f0bc42','solid'),'Lazio':('#87d8f7','#f4f4f4','solid'),'Atalanta':('#1e71b8','#111111','stripes'),'Paris Saint-Germain':('#004170','#da291c','solid'),'Marseille':('#f4f4f4','#2faee0','solid'),
 'Lyon':('#f4f4f4','#1c3f94','solid'),'Monaco':('#e51e25','#f4f4f4','halves'),'Lille':('#e01e13','#f4f4f4','solid'),'Benfica':('#e83030','#f4f4f4','solid'),'FC Porto':('#003c88','#f4f4f4','stripes'),
 'Sporting CP':('#00875a','#f4f4f4','hoops'),'Ajax':('#f4f4f4','#d2122e','solid'),'PSV':('#ed1c24','#f4f4f4','stripes'),'Feyenoord':('#e2001a','#f4f4f4','halves'),'Celtic':('#00843d','#f4f4f4','hoops'),
 'Rangers':('#1b458f','#f4f4f4','solid'),'Galatasaray':('#ffb000','#a90432','halves'),'Fenerbahce':('#fcdf03','#00205b','stripes'),'Besiktas':('#202020','#f4f4f4','stripes'),'Club Brugge':('#0067b1','#111111','stripes'),
 'Anderlecht':('#5a2d81','#f4f4f4','solid'),'Red Bull Salzburg':('#f4f4f4','#e20020','halves'),'Red Star':('#e5002b','#f4f4f4','stripes'),'Shakhtar':('#ff6a13','#111111','stripes'),'Zenit':('#00a3e0','#f4f4f4','solid'),
 'Sevilla':('#f4f4f4','#d4001f','solid'),'Valencia':('#f4f4f4','#111111','solid'),'Villarreal':('#fbe32a','#1a3f8f','solid'),'Betis':('#00954c','#f4f4f4','stripes'),'Real Sociedad':('#0067b1','#f4f4f4','stripes'),
 'Athletic':('#ee2523','#f4f4f4','stripes'),'Everton':('#003399','#f4f4f4','solid'),'West Ham':('#7a263a','#1bb1e7','solid'),'Wolfsburg':('#65b32e','#f4f4f4','solid'),'Dinamo Zagreb':('#0a4da2','#f4f4f4','solid'),
 'Partizan':('#202020','#f4f4f4','stripes'),'Olympiacos':('#e4002b','#f4f4f4','stripes'),'PAOK':('#202020','#f4f4f4','stripes'),'Panathinaikos':('#00863d','#f4f4f4','solid'),'AEK Athens':('#ffd100','#111111','solid'),
 'Dynamo Kyiv':('#f4f4f4','#0a4da2','solid'),'Spartak Moscow':('#d4001f','#f4f4f4','stripes'),'Young Boys':('#ffd100','#111111','solid'),'Basel':('#d4001f','#0a3d8f','halves'),'Maccabi Tel Aviv':('#ffd100','#0a4da2','solid'),
 'Fiorentina':('#6a2c91','#f4f4f4','solid'),'Bologna':('#a1122d','#0a3d8f','stripes'),'Stuttgart':('#f4f4f4','#e32219','solid'),'Frankfurt':('#202020','#e1000f','solid'),'Freiburg':('#d4001f','#111111','solid'),'Werder':('#1d9053','#f4f4f4','solid'),
}
def hx(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))

def dominant(path):
    try: im = Image.open(path).convert('RGBA').resize((48, 48))
    except Exception: return None
    bins = {}
    for r, g, b, a in im.getdata():
        if a < 200: continue
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if v > .93 and s < .12: continue          # logo background white
        key = (round(r / 40), round(g / 40), round(b / 40))
        w = 1 + 2.2 * s + (.4 if v > .25 else -.5)
        e = bins.setdefault(key, [0, 0, 0, 0]); e[0] += w; e[1] += r; e[2] += g; e[3] += b
    out = []
    for k, (w, r, g, b) in sorted(bins.items(), key=lambda kv: -kv[1][0]):
        n = sum(1 for _ in [0]) or 1
        c = (int(r / (w / 1)) if False else 0)
    # recompute properly: average colour per bin
    agg = {}
    for r, g, b, a in im.getdata():
        if a < 200: continue
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if v > .93 and s < .12: continue
        key = (round(r / 40), round(g / 40), round(b / 40))
        e = agg.setdefault(key, [0, 0, 0, 0]); e[0] += 1; e[1] += r; e[2] += g; e[3] += b
    ranked = sorted(agg.values(), key=lambda e: -(e[0] * (1 + 2 * colorsys.rgb_to_hsv(e[1] / e[0] / 255, e[2] / e[0] / 255, e[3] / e[0] / 255)[1])))
    cols = [(e[1] // e[0], e[2] // e[0], e[3] // e[0]) for e in ranked]
    return cols
def dist(a, b): return sum((x - y) ** 2 for x, y in zip(a, b)) ** .5
def hexc(c): return '#%02x%02x%02x' % tuple(c)
def shade(c, f): return tuple(max(0, min(255, int(x * f))) for x in c)
def lum(c): return .299 * c[0] + .587 * c[1] + .114 * c[2]

leagues = {}
for c in clubs:
    name = c['name']
    lg = c['league']; country = lg.split(' - ')[0].split()[0]
    base = BASE.get(country, 63)
    r = None
    for frag, v in R.items():
        if frag.lower() in name.lower(): r = v; break
    if r is None:
        j = int(hashlib.md5(c['id'].encode()).hexdigest()[:4], 16) % 6
        r = max(58, base - 1 - j)
    c['rating'] = r
    cols = dominant(os.path.join(ROOT, c['badge'])) if c.get('badge') else None
    if not cols: cols = [(25, 58, 89), (230, 235, 230)]
    pri = cols[0]
    sec = next((x for x in cols[1:] if dist(x, pri) > 90), None)
    if sec is None: sec = (245, 245, 240) if lum(pri) < 150 else (25, 35, 70)
    # very dark primaries keep a readable shirt
    if lum(pri) < 28: pri = shade(pri, 1) if max(pri) > 12 else (22, 24, 32)
    style = 'solid'
    for frag, st in STYLE.items():
        if frag.lower() in name.lower(): style = st; break
    for frag, (k1, k2, ks) in KIT.items():
        if frag.lower() in name.lower(): pri, sec, style = hx(k1), hx(k2), ks; break
    white = (244, 244, 238)
    away_base = white if lum(pri) < 200 else (sec if lum(sec) < 190 else (27, 42, 74))
    third = shade(pri, .28) if lum(pri) > 70 else (232, 200, 40)
    c['kits'] = {'home': hexc(pri), 'away': hexc(away_base), 'third': hexc(third), 'goalkeeper': c['kits'].get('goalkeeper', '#e4bc31')}
    c['kits2'] = {'home': hexc(sec), 'away': hexc(pri), 'third': hexc(sec)}
    c['kitStyle'] = style
    leagues.setdefault(lg, []).append(r)

# league emblems: abstract original marks (code + two colours + motif)
PAL = [('#6b1fd1', '#ff3cac'), ('#d9a400', '#7a1f1f'), ('#d1202f', '#1a1a1a'), ('#0a56d1', '#e8f0ff'), ('#0f9d58', '#06371f'), ('#e8590c', '#1b1b3a'),
       ('#00a3c4', '#07233a'), ('#c2185b', '#2a0a1e'), ('#5c6bc0', '#101340'), ('#2e7d32', '#e6ffe0'), ('#ff9800', '#3a1d00'), ('#455a64', '#cfe8ff')]
CODES = {'Austria':'AUT','Belgium':'BEL','Bulgaria':'BUL','Croatia':'CRO','Czech':'CZE','Denmark':'DEN','England':'EPL','France':'L1','Germany':'BUN','Greece':'GRE','Israel':'ISR','Italy':'SA','Netherlands':'ERE','Norway':'NOR','Poland':'POL','Portugal':'POR','Romania':'ROM','Russia':'RUS','Scotland':'SCO','Serbia':'SRB','Spain':'LL','Sweden':'SWE','Switzerland':'SUI','Türkiye':'TUR','Ukraine':'UKR'}
order = sorted(leagues, key=lambda k: -sum(leagues[k]) / len(leagues[k]))
meta = {}
for i, lg in enumerate(order):
    country = lg.split(' - ')[0].split()[0]
    c1, c2 = PAL[i % len(PAL)]
    meta[lg] = {'code': CODES.get(country, country[:3].upper()), 'c1': c1, 'c2': c2, 'motif': i % 5, 'avg': round(sum(leagues[lg]) / len(leagues[lg]), 1), 'order': i}
json.dump(meta, open(os.path.join(ROOT, 'data/league-meta.json'), 'w'), ensure_ascii=False, indent=1)

# players: stats follow club strength (+ role + stable per-player jitter)
rt = {c['id']: c['rating'] for c in clubs}
role_of = {}
for c in clubs:
    xi = c.get('startingXI', [])
    for i, pid in enumerate(xi): role_of[pid] = 'GK' if i == 0 else 'DF' if i <= 4 else 'MF' if i <= 7 else 'FW'
def jit(pid, k, span): return (int(hashlib.md5((pid + k).encode()).hexdigest()[:4], 16) % (2 * span + 1)) - span
cl = lambda v: max(35, min(96, int(v)))
for p in players:
    r = rt.get(p.get('club'), 70); role = role_of.get(p['id'], 'MF')
    d = {'GK': (0, -35, -10, 6), 'DF': (-2, -12, -2, 9), 'MF': (0, -3, 6, -4), 'FW': (4, 6, 0, -16)}[role]
    p['pace'] = cl(70 + (r - 75) * .4 + d[0] + jit(p['id'], 'a', 6))
    p['shooting'] = cl(r + d[1] + jit(p['id'], 'b', 5))
    p['passing'] = cl(r + d[2] + jit(p['id'], 'c', 5))
    p['defending'] = cl(r + d[3] + jit(p['id'], 'd', 5))
    p['ovr'] = cl(r + jit(p['id'], 'e', 4))
json.dump(clubs, open(os.path.join(ROOT, 'data/clubs.json'), 'w'), ensure_ascii=False)
json.dump(players, open(os.path.join(ROOT, 'data/players.json'), 'w'), ensure_ascii=False)
top = sorted(clubs, key=lambda c: -c['rating'])[:6]; print([(c['name'], c['rating']) for c in top], len(meta), 'leagues')
