#!/usr/bin/env python3
"""Natural portrait retouch + background replacement.

  python3 enhance_portrait.py photo.jpg                          # studio backdrop (or fal.ai if FAL_KEY is set)
  python3 enhance_portrait.py photo.jpg --prompt "sunlit garden" # scene prompt, used by fal.ai
  python3 enhance_portrait.py photo.jpg --background scene.jpg   # composite onto your own background
  python3 enhance_portrait.py photo.jpg --retouch-only

Note: with FAL_KEY set (and no --background) the retouched photo is uploaded to fal.ai.
"""
import argparse, io, os, sys
from pathlib import Path

import cv2
import numpy as np
import requests
from PIL import Image, ImageCms, ImageOps

YUNET = ("https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/"
         "face_detection_yunet/face_detection_yunet_2023mar.onnx")
CACHE = Path.home() / ".cache" / "enhance_portrait"


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(x, s):
    """Gaussian blur; large sigmas run on a reduced copy for speed."""
    f = int(max(1, s // 6))
    if f == 1:
        return cv2.GaussianBlur(x, (0, 0), max(s, .3))
    h, w = x.shape[:2]
    d = cv2.resize(x, (max(1, w // f), max(1, h // f)), interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(d, (0, 0), s / f), (w, h), interpolation=cv2.INTER_LINEAR)


def guided(I, p, r, eps):
    box = lambda x: cv2.blur(x, (2 * r + 1, 2 * r + 1))
    mi, mp = box(I), box(p)
    A = (box(I * p) - mi * mp) / (box(I * I) - mi * mi + eps)
    return box(A) * I + box(mp - A * mi)


def load(path):
    im = Image.open(path)
    icc = im.info.get("icc_profile")
    im = ImageOps.exif_transpose(im).convert("RGB")
    if icc:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                           ImageCms.createProfile("sRGB"))
        except ImageCms.PyCMSError:
            pass
    return np.asarray(im).astype(np.float32) / 255


def save(rgb, path):
    icc = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8)).save(
        path, quality=95, subsampling=0, icc_profile=icc)


def find_face(rgb):
    model = CACHE / "yunet.onnx"
    if not model.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        r = requests.get(YUNET, timeout=60)
        r.raise_for_status()
        model.write_bytes(r.content)
    h, w = rgb.shape[:2]
    s = min(1, 1280 / max(h, w))
    small = cv2.resize((rgb[..., ::-1] * 255).astype(np.uint8), (int(w * s), int(h * s)),
                       interpolation=cv2.INTER_AREA)
    det = cv2.FaceDetectorYN.create(str(model), "", (small.shape[1], small.shape[0]), .6)
    faces = det.detect(small)[1]
    if faces is None:
        sys.exit("No face found; try a clearer or closer photo.")
    f = max(faces, key=lambda v: v[2] * v[3])[:14] / s
    return f[:4], f[4:8].reshape(2, 2)


def cutout(rgb):
    """Soft person matte from BiRefNet-portrait."""
    from rembg import new_session, remove
    im = Image.fromarray((rgb * 255).astype(np.uint8))
    m = remove(im, session=new_session("birefnet-portrait", providers=["CPUExecutionProvider"]),
               only_mask=True)
    return np.asarray(m.convert("L").resize(im.size)).astype(np.float32) / 255


def retouch(rgb, matte):
    h, w = rgb.shape[:2]
    (x, y, fw, fh), eyes = find_face(rgb)
    u = fw / 380                      # detail scale relative to a 380px-wide face
    u = float(np.clip(u, .5, 4))
    ell = lambda cx, cy, rx, ry, s: blur(cv2.ellipse(
        np.zeros((h, w), np.float32), (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 1, -1), s)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    L, a, b = [c.copy() for c in cv2.split(lab)]
    face = ell(x + fw / 2, y + fh / 2, fw * .52, fh * .54, fw * .05)

    # analysis on skin-coloured pixels of the face
    sel = (face > .8) & (a > 5) & (a < 28) & (b > 3) & (L > 15)
    if sel.sum() < 200:
        sel = face > .8
    med, ma, mb = (float(np.median(c[sel])) for c in (L, a, b))
    xs = np.where(sel)[1]
    side = float(np.median(L[sel][xs < x + fw / 2]) - np.median(L[sel][xs >= x + fw / 2]))
    dark = 1 - smooth(blur(L, 3 * u), 25, 55)
    sh = (L > 5) & (L < 30)
    noise = float(np.median(np.abs(L - blur(L, 2.5))[sh])) if sh.sum() > 500 else 0

    # shadow-only denoise
    if noise > .5:
        nl = cv2.fastNlMeansDenoising((L * 2.55).astype(np.uint8), None,
                                      float(np.clip(noise * 5, 3, 11)), 5, 15).astype(np.float32) / 2.55
        L += .85 * dark * (nl - L)
    for c in (a, b):
        c += (.25 + .65 * dark) * (cv2.bilateralFilter(c, 0, 9, 4) - c)

    # skin mask: close to this face's own skin colour, inside the person
    dist = np.hypot(blur(a, 2 * u) - ma, blur(b, 2 * u) - mb)
    skin = (1 - smooth(dist, 7, 13)) * smooth(L, 10, 24)
    skin = np.clip(guided(L / 100, skin, int(8 * u) + 2, 1e-3), 0, 1) * matte

    # lighting: lift the low-frequency layer only, pinning blacks and highlights
    base = np.clip(guided(L / 100, L / 100, int(fw / 9), 4e-3), .001, 1)
    detail = L / 100 - base
    target = min(med + .55 * max(0, 62 - med), med + 11)
    g_face = np.log(target / 100) / np.log(med / 100)
    g = 1 - (1 - g_face) * (.45 + .55 * np.clip(blur(skin, 6 * u), 0, 1))
    keep = (1 - smooth(base, .72, .95)) * smooth(base, .02, .34)
    L = (base + (base ** g - base) * keep + detail * (1 - .25 * dark)) * 100
    cl = cv2.createCLAHE(1.5, (8, 8)).apply(np.clip(L * 2.55, 0, 255).astype(np.uint8))
    L += .12 * (cl.astype(np.float32) / 2.55 - L) * (1 - skin) * keep

    # gentle warmth, stronger only if the skin reads cool
    mid = smooth(L, 8, 30) * (1 - smooth(L, 88, 98))
    b += mid * (.5 + skin * .7 * np.clip(ma * 1.1 - mb, 0, 2.5))
    a += mid * .2

    # skin smoothing 25-32%, sparing eyes, brows and lips
    ew = np.linalg.norm(eyes[0] - eyes[1])
    E = np.maximum(*[ell(cx, cy, ew * .3, ew * .19, ew * .05) for cx, cy in eyes])
    brow = np.maximum(*[ell(cx, cy - ew * .2, ew * .38, ew * .2, ew * .05) for cx, cy in eyes])
    lips = smooth(blur(a, 2 * u), ma + 8, ma + 16)
    ms = skin * (1 - np.maximum(E, brow)) * (1 - lips)
    op = .25 if fw < 350 else .32
    L = L.astype(np.float32)
    L += op * ms * (cv2.bilateralFilter(L, 0, 7, 4 * min(u, 2)) - L)

    # sharpening: eyes, then hair/fabric edges; not shadow noise
    d = L - blur(L, 2.5 * u)
    edge = smooth(blur(np.abs(d), 5 * u), .6, 2.2)
    L += np.clip(d * (.3 * edge * (1 - .8 * ms) * (1 - .6 * face) + .22 * E) * (1 - .85 * dark), -3.5, 3.5)

    out = cv2.cvtColor(cv2.merge([np.clip(c, lo, 127).astype(np.float32) for c, lo in ((np.minimum(L, 100), 0), (a, -127), (b, -127))]), cv2.COLOR_LAB2RGB)
    info = dict(face=(x, y, fw, fh), before=med, after=float(np.median(L[sel])), side=side,
                noise=noise, ma=ma, mb=mb)
    return np.clip(out, 0, 1), info


def light_words(side):
    return "soft window light from the left" if side > 5 else \
           "soft window light from the right" if side < -5 else "soft even frontal light"


def studio(shape, info, matte):
    """Painted-canvas studio backdrop lit from the same side as the face."""
    h, w = shape[:2]
    rng = np.random.default_rng(7)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y, fw, fh = info["face"]
    d = np.clip(info["side"] / 15, -1, 1)
    cx, cy = x + fw / 2 - d * .28 * w, y + fh * .9
    pool = np.exp(-(((xx - cx) / (.62 * w)) ** 2 + ((yy - cy) / (.42 * h)) ** 2))
    tex = np.zeros((h, w), np.float32)
    for cells, amp in ((4, 1), (9, .55), (20, .25)):
        n = rng.standard_normal((cells * h // w + 2, cells + 2)).astype(np.float32)
        tex += amp * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
    v = .20 + .34 * pool + .016 * tex
    rows = np.where(matte.max(1) > .5)[0]
    foot = rows.max() if len(rows) else h
    shadow = None
    if foot < h * .998:                         # feet in frame: seamless floor + contact shadows
        hor = foot - .15 * h
        floor = smooth(yy, hor - .035 * h, hor + .035 * h)
        v = v * (1 - floor) + (.40 + .10 * np.exp(-((xx - cx) / (.6 * w)) ** 2) + .005 * tex) * floor
        feet = matte * smooth(yy, foot - .11 * h, foot - .07 * h)
        cast = lambda dx, dy, sig: blur(cv2.warpAffine(
            feet, np.float32([[1, 0, dx * w], [0, 1, dy * h]]), (w, h)), sig * w)
        shadow = 1 - np.clip(.75 * cast(d * .006, .003, .008) + .55 * cast(d * .04, .004, .035), 0, .8)
    v = blur(np.clip(v, .03, .9), w / 160)
    if shadow is not None:
        v *= shadow
    v += rng.normal(0, .006, (h, w)).astype(np.float32)     # grain, also prevents banding
    return np.clip(v[..., None] * np.array([1.08, 1.0, .90], np.float32), 0, 1)


def fit(bg, h, w, defocus):
    s = max(h / bg.shape[0], w / bg.shape[1])
    bg = cv2.resize(bg.astype(np.float32), (int(np.ceil(bg.shape[1] * s)), int(np.ceil(bg.shape[0] * s))),
                    interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    y, x = (bg.shape[0] - h) // 2, (bg.shape[1] - w) // 2
    return blur(np.clip(bg[y:y + h, x:x + w], 0, 1).copy(), defocus)


def composite(fg, matte, bg):
    from pymatting import estimate_foreground_ml
    h, w = matte.shape
    u = w / 1125
    A = smooth(matte, .06, .97)
    # remove the old background's colour from semi-transparent edges
    s = min(1, 1400 / max(h, w))
    sm = lambda z: cv2.resize(z, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA).astype(np.float64)
    clean = cv2.resize(estimate_foreground_ml(sm(fg), sm(A)).astype(np.float32), (w, h))
    t = (1 - smooth(blur(A, 1.5 * u), .80, .99))[..., None]
    fg = fg * (1 - t) + np.clip(clean, 0, 1) * t
    # nudge subject colour toward the scene, then wrap a little scene light on the rim
    lf, lb = (cv2.cvtColor(z.astype(np.float32), cv2.COLOR_RGB2LAB) for z in (fg, bg))
    lf[..., 1:] += np.clip(.10 * (lb[..., 1:].mean((0, 1)) - lf[..., 1:][A > .9].mean(0)), -1.5, 1.5)
    fg = np.clip(cv2.cvtColor(lf, cv2.COLOR_LAB2RGB), 0, 1)
    rim = (A * blur(1 - A, 7 * u))[..., None] * .22
    fg = fg * (1 - rim) + np.maximum(fg, blur(bg, 14 * u)) * rim
    return bg * (1 - A[..., None]) + fg * A[..., None]


def fal_replace(rgb, prompt, workdir):
    import fal_client
    tmp = Path(workdir) / ".enhance_upload.jpg"
    save(rgb, tmp)
    try:
        url = fal_client.upload_file(str(tmp))
    finally:
        tmp.unlink(missing_ok=True)
    res = fal_client.subscribe("fal-ai/bria/background/replace",
                               arguments={"image_url": url, "prompt": prompt})
    r = requests.get(res["images"][0]["url"], timeout=120)
    r.raise_for_status()
    return load(io.BytesIO(r.content))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("photo")
    p.add_argument("--background", help="background image to composite onto")
    p.add_argument("--defocus", type=float, default=8, help="background blur, px at 1125px width")
    p.add_argument("--prompt", default="elegant photo studio with a warm neutral painted canvas backdrop")
    p.add_argument("--retouch-only", action="store_true")
    p.add_argument("-o", "--output", default="enhanced_final.jpg")
    o = p.parse_args()

    rgb = load(o.photo)
    matte = cutout(rgb)
    out, info = retouch(rgb, matte)
    words = light_words(info["side"])
    print(f"face brightness {info['before']:.0f} -> {info['after']:.0f}/100 | {words} "
          f"| shadow noise {info['noise']:.1f} | skin a/b {info['ma']:.0f}/{info['mb']:.0f}")
    h, w = matte.shape
    if o.retouch_only:
        mode = "retouch only"
    elif o.background:
        out = composite(out, matte, fit(load(o.background), h, w, o.defocus * w / 1125))
        mode = "your background image"
    elif os.environ.get("FAL_KEY"):
        prompt = (f"{o.prompt}, {words}, photorealistic, natural colours, 85mm f/1.8 DSLR portrait, "
                  "shallow depth of field, creamy background bokeh")
        out = fal_replace(out, prompt, Path(o.output).resolve().parent)
        mode = "fal.ai Bria background"
    else:
        out = composite(out, matte, studio(rgb.shape, info, matte))
        mode = "generated studio backdrop"
        print("FAL_KEY not set: --prompt scenes need it, so a studio backdrop was used")
    save(out, o.output)
    print(f"saved {Path(o.output).resolve()} ({out.shape[1]}x{out.shape[0]}, {mode})")


if __name__ == "__main__":
    main()
