"""Build the animatable body split (head / torso) plus a manifest for the web rig."""
import os, json
import numpy as np
from PIL import Image, ImageFilter
import rig_layers as R

HERE = os.path.dirname(os.path.abspath(__file__))
PREP = os.path.join(HERE, "prep")
OUT = os.path.join(HERE, "rig")
BODY = os.path.join(PREP, "body_blank.png")

Y0, Y1 = 310, 350          # neck blend band
FEATHER = 6


def band_alpha(h, y0, y1, invert):
    """linear ramp 0..1 between y0 and y1 (invert=True -> head: 1 then fade to 0)."""
    ys = np.arange(h, dtype=np.float32)
    t = np.clip((ys - y0) / float(max(1, y1 - y0)), 0, 1)
    if invert:
        t = 1 - t
    return t


def main():
    body = np.array(Image.open(BODY).convert("RGBA"))
    h, w, _ = body.shape
    rgb, a = body[:, :, :3], body[:, :, 3].astype(np.float32)

    head_a = a.copy()
    ramp = band_alpha(h, Y0, Y1, invert=True)[:, None]
    head_a = head_a * ramp
    head_a[int(Y1):] = 0

    body_a = a.copy()
    body_a[:Y0] = 0
    body_a = body_a * band_alpha(h, Y0, Y1, invert=False)[:, None]

    Image.fromarray(np.dstack([rgb, np.clip(head_a, 0, 255).astype(np.uint8)])).save(
        os.path.join(OUT, "head.png"))
    Image.fromarray(np.dstack([rgb, np.clip(body_a, 0, 255).astype(np.uint8)])).save(
        os.path.join(OUT, "torso.png"))

    # ---------------- manifest -------------------------------------------
    data = json.load(open(os.path.join(PREP, "faces2.json")))
    be = data["body_eyes"]
    exl, exr = min(be["mid"][0] - be["sep"] / 2, be["mid"][0] + be["sep"] / 2), None
    manifest = dict(
        size=[w, h],
        eyeMid=[round(be["mid"][0], 1), round(be["mid"][1], 1)],
        eyeSep=round(be["sep"], 1),
        headCut=[Y0, Y1],
        states={},
    )

    for name in R.STATES:
        p = os.path.join(OUT, f"{name}__eyes.png")
        e = np.array(Image.open(p))
        ys, xs = np.where(e[:, :, 3] > 8)
        if len(xs):
            bbox = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
        else:
            bbox = [0, 0, w, h]
        mp = np.array(Image.open(os.path.join(OUT, f"{name}__mouth.png")))
        my, mx = np.where(mp[:, :, 3] > 8)
        mouth = ([int(mx.min()), int(my.min()), int(mx.max()) + 1, int(my.max()) + 1]
                 if len(mx) else [int(be["mid"][0]) - 40, int(be["mid"][1]) + 60,
                                  int(be["mid"][0]) + 40, int(be["mid"][1]) + 110])
        manifest["states"][name] = dict(
            eyesBBox=bbox,
            eyesOrigin=[round(bbox[0] + (bbox[2] - bbox[0]) * 0.5, 1),
                        round(bbox[3], 1)],
            mouthBBox=mouth,
            mouthOrigin=[round((mouth[0] + mouth[2]) / 2, 1),
                         round((mouth[1] + mouth[3]) / 2, 1)],
        )

    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    print("head/torso + manifest written")


if __name__ == "__main__":
    main()
