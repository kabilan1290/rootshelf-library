#!/usr/bin/env python3
"""Fills site/logos/ from a folder of the site's logos, making the files smaller on the way.

    python3 shrink-logos.py <folder holding the site's logos>

- A PNG becomes a lossless WebP of the same name when that is smaller: the same pixels in fewer bytes.
- A PNG wider or taller than 512 pixels is scaled down to 512 first; the page never draws a logo larger.
- SVG and WebP files are copied as they are.
- A file in site/logos/ that the source folder no longer has is removed.

Run `node make-site.js` afterwards: it points the page at the new file names.
Needs Python 3 with Pillow built with WebP.
"""
import io, os, shutil, sys
from PIL import Image

MAX = 512
src = sys.argv[1] if len(sys.argv) > 1 else None
if not src or not os.path.isdir(src):
    sys.exit(__doc__)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'site', 'logos')
os.makedirs(out, exist_ok=True)

names = sorted(n for n in os.listdir(src) if n.rsplit('.', 1)[-1] in ('png', 'svg', 'webp'))
have = set(names)
keep, before, after, turned = set(), 0, 0, 0
for n in names:
    p = os.path.join(src, n)
    size = os.path.getsize(p)
    before += size
    base, ext = n.rsplit('.', 1)
    target = n
    data = None
    if ext == 'png' and base + '.webp' not in have:
        im = Image.open(p)
        im.load()
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGBA')
        if max(im.size) > MAX:
            s = MAX / max(im.size)
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, 'WEBP', lossless=True, quality=100, method=6)
        if buf.tell() < size:
            target, data, turned = base + '.webp', buf.getvalue(), turned + 1
    dest = os.path.join(out, target)
    if data is None:
        shutil.copyfile(p, dest)
        after += size
    else:
        with open(dest, 'wb') as f:
            f.write(data)
        after += len(data)
    keep.add(target)

for n in os.listdir(out):
    if n not in keep:
        os.remove(os.path.join(out, n))
print('%d logos, %d PNGs turned into WebP, %d -> %d bytes' % (len(keep), turned, before, after))
