"""Deterministic instance scattering driven by density rasters."""

import numpy as np

from .noise import hash01
from .raster import bilinear


def scatter(extent, cell, density, seed, scale=(0.8, 1.2), block=1024):
    """Jittered-grid scatter.

    ``density`` is a square raster (instances per square metre) covering the
    world; ``cell`` is the candidate spacing in metres (also the minimum
    spacing scale).  Returns float32 array [k, 4]: x, z, rotation, scale.
    """
    half = extent / 2.0
    count = int(extent // cell)
    size = density.shape[0]
    to_raster = (size - 1) / extent
    results = []
    for row0 in range(0, count, block):
        rows = np.arange(row0, min(count, row0 + block), dtype=np.int64)
        iz, ix = np.meshgrid(rows, np.arange(count, dtype=np.int64), indexing="ij")
        x = (ix + hash01(ix, iz, seed)) * cell - half
        z = (iz + hash01(ix, iz, seed + 1)) * cell - half
        local = bilinear(density, (x + half) * to_raster, (z + half) * to_raster)
        accept = hash01(ix, iz, seed + 2) < local * (cell * cell)
        if not accept.any():
            continue
        x = x[accept]
        z = z[accept]
        rotation = hash01(ix[accept], iz[accept], seed + 3) * np.float32(2.0 * np.pi)
        size_t = hash01(ix[accept], iz[accept], seed + 4)
        size_t = size_t * size_t  # favour smaller instances
        results.append(np.stack([x, z, rotation, scale[0] + (scale[1] - scale[0]) * size_t], axis=1))
    if not results:
        return np.zeros((0, 4), dtype=np.float32)
    return np.concatenate(results).astype(np.float32)


def pack_instances(world, height, groups, cell_meters=512.0):
    """Pack scattered groups into one buffer sorted by streaming cell.

    ``groups``: list of (type_index, array[k,4], sink) where sink lowers the
    instance into the ground as a fraction of its scale.
    Returns (float32 records [n,6]: x,y,z,rot,scale,type; cell table [[offset,count]]).
    """
    records = []
    for type_index, items, sink, explicit_y in groups:
        if len(items) == 0:
            continue
        if explicit_y is not None:
            y = np.asarray(explicit_y, dtype=np.float32)
        else:
            y = world.sample(height, items[:, 0], items[:, 1]) - sink * items[:, 3]
        block = np.empty((len(items), 6), dtype=np.float32)
        block[:, 0] = items[:, 0]
        block[:, 1] = y
        block[:, 2] = items[:, 1]
        block[:, 3] = items[:, 2]
        block[:, 4] = items[:, 3]
        block[:, 5] = type_index
        records.append(block)
    cells_per_side = int(round(world.extent / cell_meters))
    if not records:
        return np.zeros((0, 6), dtype=np.float32), [[0, 0]] * (cells_per_side * cells_per_side), cells_per_side
    data = np.concatenate(records)
    cx = np.clip(((data[:, 0] + world.half) / cell_meters).astype(np.int64), 0, cells_per_side - 1)
    cz = np.clip(((data[:, 2] + world.half) / cell_meters).astype(np.int64), 0, cells_per_side - 1)
    key = cz * cells_per_side + cx
    order = np.lexsort((data[:, 5], key))
    data = data[order]
    key = key[order]
    counts = np.bincount(key, minlength=cells_per_side * cells_per_side)
    offsets = np.concatenate([[0], np.cumsum(counts)[:-1]])
    table = [[int(o), int(c)] for o, c in zip(offsets, counts)]
    return data, table, cells_per_side
