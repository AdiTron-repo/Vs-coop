"""Generates all original pixel-art sprites into public/sprites/. Run: python tools/make_sprites.py  (needs Pillow)"""
import os, random
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sprites')
os.makedirs(OUT, exist_ok=True)
T = (0, 0, 0, 0)

def grid(rows, w, h):
    rows = [r.ljust(w, '.') for r in rows] + ['.' * w] * (h - len(rows))
    for r in rows: assert len(r) == w, (len(r), r)
    return rows

def render(rows, pal, w=16, h=16):
    rows = grid(rows, w, h)
    im = Image.new('RGBA', (w, h), T)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal: im.putpixel((x, y), pal[c])
    return im

def bob(im):  # shift down 1px for a 2nd walk frame
    n = Image.new('RGBA', im.size, T); n.paste(im, (0, 1)); return n

def sheet(frames, vertical=False):
    w, h = frames[0].size
    s = Image.new('RGBA', (w, h * len(frames)) if vertical else (w * len(frames), h), T)
    for i, f in enumerate(frames): s.paste(f, (0, i * h) if vertical else (i * w, 0))
    return s

O = (20, 14, 30, 255)
# ---------- hero (6 cloak colours x 2 frames) ----------
HERO_A = ['', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohssssssho...', '...osesssseso...',
          '...osssssssso...', '....ossssso.....', '...occcccccco...', '..occcccccccco..', '..osccccccccso..',
          '..osccCCCCccso..', '...occcccccco...', '...occo..occo...', '...oooo..oooo...']
HERO_B = HERO_A[:13] + ['....occoocco....', '....oooooooo....']
CLOAKS = [((214, 60, 70), (140, 30, 45)), ((70, 120, 230), (40, 70, 160)), ((70, 190, 100), (35, 120, 60)),
          ((170, 90, 220), (110, 50, 150)), ((240, 150, 50), (170, 95, 25)), ((60, 200, 200), (30, 130, 140))]
rows = []
for c, C in CLOAKS:
    pal = {'o': O, 'h': (90, 55, 35, 255), 's': (245, 205, 170, 255), 'e': (30, 20, 40, 255), 'c': c + (255,), 'C': C + (255,)}
    rows.append(sheet([render(HERO_A, pal), render(HERO_B, pal)]))
sheet(rows, vertical=True).save(f'{OUT}/hero.png')

# ---------- bat ----------
BAT_A = ['', '', '.oo..........oo.', 'oBBo........oBBo', 'oBBBo..oo..oBBBo', '.oBBBooBBooBBBo.', '..oBBBBBBBBBBo..',
         '...oBBeBBeBBo...', '....oBBBBBBo....', '.....oBwBwo.....', '......oooo......']
BAT_B = ['', '', '', '......oooo......', '..oo.oBBBBo.oo..', '.oBBooBeBeBooBBo', '.oBBBBBBBBBBBBo.',
         '..oBBBBwBwBBBo..', '...ooBBBBBBoo...', '.....oooooo.....']
bp = {'o': O, 'B': (110, 60, 150, 255), 'e': (255, 230, 80, 255), 'w': (255, 255, 255, 255)}
sheet([render(BAT_A, bp), render(BAT_B, bp)]).save(f'{OUT}/bat.png')

# ---------- zombie ----------
ZOM = ['', '.....oooooo.....', '....oggggggo....', '....ogwggwgo....', '....oggrrggo....', '.....oggggo.....',
       '..oooBBBBBBooo..', '.oggoBBbBBBoggo.', '.oggoBBBBBBoggo.', '..oo.BBbBBB.oo..', '.....BBBBBB.....',
       '.....BBooBB.....', '.....oo..oo.....']
zp = {'o': O, 'g': (110, 170, 90, 255), 'w': (240, 240, 200, 255), 'r': (150, 40, 50, 255),
      'B': (90, 80, 120, 255), 'b': (60, 52, 90, 255)}
z = render(ZOM, zp); sheet([z, bob(z)]).save(f'{OUT}/zombie.png')

# ---------- brute ----------
BRU = ['..oo........oo..', '..oRo.oooo.oRo..', '...oRoPPPPoRo...', '....oPPPPPPo....', '....oPyPPyPo....',
       '....oPPwwPPo....', '...oPPPPPPPPo...', '.ooPPPPPPPPPPoo.', 'oPPoPPPPPPPPoPPo', 'oPPoPPPppPPPoPPo',
       '.ooPPPPPPPPPPoo.', '....oPPPPPPo....', '....oPPo..oPPo..', '....oooo..oooo..']
bpal = {'o': O, 'P': (150, 70, 190, 255), 'p': (100, 40, 140, 255), 'R': (235, 215, 160, 255),
        'y': (255, 220, 60, 255), 'w': (255, 255, 255, 255)}
b = render(BRU, bpal); sheet([b, bob(b)]).save(f'{OUT}/brute.png')

# ---------- gems / bolt / blade ----------
GEM = ['...oo...', '..obbo..', '.obwbbo.', 'obbbbbbo', '.obbbbo.', '..obbo..', '...oo...']
render(GEM, {'o': O, 'b': (60, 200, 255, 255), 'w': (230, 250, 255, 255)}, 8, 8).save(f'{OUT}/gem_blue.png')
render(GEM, {'o': O, 'b': (255, 100, 210, 255), 'w': (255, 230, 250, 255)}, 8, 8).save(f'{OUT}/gem_pink.png')
BOLT = ['..oooo..', '.oyyyyo.', 'oyywwyyo', 'oywwwwyo', 'oywwwwyo', 'oyywwyyo', '.oyyyyo.', '..oooo..']
render(BOLT, {'o': (150, 90, 20, 255), 'y': (255, 210, 70, 255), 'w': (255, 255, 230, 255)}, 8, 8).save(f'{OUT}/bolt.png')
BLADE = ['.......oo.......', '......oWWo......', '......oWWo......', '.....oWWWWo.....', '.....oWSWWo.....',
         '.....oWSWWo.....', '.....oWSWWo.....', '.....oWSWWo.....', '.....oWSWWo.....', '.....oWSWWo.....',
         '......oooo......', '....ooGGGGoo....', '.....oGGGGo.....', '......oGGo......', '......oGGo......', '.......oo.......']
render(BLADE, {'o': (20, 40, 70, 255), 'W': (200, 235, 255, 255), 'S': (120, 190, 255, 255), 'G': (240, 190, 60, 255)}).save(f'{OUT}/blade.png')

# ---------- ground tile ----------
random.seed(7)
g = Image.new('RGBA', (32, 32), (28, 24, 40, 255))
for _ in range(60):
    x, y = random.randrange(32), random.randrange(32)
    g.putpixel((x, y), random.choice([(36, 31, 50, 255), (22, 19, 33, 255), (40, 48, 52, 255)]))
for _ in range(6):
    x, y = random.randrange(2, 30), random.randrange(3, 30)
    for dy in range(3): g.putpixel((x, y - dy), (48, 70, 60, 255))
g.save(f'{OUT}/ground.png')
print('sprites written to', os.path.abspath(OUT))
