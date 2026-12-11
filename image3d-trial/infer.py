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
        rgb = arr[:, :, :3] * arr[:, :, 3:4] + (1 - arr[:, :, 3:4]) * 0.5
        im = Image.fromarray((rgb * 255.0).astype(np.uint8))
    else:
        im = im.convert("RGB")
    # Square-pad to be safe (TripoSR expects square input).
    w, h = im.size
    if w != h:
        side = max(w, h)
        canvas = Image.new("RGB", (side, side), (128, 128, 128))
        canvas.paste(im, ((side - w) // 2, (side - h) // 2))
        im = canvas
    return im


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
