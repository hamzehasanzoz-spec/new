import numpy as np, os, json, glob
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

SRC = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\png"
OUT = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\build\prep"
FACES = os.path.join(OUT, "faces2")
os.makedirs(FACES, exist_ok=True)

CELLS = {
    "rows": [(28, 203), (205, 383), (385, 562), (564, 741)],
    "left": [(27, 185), (186, 350), (351, 517), (518, 677)],
    "right": [(700, 858), (859, 1025), (1026, 1190), (1191, 1349)],
}


def is_feature(region_rgb):
    """a component is a real facial feature if it is dark (eyes/brows/mouth)
    or pink (blush/tongue).  Lavender head-shading shards are neither."""
    m = region_rgb.reshape(-1, 3).astype(np.float32)
    rb = (m[:, 0] - m[:, 2]).mean()
    val = m.max(1).mean() / 255.0
    return rb > 6 or val < 0.66


def key_features(cell):
    rgb = cell.astype(np.int16)
    mx = rgb.max(2); mn = rgb.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    mask = (sat > 0.12) | (mx / 255.0 < 0.76)
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    border = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
    out = np.zeros_like(mask)
    comps = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None or i in border:
            continue
        area = int((lab[sl] == i).sum())
        if area < 25 or area > 40000:
            continue
        if not is_feature(rgb[sl][lab[sl] == i]):
            continue
        out |= lab == i
        ys, xs = np.where(lab[sl] == i)
        comps.append(dict(area=area, cx=float(xs.mean() + sl[1].start), cy=float(ys.mean() + sl[0].start),
                          bbox=(int(sl[1].start), int(sl[0].start), int(sl[1].stop), int(sl[0].stop))))
    return out, comps


def find_eyes(comps, img_h, dx_range=(38, 75)):
    """two horizontally aligned dark blobs in the upper part of the face"""
    dark = [c for c in comps if c["area"] >= 90 and c["cy"] < img_h * 0.62
            and (c["bbox"][3] - c["bbox"][1]) < img_h * 0.45]
    dark.sort(key=lambda c: -c["area"])
    best = None
    for i in range(len(dark)):
        for j in range(i + 1, len(dark)):
            a, b = dark[i], dark[j]
            dx, dy = abs(a["cx"] - b["cx"]), abs(a["cy"] - b["cy"])
            if not (dx_range[0] <= dx <= dx_range[1]) or dy > 12:
                continue
            if max(a["area"], b["area"]) / max(1, min(a["area"], b["area"])) > 2.4:
                continue
            score = a["area"] + b["area"] - 40 * dy
            if best is None or score > best[0]:
                best = (score, a, b)
    if best is None:
        return None
    a, b = best[1], best[2]
    if a["cx"] > b["cx"]:
        a, b = b, a
    return dict(l=a, r=b, sep=float(np.hypot(a["cx"] - b["cx"], a["cy"] - b["cy"])),
                mid=((a["cx"] + b["cx"]) / 2, (a["cy"] + b["cy"]) / 2))


# ------------------------------------------------------------------ bodies
def bg_mask(rgb, tol):
    rgb = rgb.astype(np.int16)
    corners = np.concatenate([rgb[:8, :8].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3),
                              rgb[-8:, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    cand = np.abs(rgb - bg).sum(2) < tol
    lab, n = ndimage.label(cand)
    border = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1]); border.discard(0)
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


def make_body(name, tol=16, target_h=700):
    v = front_view(os.path.join(SRC, name + ".png"))
    rgb = np.array(v.convert("RGB"))
    opaque = ndimage.binary_fill_holes(~bg_mask(rgb, tol))
    a = Image.fromarray((opaque * 255).astype(np.uint8), "L")
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im = Image.fromarray(np.dstack([rgb, np.array(a)]), "RGBA")
    ys, xs = np.where(np.array(im)[:, :, 3] > 8)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    sc = target_h / im.height
    return im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)


def body_face_metrics(body):
    """eye centres / blush of the (still intact) source body"""
    arr = np.array(body)
    rgb = arr[:, :, 3 - 3:].astype(np.int16)
    h, w, _ = arr.shape
    val = arr[:, :, :3].max(2) / 255.0
    dark = (val < 0.66) & (arr[:, :, 3] > 150)
    dark[int(h * 0.45):] = False
    lab, n = ndimage.label(dark, structure=np.ones((3, 3)))
    comps = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        area = int((lab[sl] == i).sum())
        if area < 500:
            continue
        ys, xs = np.where(lab[sl] == i)
        comps.append(dict(area=area, cx=float(xs.mean() + sl[1].start), cy=float(ys.mean() + sl[0].start),
                          bbox=(int(sl[1].start), int(sl[0].start), int(sl[1].stop), int(sl[0].stop))))
    comps.sort(key=lambda c: -c["area"])
    eyes = find_eyes(comps, h, dx_range=(int(w * 0.18), int(w * 0.55)))
    eyes = [eyes["l"], eyes["r"]] if eyes else []
    # blush (pink)
    pink = (arr[:, :, 0].astype(np.int16) - arr[:, :, 2].astype(np.int16) > 8) & \
           (arr[:, :, 0] > 180) & (arr[:, :, 3] > 150)
    pink[int(h * 0.45):] = False
    lab2, n2 = ndimage.label(pink, structure=np.ones((3, 3)))
    bl = []
    for i, sl in enumerate(ndimage.find_objects(lab2), start=1):
        if sl is None:
            continue
        area = int((lab2[sl] == i).sum())
        if area < 150:
            continue
        ys, xs = np.where(lab2[sl] == i)
        bl.append((area, float(xs.mean() + sl[1].start), float(ys.mean() + sl[0].start),
                   (int(sl[1].start), int(sl[0].start), int(sl[1].stop), int(sl[0].stop))))
    bl.sort(reverse=True)
    return eyes, bl


def erase_face(body, out_path):
    arr = np.array(body)
    rgb = arr[:, :, :3].astype(np.float32)
    alpha = arr[:, :, 3]
    h, w, _ = arr.shape
    eyes, blush = body_face_metrics(body)
    xs_all = [e["bbox"][0] for e in eyes] + [e["bbox"][2] for e in eyes]
    ys_all = [e["bbox"][1] for e in eyes] + [e["bbox"][3] for e in eyes]
    # eyebrows: small dark arcs above the eyes
    eyes_top = min(e["bbox"][1] for e in eyes)
    x_l = min(e["bbox"][0] for e in eyes) - 45
    x_r = max(e["bbox"][2] for e in eyes) + 45
    h_, w_, _ = arr.shape
    dark_head = (rgb.max(2) / 255.0 < 0.7) & (alpha > 200)
    dark_head[eyes_top:] = False
    dark_head[:, :x_l] = False
    dark_head[:, x_r:] = False
    labb, nb = ndimage.label(dark_head, structure=np.ones((3, 3)))
    for i, sl in enumerate(ndimage.find_objects(labb), start=1):
        if sl is None:
            continue
        if int((labb[sl] == i).sum()) < 120:
            continue
        xs_all += [sl[1].start, sl[1].stop]; ys_all += [sl[0].start, sl[0].stop]
    for a, cx, cy, bbox in blush[:2]:
        xs_all += [bbox[0], bbox[2]]; ys_all += [bbox[1], bbox[3]]
    # mouth: dark component just below the eyes, centred between them
    val = rgb.max(2) / 255.0
    mouth_zone = (val < 0.72) & (alpha > 200)
    y_top = max(e["bbox"][3] for e in eyes)
    x_l = min(e["bbox"][0] for e in eyes) - 35
    x_r = max(e["bbox"][2] for e in eyes) + 35
    mouth_zone[:y_top] = False
    mouth_zone[y_top + 75:] = False
    mouth_zone[:, :x_l] = False
    mouth_zone[:, x_r:] = False
    lab, n = ndimage.label(mouth_zone, structure=np.ones((3, 3)))
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        area = int((lab[sl] == i).sum())
        if 400 < area < 8000:
            xs_all += [sl[1].start, sl[1].stop]; ys_all += [sl[0].start, sl[0].stop]
    pad = int(0.03 * w)
    x0, x1 = max(0, min(xs_all) - pad), min(w, max(xs_all) + pad)
    y0, y1 = max(0, min(ys_all) - pad), min(int(h * 0.47), max(ys_all) + pad)
    box = np.zeros((h, w), bool); box[y0:y1, x0:x1] = True
    box &= alpha > 200
    ring = ndimage.binary_dilation(box, iterations=7) & ~ndimage.binary_dilation(box, iterations=1) & (alpha > 200)
    idx = ndimage.distance_transform_edt(~ring, return_distances=False, return_indices=True)
    filled = rgb[idx[0], idx[1]]
    sm = np.array(Image.fromarray(filled.astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))).astype(np.float32)
    out = rgb.copy(); out[box] = sm[box]
    soft = np.array(Image.fromarray((box * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(np.float32) / 255
    out = rgb * (1 - soft[..., None]) + out * soft[..., None]
    Image.fromarray(np.dstack([out.astype(np.uint8), alpha]), "RGBA").save(out_path)
    dark_left = int(((out.max(2) < 190) & box).sum())
    return dict(box=(x0, y0, x1, y1), eyes=eyes, blush=[b[3] for b in blush[:2]], dark_left=dark_left)


# ------------------------------------------------------------------ faces
def extract_faces():
    im = Image.open(os.path.join(SRC, "STATE,EMOTION.FEELINGS.png")).convert("RGB")
    a = np.array(im)
    meta = []
    idx = 0
    for panel in ("left", "right"):
        for row_i, (ry0, ry1) in enumerate(CELLS["rows"]):
            for (cx0, cx1) in CELLS[panel]:
                cell = a[ry0 + 3:ry1 - 3, cx0 + 3:cx1 - 3]
                m, comps = key_features(cell)
                if m.sum() == 0:
                    continue
                ys, xs = np.where(m)
                p = os.path.join(FACES, f"face_{idx:02d}.png")
                Image.fromarray(np.dstack([cell, (m * 255).astype(np.uint8)]), "RGBA").save(p)
                eyes = find_eyes(comps, cell.shape[0])
                meta.append(dict(idx=idx, file=p, row=row_i, panel=panel,
                                 cell=(cx0, ry0, cx1, ry1), size=(cell.shape[1], cell.shape[0]),
                                 bbox=(int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())),
                                 eyes=eyes, ncomp=len(comps)))
                idx += 1
    return meta


def resolve_eyes(meta):
    """per-face eye detection with row-median fallback"""
    rows = {0: [], 1: [], 2: [], 3: []}
    for m in meta:
        if m["eyes"]:
            rows[m["row"]].append(m["eyes"]["mid"][1])
    row_y = {r: (float(np.median(v)) if v else None) for r, v in rows.items()}
    all_x = [m["eyes"]["mid"][0] for m in meta if m["eyes"]]
    all_sep = [m["eyes"]["sep"] for m in meta if m["eyes"]]
    gx, gsep = float(np.median(all_x)), float(np.median(all_sep))
    for m in meta:
        if m["eyes"]:
            continue
        y = row_y[m["row"]]
        if y is None:
            y = float(np.median([v for v in row_y.values() if v]))
        m["eyes"] = dict(mid=(gx, y), sep=gsep, fallback=True)
    return meta


# ------------------------------------------------------------------ composite
def composite(body, face_path, eyes_body, face_eyes, out_path, extra_scale=1.0):
    b = np.array(body)
    fh, fw = Image.open(face_path).size[1], Image.open(face_path).size[0]
    s = (eyes_body["sep"] / face_eyes["sep"]) * extra_scale
    mid_b, mid_f = eyes_body["mid"], face_eyes["mid"]
    # world position of the face-image centre, in body pixel space
    cx = mid_b[0] + (fw / 2 - mid_f[0]) * s
    cy = mid_b[1] + (fh / 2 - mid_f[1]) * s
    face = Image.open(face_path).resize((max(1, int(round(fw * s))), max(1, int(round(fh * s)))), Image.LANCZOS)
    fx = int(round(cx - face.width / 2))
    fy = int(round(cy - face.height / 2))
    layer = Image.new("RGBA", (b.shape[1], b.shape[0]), (0, 0, 0, 0))
    layer.paste(face, (fx, fy))
    out = Image.alpha_composite(Image.fromarray(b), layer)
    out.save(out_path)
    return out_path, (fx, fy, face.width, face.height, round(s, 3))


if __name__ == "__main__":
    meta = resolve_eyes(extract_faces())
    print("faces extracted:", len(meta))
    for m in meta:
        e = m["eyes"]
        print(f"  {m['idx']:02d} row{m['row']} size{m['size']} eyes=({e['mid'][0]:.0f},{e['mid'][1]:.0f}) "
              f"sep={e['sep']:.1f} {'FALLBACK' if e.get('fallback') else ''}")

    body = make_body("NORMAL", 16)
    body.save(os.path.join(OUT, "body_normal.png"))
    eyes, blush = body_face_metrics(body)
    print("body eyes:", [(round(e['cx']), round(e['cy']), e['bbox']) for e in eyes])
    print("body blush:", [(b[1], b[2], b[3]) for b in blush[:2]])
    body_eyes = dict(mid=((eyes[0]["cx"] + eyes[1]["cx"]) / 2, (eyes[0]["cy"] + eyes[1]["cy"]) / 2),
                     sep=float(np.hypot(eyes[0]["cx"] - eyes[1]["cx"], eyes[0]["cy"] - eyes[1]["cy"])))
    info = erase_face(body, os.path.join(OUT, "body_blank.png"))
    print("erase:", info["box"], "dark_left", info["dark_left"])
    json.dump(dict(body_eyes=body_eyes, meta=meta), open(os.path.join(OUT, "faces2.json"), "w"), indent=1)
