#!/usr/bin/env python3
"""Smoke-check every mood x hand state through the Rive CLI (headless).

Runs one rive --commands session on a temp copy of the project (with a light
background fill so screenshots are readable), fails on any CLI/state-machine
error, and writes contact sheets to build/shots/phase6/.

Usage:  python tools/check.py            (from meddy-character/)
"""
import os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'build', 'shots', 'phase6')
MOODS = ['neutral', 'happy', 'laugh', 'playful', 'thinking', 'listening', 'speaking',
         'empathetic', 'sad', 'angry', 'sleepy', 'surprised', 'bored', 'shy',
         'verySleepy', 'hungry', 'agree', 'disagree']
HANDS = ['rest', 'open', 'point', 'wave']
BG = '        <Fill name="Bg" id="0:990"><SolidColor colorValue="FFF4F8FD" name="C"/></Fill>'


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='meddy_check_')
    open(os.path.join(tmp, 'rive.yaml'), 'w').write('name: meddy-check\n')
    for f in ('scene.rml', 'data.rml'):
        shutil.copyfile(os.path.join(ROOT, f), os.path.join(tmp, f))
    lines = open(os.path.join(tmp, 'scene.rml'), encoding='utf-8').read().split('\n')
    k = next(i for i, l in enumerate(lines) if '<LayoutComponentStyle name="Artboard Style"' in l)
    lines.insert(k + 1, BG)
    open(os.path.join(tmp, 'scene.rml'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))

    cmds = ['data mood=neutral', 'data mouth=rest', 'advance 30']
    # 1) every mood x every hand, one frame each after settling
    for m in MOODS:
        for h in HANDS:
            cmds += [f'data mood={m}', f'data hand={h}', 'advance 30', f'screenshot m_{m}_{h}.png']
    # 2) all 22 mouths
    cmds += ['data mood=neutral', 'data hand=rest']
    for mo in ['rest', 'smileOpen', 'laugh', 'aa', 'ee', 'oo', 'f', 'v', 'l', 'ch', 'th', 'frown', 'smallO',
               'smileD', 'tongueOut', 'tongueSide', 'teethGrit', 'shySmile', 'flat', 'wavy', 'bigO', 'w']:
        cmds += [f'data mouth={mo}', 'advance 12', f'screenshot mo_{mo}.png']
    # 3) poke reaction from a few moods + long idle run (blinks, loops, thinking)
    cmds += ['data mouth=rest']
    for m in ['neutral', 'happy', 'sad', 'shy']:
        cmds += [f'data mood={m}', 'advance 30', 'data poke=true', 'advance 8', f'screenshot pk_{m}.png']
    cmds += ['data mood=thinking', 'data hand=rest', 'advance 120', 'screenshot long_think.png',
             'data mood=laugh', 'advance 400', 'data mood=neutral', 'data hand=wave', 'advance 200',
             'screenshot long_end.png']
    cf = os.path.join(tmp, 'cmds.txt')
    open(cf, 'w', encoding='utf-8').write('\n'.join(cmds) + '\n')

    r = subprocess.run(['rive', '.', f'--commands={cf}'], cwd=tmp, capture_output=True, text=True, timeout=900)
    out = (r.stdout + r.stderr).split('\n')
    bad = [l for l in out if re.search(r'\berr\b|error|unknown|exceeded|failed', l, re.I)
           and 'built (' not in l and 'deferred replay' not in l]
    shots = [c.split()[-1] for c in cmds if c.startswith('screenshot ')]
    missing = [s for s in shots if not os.path.exists(os.path.join(tmp, s))]
    print(f'rive exit={r.returncode}  screenshots={len(shots) - len(missing)}/{len(shots)}  errors={len(bad)}')
    for l in bad[:10]:
        print('  !', l.strip())
    if missing:
        print('  missing:', missing[:10])

    def sheet(specs, name, title, cols, cw, ch):
        rows = (len(specs) + cols - 1) // cols
        im = Image.new('RGB', (cols * cw + 10, rows * (ch + 22) + 44), (244, 248, 253))
        dr = ImageDraw.Draw(im)
        dr.text((12, 8), title, fill=(40, 50, 70))
        for i, (f, lab) in enumerate(specs):
            p = os.path.join(tmp, f)
            if not os.path.exists(p):
                continue
            t = Image.open(p).convert('RGB').resize((cw, ch), Image.LANCZOS)
            x = 5 + (i % cols) * cw
            y = 40 + (i // cols) * (ch + 22)
            im.paste(t, (x, y))
            dr.text((x + 6, y + ch + 3), lab, fill=(30, 40, 60))
        dst = os.path.join(OUT, name)
        im.save(dst, quality=92)
        print('wrote', dst, os.path.getsize(dst))

    sheet([(f'm_{m}_rest.png', m) for m in MOODS], 'check_moods.jpg', 'ALL 18 MOODS (hand=rest, +30f)', 6, 260, 260)
    sheet([(f'm_neutral_{h}.png', f'neutral / {h}') for h in HANDS] +
          [(f'm_playful_{h}.png', f'playful / {h}') for h in HANDS] +
          [(f'm_shy_{h}.png', f'shy / {h}') for h in HANDS] +
          [(f'm_thinking_{h}.png', f'thinking / {h}') for h in HANDS],
          'check_moods_hands.jpg', 'MOODS x HANDS (18 x 4 = 72 combos, sample shown)', 4, 260, 260)
    sheet([(f'mo_{mo}.png', mo) for mo in ['rest', 'smileOpen', 'laugh', 'aa', 'ee', 'oo', 'f', 'v', 'l', 'ch',
                                           'th', 'frown', 'smallO', 'smileD', 'tongueOut', 'tongueSide', 'teethGrit',
                                           'shySmile', 'flat', 'wavy', 'bigO', 'w']],
          'check_mouths.jpg', 'ALL 22 MOUTHS', 6, 260, 260)
    shutil.rmtree(tmp, ignore_errors=True)
    ok = r.returncode == 0 and not bad and not missing
    print('RESULT:', 'OK' if ok else 'FAILED')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
