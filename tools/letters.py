# Draws every letter that song, band and playlist names use, once, for the pictures of link previews (server/letters.bin).
# Run it by hand when new names bring new letters: python3 tools/letters.py. Needs Pillow, Liberation Sans and Noto Sans CJK.
# File: json with { letter: [offset, width, height, left, top, advance] }, its length first (4 bytes), then the pixels. All of it deflated.
import json, struct, unicodedata, zlib
from PIL import Image, ImageDraw, ImageFont
SIZE = 112
latin = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', SIZE)
asian = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', SIZE)
data = lambda name: json.load(open(f'public/data/{name}.json'))
texts = [t for s in data('songs')['songs'] for t in (s['artist'], s['title'])] + [p['name'] for p in data('playlists')['playlists'] + data('mine')]
letters = {chr(c) for c in [*range(32, 127), *range(0xa1, 0x180)]} | set('–—‘’“”…·') | {c for t in texts for c in unicodedata.normalize('NFC', t)}
# These need real typesetting. Such a name is left off the picture and only stands in the text under it.
hard = lambda c: unicodedata.name(c, 'CONTROL').split()[0] in ('THAI', 'ARABIC', 'MYANMAR', 'CONTROL', 'COMBINING') or ord(c) > 0xffff
nothing = {bytes(f.getmask('\U0010fffe')) for f in (latin, asian)}
index, pixels = {}, bytearray()
for c in sorted(letters):
    if hard(c): continue
    font = next((f for f in (latin, asian) if c == ' ' or (bytes(f.getmask(c)) not in nothing and f.getbbox(c)[2])), None)
    if not font: print('no letter for', c); continue
    left, top, right, bottom = font.getbbox(c, anchor='ls')
    w, h = max(0, right - left), max(0, bottom - top)
    if w and h:
        im = Image.new('L', (w, h)); ImageDraw.Draw(im).text((-left, -top), c, 255, font, anchor='ls')
        index[c] = [len(pixels), w, h, left, top, round(font.getlength(c), 2)]; pixels += bytes(v & 0xf0 for v in im.tobytes())
    else: index[c] = [0, 0, 0, 0, 0, round(font.getlength(c), 2)]
head = json.dumps({'size': SIZE, 'letters': index}, ensure_ascii=False).encode()
open('server/letters.bin', 'wb').write(zlib.compress(struct.pack('<I', len(head)) + head + pixels, 9))
print(len(index), 'letters')
