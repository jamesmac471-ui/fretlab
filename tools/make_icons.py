"""Draw the app icons (rosewood fretboard with a cream inlay and a green dot) as PNGs.

Uses only the standard library. Run from the project folder:  python tools/make_icons.py
"""
import struct
import zlib
from pathlib import Path

WOOD = (59, 36, 24)
FRET = (184, 178, 165)
STRING = (216, 208, 192)
CREAM = (239, 227, 200)
ACCENT = (59, 227, 142)


def pixel(x, y):
    """Colour at a point in the unit square (0..1, 0..1)."""
    # Green "now" dot on a string, upper right.
    if (x - 0.72) ** 2 + (y - 0.30) ** 2 < 0.075 ** 2:
        return ACCENT
    # Cream inlay in the middle.
    if (x - 0.5) ** 2 + (y - 0.62) ** 2 < 0.11 ** 2:
        return CREAM
    # Two frets (vertical bars).
    for fx in (0.22, 0.78):
        if abs(x - fx) < 0.018:
            return FRET
    # Six strings (horizontal lines), thicker toward the bottom.
    for i in range(6):
        sy = 0.18 + i * 0.128
        if abs(y - sy) < 0.004 + i * 0.0018:
            return STRING
    return WOOD


def write_png(path, size):
    rows = bytearray()
    for py in range(size):
        rows.append(0)  # filter type: none
        for px in range(size):
            rows.extend(pixel((px + 0.5) / size, (py + 0.5) / size))

    def chunk(tag, data):
        body = tag + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xFFFFFFFF)

    header = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)  # 8-bit RGB
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b'')
    path.write_bytes(png)


if __name__ == '__main__':
    out = Path(__file__).resolve().parent.parent / 'icons'
    out.mkdir(exist_ok=True)
    for size in (180, 192, 512):
        write_png(out / f'icon-{size}.png', size)
        print(f'wrote icons/icon-{size}.png')
