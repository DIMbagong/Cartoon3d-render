#!/usr/bin/env python3
"""Chip-overlap gate for cartoon-3D preflight stills.

Detects the HTML info chips our compositions overlay (dark navy
rounded rectangles, rgba(8,11,16,0.94) fill, 2px border in the
chip's accent colour or 50% white, light/accent text) in a
rendered still and FAILS when two chips overlap, touch, or sit
closer than the minimum clear gap — the defect class that
shipped in Glass720 (±110 s), Eiffel720 (±125 s) and Zero720's
pre-fix shot 4, where a stacked chip clipped the bottom border
of the chip above it.

How it works:
  1. Chip bodies are found as connected components of FILL
     pixels (very dark, navy/neutral — the chip fill composited
     over any scene stays near (16,19,24)). Size/density filters
     reject scene furniture.
  2. FRAME test: a real chip component is framed by its border —
     a near-full-width horizontal run of bright LINE pixels
     (accent/white border colour) at its top and bottom edges.
     Scene slabs (dust boards, phones, wall cells) have no such
     frame and are rejected.
  3. SEAM test: two stacked chips that touch merge into ONE
     component — betrayed by an interior border row: a long
     bright line run across the box's interior (the lower chip's
     top border; the upper chip's bottom border is painted over
     by it). Text rows can never fake this: a glyph stroke is
     ~20px, a border run spans the chip.
  4. PAIR test: any two chip boxes (expanded 2px/side to account
     for the border rows outside the fill) that intersect, or
     that are stacked/side-by-side with a gap < GAP_PX (4px at
     720p, scaled by image width), FAIL.

Usage:
  python3 scripts/chip_overlap.py <still.png> [more.png ...]
Exit code: 0 = all PASS, 1 = at least one FAIL, 2 = usage error.
"""
import sys

import numpy as np
from PIL import Image

GAP_PX = 4.0          # minimum clear gap at 720px width
RUN_FRAC = 0.55       # line run / box width that proves a border row
SEAM_MIN_ROWS = 2     # consecutive seam rows required
MIN_W_FRAC = 0.16     # chip box width / image width
MAX_W_FRAC = 0.94
MIN_H_FRAC = 0.018    # chip box height / image height
MAX_H_FRAC = 0.13
MIN_DENSITY = 0.45    # fill pixels / bbox area for a real chip


def load_masks(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.int32)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mx = np.maximum(np.maximum(r, g), b)
    fill = (mx < 70) & (b >= r - 12)
    line = mx >= 100  # accent/white border & text brightness
    return fill, line, im.size  # (W, H)


def components(mask):
    """Run-length connected components (8-connectivity via 1px
    x-tolerance between adjacent rows). Returns list of
    (x0, y0, x1, y1, pixel_count) with inclusive bounds."""
    h, w = mask.shape
    parent = []

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(x, y):
        rx, ry = find(x), find(y)
        if rx != ry:
            parent[ry] = rx

    prev = []  # (x0, x1, run_id) of previous row
    boxes = {}  # run_id -> [x0, y0, x1, y1, count]
    for y in range(h):
        row = mask[y]
        runs = []
        xs = np.flatnonzero(row)
        if xs.size:
            breaks = np.where(np.diff(xs) > 1)[0]
            starts = np.concatenate(([xs[0]], xs[breaks + 1]))
            ends = np.concatenate((xs[breaks], [xs[-1]]))
            for s, e in zip(starts, ends):
                rid = len(parent)
                parent.append(rid)
                boxes[rid] = [int(s), y, int(e), y, int(e - s + 1)]
                runs.append((int(s), int(e), rid))
        for s, e, rid in runs:
            for ps, pe, prid in prev:
                if not (e < ps - 1 or pe < s - 1):
                    union(rid, prid)
        prev = runs
    merged = {}
    for rid, bx in boxes.items():
        root = find(rid)
        if root not in merged:
            merged[root] = bx[:]
        else:
            m = merged[root]
            m[0] = min(m[0], bx[0]); m[1] = min(m[1], bx[1])
            m[2] = max(m[2], bx[2]); m[3] = max(m[3], bx[3])
            m[4] += bx[4]
    return [tuple(v) for v in merged.values()]


def longest_run(row_bool):
    """Length of the longest True run in a 1-D boolean array."""
    if not row_bool.any():
        return 0
    padded = np.concatenate(([False], row_bool, [False]))
    d = np.diff(padded.astype(np.int8))
    starts = np.flatnonzero(d == 1)
    ends = np.flatnonzero(d == -1)
    return int((ends - starts).max())


def has_border_row(line, y_lo, y_hi, x0, x1, min_run):
    """True if any row in [y_lo, y_hi] carries a bright line run
    of at least min_run px inside [x0, x1]."""
    h = line.shape[0]
    for y in range(max(0, y_lo), min(h - 1, y_hi) + 1):
        if longest_run(line[y, x0:x1 + 1]) >= min_run:
            return True
    return False


def check_image(path):
    fill, line, (W, H) = load_masks(path)
    scale = W / 720.0
    gap_thresh = GAP_PX * scale
    seam_margin = int(round(6 * scale))
    edge = int(round(3 * scale))
    grow = int(round(2 * scale))
    chips = []
    for (x0, y0, x1, y1, n) in components(fill):
        bw, bh = x1 - x0 + 1, y1 - y0 + 1
        if not (MIN_W_FRAC * W <= bw <= MAX_W_FRAC * W):
            continue
        if not (MIN_H_FRAC * H <= bh <= MAX_H_FRAC * H):
            continue
        if n / float(bw * bh) < MIN_DENSITY:
            continue
        min_run = RUN_FRAC * bw
        if not has_border_row(line, y0 - edge, y0 + 2, x0, x1, min_run):
            continue
        # Effective bottom: the FIRST long border run at or below
        # the chip's minimum height. A component's raw bottom can
        # bleed into a dark scene element hanging off the chip;
        # the chip's own bottom border is the first full-width
        # line run the scan meets. No border run -> not a chip.
        y1_eff = None
        for y in range(y0 + seam_margin, min(H - 1, y1 + edge) + 1):
            if longest_run(line[y, x0:x1 + 1]) >= min_run:
                y1_eff = y + 1  # border is ~2px: its lower edge
                break
        if y1_eff is None or y1_eff - y0 + 1 < MIN_H_FRAC * H:
            continue
        chips.append((x0, y0, x1, y1_eff))
    chips.sort(key=lambda b: (b[1], b[0]))
    problems = []

    # SEAM test: interior border rows inside one component
    for (x0, y0, x1, y1) in chips:
        min_run = RUN_FRAC * (x1 - x0 + 1)
        run = 0
        seam_at = None
        for y in range(y0 + seam_margin, y1 - seam_margin + 1):
            if longest_run(line[y, x0:x1 + 1]) >= min_run:
                run += 1
                if run >= SEAM_MIN_ROWS and seam_at is None:
                    seam_at = y - run + 1
            else:
                run = 0
        if seam_at is not None:
            problems.append(
                f"SEAM inside chip box ({x0},{y0})-({x1},{y1}): "
                f"interior border row at y={seam_at} — two stacked "
                f"chips are touching/merged")

    # PAIR test (boxes grown by the border width on each side)
    grown = [(x0 - grow, y0 - grow, x1 + grow, y1 + grow)
             for (x0, y0, x1, y1) in chips]
    for i in range(len(grown)):
        for j in range(i + 1, len(grown)):
            a, b = grown[i], grown[j]
            ix = min(a[2], b[2]) - max(a[0], b[0]) + 1
            iy = min(a[3], b[3]) - max(a[1], b[1]) + 1
            if ix > 0 and iy > 0:
                problems.append(
                    f"OVERLAP: chip {chips[i]} x chip {chips[j]} "
                    f"intersect {ix}x{iy}px")
                continue
            vgap = max(a[1], b[1]) - min(a[3], b[3]) - 1
            hgap = max(a[0], b[0]) - min(a[2], b[2]) - 1
            minw = min(a[2] - a[0], b[2] - b[0]) + 1
            minh = min(a[3] - a[1], b[3] - b[1]) + 1
            if ix > 0.5 * minw and 0 <= vgap < gap_thresh:
                problems.append(
                    f"STACK GAP {vgap}px < {gap_thresh:.0f}px: "
                    f"chip {chips[i]} over chip {chips[j]}")
            if iy > 0.5 * minh and 0 <= hgap < gap_thresh:
                problems.append(
                    f"SIDE GAP {hgap}px < {gap_thresh:.0f}px: "
                    f"chip {chips[i]} beside chip {chips[j]}")
    return chips, problems


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    any_fail = False
    for path in argv[1:]:
        chips, problems = check_image(path)
        verdict = "FAIL" if problems else "PASS"
        if problems:
            any_fail = True
        print(f"{verdict}  {path}")
        for c in chips:
            print(f"      chip box ({c[0]},{c[1]})-({c[2]},{c[3]}) "
                  f"{c[2] - c[0] + 1}x{c[3] - c[1] + 1}px")
        for p in problems:
            print(f"      !! {p}")
        if not chips:
            print("      (no chips detected)")
    return 1 if any_fail else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
