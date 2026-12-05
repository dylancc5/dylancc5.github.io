#!/usr/bin/env python3
"""Build the Photos tab's images and data from original files.

    python3 scripts/photos.py [folder of originals, default ./photos-src]      (or: npm run photos)

To add a photo: drop the original (HEIC, JPG or PNG) into photos-src/, run this, then give the new entry in
data/photos.json a title and a place. Originals stay out of git (photos-src/ is ignored).

For every original it writes two JPEGs to media/photos/ (long edge 1600 and 800, sRGB), with ALL metadata removed:
phone photos carry GPS coordinates, and nothing about where a photo was taken is published unless you type it into
`place` yourself. Camera, lens and exposure are read from the original and stored as plain text in data/photos.json.

data/photos.json is yours to edit. The script only fills in what it measures (file names, size, date, camera
details); `id`, `title`, `place`, `alt`, `date` and the order of entries are never overwritten. An entry whose
original is missing from the folder is kept as it is, so the site still builds on a machine without the originals.
To remove a photo, delete its entry from data/photos.json and its original from the folder, then run this again.
"""
import json, pathlib, re, subprocess, sys, tempfile
from fractions import Fraction

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else ROOT / 'photos-src'
OUT = ROOT / 'media' / 'photos'
DATA = ROOT / 'data' / 'photos.json'
SIZES = (1600, 800)
SRGB = '/System/Library/ColorSync/Profiles/sRGB Profile.icc'
MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()


def mdls(path, *names):
    """Spotlight metadata for one file, as {name: text or None}."""
    out = subprocess.run(['mdls', *sum((['-name', 'kMDItem' + n] for n in names), []), str(path)], capture_output=True, text=True).stdout
    got = {}
    for n in names:
        m = re.search(r'kMDItem' + n + r'\s*=\s*(.*)', out)
        v = m.group(1).strip().strip('"') if m else None
        got[n] = None if v in (None, '(null)') else v
    return got


def strip_metadata(data: bytes) -> bytes:
    """Drop every JPEG metadata segment (Exif with GPS, XMP, IPTC, comments). The ICC colour profile (APP2) stays."""
    assert data[:2] == b'\xff\xd8', 'not a JPEG'
    out, i = bytearray(b'\xff\xd8'), 2
    while i < len(data):
        assert data[i] == 0xFF, 'bad marker'
        marker = data[i + 1]
        if marker == 0xDA:            # start of scan: the rest is image data
            out += data[i:]; break
        size = int.from_bytes(data[i + 2:i + 4], 'big')
        keep = not (0xE1 <= marker <= 0xEF and marker != 0xE2) and marker != 0xFE
        if keep: out += data[i:i + 2 + size]
        i += 2 + size
    return bytes(out)


def camera_details(path):
    m = mdls(path, 'AcquisitionModel', 'LensModel', 'FocalLength', 'FocalLength35mm', 'FNumber', 'ExposureTimeSeconds', 'ISOSpeed', 'ContentCreationDate')
    d = {}
    if m['AcquisitionModel']: d['camera'] = m['AcquisitionModel']
    if m['LensModel']: d['lens'] = m['LensModel']
    if m['FocalLength35mm']: d['focal'] = f"{round(float(m['FocalLength35mm']))} mm equivalent"
    elif m['FocalLength']: d['focal'] = f"{round(float(m['FocalLength']))} mm"
    if m['FNumber']: d['aperture'] = 'f/' + f"{float(m['FNumber']):.1f}".rstrip('0').rstrip('.')
    if m['ExposureTimeSeconds']:
        t = float(m['ExposureTimeSeconds'])
        d['shutter'] = f"1/{round(1 / t)} s" if t < 1 else f"{t:g} s"
    if m['ISOSpeed']: d['iso'] = 'ISO ' + str(round(float(m['ISOSpeed'])))
    taken = None
    if m['ContentCreationDate'] and d.get('camera'):   # only trust the date when the file came straight from a camera
        y, mo = m['ContentCreationDate'][:7].split('-')
        taken = f"{MONTHS[int(mo) - 1]} {y}"
    return d, taken


def render(src, slug):
    """Write the sized JPEGs; return (width, height) of the large one."""
    dims = None
    for size in SIZES:
        with tempfile.TemporaryDirectory() as tmp:
            t = pathlib.Path(tmp) / 'out.jpg'
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '72', '-m', SRGB, '-Z', str(size), str(src), '--out', str(t)], check=True, capture_output=True)
            clean = strip_metadata(t.read_bytes())
            for needle in (b'Exif', b'GPS', b'http://ns.adobe.com'):
                assert needle not in clean[:65536], f'{src.name}: {needle!r} survived the strip'
            (OUT / f'{slug}-{size}.jpg').write_bytes(clean)
        if size == SIZES[0]:
            g = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', str(OUT / f'{slug}-{size}.jpg')], capture_output=True, text=True).stdout
            dims = (int(re.search(r'pixelWidth: (\d+)', g).group(1)), int(re.search(r'pixelHeight: (\d+)', g).group(1)))
    return dims


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    entries = json.loads(DATA.read_text()) if DATA.exists() else []
    by_file = {e['file']: e for e in entries}
    files = sorted(p for p in SRC.iterdir() if p.suffix.lower() in ('.heic', '.jpg', '.jpeg', '.png', '.tif', '.tiff')) if SRC.is_dir() else []
    if not files: print(f'No originals in {SRC}; data/photos.json left as it is.')
    todo = []
    for src in files:
        e = by_file.get(src.name)
        if e is None:
            e = {'id': re.sub(r'[^a-z0-9]+', '-', src.stem.lower()).strip('-'), 'file': src.name, 'title': '', 'place': '', 'alt': ''}
            entries.append(e); todo.append(e['id'])
        w, h = render(src, e['id'])
        details, taken = camera_details(src)
        e.update({'src': f"media/photos/{e['id']}-{SIZES[0]}.jpg", 'small': f"media/photos/{e['id']}-{SIZES[1]}.jpg", 'w': w, 'h': h, 'details': details})
        if taken and not e.get('date'): e['date'] = taken
        kb = (OUT / f"{e['id']}-{SIZES[0]}.jpg").stat().st_size // 1024
        print(f"{e['id']:<14} {w}x{h}  {kb} KB  {e.get('date', 'no date'):<9} {details.get('camera', 'no camera data')}")
    # a picture whose entry was deleted from data/photos.json leaves the site with it
    wanted = {pathlib.Path(e[k]).name for e in entries for k in ('src', 'small') if e.get(k)}
    for old in OUT.glob('*.jpg'):
        if old.name not in wanted: old.unlink(); print('removed', old.name)
    DATA.write_text(json.dumps(entries, indent=2, ensure_ascii=False) + '\n')
    if todo: print('\nNew entries need a title, place and alt text in data/photos.json:', ', '.join(todo))


if __name__ == '__main__':
    main()
