"""Toolbar icons for the extension, drawn without external libraries.

A chat bubble with a repeat (loop) arrow: "keeps posting to a chat".
  on        green tile + bubble with loop arrow   (scheduled sending is running)
  off       red tile   + bubble with loop arrow and a stop square (stopped)
  attention amber tile + bubble with "!"          (a person needs to act)

Run:  python3 -I make_icons.py   (writes icon-<state>-<size>.png next to this file)
"""
import os
import struct
import zlib

SIZES = (16, 32, 48, 128)
SS = 4  # supersampling per axis for anti-aliasing
COLORS = {'on': (34, 139, 64), 'off': (204, 52, 46), 'attention': (226, 129, 0)}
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


import math


def in_bubble(x, y):
    # Rounded speech bubble with a tail at the lower left.
    body = in_rr(x, y, 0.15, 0.17, 0.85, 0.71, 0.16)
    tail = in_poly(x, y, [(0.27, 0.66), (0.44, 0.66), (0.22, 0.86)])
    return body or tail


def in_rr(x, y, x0, y0, x1, y1, r):
    if not (x0 <= x <= x1 and y0 <= y <= y1):
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


CX, CY = 0.50, 0.44


def in_loop(x, y, head=True):
    # Thick ring, open at the upper right (20..80 degrees). The arrowhead sits
    # on the 20-degree end and points counter-clockwise into the gap, like a
    # common "repeat" symbol.
    d = math.hypot(x - CX, y - CY)
    ring = False
    if 0.10 <= d <= 0.19:
        ang = math.degrees(math.atan2(-(y - CY), x - CX)) % 360
        ring = not (20 <= ang <= 80)
    if not head:
        return ring
    a = math.radians(20)
    mid = 0.145
    px, py = CX + mid * math.cos(a), CY - mid * math.sin(a)
    tx, ty = -math.sin(a), -math.cos(a)          # counter-clockwise tangent (screen coords)
    nx, ny = math.cos(a), -math.sin(a)           # outward normal
    tip = (px + tx * 0.15, py + ty * 0.15)
    b1 = (px + nx * 0.13, py + ny * 0.13)
    b2 = (px - nx * 0.13, py - ny * 0.13)
    return ring or in_poly(x, y, [tip, b1, b2])


def glyph(state, x, y):
    """Returns 'w' for white, 't' for tile colour (cut out of the bubble), None for tile."""
    if not in_bubble(x, y):
        return None
    if state == 'on':
        return 't' if in_loop(x, y) else 'w'
    if state == 'off':
        # Same repeat arrow with a stop square in the middle: "repeat stopped".
        stop = in_rr(x, y, 0.455, 0.395, 0.545, 0.485, 0.012)
        return 't' if in_loop(x, y) or stop else 'w'
    mark = in_rr(x, y, 0.455, 0.26, 0.545, 0.50, 0.03) or (x - 0.5) ** 2 + (y - 0.585) ** 2 <= 0.05 ** 2
    return 't' if mark else 'w'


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
                        if glyph(state, x, y) == 'w':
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
