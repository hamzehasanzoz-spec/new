import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
import os

SRC = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\png"
OUT = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\build\prep"
os.makedirs(OUT, exist_ok=True)


def ascii_mask(im, cols=64, ch=3):
    a = np.array(im)[:, :, ch] if np.array(im).shape[2] > ch else np.array(im)
    h, w = a.shape
    rows = max(1, int(cols * h / w * 0.5))
    m = np.array(Image.fromarray(a).resize((cols, rows), Image.BOX))
    return "\n".join("".join("#" if v > 140 else ("+" if v > 60 else ".") for v in r) for r in m)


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


def cutout(img, tol=16, fill=True):
    rgb = np.array(img.convert("RGB"))
    bg = bg_mask(rgb, tol)
    opaque = ~bg
    if fill:                       # restore any region fully enclosed by the character
        opaque = ndimage.binary_fill_holes(opaque)
    alpha = (opaque * 255).astype(np.uint8)
    a = Image.fromarray(alpha, "L").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return Image.fromarray(np.dstack([rgb, np.array(a)]), "RGBA")


def tight(im):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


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


if __name__ == "__main__":
    # --- 1) IEDA with a stricter tolerance (its glow is close to the background colour)
    v = front_view(os.path.join(SRC, "IEDA.png"))
    for tol in (16, 10, 7, 5):
        c = cutout(v, tol=tol)
        c = tight(c)
        sc = 700 / c.height
        c = c.resize((int(c.width * sc), int(c.height * sc)), Image.LANCZOS)
        c.save(os.path.join(OUT, f"ieda_tol{tol}.png"))
        print("tol", tol, c.size)
        print(ascii_mask(c))
        print()
