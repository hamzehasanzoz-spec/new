import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
import os, glob

SRC = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\png"
OUT = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\build\prep"
FACES = os.path.join(OUT, "faces")
os.makedirs(FACES, exist_ok=True)


# ---------------------------------------------------------------- feature keying
def feature_mask(rgb):
    """keep only the facial features (eyes / brows / mouth / blush / marks)"""
    a = rgb.astype(np.float32)
    mx = a.max(2); mn = a.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    val = mx / 255.0
    return (sat > 0.13) | (val < 0.74)


def clean_components(mask, min_area=18, max_area=90000, keep_border=False):
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    if n == 0:
        return mask
    objs = ndimage.find_objects(lab)
    out = np.zeros_like(mask)
    border = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    border.discard(0)
    for i, sl in enumerate(objs, start=1):
        if sl is None:
            continue
        area = int((lab[sl] == i).sum())
        if area < min_area or area > max_area:
            continue
        if (not keep_border) and i in border:
            continue
        out |= (lab == i)
    return out


# ---------------------------------------------------------------- bodies
def bg_mask(rgb, tol):
    rgb = rgb.astype(np.int16)
    corners = np.concatenate([rgb[:8, :8].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3),
                              rgb[-8:, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    cand = np.abs(rgb - bg).sum(2) < tol
    lab, n = ndimage.label(cand)
    border = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    border.discard(0)
    return np.isin(lab, list(border))


def front_view(path):
    im = Image.open(path).convert("RGB")
    rgb = np.array(im).astype(np.int16)
    corners = np.concatenate([rgb[:8, :8].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3),
                              rgb[-8:, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    fg = np.abs(rgb - bg).sum(2) > 18
    colsum = fg.sum(0)
    segs, inb, start = [], False, 0
    for i, v in enumerate(colsum > 3):
        if v and not inb:
            start, inb = i, True
        elif not v and inb:
            segs.append((start, i)); inb = False
    if inb:
        segs.append((start, len(colsum)))
    x0, x1 = segs[0]
    return im.crop((max(0, x0 - 6), 0, min(im.width, x1 + 6), im.height))


def make_body(name, tol):
    v = front_view(os.path.join(SRC, name + ".png"))
    rgb = np.array(v.convert("RGB"))
    opaque = ndimage.binary_fill_holes(~bg_mask(rgb, tol))
    a = Image.fromarray((opaque * 255).astype(np.uint8), "L")
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im = Image.fromarray(np.dstack([rgb, np.array(a)]), "RGBA")
    ys, xs = np.where(np.array(im)[:, :, 3] > 8)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    sc = 700 / im.height
    im = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
    p = os.path.join(OUT, f"body_{name.lower()}.png")
    im.save(p)
    return p


def erase_face(body_path, out_path):
    """paint over the baked-in facial features so a fresh face can be composited"""
    im = Image.open(body_path).convert("RGBA")
    arr = np.array(im)
    rgb, alpha = arr[:, :, :3].astype(np.float32), arr[:, :, 3]
    h, w, _ = arr.shape
    head = int(h * 0.46)                      # head occupies the top ~46%
    fm = feature_mask(rgb[:head]) & (alpha[:head] > 200)
    lab, n = ndimage.label(fm, structure=np.ones((3, 3)))
    # keep only real facial features (eyes/brows/mouth/blush) - drop the
    # side-fin and chin shading which also keys as "non-white"
    fx0, fx1, fy0, fy1 = 0.22 * w, 0.79 * w, 0.07 * h, 0.40 * h
    keep = np.zeros_like(fm)
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        area = int((lab[sl] == i).sum())
        cy = (sl[0].start + sl[0].stop) / 2
        cx = (sl[1].start + sl[1].stop) / 2
        if not (fx0 <= cx <= fx1 and fy0 <= cy <= fy1):
            continue
        if not (60 <= area <= 7000):
            continue
        keep |= lab == i
    fm = keep
    ys, xs = np.where(fm)
    pad = int(0.035 * w)
    x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + pad)
    y0, y1 = max(0, ys.min() - pad), min(head, ys.max() + pad)
    box = np.zeros((h, w), bool); box[y0:y1, x0:x1] = True
    box &= (alpha > 200)
    # background = head pixels just outside the box (ring)
    ring = ndimage.binary_dilation(box, iterations=6) & ~ndimage.binary_dilation(box, iterations=1) & (alpha > 200)
    # smooth model: nearest-ring colour propagated (distance transform indices)
    idx = ndimage.distance_transform_edt(~ring, return_distances=False, return_indices=True)
    filled = rgb[idx[0], idx[1]]
    # light smoothing so the patch blends with the head shading
    sm = np.array(Image.fromarray(filled.astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)
    out = rgb.copy()
    m = box
    out[m] = sm[m]
    # feather the boundary a little
    soft = Image.fromarray((box * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    b = np.array(soft).astype(np.float32) / 255.0
    out = rgb * (1 - b[..., None]) + out * b[..., None]
    res = np.dstack([out.astype(np.uint8), alpha])
    Image.fromarray(res, "RGBA").save(out_path)
    dark = int(((out[:, :, :3].max(2) < 190) & box).sum())
    return (x0, y0, x1, y1), int(box.sum()), dark


# ---------------------------------------------------------------- expression sheet
CELLS = {
    "rows": [(28, 203), (205, 383), (385, 562), (564, 741)],
    "left": [(27, 185), (186, 350), (351, 517), (518, 677)],
    "right": [(700, 858), (859, 1025), (1026, 1190), (1191, 1349)],
}


def extract_faces():
    im = Image.open(os.path.join(SRC, "STATE,EMOTION.FEELINGS.png")).convert("RGB")
    a = np.array(im)
    meta = []
    idx = 0
    for panel in ("left", "right"):
        for (ry0, ry1) in CELLS["rows"]:
            for (cx0, cx1) in CELLS[panel]:
                cell = a[ry0 + 3:ry1 - 3, cx0 + 3:cx1 - 3]
                m = feature_mask(cell)
                m = clean_components(m, min_area=20, max_area=40000)
                if m.sum() == 0:
                    continue
                ys, xs = np.where(m)
                out = np.dstack([cell, (m * 255).astype(np.uint8)])
                p = os.path.join(FACES, f"face_{idx:02d}.png")
                Image.fromarray(out, "RGBA").save(p)
                meta.append(dict(idx=idx, file=p, panel=panel,
                                 cell=(cx0, ry0, cx1, ry1),
                                 bbox=(int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())),
                                 area=int(m.sum())))
                idx += 1
    return meta


def contact_sheet():
    files = sorted(glob.glob(os.path.join(FACES, "face_*.png")))
    cols = 8
    cw, ch = 170, 175
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cw, rows * ch), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(files):
        im = Image.open(f)
        bgc = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bgc.alpha_composite(im)
        bgc = bgc.convert("RGB").resize((cw - 6, ch - 26), Image.LANCZOS)
        x, y = (i % cols) * cw, (i // cols) * ch
        sheet.paste(bgc, (x + 3, y + 22))
        d.rectangle([x + 2, y + 21, x + cw - 3, y + ch - 3], outline=(200, 200, 210))
        d.text((x + 6, y + 4), os.path.basename(f), fill=(20, 20, 20))
    p = os.path.join(OUT, "faces_contact.png")
    sheet.save(p)
    return p, len(files)


if __name__ == "__main__":
    for n, t in (("NORMAL", 16), ("SAD", 16), ("SURPRISED", 16), ("IEDA", 10)):
        print("body", make_body(n, t))
    print("erased face:", erase_face(os.path.join(OUT, "body_normal.png"),
                                     os.path.join(OUT, "body_blank.png")))
    meta = extract_faces()
    print("faces:", len(meta))
    for m in meta:
        print(m["idx"], m["bbox"], m["area"])
    print(contact_sheet())
