# Reads the whole MusicBrainz database from the files they publish, and keeps only what is about our bands. round.mjs goes on from there.
#   canonical: every recording with its band and record.   artist: who they are and their pages.   release-group: their records.
import csv, io, json, re, subprocess, sys, unicodedata, urllib.request
import orjson
csv.field_size_limit(1 << 30)
UA = {'User-Agent': 'shoegaze.io/1.0 ( https://shoegaze.io )'}
BASE = 'https://data.metabrainz.org/pub/musicbrainz/'
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read().decode()
def fold(t):
    t = unicodedata.normalize('NFKD', str(t or '')); t = ''.join(c for c in t if not unicodedata.category(c).startswith('M')).lower()
    return re.sub(r'(?:[^\w]|_)+', ' ', t).strip()
cut = lambda t: re.sub(r'\s*[(\[].*?[)\]]', '', t).strip() or t
bare = lambda t: fold(cut(t)) or fold(t)
SAME = {'thewhisperer2': 'thewhisperer', 'thebilindabutchers': 'bilindabutchers', 'depreciationguild': 'thedepreciationguild', 'thefleetingjoys': 'fleetingjoys'}
def key(a): k = fold(a).replace(' ', '') or a; return SAME.get(k, k)
bands = {}
for s in json.load(open('public/data/songs.json'))['songs']:
    if s.get('artist') and s['title'] != 'title unknown': bands.setdefault(key(s['artist']), {}).setdefault(bare(s['title']), []).append(s['id'])
print('bands', len(bands), flush=True)
X = {k: {} for k in ('found', 'songs', 'info', 'pages', 'records', 'covers', 'done')}
def lines(url, how, want):
    p = subprocess.Popen(f"curl -sSfL --retry 5 -A 'shoegaze.io/1.0' '{url}' | {how}", shell=True, stdout=subprocess.PIPE, bufsize=1 << 22); return p.stdout

folder = sorted(re.findall(r'href="(musicbrainz-canonical-dump-[\d-]+)/"', get(BASE + 'canonical_data/')))[-1]
file = re.findall(r'href="([^"]+\.tar\.zst)"', get(f'{BASE}canonical_data/{folder}/'))[0]; print(folder, file, flush=True)
n = 0; memo = {}
rows = csv.reader(io.TextIOWrapper(lines(f'{BASE}canonical_data/{folder}/{file}', "zstd -dc | tar -xO --wildcards '*canonical_musicbrainz_data.csv'", None), encoding='utf8'))
head = next(rows); print(head, flush=True); I = {h: i for i, h in enumerate(head)}
for r in rows:
    n += 1
    name = r[I['artist_credit_name']]; k = memo.get(name)
    if k is None:
        k = key(name); k = k if k in bands else ''
        if len(memo) < 3_000_000: memo[name] = k
    if not k: continue
    ids = bands[k].get(bare(r[I['recording_name']]))
    mb = re.findall(r'[0-9a-f-]{36}', r[I['artist_mbids']])
    if not ids or len(mb) != 1: continue
    f = X['found'].setdefault(k, {}); f[mb[0]] = f.get(mb[0], 0) + 1
    for i in ids: X['songs'].setdefault(i, []).append([mb[0], r[I['release_name']], int(r[I['year']] or 0) if 'year' in I and (r[I['year']] or '0').isdigit() else 0])
print('recordings', n, 'bands found', len(X['found']), flush=True)
ids = {i for f in X['found'].values() for i in f}

J = BASE + 'data/json-dumps/' + get(BASE + 'data/json-dumps/LATEST').strip() + '/'
n = 0
for l in lines(J + 'artist.tar.xz', "xz -dc -T0 | tar -xO mbdump/artist", None):
    n += 1; a = orjson.loads(l)
    if a['id'] not in ids: continue
    area = [x['name'] for x in (a.get('begin-area'), a.get('area')) if x]; life = a.get('life-span') or {}
    X['info'][a['id']] = {'name': a['name'], 'note': a.get('disambiguation') or '', 'tags': [t['name'] for t in a.get('tags') or [] if t.get('count', 0) > 0], 'place': ', '.join(dict.fromkeys(area)), 'from': (life.get('begin') or '')[:4], 'to': (life.get('end') or '')[:4], 'over': bool(life.get('ended'))}
    X['pages'][a['id']] = [[x['type'], x['url']['resource'], 1 if x.get('ended') else 0] for x in a.get('relations') or [] if x.get('url')]
print('artists', n, 'kept', len(X['info']), 'with pages', sum(1 for p in X['pages'].values() if p), flush=True)
n = 0
for l in lines(J + 'release-group.tar.xz', "xz -dc -T0 | tar -xO mbdump/release-group", None):
    n += 1; g = orjson.loads(l)
    for c in g.get('artist-credit') or []:
        i = (c.get('artist') or {}).get('id')
        if i in ids: X['records'].setdefault(i, []).append([g['id'], g['title'], g.get('primary-type') or '', (g.get('first-release-date') or '')[:4], ','.join(g.get('secondary-types') or [])])
print('records', n, 'kept', sum(map(len, X['records'].values())), flush=True)
json.dump(X, open('round.json', 'w'), ensure_ascii=False)
