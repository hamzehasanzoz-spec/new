import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from faces2 import make_body, extract_faces, resolve_eyes, body_face_metrics, erase_face, composite, OUT

# state -> source face index in faces2/ (verified against faces2_contact.png)
STATES = {
    "happy":      1,   # open smile
    "joy":        0,   # big laugh
    "laugh":      26,  # wide open smile
    "calm":       2,   # neutral line mouth
    "neutral":    31,
    "curious":    4,   # wide eyes, no mouth
    "thinking":   5,   # eyes only (pair with "?" later)
    "playful":    6,   # tongue out
    "excited":    7,   # tongue out, brighter
    "shy":        8,
    "tender":     9,
    "soft":       10,
    "bright":     11,
    "glee":       12,  # open smile
    "sweet":      13,
    "pleased":    14,
    "sleepy":     15,  # closed eyes + line mouth
    "delight":    16,  # big smile
    "concern":    17,  # worried
    "surprised":  18,  # big O mouth
    "worried":    19,  # anxious brows
    "bored":      20,  # half-lidded
    "sad":        21,  # closed sad eyes + frown
    "serene":     22,  # closed happy eyes + smile
    "tired":      23,  # half-lidded flat
    "upset":      24,  # frown
    "smile":      25,  # gentle smile
    "cheer":      27,  # neutral-ish
    "grumpy":     28,  # frown + flat brows
    "angry":      29,  # angry brows
    "bliss":      30,  # closed eyes + smile
    "passion":    3,   # small "o" (used for the "?" overlay later)
}


def build():
    data = json.load(open(os.path.join(OUT, "faces2.json")))
    meta = {m["idx"]: m for m in resolve_eyes(extract_faces())}
    body = make_body("NORMAL", 16)
    eyes, blush = body_face_metrics(body)
    body_eyes = dict(mid=((eyes[0]["cx"] + eyes[1]["cx"]) / 2, (eyes[0]["cy"] + eyes[1]["cy"]) / 2),
                     sep=float(np.hypot(eyes[0]["cx"] - eyes[1]["cx"], eyes[0]["cy"] - eyes[1]["cy"])))
    info = erase_face(body, os.path.join(OUT, "body_blank.png"))
    print("erase", info["box"], "dark_left", info["dark_left"])
    blank = Image.open(os.path.join(OUT, "body_blank.png"))

    os.makedirs(os.path.join(OUT, "comp"), exist_ok=True)
    results = {}
    for state, idx in STATES.items():
        m = meta[idx]
        p = os.path.join(OUT, "comp", f"comp_{state}.png")
        composite(blank, m["file"], body_eyes, m["eyes"], p)
        results[state] = p
    print("composites:", len(results))

    # QC montage
    items = sorted(results.items())
    cols = 6
    cw, ch = 190, 300
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cw, rows * ch), (34, 36, 44))
    d = ImageDraw.Draw(sheet)
    for i, (name, p) in enumerate(items):
        im = Image.open(p)
        sc = min((cw - 10) / im.width, (ch - 30) / im.height)
        im = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
        x, y = (i % cols) * cw, (i // cols) * ch
        sheet.paste(im, (x + (cw - im.width) // 2, y + 24), im)
        d.text((x + 6, y + 6), name, fill=(255, 230, 120))
    mp = os.path.join(OUT, "comp_contact.png")
    sheet.save(mp)
    print("montage:", mp)
    return results


if __name__ == "__main__":
    build()
