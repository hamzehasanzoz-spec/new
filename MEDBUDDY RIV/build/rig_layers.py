"""Split the 32 composited emotions into animatable layers.

For every emotion we produce (body-sized, RGBA, aligned to body_blank.png):
  <state>_brows.png   eyebrows
  <state>_eyes.png    eyes / lids  (blink + gaze live here)
  <state>_mouth.png   mouth (+ tongue)
  <state>_blush.png   cheek blush
plus one persistent blush.png built from the original body.

Usage:  python rig_layers.py            (writes build/rig/ and build/rig_contact.png)
"""
import os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import faces2 as F

PREP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rig")
os.makedirs(OUT, exist_ok=True)

STATES = {
    "happy": 1, "joy": 0, "laugh": 26, "calm": 2, "neutral": 31, "curious": 4,
    "thinking": 5, "playful": 6, "excited": 7, "shy": 8, "tender": 9, "soft": 10,
    "bright": 11, "glee": 12, "sweet": 13, "pleased": 14, "sleepy": 15,
    "delight": 16, "concern": 17, "surprised": 18, "worried": 19, "bored": 20,
    "sad": 21, "serene": 22, "tired": 23, "upset": 24, "smile": 25, "cheer": 27,
    "grumpy": 28, "angry": 29, "bliss": 30, "passion": 3,
}


def comps_of(mask):
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        m = lab[sl] == i
        area = int(m.sum())
        if area < 60:
            continue
        ys, xs = np.where(m)
        out.append(dict(mask=lab == i, area=area,
                        cx=float(xs.mean() + sl[1].start),
                        cy=float(ys.mean() + sl[0].start),
                        x0=int(sl[1].start), x1=int(sl[1].stop),
                        y0=int(sl[0].start), y1=int(sl[0].stop)))
    return out


def build_body_and_eyes():
    body = Image.open(os.path.join(PREP, "body_blank.png")).convert("RGBA")
    data = json.load(open(os.path.join(PREP, "faces2.json")))
    return body, data["body_eyes"], data["meta"]


def _feature_mask(cell):
    """alpha mask of the cell, plus pale features the extractor dropped."""
    rgb = cell[:, :, :3].astype(np.uint8)
    a = cell[:, :, 3]
    m = a > 8
    return rgb, m


def _recover_pale_eye(rgb, m, cx, cy, r):
    """add a non-white blob sitting at (cx,cy) that the feature mask missed."""
    h, w = m.shape
    x0, x1 = max(0, int(cx - r)), min(w, int(cx + r))
    y0, y1 = max(0, int(cy - r)), min(h, int(cy + r))
    if x1 - x0 < 4 or y1 - y0 < 4:
        return False
    win = rgb[y0:y1, x0:x1]
    v = win.max(2)
    cand = (v < 212) & ~m[y0:y1, x0:x1]
    if cand.sum() < 40:
        return False
    lab, n = ndimage.label(cand, structure=np.ones((3, 3)))
    best, bestscore = None, 0
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        mm = lab[sl] == i
        area = int(mm.sum())
        if area < 40:
            continue
        ys, xs = np.where(mm)
        dcx = xs.mean() + sl[1].start + x0 - cx
        dcy = ys.mean() + sl[0].start + y0 - cy
        dist = (dcx ** 2 + dcy ** 2) ** 0.5
        score = area - 30 * dist
        if score > bestscore:
            best, bestscore = (lab == i), score
    if best is None:
        return False
    sub = np.zeros(m.shape, bool)
    sub[y0:y1, x0:x1] = best
    m |= sub
    return True


def place_face(face_file, body_size, body_eyes, f_eyes):
    """Scale + place a face layer onto a body-sized transparent canvas."""
    b = Image.new("RGBA", body_size, (0, 0, 0, 0))
    cell = np.array(Image.open(face_file).convert("RGBA"))
    rgb, m = _feature_mask(cell)
    # did the extractor lose an eye?  look for a pale blob at each eye centre
    sep = f_eyes.get("sep") or 56.0
    if "l" in f_eyes and "r" in f_eyes:
        centres = [f_eyes["l"], f_eyes["r"]]
    else:
        mx, my = f_eyes["mid"]
        centres = [{"cx": mx - sep / 2, "cy": my}, {"cx": mx + sep / 2, "cy": my}]
    for e in centres:
        cx, cy, r = e["cx"], e["cy"], max(14.0, 0.34 * sep)
        # is there already a feature there?
        x0, x1 = max(0, int(cx - r * 0.7)), int(cx + r * 0.7)
        y0, y1 = max(0, int(cy - r * 0.7)), int(cy + r * 0.7)
        if x1 > x0 and y1 > y0 and m[y0:y1, x0:x1].sum() < 45:
            _recover_pale_eye(rgb, m, cx, cy, r)
    fixed = Image.fromarray(np.dstack([rgb, (m * 255).astype(np.uint8)]), "RGBA")
    fw, fh = fixed.size
    s = (body_eyes["sep"] / f_eyes["sep"])
    mid_b, mid_f = body_eyes["mid"], f_eyes["mid"]
    cx = mid_b[0] + (fw / 2 - mid_f[0]) * s
    cy = mid_b[1] + (fh / 2 - mid_f[1]) * s
    f = fixed.resize((max(1, int(round(fw * s))), max(1, int(round(fh * s)))), Image.LANCZOS)
    b.paste(f, (int(round(cx - f.width / 2)), int(round(cy - f.height / 2))))
    # eye centres in body space
    def to_body(px, py):
        return (mid_b[0] + (px - mid_f[0]) * s, mid_b[1] + (py - mid_f[1]) * s)
    if "l" in f_eyes and "r" in f_eyes:
        l = to_body(f_eyes["l"]["cx"], f_eyes["l"]["cy"])
        r = to_body(f_eyes["r"]["cx"], f_eyes["r"]["cy"])
    else:                      # fallback: synthesise a pair from mid + sep
        mx, my = f_eyes["mid"]
        half = f_eyes["sep"] / 2.0
        l = to_body(mx - half, my)
        r = to_body(mx + half, my)
    return b, (l, r), s


def split_layers(face_rgba, eye_pts):
    """face_rgba: body-sized RGBA. Returns dict of body-sized RGBA layers."""
    arr = np.array(face_rgba)
    a = arr[:, :, 3]
    rgb = arr[:, :, :3].astype(np.int16)
    L, R = eye_pts
    eye_y = (L[1] + R[1]) / 2.0
    sep = float(np.hypot(R[0] - L[0], R[1] - L[1]))
    if sep < 1:
        sep = 140.0
    exl, exr = min(L[0], R[0]), max(L[0], R[0])
    dark = (rgb.max(2) < 190) & (a > 60)
    pink = ((rgb[:, :, 0] - rgb[:, :, 2] > 10) & (rgb[:, :, 0] > 170) & (a > 60))
    feature = dark | pink
    allc = comps_of(feature)

    eyes_m = np.zeros(a.shape, bool)
    mouth_m = np.zeros(a.shape, bool)
    blush_m = np.zeros(a.shape, bool)
    brow_m = np.zeros(a.shape, bool)
    taken = np.zeros(a.shape, bool)

    # ---- 1) eyes: closest dark blob to each expected eye centre ------------
    eye_areas = []
    eye_comps = [c for c in allc if dark[c["mask"]].mean() > 0.35]
    for E in (L, R):
        best, bestd = None, 1e18
        for c in eye_comps:
            if eyes_m[c["mask"]].any():
                continue
            d = float(np.hypot(c["cx"] - E[0], c["cy"] - E[1]))
            if d < 0.55 * sep and d < bestd:
                best, bestd = c, d
        if best is not None:
            eyes_m |= best["mask"]
            eye_areas.append(best["area"])
    med_eye = float(np.median(eye_areas)) if eye_areas else 900.0

    # ---- 2) everything else ----------------------------------------------
    for c in allc:
        if eyes_m[c["mask"]].any():
            continue
        frac_dark = dark[c["mask"]].mean() if c["area"] else 0
        frac_pink = pink[c["mask"]].mean() if c["area"] else 0
        if frac_pink > 0.4 and (c["cx"] < exl - 0.12 * sep or c["cx"] > exr + 0.12 * sep):
            blush_m |= c["mask"]
        elif frac_dark > 0.35 and c["cy"] < eye_y - 0.28 * sep and c["area"] < 0.7 * med_eye:
            brow_m |= c["mask"]
        else:
            mouth_m |= c["mask"]

    # unclassified dark bits around the eyes belong to the eyes
    un = feature & ~(eyes_m | mouth_m | blush_m | brow_m)
    if un.any():
        for c in comps_of(un):
            if abs(c["cy"] - eye_y) < 0.30 * sep:
                eyes_m |= c["mask"]
            else:
                mouth_m |= c["mask"]

    layers = {}
    for name, m in (("brows", brow_m), ("eyes", eyes_m), ("mouth", mouth_m), ("blush", blush_m)):
        layers[name] = Image.fromarray(np.dstack([arr[:, :, :3], (m * a).astype(np.uint8)]), "RGBA")
    return layers


def persistent_blush(body_normal, body_eyes):
    """the two cheek blushes only (drop the pink inside the mouth)."""
    arr = np.array(body_normal)
    a = arr[:, :, 3]
    rgb = arr[:, :, :3].astype(np.int16)
    pink = ((rgb[:, :, 0] - rgb[:, :, 2] > 8) & (rgb[:, :, 0] > 180) & (a > 150))
    h = arr.shape[0]
    pink[int(h * 0.45):] = False
    mx, sep = body_eyes["mid"][0], body_eyes["sep"]
    m = np.zeros(a.shape, bool)
    for c in comps_of(pink):
        if c["area"] < 150:
            continue
        if c["cx"] < mx - 0.25 * sep or c["cx"] > mx + 0.25 * sep:
            m |= c["mask"]
    return Image.fromarray(np.dstack([arr[:, :, :3], (m * a).astype(np.uint8)]), "RGBA")


def main():
    body, body_eyes, meta = build_body_and_eyes()
    body_normal = F.make_body("NORMAL", 16)
    blush0 = persistent_blush(body_normal, body_eyes)
    blush0.save(os.path.join(OUT, "blush.png"))

    idx_map = {m["idx"]: m for m in meta}
    saved = {}
    for name, idx in STATES.items():
        m = idx_map[idx]
        face, eye_pts, _ = place_face(m["file"], body.size, body_eyes, m["eyes"])
        layers = split_layers(face, eye_pts)
        for lname, img in layers.items():
            img.save(os.path.join(OUT, f"{name}__{lname}.png"))
        saved[name] = dict(eye_pts=eye_pts, idx=idx)
    print("layers written:", len(saved) * 4)

    # QC contact sheets
    sample = list(STATES.keys())

    def sheet_of(kind, path, cols=8, cw=130, ch=170, tint=(34, 36, 44)):
        rows = (len(sample) + cols - 1) // cols
        sh = Image.new("RGB", (cols * cw, rows * ch), tint)
        d = ImageDraw.Draw(sh)
        for i, name in enumerate(sample):
            im = Image.open(os.path.join(OUT, f"{name}__{kind}.png")).convert("RGBA")
            sc = min((cw - 8) / im.width, (ch - 26) / im.height)
            im = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
            x, y = (i % cols) * cw, (i // cols) * ch
            sh.paste(im, (x + (cw - im.width) // 2, y + 22), im)
            d.text((x + 4, y + 5), name, fill=(255, 220, 110))
        sh.save(path)
        print("qc:", path)

    sheet_of("eyes", os.path.join(os.path.dirname(OUT), "rig_eyes_contact.png"))
    sheet_of("mouth", os.path.join(os.path.dirname(OUT), "rig_mouth_contact.png"))
    sheet_of("brows", os.path.join(os.path.dirname(OUT), "rig_brows_contact.png"))

    sample = ["happy", "sad", "surprised", "thinking", "sleepy", "angry",
              "playful", "curious", "neutral", "laugh", "worried", "serene"]
    cw, ch = 150, 210
    cols = 6
    rows = (len(sample) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cw, rows * ch), (34, 36, 44))
    d = ImageDraw.Draw(sheet)
    for i, name in enumerate(sample):
        base = body.copy()
        for lname in ("blush", "brows", "eyes", "mouth"):
            p = os.path.join(OUT, f"{name}__{lname}.png")
            if lname == "blush" and not os.path.exists(p):
                p = os.path.join(OUT, "blush.png")
            base.alpha_composite(Image.open(p).convert("RGBA"))
        im = base
        sc = min((cw - 8) / im.width, (ch - 28) / im.height)
        im = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
        x, y = (i % cols) * cw, (i // cols) * ch
        sheet.paste(im, (x + (cw - im.width) // 2, y + 22), im)
        d.text((x + 5, y + 5), name, fill=(255, 220, 110))
    qp = os.path.join(os.path.dirname(OUT), "rig_contact.png")
    sheet.save(qp)
    print("qc:", qp)


if __name__ == "__main__":
    main()
