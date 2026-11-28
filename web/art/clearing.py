"""Draw the landing page's pixel-art clearing. Uses only the Python standard library."""
import math
import random
import struct
import zlib
from pathlib import Path

W, H = 432, 256
rng = random.Random(63)
pixels = bytearray(W * H * 3)


def rgb(color):
    if isinstance(color, str):
        return bytes.fromhex(color)
    return bytes(color)


def rect(x, y, w, h, color):
    left, right = max(0, int(x)), min(W, int(x + w))
    if left >= right:
        return
    data = rgb(color) * (right - left)
    for row in range(max(0, int(y)), min(H, int(y+h))):
        start = (row * W + left) * 3
        pixels[start:start+len(data)] = data


def poly(points, color):
    edges = list(zip(points, points[1:] + points[:1]))
    for y in range(max(0, min(p[1] for p in points)), min(H, max(p[1] for p in points) + 1)):
        cuts = sorted(a[0] + (b[0]-a[0]) * (y+.5-a[1]) / (b[1]-a[1])
                      for a, b in edges if min(a[1], b[1]) <= y+.5 < max(a[1], b[1]))
        for left, right in zip(cuts[::2], cuts[1::2]):
            rect(math.ceil(left), y, math.ceil(right)-math.ceil(left), 1, color)


def blend(a, b, t):
    t = max(0, min(1, t))
    return [round(x+(y-x)*t) for x, y in zip(rgb(a), rgb(b))]


# Banded, dithered light; a darker upper sky keeps the foreground text legible.
for y in range(H):
    for x in range(W):
        light = math.exp(-(((x-219)/175)**2 + ((y-153)/76)**2))
        if y < 159:
            dark = '102319' if y > 95 else '0c1d16'
            light = math.floor(light * 21 + rng.random() * 0.85) / 21
            color = blend(dark, '839853', light * .76)
        else:
            light = math.exp(-(((x-231)/82)**2 + ((y-172)/66)**2))
            color = blend('132b21', '769450', light * .66)
        offset = (y*W+x)*3
        pixels[offset:offset+3] = rgb(color)

# A few stars and long, broken low clouds.
for _ in range(310):
    x, y = rng.randrange(W), rng.randrange(2, 154)
    if rng.random() < .63 and 155 < x < 284 and 35 < y < 115:
        continue
    rect(x, y, 1, 1, rng.choice(['293f28', '415637', '607642', '80935a']))
for x, y in [(91, 46), (125, 25), (307, 38), (345, 74), (116, 84), (264, 19), (203, 124)]:
    rect(x-2, y, 5, 1, '587248')
    rect(x, y-2, 1, 5, '587248')
    rect(x, y, 1, 1, 'a9bc72')
for _ in range(55):
    y = rng.randrange(109, 153)
    x = int(rng.gauss(220, 85))
    rect(x, y, rng.choice([1, 3, 8, 11, 16, 22]), 1,
         rng.choice(['405633', '4d6638', '657c45']))

sky_layer = bytes(pixels)

# Overlapping silhouettes cut into the horizon.
poly([(0, 118), (38, 113), (60, 120), (82, 124), (110, 134), (133, 136),
      (152, 145), (186, 149), (209, 156), (242, 154), (257, 150), (280, 143),
      (304, 139), (323, 130), (346, 125), (363, 118), (400, 114), (432, 104),
      (432, 161), (0, 161)], '334d32')
poly([(0, 131), (40, 126), (89, 139), (112, 141), (125, 149), (152, 151),
      (176, 155), (205, 157), (226, 160), (244, 158), (260, 154), (284, 152),
      (302, 147), (314, 146), (351, 126), (380, 123), (432, 123), (432, 163), (0, 163)], '233e2b')


def fir(x, base, h, spread, dark, light, detail=True):
    top = base - h
    rect(x - (h > 65), top+5, max(1, h//24), h-3, dark)
    for i in range(max(4, int(h/7))):
        y = top + int(h*(.14 + .75*i/max(3, int(h/7)-1)))
        r = max(2, int(spread*(y-top)/h))
        l, rr = max(2, r+rng.randint(-max(1, r//4), 1)), max(2, r+rng.randint(-2, max(1, r//4)))
        peak = y - max(3, h//5)
        poly([(x, peak), (x+rr//2, y-2), (x+rr, y+1), (x+rr+1, y+3),
              (x+rr//2, y+2), (x+rr//3, y+4), (x, y+3), (x-l//2, y+5),
              (x-l-1, y+4), (x-l//2, y-1)], dark)
        if detail:
            poly([(x, peak+2), (x-1, y), (x-l+2, y+2), (x-l//2, y-2)], light)
            if r > 6:
                rect(x+rr//3, y+1, rr//3, 1, light)
    rect(x, top, 1, max(2, h//12), dark)
    if h > 42:
        rect(x, base-8, 1, 6, light)


# Depth comes from small, desaturated pines and larger dark trees at the sides.
for layer in range(3):
    step = 5 + layer * 3
    for x in range(-6, W+10, step):
        edge = min(1, abs(x-220)/221)
        if rng.random() > .48 + edge * .49:
            continue
        base = round(157 - edge*edge*(13-layer*5) + layer*3 + rng.randint(-2, 1))
        h = rng.randint(6+layer*5, 13+layer*6) + round(edge**2*(12+layer*19))
        if layer == 2 and edge < .26 and rng.random() < .75:
            continue
        fir(x+rng.randint(-3, 3), base, h, max(2, h//5),
            ['3f5a37', '2c4931', '1b3628'][layer], ['4a653c', '38573a', '294930'][layer], layer > 0)

# The stream reflecting the clearing in thin irregular bands.
for y in range(161, H):
    center = 221 + int(13*math.sin((y-161)/40))
    span = int(17 + (y-161)*.98)
    for _ in range(14 if y % 2 else 20):
        x = int(rng.gauss(center, span))
        strength = math.exp(-((x-center)/(span+8))**2) * (1 - (y-161)*.004)
        width = rng.randint(1, 5+(y-161)//4)
        c = blend('1a372a', rng.choice(['72894a', '98a95e', '476b41']), strength * rng.uniform(.3, .90))
        rect(x, y, width, 1, c)
for y, x, w in [(163, 218, 12), (168, 229, 19), (175, 202, 29), (182, 226, 14),
                (188, 218, 32), (196, 213, 20), (211, 246, 19), (226, 239, 32), (244, 222, 23)]:
    rect(x, y, w, 1, '8fa859')
    rect(x+2, y+3, w//3, 1, '526e41')

stream_layer = bytes(pixels)

# Irregular shore shelves, including dark water immediately beneath the bank.
left = [(0, 151), (36, 155), (66, 162), (97, 164), (120, 173), (137, 176),
        (141, 180), (131, 184), (108, 186), (112, 192), (145, 201), (152, 207),
        (137, 215), (154, 223), (175, 230), (192, 246), (203, 256), (0, 256)]
right = [(432, 151), (398, 153), (369, 160), (350, 163), (330, 169), (313, 174),
         (314, 178), (332, 184), (339, 189), (322, 196), (307, 200), (301, 207),
         (325, 214), (320, 220), (290, 231), (277, 242), (259, 256), (432, 256)]
for shore in (left, right):
    poly([(x, y+4) for x, y in shore], '162c22')
    poly(shore, '203b28')

# Surface texture sampled only on the bank.
for _ in range(4200):
    y, x = rng.randrange(155, H), rng.randrange(W)
    ix = (y*W+x)*3
    source = bytes(pixels[ix:ix+3])
    if source != rgb('203b28'):
        continue
    c = rng.choice(['294730', '335034', '45623a', '506a3f', '1a3426', '29452e'])
    rect(x, y, 1, 1, c)

for x, y, h, w in [(-6, 207, 158, 48), (19, 192, 115, 30), (45, 181, 91, 22),
                    (67, 174, 62, 17), (85, 177, 47, 12), (28, 220, 102, 28),
                    (5, 249, 152, 43), (428, 207, 166, 47), (401, 184, 119, 31),
                    (376, 180, 83, 24), (354, 174, 59, 16), (341, 176, 41, 12),
                    (418, 250, 159, 42), (389, 215, 101, 28)]:
    fir(x, y, h, w, '0e241b' if h > 120 else '142f23', '213f2a' if h > 120 else '284832')

# Grass tufts and warm details along the front edge of the water.
for _ in range(510):
    y, x = rng.randrange(172, H), rng.randrange(W)
    ix = (y*W+x)*3
    if bytes(pixels[ix:ix+3]) not in [rgb(c) for c in ('203b28', '294730', '335034')]:
        continue
    h = rng.randint(1, 4)
    c = rng.choice(['557749', '355638', '42643e', '182f23', '6e8950'])
    rect(x, y-h, 1, h, c)
    if h > 2:
        rect(x-1, y-2, 1, 1, c)
        if rng.random() < .08:
            rect(x, y-h-1, 1, 1, 'a2a25b')

# A tiny cabin with a lit window on the far bank.
poly([(321, 197), (343, 194), (354, 197), (354, 201), (333, 202), (321, 200)], '182d22')
rect(326, 184, 20, 13, '362e24')
poly([(345, 184), (353, 182), (353, 195), (345, 197)], '282820')
# A straight ridge and parallel eaves give the gable and roof slope distinct faces.
poly([(323, 185), (335, 174), (347, 185), (347, 186), (323, 186)], '362e24')
poly([(335, 173), (344, 170), (358, 183), (349, 186)], '252a26')
poly([(348, 185), (357, 182), (358, 183), (349, 186)], '373e33')
poly([(321, 186), (335, 173), (349, 186), (346, 186), (335, 176), (324, 186)], '45483a')
# The chimney rises past the ridge; its cap sits just below the smoke.
rect(346, 169, 3, 8, '3a423a')
rect(345, 169, 5, 1, '2a3029')
rect(346, 170, 1, 6, '495347')
rect(327, 186, 15, 1, '544835')
rect(333, 188, 5, 6, '5d4832')
rect(334, 189, 3, 4, 'e2b76c')
rect(335, 189, 2, 2, 'f4da8f')
rect(331, 194, 9, 1, '42382b')
rect(324, 197, 22, 1, '536449')
rect(328, 198, 15, 1, '374c35')

# Mossy stones and tiny mushrooms on the nearer bank.
poly([(131, 219), (135, 214), (144, 214), (149, 219), (146, 222), (132, 222)], '273d2d')
poly([(132, 218), (136, 214), (144, 214), (147, 217), (141, 218)], '5b7044')
for x, y in [(113, 216), (116, 214), (126, 228), (309, 222), (304, 225)]:
    rect(x, y+1, 1, 2, 'a4a979')
    rect(x-1, y, 3, 1, 'b98f5d')
    rect(x, y-1, 1, 1, 'd5ae71')

# Near-black spruce branches close the corners like a vignette.
fir(-26, 256, 278, 86, '0a1c15', '152e20')
fir(450, 256, 281, 85, '0a1c15', '152e20')


def chunk(kind, data):
    return struct.pack('!I', len(data)) + kind + data + struct.pack('!I', zlib.crc32(kind+data))


def save_png(name, data, *, grayscale=False):
    stride = W if grayscale else W * 3
    color_type = 0 if grayscale else 2
    raw = b''.join(b'\0' + data[i:i+stride] for i in range(0, len(data), stride))
    output = Path(__file__).resolve().parents[1] / 'public' / name
    output.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!2I5B', W, H, 8, color_type, 0, 0, 0))
                       + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


# Preserve the original night scene, including its cool shadows.
scene = bytes(pixels)
night = bytearray(len(pixels))
for i in range(0, len(pixels), 3):
    r, g, b = scene[i:i+3]
    shadow = max(0, 1-g/160) * max(0, min(1, (g-r)/12))
    night[i:i+3] = (max(0, r-round(4*shadow)), g+round(6*shadow), b+round(11*shadow))
save_png('clearing.png', night)


# Paint a different sky and use a material palette for the valley, rather than
# applying a brightness grade to the night image. Keep the stream and chimney
# in the same places so the animation overlays still line up.
for y in range(160):
    warmth = (y/160)**1.12
    rect(0, y, W, 1, blend('96c9d5', 'f9efcf', round(warmth*44)/44))

sun_x, sun_y = 324, 70
for dy in range(-13, 14):
    radius = int(math.sqrt(13**2 - dy**2))
    rect(sun_x-radius, sun_y+dy, radius*2+1, 1, 'ffebb0' if dy > 7 else 'fff6ce')
# Clouds and birds are animated separately over this sky in the Svelte scene.

mat = {
    # Distant hills and the layers of conifers.
    '334d32': 'afcab6', '233e2b': '99bea8',
    '3f5a37': '99bba0', '4a653c': 'adc9ac',
    '2c4931': '7aa488', '38573a': '98b891',
    '1b3628': '54866b', '294930': '74a37d',
    '0e241b': '326d5c', '213f2a': '508964',
    '142f23': '427a60', '284832': '67996b',
    '0a1c15': '26594e', '152e20': '3f795f',
    # Shore, meadow, and grass.
    '162c22': '4a7261', '203b28': '82a35e',
    '294730': '739c58', '335034': '8eae6b', '45623a': 'a7be78',
    '506a3f': 'b1c884', '1a3426': '6f9152', '29452e': '7eaa63',
    '557749': 'beda94', '355638': '527f50', '42643e': '669951',
    '182f23': '4b744c', '6e8950': 'bad08b', 'a2a25b': 'f6e3a3',
    # Weathered timber, a charcoal-brown roof, and a stone chimney.
    '182d22': '506859', '362e24': '856e54', '282820': '605443',
    '252a26': '534c42', '373e33': '625b4d', '45483a': '746756',
    '3a423a': '626559', '2a3029': '55584e', '495347': '787c6d',
    '544835': '988269', '5d4832': '64513e', '42382b': '685744',
    'e2b76c': 'd9dfb5', 'f4da8f': 'f7efc6',
    # Footing, stones, and mushrooms.
    '536449': '83936e', '374c35': '657a5a', '273d2d': '5e7568',
    '5b7044': 'aab986', 'a4a979': 'ead5ab', 'b98f5d': 'c98461', 'd5ae71': 'e7a277',
}
mat = {rgb(key): rgb(value) for key, value in mat.items()}
reflections = {rgb('8fa859'): rgb('d5ead2'), rgb('526e41'): rgb('8bc1ad')}
# The same sky pixels that keep their day colors let animated clouds show through.
# The sun is part of the sky; trees, hills, and the rest of the landscape are not.
sky_mask = bytearray(W * H)
for i in range(0, len(pixels), 3):
    y = i//(W*3)
    color = scene[i:i+3]
    if y < 160 and color == sky_layer[i:i+3]:
        sky_mask[i//3] = 255
        continue
    if y >= 161 and color == stream_layer[i:i+3]:
        sunlight = (color[1]-42) / 95
        daylight = reflections.get(color) or rgb(blend('3c8390', 'b5dcca', sunlight))
    else:
        daylight = mat.get(color) or rgb(blend('548d85', 'c1dfb5', (color[1]-38)/105))
    pixels[i:i+3] = daylight

# A few tiny wildflowers among the sunlit grass on both sides of the stream.
meadow = {rgb(c) for c in ('203b28', '294730', '335034')}
flowers = random.Random(27)
for _ in range(230):
    x, y = flowers.randrange(24, W-24), flowers.randrange(182, 251)
    i = (y*W+x)*3
    if scene[i:i+3] not in meadow:
        continue
    rect(x, y-2, 1, 3, '518355')
    rect(x, y-3, 1, 1, flowers.choice(['fff1c1', 'f1bd84', 'e7ad8f', 'fbf3d6']))

save_png('clearing-day.png', pixels)
save_png('clearing-day-sky-mask.png', sky_mask, grayscale=True)
