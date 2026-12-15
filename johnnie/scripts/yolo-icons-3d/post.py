"""Downscale the 1024px finals to 512/192/180 and build the contact sheet. Usage: python3 post.py <name>"""
import os, sys
from PIL import Image, ImageFilter
name = sys.argv[1]
SRC = '/tmp/claude-0/s/370418149795/scratchpad/b3d/v2a'
DST = '/tmp/claude-0/s/370418149795/scratchpad/b3d/final2'
os.makedirs(DST, exist_ok=True)
tiles = {}
for c in 'trgp':
    im = Image.open(f'{SRC}/final_{name}_{c}.png').convert('RGB')
    for size in (512, 192, 180):
        o = im.resize((size, size), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=0.6, percent=40, threshold=1))
        path = f'{DST}/{name}{c}-{size}.png'
        o.save(path, optimize=True)
        if size == 512 and os.path.getsize(path) > 450_000:
            o.quantize(colors=256, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG).convert('RGB').save(path, optimize=True)
        print(path, os.path.getsize(path))
        if size == 512: tiles[c] = o
    tiles[c + '60'] = im.resize((60, 60), Image.LANCZOS)
pad = 16
sheet = Image.new('RGB', (4 * 512 + 5 * pad, 512 + 60 + 3 * pad), (24, 28, 32))
for i, c in enumerate('trgp'):
    x = pad + i * (512 + pad)
    sheet.paste(tiles[c], (x, pad)); sheet.paste(tiles[c + '60'], (x + (512 - 60) // 2, 512 + 2 * pad))
sheet.save(f'{DST}/{name}-sheet.png', optimize=True)
