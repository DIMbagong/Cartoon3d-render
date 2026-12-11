#!/usr/bin/env python3
"""TripoSR CPU inference for the archer image-to-3D trial.

Stubs torchmcubes with scikit-image marching cubes so no CUDA build is
needed on a standard GitHub Actions CPU runner.
"""
import os
import sys
import time
import types

import numpy as np
import torch
from PIL import Image
from skimage import measure


def _marching_cubes(level, threshold):
    volume = level.detach().cpu().numpy().astype(np.float64)
    verts, faces, _, _ = measure.marching_cubes(volume, level=float(threshold))
    # torchmcubes returns verts in (z, y, x) order for a (x, y, z) volume;
    # skimage returns volume-axis order. Permute to match torchmcubes,
    # because tsr's helper permutes [2,1,0] back to (x, y, z).
    verts = verts[:, [2, 1, 0]]
    return (
        torch.from_numpy(np.ascontiguousarray(verts, dtype=np.float32)),
        torch.from_numpy(np.ascontiguousarray(faces, dtype=np.int64)),
    )


_stub = types.ModuleType("torchmcubes")
_stub.marching_cubes = _marching_cubes
sys.modules["torchmcubes"] = _stub
for _name in ("rembg", "xatlas", "moderngl"):
    sys.modules.setdefault(_name, types.ModuleType(_name))

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "TripoSR"))
from tsr.system import TSR  # noqa: E402


def load_image(path):
    im = Image.open(path)
    if im.mode == "RGBA":
        arr = np.array(im).astype(np.float32) / 255.0
        alpha = arr[:, :, 3]
        rgb = arr[:, :, :3]
    else:
        arr = np.array(im.convert("RGB")).astype(np.float32) / 255.0
        # Input was alpha-masked onto black; recover mask from near-black.
        alpha = (arr.max(axis=2) > 0.04).astype(np.float32)
        rgb = arr
    # Crop to foreground bbox, resize so foreground = 85% of square canvas,
    # composite on gray 0.5 (TripoSR's expected preprocessing).
    ys, xs = np.where(alpha > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb, alpha = rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]
    h, w = alpha.shape
    side = int(max(h, w) / 0.85)
    canvas_rgb = np.full((side, side, 3), 0.5, dtype=np.float32)
    canvas_a = np.zeros((side, side), dtype=np.float32)
    oy, ox = (side - h) // 2, (side - w) // 2
    canvas_rgb[oy:oy + h, ox:ox + w] = rgb
    canvas_a[oy:oy + h, ox:ox + w] = alpha
    out = canvas_rgb * canvas_a[:, :, None] + 0.5 * (1 - canvas_a[:, :, None])
    return Image.fromarray((out * 255.0).astype(np.uint8))


def main():
    t0 = time.time()
    os.makedirs("output", exist_ok=True)
    image = load_image("image3d-trial/input.png")
    image.save("output/input-used.png")
    print("input", image.size, flush=True)

    model = TSR.from_pretrained(
        "stabilityai/TripoSR", config_name="config.yaml", weight_name="model.ckpt"
    )
    model.renderer.set_chunk_size(65536)
    model.to("cpu")
    print(f"model loaded {time.time()-t0:.0f}s", flush=True)

    with torch.no_grad():
        scene_codes = model([image], device="cpu")
    print(f"scene codes {time.time()-t0:.0f}s", flush=True)

    meshes = model.extract_mesh(scene_codes, True, resolution=256)
    print(f"mesh extracted {time.time()-t0:.0f}s", flush=True)
    mesh = meshes[0]
    print("vertices", len(mesh.vertices), "faces", len(mesh.faces), flush=True)
    mesh.export("output/archer-triposr.glb")
    mesh.export("output/archer-triposr.obj")
    print(f"DONE {time.time()-t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
