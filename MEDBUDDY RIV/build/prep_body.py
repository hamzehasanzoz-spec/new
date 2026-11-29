import numpy as np
from PIL import Image, ImageFilter
from collections import deque
import os

try:
    from scipy import ndimage

    def label(cand):
        lab, n = ndimage.label(cand)
        return lab, n
except Exception:  # scipy unavailable -> pure-python flood fill
    def label(cand):
        h, w = cand.shape
        lab = np.zeros((h, w), np.int32)
        cur = 0
        idx = np.argwhere(cand)
        for sy, sx in idx:
            if lab[sy, sx]:
                continue
            cur += 1
            q = deque([(sy, sx)])
            lab[sy, sx] = cur
            while q:
                y, x = q.popleft()
                for ny, nx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
                    if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = cur
                        q.append((ny, nx))
        return lab, cur

SRC = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\png"
OUT = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\build\prep"
os.makedirs(OUT, exist_ok=True)


def cutout(img, tol=16):
    """Remove near-uniform background connected to the border -> RGBA with alpha."""
    rgb = np.array(img.convert("RGB")).astype(np.int16)
    h, w, _ = rgb.shape
    # background reference = median of the 4 corners
    corners = np.concatenate([
        rgb[:8, :8].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3),
        rgb[-8:, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    dist = np.abs(rgb - bg).sum(2)
    cand = dist < tol
    lab, n = label(cand)
    border = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    border.discard(0)
    bgmask = np.isin(lab, list(border))
    alpha = np.where(bgmask, 0, 255).astype(np.uint8)
    # soft edge: ramp on the distance of the 1px ring
    a = Image.fromarray(alpha, "L")
    a = a.filter(ImageFilter.MinFilter(3))          # erode 1px to kill halo
    a = a.filter(ImageFilter.GaussianBlur(0.8))
    alpha = np.array(a)
    out = np.dstack([np.array(img.convert("RGB")), alpha])
    return Image.fromarray(out, "RGBA")


def tight(im):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    if len(xs) == 0:
        return im
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def front_view(path):
    """crop the leftmost (front) character of a 4-view turnaround sheet"""
    im = Image.open(path).convert("RGB")
    rgb = np.array(im).astype(np.int16)
    corners = np.concatenate([rgb[:8, :8].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3),
                              rgb[-8:, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    fg = np.abs(rgb - bg).sum(2) > 18
    colsum = fg.sum(0)
    segs = []
    inb = False
    for i, v in enumerate(colsum > 3):
        if v and not inb:
            start = i; inb = True
        elif not v and inb:
            segs.append((start, i)); inb = False
    if inb:
        segs.append((start, len(colsum)))
    x0, x1 = segs[0]
    x0 = max(0, x0 - 6); x1 = min(im.width, x1 + 6)
    return im.crop((x0, 0, x1, im.height))


if __name__ == "__main__":
    import sys
    # 1) front body of NORMAL / SAD / SURPRISED / IEDA
    for name in ["NORMAL", "SAD", "SURPRISED", "IEDA"]:
        src = os.path.join(SRC, name + ".png")
        v = front_view(src)
        cut = cutout(v, tol=16)
        cut = tight(cut)
        # scale to a consistent height (~700px) for rigging
        scale = 700 / cut.height
        cut = cut.resize((int(cut.width * scale), int(cut.height * scale)), Image.LANCZOS)
        cut.save(os.path.join(OUT, f"body_{name.lower()}.png"))
        print("body", name, cut.size)
