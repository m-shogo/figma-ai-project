"""Toolbar icons for the extension, drawn without external libraries.

Each state differs in colour AND shape, so it reads without colour:
  on        green tile + paper plane   (scheduled sending is running)
  off       grey tile  + pause bars    (stopped)
  attention red tile   + exclamation   (a person needs to act)

Run:  python3 -I make_icons.py   (writes icon-<state>-<size>.png next to this file)
"""
import os
import struct
import zlib

SIZES = (16, 32, 48, 128)
SS = 4  # supersampling per axis for anti-aliasing
COLORS = {'on': (36, 138, 61), 'off': (110, 110, 118), 'attention': (196, 48, 43)}
WHITE = (255, 255, 255)


def in_round_rect(x, y, r):
    # Unit square tile with corner radius r (coordinates 0..1).
    cx = min(max(x, r), 1 - r)
    cy = min(max(y, r), 1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def in_poly(x, y, pts):
    inside = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def in_rect(x, y, x0, y0, x1, y1):
    return x0 <= x <= x1 and y0 <= y <= y1


def glyph(state, x, y):
    if state == 'on':
        # Paper plane: a wide wing and a fold line cut out of it.
        wing = [(0.22, 0.50), (0.80, 0.24), (0.58, 0.78)]
        fold = [(0.80, 0.24), (0.47, 0.55), (0.50, 0.60)]
        return in_poly(x, y, wing) and not in_poly(x, y, fold)
    if state == 'off':
        return in_rect(x, y, 0.33, 0.28, 0.44, 0.72) or in_rect(x, y, 0.56, 0.28, 0.67, 0.72)
    # attention: bar + dot
    return in_rect(x, y, 0.445, 0.22, 0.555, 0.60) or (x - 0.5) ** 2 + (y - 0.735) ** 2 <= 0.07 ** 2


def render(state, size):
    bg = COLORS[state]
    rows = []
    n = size * SS
    for py in range(size):
        row = bytearray([0])  # PNG filter type 0
        for px in range(size):
            cover = 0
            white = 0
            for sy in range(SS):
                for sx in range(SS):
                    x = (px * SS + sx + 0.5) / n
                    y = (py * SS + sy + 0.5) / n
                    if in_round_rect(x, y, 0.22):
                        cover += 1
                        if glyph(state, x, y):
                            white += 1
            a = cover / (SS * SS)
            if cover == 0:
                row += bytes((0, 0, 0, 0))
                continue
            t = white / cover
            rgb = [round(bg[i] * (1 - t) + WHITE[i] * t) for i in range(3)]
            row += bytes((*rgb, round(a * 255)))
        rows.append(bytes(row))
    return png(size, size, b''.join(rows))


def png(w, h, raw):
    def chunk(kind, data):
        c = kind + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) +
            chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    for state in COLORS:
        for size in SIZES:
            with open(os.path.join(here, f'icon-{state}-{size}.png'), 'wb') as f:
                f.write(render(state, size))
    print('ok')
