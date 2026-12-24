"""Drainage analysis and erosion operators for macro-resolution heightfields."""

import numpy as np

from .raster import blur

_NEIGHBORS = [(-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
              (-1, -1, 1.41421356), (-1, 1, 1.41421356), (1, -1, 1.41421356), (1, 1, 1.41421356)]


def flow_accumulation(height):
    """D8 flow accumulation (cell counts) for a 2D height grid."""
    n, m = height.shape
    padded = np.pad(height, 1, mode="edge")
    index = np.arange(n * m, dtype=np.int64).reshape(n, m)
    receiver = index.copy()
    best = np.zeros(height.shape, dtype=np.float32)
    for dz, dx, dist in _NEIGHBORS:
        neighbor = padded[1 + dz:1 + dz + n, 1 + dx:1 + dx + m]
        drop = (height - neighbor) / np.float32(dist)
        valid = np.ones(height.shape, dtype=bool)
        if dz == -1:
            valid[0, :] = False
        if dz == 1:
            valid[-1, :] = False
        if dx == -1:
            valid[:, 0] = False
        if dx == 1:
            valid[:, -1] = False
        better = valid & (drop > best)
        best = np.where(better, drop, best)
        receiver = np.where(better, index + dz * m + dx, receiver)
    order = np.argsort(height, axis=None)[::-1].tolist()
    receivers = receiver.ravel().tolist()
    accumulation = [1.0] * (n * m)
    for cell in order:
        target = receivers[cell]
        if target != cell:
            accumulation[target] += accumulation[cell]
    return np.asarray(accumulation, dtype=np.float32).reshape(n, m), receiver


def fluvial_carve(height, depth, threshold_cells, iterations=2, widen=(1.5, 4.0, 9.0), seed_noise=None):
    """Imprint a dendritic valley network using flow accumulation.

    ``depth`` is the carve depth (metres) reached where accumulation is about
    1000x the threshold; valleys widen with the blur radii in ``widen`` (cells).
    Returns (carved height, normalised channel strength in [0, 1]).
    """
    h = height.astype(np.float32).copy()
    channel = np.zeros_like(h)
    for _ in range(iterations):
        source = h if seed_noise is None else h + seed_noise
        accumulation, _ = flow_accumulation(source)
        strength = np.clip(np.log10(np.maximum(accumulation, 1.0) / threshold_cells) / 3.0, 0.0, 1.0)
        wide = np.zeros_like(strength)
        weights = 0.0
        for index, radius in enumerate(widen):
            weight = 1.0 / (index + 1.0)
            wide += blur(strength, radius) * weight * (1.0 + index * 0.8)
            weights += weight
        wide = np.clip(wide / weights, 0.0, 1.0)
        carve = np.maximum(strength * 0.55, wide) * (depth / iterations)
        h -= carve.astype(np.float32)
        channel = np.maximum(channel, np.maximum(strength, wide * 0.8))
    return h, np.clip(channel, 0.0, 1.0)


def thermal(height, spacing, talus_degrees, iterations=20, rate=0.2, mask=None):
    """Relax slopes steeper than the talus angle (scree formation)."""
    h = height.astype(np.float32).copy()
    limit = np.float32(np.tan(np.radians(talus_degrees)) * spacing)
    for _ in range(iterations):
        delta = np.zeros_like(h)
        for axis in (0, 1):
            for shift in (1, -1):
                neighbor = np.roll(h, shift, axis=axis)
                move = np.clip(h - neighbor - limit, 0.0, None) * np.float32(rate * 0.5)
                if axis == 0:
                    if shift == 1:
                        move[0, :] = 0.0
                    else:
                        move[-1, :] = 0.0
                else:
                    if shift == 1:
                        move[:, 0] = 0.0
                    else:
                        move[:, -1] = 0.0
                delta -= move
                delta += np.roll(move, -shift, axis=axis)
        if mask is not None:
            delta *= mask
        h += delta
    return h


def deposit_flats(height, slope_deg, max_slope=6.0, radius=3.0, amount=0.6):
    """Fill gentle ground with smoothed sediment (alluvial flats)."""
    smooth = blur(height, radius)
    weight = np.clip(1.0 - slope_deg / max_slope, 0.0, 1.0) * amount
    return (height + (smooth - height) * weight).astype(np.float32)
