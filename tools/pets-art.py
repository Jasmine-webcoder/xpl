#!/usr/bin/env python3
"""Makes pets-art.js: the game's official pictures of the Honkai: Star Rail cat cakes and chimeras
(from the HSR fandom wiki), turned into 64x64 pixel art, plus where each critter's eyes and mouth are
(so the app can draw blinking, sleeping, happy eyes, tears and so on over them).

  python3 tools/pets-art.py <cache-dir>       # needs Pillow and access to static.wikia.nocookie.net

Pictures are downloaded once into <cache-dir> and reused. The owner chose these critters for personal use.
"""
import sys, os, json, hashlib, urllib.parse, urllib.request
from PIL import Image, ImageFilter

N = 64
WIKI = 'https://static.wikia.nocookie.net/houkai-star-rail/images/{}/{}/{}/revision/latest'
# key: (wiki file name, left eye centre, right eye centre or None when covered, e.g. an eyepatch)
CRITTERS = {
  'snowcap': ('Rare_Creation_Coconut_Snow_Cap', (30, 39), (46, 39)),
  'dumpling': ('Rare_Creation_Rice_Dumpling', (31, 36), (46, 36)),
  'redbean': ('Rare_Creation_Red_Bean_Milk', (27, 38), (45, 38)),
  'mochi': ('Rare_Creation_Diviner_Mochi', (32, 38), (46, 38)),
  'trouble': ('Rare_Creation_Troublemaker', (30, 36), (45, 36)),
  'wisteria': ('Rare_Creation_Wisteria_Cake', (31, 38), (46, 38)),
  'dango': ('Rare_Creation_Flower-Viewing_Dango', (29, 38), (43, 38)),
  'dozing': ('Rare_Creation_Dozing_Meow', (29, 38), (44, 38)),
  'latte': ('Rare_Creation_AstraLatte', (30, 37), (44, 37)),
  'shader': ('Rare_Creation_Shader_Cat', (30, 37), (45, 37)),
  'trash': ('Rare_Creation_Trash_Cake', (30, 37), (45, 37)),
  'sugar': ('Rare_Creation_Pure_Sugar_Child', (31, 37), (46, 37)),
  'firefly': ('Rare_Creation_Fluffy_Firefly', (30, 38), (45, 38)),
  'tiramisu': ('Rare_Creation_Mint_Tiramisu', (30, 38), (45, 38)),
  'lucky': ('Rare_Creation_Lucky_Snack', (30, 38), (45, 38)),
  'sesame': ('Rare_Creation_Sesame_Cake', (30, 39), (45, 39)),
  'lambda': ("Rare_Creation_Lambda's_Friend", (29, 37), (46, 37)),
  'icecake': ('Rare_Creation_Ice_Cake', (30, 38), (46, 38)),
  'honey': ('Rare_Creation_Honey_Dice', (30, 38), (45, 38)),
  'gravi': ('Rare_Creation_GraviCrisp', (30, 39), (45, 39)),
  'peamousse': ('Rare_Creation_Butterfly_Pea_Mousse', (30, 38), (45, 38)),
  'peach': ('Rare_Creation_White_Peach_Pudding', (30, 38), (45, 38)),
  'sundae': ('Rare_Creation_Sundae_Angelica', (30, 38), (45, 38)),
  'jade': ('Rare_Creation_White_Jade_Green_Dumpling', (31, 38), (46, 38)),
  'gamer': ('Rare_Creation_Gateau_Gamer', (29, 37), (45, 37)),
  'blueberry': ('Rare_Creation_Blueberry_Jar', (29, 39), (45, 39)),
  'charmony': ('Rare_Creation_Charmony_Kitty', (30, 39), (45, 39)),
  'akivimeow': ('Rare_Creation_Akivimeow', (30, 39), (44, 39)),
  'catthief': ('Chrysos_Awoo_Championship_Master_Cat-Thief', (30, 22), (44, 22)),
  'figstew': ('Chrysos_Awoo_Championship_Fig_Stew', (30, 18), (46, 18)),
  'krenabis': ('Chrysos_Awoo_Championship_Krenabis', (31, 23), (46, 23)),
  'gummy': ('Chrysos_Awoo_Championship_Gummy_Roll', (29, 23), (44, 23)),
  'butterfly': ('Chrysos_Awoo_Championship_Butterfly_Cake', (31, 25), (45, 25)),
  'oatmeal': ('Chrysos_Awoo_Championship_Oatmeal', (30, 25), (46, 25)),
  'cyrup': ('Chrysos_Awoo_Championship_Cyrup', (31, 21), (46, 21)),
  'dux': ('Chrysos_Awoo_Championship_Dux_Beast', (31, 23), (46, 23)),
  'gurgle': ('Chrysos_Awoo_Championship_Gurgling_Fish', (33, 25), (46, 25)),
  'vigethos': ('Chrysos_Awoo_Championship_Vigethos', (30, 27), (45, 27)),
  'apple': ('Chrysos_Awoo_Championship_Candied_Apple', (31, 21), (46, 21)),
  'nanus': ('Chrysos_Awoo_Championship_Nanus', (30, 25), None),
  'toasty': ('Chrysos_Awoo_Championship_Toasty_Dragon', (30, 24), (44, 24)),
  'lostmera': ('Item_Lostmera', (10, 28), (24, 29)),
  'kafkanon': ('Item_Kafkanon', (7, 25), (23, 26)),
  'sugarcam': ('Item_Sugarcrystal_Camera', (11, 25), (26, 27)),
  'sesamepaste': ('Item_Sesame_Paste', (8, 23), (23, 26)),
}
ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz:;!?#%&*+-<=>@^_~'   # index 0 (first) is see-through

def fetch(cache, name):
    f = name + '.png'; path = os.path.join(cache, f)
    if not os.path.exists(path):
        h = hashlib.md5(f.encode()).hexdigest()
        urllib.request.urlretrieve(WIKI.format(h[0], h[:2], urllib.parse.quote(f)), path)
    return path

def pixelate(path):
    im = Image.open(path).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    w, h = im.size; s = (N - 2) / max(w, h); nw, nh = max(1, round(w * s)), max(1, round(h * s))
    sm = im.resize((nw * 4, nh * 4), Image.LANCZOS).resize((nw, nh), Image.BOX).filter(ImageFilter.UnsharpMask(radius=1, percent=60, threshold=2))
    can = Image.new('RGBA', (N, N)); can.paste(sm, ((N - nw) // 2, N - 1 - nh), sm)
    a = can.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    px = can.load(); A = a.load(); ol = []
    # a dark outline, tinted by what it borders
    for y in range(N):
        for x in range(N):
            if A[x, y]: continue
            nb = [px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < N and 0 <= y + dy < N and A[x + dx, y + dy]]
            if nb: ol.append((x, y, [sum(c[i] for c in nb) / len(nb) for i in range(3)]))
    for x, y, (r, g, b) in ol: px[x, y] = (int(r * .22 + 22), int(g * .22 + 15), int(b * .22 + 29), 255); A[x, y] = 128
    rgb = Image.new('RGB', (N, N)); rgb.paste(can.convert('RGB'), (0, 0), a.point(lambda v: 255 if v else 0))
    q = rgb.quantize(colors=len(ALPHA) - 1, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = q.getpalette()[:3 * (len(ALPHA) - 1)]; Q = q.load()
    grid = [[(Q[x, y] + 1) if A[x, y] else 0 for x in range(N)] for y in range(N)]
    cols = ['%02x%02x%02x' % tuple(pal[3 * i:3 * i + 3]) for i in range(len(pal) // 3)]
    return grid, cols

def lum(c): return (.3 * int(c[0:2], 16) + .59 * int(c[2:4], 16) + .11 * int(c[4:6], 16)) / 255

def eye(grid, cols, c, chim):
    """from a rough centre: the fur around the eye (most common colour in a ring), then the eye = the non-fur blob in the middle"""
    cx, cy = c; R = 6 if not chim else 5
    ring = {}
    for y in range(cy - R - 3, cy + R + 4):
        for x in range(cx - R - 3, cx + R + 4):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** .5
            if R + .5 <= d <= R + 3 and 0 <= x < N and 0 <= y < N and grid[y][x]: ring[grid[y][x]] = ring.get(grid[y][x], 0) + 1
    fur = max(ring, key=ring.get); fl = lum(cols[fur - 1])
    def far(v): return v and abs(lum(cols[v - 1]) - fl) > .14
    pts = [(x, y) for y in range(cy - R, cy + R + 1) for x in range(cx - R, cx + R + 1)
           if 0 <= x < N and 0 <= y < N and ((x - cx) ** 2 + (y - cy) ** 2) ** .5 <= R and far(grid[y][x])]
    if len(pts) < 6: return [cx, cy, 3.5 if chim else 4.5, 4 if chim else 5]
    xs = sorted(p[0] for p in pts); ys = sorted(p[1] for p in pts)
    lo = lambda a: a[len(a) // 12]; hi = lambda a: a[-1 - len(a) // 12]
    ex = (lo(xs) + hi(xs)) / 2; ey = (lo(ys) + hi(ys)) / 2
    rx = min(5.5 if not chim else 4.5, max(3, (hi(xs) - lo(xs) + 1) / 2)); ry = min(6 if not chim else 5, max(3.5, (hi(ys) - lo(ys) + 1) / 2))
    return [round(ex, 1), round(ey, 1), rx, ry]

def mouth(grid, cols, eyes):
    e = [x for x in eyes if x]; mx = round(sum(x[0] for x in e) / len(e)) if len(e) > 1 else round(e[0][0] + 7)
    y0 = round(max(x[1] + x[3] for x in e)) - 1
    base = grid[y0][mx]; bl = lum(cols[base - 1]) if base else 1
    for y in range(y0, min(N, y0 + 8)):
        for x in range(mx - 2, mx + 3):
            v = grid[y][x]
            if v and abs(lum(cols[v - 1]) - bl) > .25: return [mx, y]
    return [mx, y0 + 3]

def rle(grid):
    flat = [v for row in grid for v in row]; out = []; i = 0
    while i < len(flat):
        j = i
        while j < len(flat) and flat[j] == flat[i]: j += 1
        out.append(ALPHA[flat[i]] + (str(j - i) if j - i > 1 else '')); i = j
    return ''.join(out)

def main():
    cache = sys.argv[1]; os.makedirs(cache, exist_ok=True); art = {}
    for k, (name, le, re) in CRITTERS.items():
        grid, cols = pixelate(fetch(cache, name)); chim = not name.startswith('Rare_')
        eyes = [eye(grid, cols, le, chim), eye(grid, cols, re, chim) if re else None]
        art[k] = {'p': ''.join(cols), 'd': rle(grid), 'e': eyes, 'm': mouth(grid, cols, eyes)}
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with open(os.path.join(root, 'pets-art.js'), 'w') as f:
        f.write('// Generated by tools/pets-art.py: the game\'s pictures of each critter as 64x64 pixel art (personal use).\n'
                '// p: palette (6 hex digits each), d: pixels (one letter per palette colour, A = see-through, then a run length),\n'
                '// e: eyes [x, y, half width, half height] (null when covered), m: mouth [x, y].\n'
                'const HSR_ART=' + json.dumps(art, separators=(',', ':')) + ';\n')
    print('pets-art.js:', os.path.getsize(os.path.join(root, 'pets-art.js')), 'bytes')

if __name__ == '__main__': main()
