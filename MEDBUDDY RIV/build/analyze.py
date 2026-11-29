import numpy as np, glob, os, json
from PIL import Image
from scipy import ndimage

PREP = r"C:\Users\Dell\Desktop\MEDBUDDY RIV\build\prep"


def eyes_of(arr_rgba, thresh=0.66, min_area=150):
    rgb = arr_rgba[:, :, :3].astype(np.float32)
    a = arr_rgba[:, :, 3]
    val = rgb.max(2) / 255.0
    m = (val < thresh) & (a > 150)
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    cands = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        area = int((lab[sl] == i).sum())
        if area < min_area:
            continue
        ys, xs = np.where(lab[sl] == i)
        cx = xs.mean() + sl[1].start
        cy = ys.mean() + sl[0].start
        cands.append(dict(area=area, cx=float(cx), cy=float(cy),
                          bbox=(int(sl[1].start), int(sl[0].start), int(sl[1].stop), int(sl[0].stop))))
    cands.sort(key=lambda c: -c["area"])
    return cands


if __name__ == "__main__":
    print("== body_normal features (blush / eyes) ==")
    body = np.array(Image.open(os.path.join(PREP, "body_normal.png")))
    h, w, _ = body.shape
    rgb = body[:, :, :3].astype(np.int16)
    pink = (rgb[:, :, 0] - rgb[:, :, 2] > 12) & (rgb[:, :, 0] > 190) & (body[:, :, 3] > 200)
    lab, n = ndimage.label(pink, structure=np.ones((3, 3)))
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        area = int((lab[sl] == i).sum())
        if area < 120:
            continue
        print("  pink comp area", area, "bbox", (sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    print("  eyes:")
    for c in eyes_of(body)[:6]:
        print("   ", c)

    print("== face cells eye analysis ==")
    data = {}
    for f in sorted(glob.glob(os.path.join(PREP, "faces", "face_*.png"))):
        arr = np.array(Image.open(f))
        cs = eyes_of(arr, thresh=0.7, min_area=120)
        key = os.path.basename(f)
        data[key] = cs[:4]
        if len(cs) >= 2:
            a, b = cs[0], cs[1]
            print(f"{key} eyes ({a['cx']:.0f},{a['cy']:.0f}) ({b['cx']:.0f},{b['cy']:.0f}) "
                  f"sep={((a['cx']-b['cx'])**2+(a['cy']-b['cy'])**2)**0.5:.1f} areas {a['area']} {b['area']}")
        else:
            print(f"{key} only {len(cs)} dark comps", [(c['area'], c['cx'], c['cy']) for c in cs])
    json.dump(data, open(os.path.join(PREP, "eyes.json"), "w"), indent=1)
