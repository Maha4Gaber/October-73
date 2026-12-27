"""Shared helpers for environment generators: stamping, occupancy, placement."""

import math

import numpy as np

from ..assets_spec import ASSETS
from ..raster import accumulate_polyline, smoothstep


def rect_window(world, cx, cz, width, depth, rotation, grow=0.0):
    """Grid window and signed distance (metres, negative inside) to a rotated rectangle."""
    hw = width / 2.0 + grow
    hd = depth / 2.0 + grow
    reach = math.hypot(hw, hd) + world.spacing
    n = world.n
    ix0 = max(0, int((cx - reach + world.half) / world.spacing))
    ix1 = min(n, int((cx + reach + world.half) / world.spacing) + 2)
    iz0 = max(0, int((cz - reach + world.half) / world.spacing))
    iz1 = min(n, int((cz + reach + world.half) / world.spacing) + 2)
    if ix0 >= ix1 or iz0 >= iz1:
        return None
    xs = (np.arange(ix0, ix1) * world.spacing - world.half - cx)[None, :]
    zs = (np.arange(iz0, iz1) * world.spacing - world.half - cz)[:, None]
    c, s = math.cos(rotation), math.sin(rotation)
    lx = xs * c - zs * s
    lz = xs * s + zs * c
    distance = np.maximum(np.abs(lx) - (hw - grow), np.abs(lz) - (hd - grow)).astype(np.float32)
    return (slice(iz0, iz1), slice(ix0, ix1)), distance


def stamp_rect(world, height, cx, cz, width, depth, rotation, level=None, margin=1.0, blend=4.0):
    """Flatten a rotated rectangular pad; returns the pad level."""
    window = rect_window(world, cx, cz, width, depth, rotation, margin + blend)
    if window is None:
        return level
    slices, distance = window
    patch = height[slices]
    inside = distance <= margin
    if level is None:
        level = float(np.median(patch[inside])) if inside.any() else float(world.sample(height, cx, cz))
    weight = 1.0 - smoothstep(margin, margin + blend, distance)
    patch[...] = patch * (1.0 - weight) + level * weight
    return level


def paint_rect(world, target, cx, cz, width, depth, rotation, value=1.0, soft=1.0, grow=0.0):
    """Raise a raster to ``value`` inside a rotated rectangle (soft edge in metres)."""
    window = rect_window(world, cx, cz, width, depth, rotation, grow + soft)
    if window is None:
        return
    slices, distance = window
    weight = (1.0 - smoothstep(grow, grow + max(soft, 1e-3), distance)) * value
    target[slices] = np.maximum(target[slices], weight)


def paint_polyline(world, target, points, half_width, value=1.0, soft=1.0):
    dist = np.full(target.shape, np.float32(1e9), dtype=np.float32)
    dummy = np.zeros((1, 1), dtype=np.float32)
    accumulate_polyline(world, dist, dummy, points, half_width + soft + world.spacing, offset=half_width)
    np.maximum(target, (1.0 - smoothstep(0.0, max(soft, 1e-3), dist)) * value, out=target)
    return dist


class Occupancy:
    """Coarse occupancy grid that keeps building footprints from overlapping."""

    def __init__(self, extent, cell=2.0):
        self.extent = extent
        self.cell = cell
        self.half = extent / 2.0
        self.n = int(extent / cell) + 1
        self.grid = np.zeros((self.n, self.n), dtype=bool)

    def _window(self, cx, cz, width, depth, rotation, grow):
        hw, hd = width / 2.0 + grow, depth / 2.0 + grow
        reach = math.hypot(hw, hd)
        ix0 = max(0, int((cx - reach + self.half) / self.cell))
        ix1 = min(self.n, int((cx + reach + self.half) / self.cell) + 2)
        iz0 = max(0, int((cz - reach + self.half) / self.cell))
        iz1 = min(self.n, int((cz + reach + self.half) / self.cell) + 2)
        if ix0 >= ix1 or iz0 >= iz1:
            return None, None
        xs = (np.arange(ix0, ix1) * self.cell - self.half - cx)[None, :]
        zs = (np.arange(iz0, iz1) * self.cell - self.half - cz)[:, None]
        c, s = math.cos(rotation), math.sin(rotation)
        inside = (np.abs(xs * c - zs * s) <= hw) & (np.abs(xs * s + zs * c) <= hd)
        return (slice(iz0, iz1), slice(ix0, ix1)), inside

    def free(self, cx, cz, width, depth, rotation, grow=0.0):
        if abs(cx) > self.half - width or abs(cz) > self.half - depth:
            return False
        slices, inside = self._window(cx, cz, width, depth, rotation, grow)
        return slices is not None and not (self.grid[slices] & inside).any()

    def find_free(self, cx, cz, width, depth, rotation, max_distance=0.0, step=None, grow=0.0,
                  predicate=None):
        if self.free(cx, cz, width, depth, rotation, grow) and (predicate is None or predicate(cx, cz)):
            return float(cx), float(cz)
        step = float(step or self.cell)
        steps = int(math.floor(max_distance / step))
        candidates = []
        for iz in range(-steps, steps + 1):
            for ix in range(-steps, steps + 1):
                dx, dz = ix * step, iz * step
                distance_sq = dx * dx + dz * dz
                if distance_sq <= max_distance * max_distance:
                    candidates.append((distance_sq, dz, dx))
        candidates.sort()
        for _, dz, dx in candidates:
            x, z = cx + dx, cz + dz
            if predicate is not None and not predicate(x, z):
                continue
            if self.free(x, z, width, depth, rotation, grow):
                return float(x), float(z)
        return None

    def mark(self, cx, cz, width, depth, rotation, grow=0.0):
        slices, inside = self._window(cx, cz, width, depth, rotation, grow)
        if slices is not None:
            self.grid[slices] |= inside

    def mark_road(self, road, margin=1.0):
        reach = road.width / 2.0 + road.shoulder + margin
        for x, z in road.pts[::2]:
            self.mark(float(x), float(z), reach * 2.0, reach * 2.0, 0.0)

    def mark_polyline(self, points, half_width):
        for x, z in points:
            self.mark(x, z, half_width * 2, half_width * 2, 0.0)

    def mark_mask(self, mask_world, mask):
        """Mark cells from a boolean raster defined on another world grid."""
        idx = np.clip(np.round(np.arange(self.n) * self.cell / mask_world.spacing).astype(int), 0, mask_world.n - 1)
        self.grid |= mask[np.ix_(idx, idx)]


class Placer:
    """Collects explicit placements per asset and flushes them into a dataset."""

    def __init__(self, dataset):
        self.dataset = dataset
        self.items = {}
        self.explicit = {}

    def add(self, asset, x, z, rotation=0.0, scale=1.0, y=None):
        if y is None:
            self.items.setdefault(asset, []).append((x, z, rotation, scale))
        else:
            self.explicit.setdefault(asset, []).append((x, z, rotation, scale, y))

    def type_index(self, asset, sink=0.0):
        for entry in self.dataset.instance_types:
            if entry["asset"] == asset:
                return entry["index"]
        category, _, collide, _ = ASSETS[asset]
        return self.dataset.add_type(asset, category, sink=sink, collide=collide)

    def flush(self, sinks=None):
        sinks = sinks or {}
        for asset, items in self.items.items():
            self.dataset.add_instances(self.type_index(asset, sinks.get(asset, 0.0)), np.asarray(items, dtype=np.float32))
        for asset, items in self.explicit.items():
            data = np.asarray(items, dtype=np.float32)
            self.dataset.add_instances(self.type_index(asset), data[:, :4], y=data[:, 4])
        self.items = {}
        self.explicit = {}


def along_polyline(points, spacing, offset=0.0, start=0.0):
    """Yield (x, z, heading) every ``spacing`` metres, offset sideways."""
    pts = np.asarray(points, dtype=np.float64)[:, :2] if np.asarray(points).shape[1] == 2 else \
        np.asarray(points, dtype=np.float64)[:, [0, 2]]
    seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
    s = np.concatenate([[0.0], np.cumsum(seg)])
    result = []
    station = start
    while station < s[-1]:
        i = min(len(seg) - 1, int(np.searchsorted(s, station, side="right")) - 1)
        t = (station - s[i]) / max(seg[i], 1e-6)
        dx = (pts[i + 1, 0] - pts[i, 0]) / max(seg[i], 1e-6)
        dz = (pts[i + 1, 1] - pts[i, 1]) / max(seg[i], 1e-6)
        x = pts[i, 0] + (pts[i + 1, 0] - pts[i, 0]) * t - dz * offset
        z = pts[i, 1] + (pts[i + 1, 1] - pts[i, 1]) * t + dx * offset
        result.append((x, z, math.atan2(dx, dz)))
        station += spacing
    return result


def curve(points, step):
    """Smooth dense polyline through waypoints (Catmull-Rom)."""
    pts = np.asarray(points, dtype=np.float64)
    if len(pts) < 3:
        from ..roads import resample
        return resample(pts, step)
    padded = np.vstack([pts[0] * 2 - pts[1], pts, pts[-1] * 2 - pts[-2]])
    out = []
    for i in range(1, len(padded) - 2):
        p0, p1, p2, p3 = padded[i - 1], padded[i], padded[i + 1], padded[i + 2]
        count = max(2, int(np.hypot(*(p2 - p1)) / step))
        for k in range(count):
            t = k / count
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    out.append(pts[-1])
    from ..roads import resample
    return resample(np.asarray(out), step)
