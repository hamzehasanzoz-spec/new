"""Copy build/rig/*.png into character/assets/*.webp (single command)."""
import glob
import os
import shutil

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RIG = os.path.join(ROOT, 'build', 'rig')
OUT = os.path.join(ROOT, 'character', 'assets')


def main():
    os.makedirs(OUT, exist_ok=True)
    for p in glob.glob(os.path.join(OUT, '*')):
        os.remove(p)

    n = 0
    for p in sorted(glob.glob(os.path.join(RIG, '*.png'))):
        name = os.path.basename(p)[:-4]
        img = Image.open(p).convert('RGBA')
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP',
                 quality=86, method=5)
        n += 1

    total = sum(os.path.getsize(p) for p in glob.glob(os.path.join(OUT, '*')))
    print(f'{n} layers -> {OUT}  ({total/1024:.0f} KB)')


if __name__ == '__main__':
    main()
