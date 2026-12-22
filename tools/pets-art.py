#!/usr/bin/env python3
"""Makes pets-art.js: the Honkai: Star Rail cat cakes and chimeras as clean 32x32 pixel art, from the game's official
pictures on the HSR fandom wiki (the owner's choice, for personal use).

  python3 tools/pets-art.py <cache-dir>       # needs Pillow and access to static.wikia.nocookie.net

- Cel style: each picture is flattened to a few colours, each pixel takes the colour most of it covers (no blending),
  a dark line goes where two very different colours meet, and a dark outline goes round the outside.
- Chimeras stand on four legs in the three-quarter view the game shows them in. Seven have an official four-legged
  picture; the other ten are General Doe-Eyes's official four-legged picture recoloured to their own fur and ruff
  colours (from their upright championship picture), with their own headgear (crown, horns, antlers...) on top.
- The eyes are taken out of the picture (filled with the fur around them) and stored as data, so the app draws
  every eye itself, open or closed, in one style (pets.js).
Pictures are downloaded once into <cache-dir> and reused.
"""
import sys, os, json, hashlib, urllib.parse, urllib.request, colorsys
from PIL import Image, ImageFilter

N = 32
Z = N / 96   # sizes below were tuned at 96 pixels
WIKI = 'https://static.wikia.nocookie.net/houkai-star-rail/images/{}/{}/{}/revision/latest'
ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz:;!?#%&*+-<=>@^_~'   # A (index 0) is see-through

# key: (kind, wiki picture, eyes [x, y, half width, half height] in that picture's pixels, None = covered, eye style)
# kind: cake | four (an official four-legged picture) | doe (an upright championship picture: its colours and headgear go onto
#   General Doe-Eyes's official four-legged picture; the last value is the line above which its headgear is, or None)
# eye styles: round (default), star (a gold star inside), sparkle (a white four-point sparkle), ring (dark eyes with a bright rim)
CRITTERS = {
  'snowcap': ('cake', 'Rare_Creation_Coconut_Snow_Cap', [[238, 284, 34, 41], [348, 288, 37, 37]], 'round'),
  'dumpling': ('cake', 'Rare_Creation_Rice_Dumpling', [[242, 284, 33, 36], [346, 284, 33, 36]], 'ring'),
  'redbean': ('cake', 'Rare_Creation_Red_Bean_Milk', [[220, 280, 37, 37], [345, 277, 34, 41]], 'round'),
  'mochi': ('cake', 'Rare_Creation_Diviner_Mochi', [[246, 283, 34, 37], [351, 283, 30, 37]], 'round'),
  'trouble': ('cake', 'Rare_Creation_Troublemaker', [[238, 287, 43, 33], [346, 280, 40, 40]], 'round'),
  'wisteria': ('cake', 'Rare_Creation_Wisteria_Cake', [[238, 298, 36, 36], [349, 298, 36, 36]], 'round'),
  'dango': ('cake', 'Rare_Creation_Flower-Viewing_Dango', [[235, 283, 37, 37], [333, 286, 41, 41]], 'round'),
  'dozing': ('cake', 'Rare_Creation_Dozing_Meow', [[234, 283, 37, 37], [350, 279, 30, 41]], 'round'),
  'latte': ('cake', 'Rare_Creation_AstraLatte', [[241, 273, 37, 37], [341, 273, 37, 37]], 'round'),
  'shader': ('cake', 'Rare_Creation_Shader_Cat', [[238, 291, 36, 36], [349, 284, 36, 36]], 'round'),
  'trash': ('cake', 'Rare_Creation_Trash_Cake', [[238, 294, 36, 40], [346, 287, 33, 40]], 'ring'),
  'sugar': ('cake', 'Rare_Creation_Pure_Sugar_Child', [[238, 287, 36, 40], [349, 294, 43, 40]], 'round'),
  'firefly': ('cake', 'Rare_Creation_Fluffy_Firefly', [[245, 277, 41, 34], [345, 277, 34, 41]], 'round'),
  'tiramisu': ('cake', 'Rare_Creation_Mint_Tiramisu', [[234, 273, 37, 37], [348, 280, 44, 37]], 'round'),
  'lucky': ('cake', 'Rare_Creation_Lucky_Snack', [[238, 291, 29, 36], [342, 291, 36, 36]], 'sparkle'),
  'sesame': ('cake', 'Rare_Creation_Sesame_Cake', [[238, 301, 36, 33], [349, 298, 36, 29]], 'ring'),
  'lambda': ('cake', "Rare_Creation_Lambda's_Friend", [[231, 291, 43, 43], [353, 287, 40, 40]], 'ring'),
  'icecake': ('cake', 'Rare_Creation_Ice_Cake', [[238, 298, 36, 36], [353, 291, 40, 36]], 'sparkle'),
  'honey': ('cake', 'Rare_Creation_Honey_Dice', [[243, 279, 45, 34], [351, 283, 37, 37]], 'star'),
  'gravi': ('cake', 'Rare_Creation_GraviCrisp', [[241, 288, 37, 37], [348, 288, 37, 37]], 'round'),
  'peamousse': ('cake', 'Rare_Creation_Butterfly_Pea_Mousse', [[234, 284, 37, 41], [345, 277, 34, 41]], 'round'),
  'peach': ('cake', 'Rare_Creation_White_Peach_Pudding', [[238, 277, 41, 41], [345, 277, 34, 41]], 'round'),
  'sundae': ('cake', 'Rare_Creation_Sundae_Angelica', [[241, 277, 37, 41], [348, 280, 37, 37]], 'ring'),
  'jade': ('cake', 'Rare_Creation_White_Jade_Green_Dumpling', [[238, 273, 34, 37], [348, 273, 37, 37]], 'round'),
  'gamer': ('cake', 'Rare_Creation_Gateau_Gamer', [[234, 273, 37, 37], [352, 270, 41, 41]], 'round'),
  'blueberry': ('cake', 'Rare_Creation_Blueberry_Jar', [[234, 284, 37, 41], [345, 284, 34, 41]], 'ring'),
  'charmony': ('cake', 'Rare_Creation_Charmony_Kitty', [[234, 286, 37, 41], [350, 283, 30, 37]], 'round'),
  'akivimeow': ('cake', 'Rare_Creation_Akivimeow', [[234, 284, 37, 41], [345, 280, 34, 37]], 'star'),
  'catthief': ('doe', 'Chrysos_Awoo_Championship_Master_Cat-Thief', [[178, 156, 22, 20], [242, 152, 18, 20]], 'round', 108),
  'figstew': ('doe', 'Chrysos_Awoo_Championship_Fig_Stew', [[179, 160, 20, 18], [244, 156, 16, 18]], 'round', None),
  'krenabis': ('four', 'Item_Krenabis', [[51, 116, 11, 22], [106, 122, 16, 20]], 'star'),
  'gummy': ('doe', 'Chrysos_Awoo_Championship_Gummy_Roll', [[178, 154, 21, 23], [244, 154, 21, 23]], 'round', 112),
  'butterfly': ('doe', 'Chrysos_Awoo_Championship_Butterfly_Cake', [[173, 143, 23, 20], [248, 145, 20, 23]], 'round', 112),
  'oatmeal': ('doe', 'Chrysos_Awoo_Championship_Oatmeal', [[168, 156, 23, 21], [244, 156, 19, 21]], 'round', 118),
  'cyrup': ('four', 'Item_Cyrup', [[48, 107, 10, 21], [103, 116, 15, 21]], 'round'),
  'dux': ('doe', 'Chrysos_Awoo_Championship_Dux_Beast', [[168, 157, 21, 21], [242, 157, 16, 21]], 'round', 104),
  'gurgle': ('doe', 'Chrysos_Awoo_Championship_Gurgling_Fish', [[180, 156, 24, 22], [245, 153, 20, 24]], 'round', 108),
  'vigethos': ('four', 'Item_Vigethos', [[52, 113, 11, 22], [108, 117, 17, 21]], 'round'),
  'apple': ('doe', 'Chrysos_Awoo_Championship_Candied_Apple', [[178, 153, 22, 22], [245, 153, 18, 22]], 'round', 118),
  'nanus': ('doe', 'Chrysos_Awoo_Championship_Nanus', [[177, 145, 23, 23], None], 'round', 104),
  'toasty': ('doe', 'Chrysos_Awoo_Championship_Toasty_Dragon', [[179, 158, 18, 21], [245, 156, 18, 18]], 'round', 110),
  'lostmera': ('four', 'Item_Lostmera', [[51, 112, 16, 20], [110, 116, 18, 20]], 'round'),
  'kafkanon': ('four', 'Item_Kafkanon', [[46, 113, 17, 17], [107, 115, 17, 18]], 'round'),
  'sugarcam': ('four', 'Item_Sugarcrystal_Camera', [[52, 105, 15, 17], [111, 116, 19, 17]], 'round'),
  'sesamepaste': ('four', 'Item_Sesame_Paste', [[51, 99, 17, 19], [107, 108, 19, 17]], 'ring'),
}

def fetch(cache, name):
    f = name + '.png'; path = os.path.join(cache, f)
    if not os.path.exists(path):
        h = hashlib.md5(f.encode()).hexdigest()
        urllib.request.urlretrieve(WIKI.format(h[0], h[:2], urllib.parse.quote(f)), path)
    return Image.open(path).convert('RGBA')

def lum(c): return (.3 * c[0] + .59 * c[1] + .11 * c[2]) / 255
def bbox(im): return im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()

def median_colour(im, box):
    px = [im.getpixel((x, y)) for x in range(box[0], box[2], 2) for y in range(box[1], box[3], 2)]
    px = sorted((p for p in px if p[3] > 200), key=lum); return px[len(px) // 2][:3]

BASE = 'Item_General_Doe-Eyes'   # an official four-legged chimera with a plain head and a coloured ruff
HEAD = (104, 102, 84, 74)          # its head: centre x, y, half width, half height
BASE_EYES = [[41, 109, 12, 24], [98, 116, 20, 22]]
PAD = 60                           # room above its head for horns and crowns

def components(mask, w, h):
    """sizes of the connected pieces of a set of (x, y) pixels"""
    seen = set(); out = []
    for p in mask:
        if p in seen: continue
        st = [p]; seen.add(p); comp = []
        while st:
            x, y = st.pop(); comp.append((x, y))
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in mask and q not in seen: seen.add(q); st.append(q)
        out.append(comp)
    return out

def on_doe(up, base, cut, patch):
    """the upright chimera's colours and headgear on Doe-Eyes: head, back and tail in its fur colour, the ruff in its ruff colour"""
    x0, y0, x1, y1 = bbox(up); w = x1 - x0
    fur = median_colour(up, (x0 + int(w * .4), 112, x0 + int(w * .6), 126))
    ruff = median_colour(up, (x0 + int(w * .22), 226, x0 + int(w * .36), 244))
    belly = median_colour(up, (x0 + int(w * .42), 280, x0 + int(w * .58), 300))
    bp = base.load(); W, H = base.size; out = Image.new('RGBA', (W, H + PAD)); op = out.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = bp[x, y]
            if a < 25: continue
            inhead = ((x - HEAD[0]) / HEAD[2]) ** 2 + ((y - HEAD[1]) / HEAD[3]) ** 2 <= 1
            bird = 18 <= x <= 92 and y <= 74
            if bird and not inhead: continue   # the bird on its head: taken off
            h, sat, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); l = lum((r, g, b))
            if bird and (sat > .18 or l < .55): r, g, b = fur; l = .8; h, sat, v = colorsys.rgb_to_hsv(*[c / 255 for c in fur])
            if l < .28 and sat < .5: op[x, y + PAD] = tuple(int(c * .25) for c in fur) + (a,); continue   # line art, in a dark fur shade
            if (h < .1 or h > .9) and sat > .25 and v < .6: t, k = ruff, v / .45          # the dark brown ruff
            elif .5 < h < .7 and sat > .35: t, k = ruff, .8                               # the blue tassels
            elif sat > .2 and (h < .08 or h > .9) and l > .6: op[x, y + PAD] = (r, g, b, a); continue   # pink ears, blush
            elif l < .86: t, k = fur, l / .78                                              # grey head, back, tail
            else: t, k = belly, l / .96
            k = min(1.15, max(.35, k)); op[x, y + PAD] = tuple(min(255, int(c * k)) for c in t) + (a,)
    if cut:   # headgear: what the upright picture has above its head line, scaled to this head, small stray bits dropped
        acc = up.crop((x0, y0, x1, cut)); sc = 168 / w
        acc = acc.resize((max(1, round(acc.width * sc)), max(1, round(acc.height * sc))), Image.LANCZOS); ap = acc.load()
        keep = {(x, y) for y in range(acc.height) for x in range(acc.width) if ap[x, y][3] > 60}
        for comp in components(keep, acc.width, acc.height):
            if len(comp) < 80:
                for x, y in comp: ap[x, y] = (0, 0, 0, 0)
        for x in range(acc.width):   # the head's own top outline sits along the cut: drop dark pixels near it
            for y in range(max(0, acc.height - 6), acc.height):
                if lum(ap[x, y][:3]) < .4: ap[x, y] = (0, 0, 0, 0)
        out.paste(acc, (HEAD[0] - acc.width // 2 - 6, PAD + HEAD[1] - HEAD[3] + 14 - acc.height), acc)
    if patch:   # an eyepatch over the far eye: dark, with a gold mark
        px_, py_, rx, ry = BASE_EYES[1]; o = out.load()
        for y in range(py_ - ry - 4, py_ + ry + 5):
            for x in range(px_ - rx - 4, px_ + rx + 5):
                d = ((x - px_) / (rx + 3)) ** 2 + ((y - py_) / (ry + 2)) ** 2
                if d <= 1: o[x, y + PAD] = (232, 194, 90, 255) if d < .12 else (34, 40, 58, 255) if d < .85 else (18, 20, 30, 255)
        for i in range(-40, 30):   # the strap
            for t in range(3): o[px_ + i, py_ - ry - 6 - i // 3 + t + PAD] = (18, 20, 30, 255)
    return out, [None if patch and i else [e[0], e[1] + PAD, e[2], e[3]] for i, e in enumerate(BASE_EYES)]

def eye_colours(im, e, style):
    """iris colour from the picture's eye (its most common clearly-coloured pixel), and for ring eyes the rim colour"""
    cx, cy, rx, ry = e; n = {}; ring = {}
    for y in range(int(cy - ry), int(cy + ry)):
        for x in range(int(cx - rx), int(cx + rx)):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d > 1 or not (0 <= x < im.width and 0 <= y < im.height): continue
            r, g, b, a = im.getpixel((x, y))
            if a < 200: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if s > .3 and .25 < v:
                key = (r // 24 * 24 + 12, g // 24 * 24 + 12, b // 24 * 24 + 12)
                (ring if d > .5 else n)[key] = (ring if d > .5 else n).get(key, 0) + 1
    pick = lambda c: max(c, key=c.get) if c else None
    iris = pick(n) or pick(ring) or (90, 110, 160)
    if style == 'ring': return '%02x%02x%02x' % (pick(ring) or iris)
    return '%02x%02x%02x' % iris

def cel(im, K=round(16 - 4 * (1 - Z)), T=.2 + .12 * (1 - Z), width=None, at=None):   # small pictures: fewer colours, only strong lines
    """flat-colour pixel art at N: returns rows of (r,g,b) or None, and the picture→pixel transform.
    By default it fills the frame, standing on the bottom; with width/at it is that wide, its bottom-left at `at`."""
    x0, y0, x1, y1 = bbox(im); im = im.crop((x0, y0, x1, y1)); w, h = im.size
    s = width / w if width else min((N - 2) / h, (N - 2 - 2 * max(1, round(3 * Z))) / w)   # room at the sides for the jelly sway
    nw, nh = max(1, round(w * s)), max(1, round(h * s)); f = 4
    med = im.resize((nw * f, nh * f), Image.LANCZOS); A = med.getchannel('A').load()
    q = med.convert('RGB').filter(ImageFilter.MedianFilter(3)).quantize(colors=K, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    pal = q.getpalette()[:3 * K]; P = [tuple(pal[3 * i:3 * i + 3]) for i in range(K)]; Q = q.load()
    g = [[None] * nw for _ in range(nh)]
    for y in range(nh):
        for x in range(nw):
            cnt = {}; al = 0
            for j in range(y * f, y * f + f):
                for i in range(x * f, x * f + f):
                    if A[i, j] > 110: al += 1; cnt[Q[i, j]] = cnt.get(Q[i, j], 0) + 1
            if al * 2 >= f * f: g[y][x] = max(cnt, key=cnt.get)
    for _ in range(2):   # lone pixels take their neighbours' colour
        g2 = [r[:] for r in g]
        for y in range(1, nh - 1):
            for x in range(1, nw - 1):
                v = g[y][x]; nb = [g[y - 1][x], g[y + 1][x], g[y][x - 1], g[y][x + 1]]
                if v is not None and v not in nb and None not in nb:
                    c = {}; [c.__setitem__(n, c.get(n, 0) + 1) for n in nb]; g2[y][x] = max(c, key=c.get)
        g = g2
    col = [[P[v] if v is not None else None for v in r] for r in g]
    out = [r[:] for r in col]
    for y in range(nh):   # a dark line on the darker side of a strong edge
        for x in range(nw):
            c = col[y][x]
            if c is None: continue
            for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < nw and 0 <= yy < nh and col[yy][xx] is not None and lum(col[yy][xx]) - lum(c) > T:
                    out[y][x] = tuple(int(v * .55 + 8) for v in c); break
    ox, oy = (at[0], at[1] - nh) if at else ((N - nw) // 2, N - 1 - nh)
    G = [[None] * N for _ in range(N)]
    for y in range(nh):
        for x in range(nw):
            if 0 <= oy + y < N and 0 <= ox + x < N: G[oy + y][ox + x] = out[y][x]
    return G, lambda px, py: (ox + (px - x0) * s, oy + (py - y0) * s), s

def outline(G):
    ol = []
    for y in range(N):
        for x in range(N):
            if G[y][x]: continue
            nb = [G[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < N and 0 <= y + dy < N and G[y + dy][x + dx]]
            if nb: ol.append((x, y, tuple(int(sum(c[i] for c in nb) / len(nb) * .18 + (26, 18, 38)[i]) for i in range(3))))
    for x, y, c in ol: G[y][x] = c

def take_out_eye(G, cx, cy, rx, ry):
    """fill the eye with the fur just below and beside it (the most common colour in a ring round its lower half)"""
    n = {}; pad = max(1, Z)
    for y in range(int(cy), int(cy + ry + 4)):
        for x in range(int(cx - rx - 4), int(cx + rx + 5)):
            d = ((x - cx) / (rx + 1.5 * pad)) ** 2 + ((y - cy) / (ry + 1.5 * pad)) ** 2
            if 1.05 < d < 2.2 and 0 <= x < N and 0 <= y < N and G[y][x] and lum(G[y][x]) > .12: n[G[y][x]] = n.get(G[y][x], 0) + 1
    fur = max(n, key=n.get) if n else (255, 255, 255)
    for y in range(int(cy - ry - 2), int(cy + ry + 3)):
        for x in range(int(cx - rx - 2), int(cx + rx + 3)):
            if 0 <= x < N and 0 <= y < N and G[y][x] and ((x - cx) / (rx + pad)) ** 2 + ((y - cy) / (ry + pad)) ** 2 <= 1: G[y][x] = fur
    return fur

def mouth(G, eyes, fur):
    e = [x for x in eyes if x]; mx = round(sum(x[0] for x in e) / len(e)) if len(e) > 1 else round(e[0][0] + e[0][2] * 1.6)
    y0 = round(max(x[1] + x[3] for x in e))
    for y in range(y0, min(N, y0 + max(4, round(10 * Z)))):
        for x in range(mx - 3, mx + 4):
            v = G[y][x]
            if v and abs(lum(v) - lum(fur)) > .25: return [mx, y]
    return [mx, y0 + max(1, round(3 * Z))]

def encode(G):
    img = Image.new('RGB', (N, N)); mask = Image.new('L', (N, N)); ip = img.load(); mp = mask.load()
    for y in range(N):
        for x in range(N):
            if G[y][x]: ip[x, y] = G[y][x]; mp[x, y] = 255
    q = img.quantize(colors=len(ALPHA) - 1, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); Q = q.load()
    pal = q.getpalette()[:3 * (len(ALPHA) - 1)]
    flat = [(Q[x, y] + 1) if mp[x, y] else 0 for y in range(N) for x in range(N)]
    out = []; i = 0
    while i < len(flat):
        j = i
        while j < len(flat) and flat[j] == flat[i]: j += 1
        out.append(ALPHA[flat[i]] + (str(j - i) if j - i > 1 else '')); i = j
    return ''.join('%02x%02x%02x' % tuple(pal[3 * i:3 * i + 3]) for i in range(len(pal) // 3)), ''.join(out)

def main():
    cache = sys.argv[1]; os.makedirs(cache, exist_ok=True); art = {}
    base = fetch(cache, BASE)
    for k, (kind, name, eyes, style, *_) in CRITTERS.items():
        im = fetch(cache, name)
        src = im; pe = eyes
        if kind == 'doe': im, pe = on_doe(src, base, CRITTERS[k][4], eyes[1] is None)
        G, at, s = cel(im)
        E = []
        for e, e0 in zip(pe, eyes):
            if e is None: E.append(None); continue
            x, y = at(e[0], e[1]); E.append([round(x, 1), round(y, 1), round(max(1.1, 2.5 * Z, e[2] * s), 1), round(max(1.3, 3 * Z, e[3] * s), 1), eye_colours(src, e0 or eyes[0], style)])
        sat = lambda h: colorsys.rgb_to_hsv(*[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])[1]
        best = max((e[4] for e in E if e), key=sat)
        for e in E:
            if e: e[4] = best
        furs = [take_out_eye(G, *e[:4]) for e in E if e]
        outline(G)
        p, d = encode(G)
        art[k] = {'p': p, 'd': d, 'e': E, 's': style, 'm': mouth(G, E, furs[0]), 'b': {'cake': 'cake', 'four': 'four-legged picture', 'doe': 'four-legged picture, recoloured'}[kind]}
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    with open(os.path.join(root, 'pets-art.js'), 'w') as f:
        f.write("// Generated by tools/pets-art.py: each critter as 32x32 cel-style pixel art made from the game's pictures (personal use).\n"
                '// p: palette (6 hex digits each), d: pixels (one letter per palette colour, A = see-through, then a run length),\n'
                '// e: eyes [x, y, half width, half height, iris colour] (null when covered; the picture has no eyes, pets.js draws them),\n'
                '// s: eye style (round, star, sparkle, ring), m: mouth [x, y], b: where the body comes from.\n'
                'const HSR_ART=' + json.dumps(art, separators=(',', ':')) + ';\n')
    print('pets-art.js:', os.path.getsize(os.path.join(root, 'pets-art.js')), 'bytes')

if __name__ == '__main__': main()
