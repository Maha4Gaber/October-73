"""Raster helpers: filtering, resampling, slope and polyline distance fields."""

import numpy as np


def smoothstep(edge0, edge1, x):
    t = np.clip((np.asarray(x, dtype=np.float32) - edge0) / (edge1 - edge0), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t)).astype(np.float32)


def lerp(a, b, t):
    return a + (b - a) * t


def box_blur(a, radius):
    radius = int(radius)
    if radius < 1:
        return a.astype(np.float32, copy=True)
    out = a
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (radius + 1, radius)
        cumulative = np.cumsum(np.pad(out, pad, mode="edge"), axis=axis, dtype=np.float64)
        n = out.shape[axis]
        high = np.take(cumulative, np.arange(2 * radius + 1, 2 * radius + 1 + n), axis=axis)
        low = np.take(cumulative, np.arange(0, n), axis=axis)
        out = ((high - low) / (2 * radius + 1)).astype(np.float32)
    return out


def blur(a, sigma_cells):
    """Approximate gaussian blur (three box passes)."""
    radius = max(1, int(round(sigma_cells * 0.6)))
    out = a
    for _ in range(3):
        out = box_blur(out, radius)
    return out


def _cubic_axis(a, factor, axis):
    n = a.shape[axis]
    m = (n - 1) * factor + 1
    t = np.arange(m, dtype=np.float32) / factor
    i = np.minimum(np.floor(t).astype(np.int64), n - 2)
    u = t - i
    shape = [1, 1]
    shape[axis] = m
    u = u.reshape(shape).astype(np.float32)
    p0 = np.take(a, np.clip(i - 1, 0, n - 1), axis=axis)
    p1 = np.take(a, i, axis=axis)
    p2 = np.take(a, i + 1, axis=axis)
    p3 = np.take(a, np.clip(i + 2, 0, n - 1), axis=axis)
    result = p1 + 0.5 * u * ((p2 - p0) + u * ((2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3)
                                               + u * (3.0 * (p1 - p2) + p3 - p0)))
    return result.astype(np.float32)


def upsample_cubic(a, factor):
    """Catmull-Rom upsample of a (n, n) grid to ((n-1)*factor+1) squared."""
    if factor == 1:
        return a.astype(np.float32, copy=True)
    return _cubic_axis(_cubic_axis(a.astype(np.float32), factor, 0), factor, 1)


def _linear_axis(a, factor, axis):
    n = a.shape[axis]
    m = (n - 1) * factor + 1
    t = np.arange(m, dtype=np.float32) / factor
    i = np.minimum(np.floor(t).astype(np.int64), n - 2)
    shape = [1, 1]
    shape[axis] = m
    u = (t - i).reshape(shape).astype(np.float32)
    p1 = np.take(a, i, axis=axis)
    p2 = np.take(a, i + 1, axis=axis)
    return (p1 + (p2 - p1) * u).astype(np.float32)


def upsample_linear(a, factor):
    if factor == 1:
        return a.astype(np.float32, copy=True)
    return _linear_axis(_linear_axis(a.astype(np.float32), factor, 0), factor, 1)


def resample(a, size):
    """Bilinear resample of a square grid (node-aligned) to ``size`` nodes."""
    n = a.shape[0]
    if n == size:
        return a.astype(np.float32, copy=True)
    t = np.linspace(0.0, n - 1.0, size, dtype=np.float64)
    i = np.minimum(np.floor(t).astype(np.int64), n - 2)
    u = (t - i).astype(np.float32)
    rows = a[i, :] + (a[i + 1, :] - a[i, :]) * u[:, None]
    return (rows[:, i] + (rows[:, i + 1] - rows[:, i]) * u[None, :]).astype(np.float32)


def bilinear(a, fx, fz):
    """Sample grid ``a[iz, ix]`` at fractional indices."""
    n_z, n_x = a.shape
    fx = np.clip(np.asarray(fx, dtype=np.float64), 0.0, n_x - 1.0)
    fz = np.clip(np.asarray(fz, dtype=np.float64), 0.0, n_z - 1.0)
    ix = np.minimum(np.floor(fx).astype(np.int64), n_x - 2)
    iz = np.minimum(np.floor(fz).astype(np.int64), n_z - 2)
    u = (fx - ix).astype(np.float32)
    v = (fz - iz).astype(np.float32)
    top = a[iz, ix] + (a[iz, ix + 1] - a[iz, ix]) * u
    bottom = a[iz + 1, ix] + (a[iz + 1, ix + 1] - a[iz + 1, ix]) * u
    return top + (bottom - top) * v


def slope_degrees(height, spacing):
    gz, gx = np.gradient(height, spacing)
    return np.degrees(np.arctan(np.hypot(gx, gz))).astype(np.float32)


def normals_rgb(height, spacing):
    """Three.js Y-up normal map bytes: R=x, G=y(up), B=z."""
    gz, gx = np.gradient(height.astype(np.float32), spacing)
    length = np.sqrt(gx * gx + gz * gz + 1.0)
    out = np.empty(height.shape + (4,), dtype=np.uint8)
    out[..., 0] = np.clip((-gx / length * 0.5 + 0.5) * 255.0 + 0.5, 0, 255)
    out[..., 1] = np.clip((1.0 / length * 0.5 + 0.5) * 255.0 + 0.5, 0, 255)
    out[..., 2] = np.clip((-gz / length * 0.5 + 0.5) * 255.0 + 0.5, 0, 255)
    out[..., 3] = 255
    return out


def area_mean(a, factor):
    """Average a node grid down by an integer factor (node aligned)."""
    if factor == 1:
        return a.astype(np.float32, copy=True)
    return blur(a, factor * 0.5)[::factor, ::factor].copy()


class World:
    """Coordinate helper: arrays are indexed [iz, ix]; X east, Z south (Three.js)."""

    def __init__(self, extent, spacing):
        self.extent = float(extent)
        self.spacing = float(spacing)
        self.n = int(round(extent / spacing)) + 1
        self.half = extent / 2.0

    def axis(self):
        return (np.arange(self.n, dtype=np.float32) * np.float32(self.spacing) - np.float32(self.half))

    def grid(self):
        axis = self.axis()
        return np.meshgrid(axis, axis)  # x[iz, ix], z[iz, ix]

    def index(self, x, z):
        return (np.asarray(x, dtype=np.float64) + self.half) / self.spacing, \
               (np.asarray(z, dtype=np.float64) + self.half) / self.spacing

    def sample(self, a, x, z):
        fx, fz = self.index(x, z)
        return bilinear(a, fx, fz)


def accumulate_polyline(world, dist, value, points, radius, values=None, offset=0.0):
    """Update a distance field (metres) with dense polyline points.

    ``value`` receives the attribute of the nearest point where it is closer.
    ``points`` must be sampled no further apart than one grid spacing.
    ``offset`` is subtracted from the distance (signed distance to a ribbon).
    """
    n = world.n
    spacing = world.spacing
    r = int(np.ceil(radius / spacing)) + 1
    pts = np.asarray(points, dtype=np.float64)
    fx = (pts[:, 0] + world.half) / spacing
    fz = (pts[:, 1] + world.half) / spacing
    for k in range(len(pts)):
        cx = int(round(fx[k]))
        cz = int(round(fz[k]))
        x0, x1 = max(0, cx - r), min(n, cx + r + 1)
        z0, z1 = max(0, cz - r), min(n, cz + r + 1)
        if x0 >= x1 or z0 >= z1:
            continue
        dx = (np.arange(x0, x1) - fx[k]) * spacing
        dz = (np.arange(z0, z1) - fz[k]) * spacing
        d = (np.sqrt(dx[None, :] ** 2 + dz[:, None] ** 2) - offset).astype(np.float32)
        window = dist[z0:z1, x0:x1]
        closer = d < window
        if closer.any():
            window[closer] = d[closer]
            if values is not None:
                value[z0:z1, x0:x1][closer] = values[k]
    return dist, value


def polyline_field(world, points, radius, values=None):
    dist = np.full((world.n, world.n), np.float32(1e9), dtype=np.float32)
    value = np.zeros((world.n, world.n), dtype=np.float32)
    return accumulate_polyline(world, dist, value, points, radius, values)


def polygon_mask(world, polygon):
    """Boolean raster of a simple polygon given as [(x, z), ...] in metres."""
    n = world.n
    axis = world.axis().astype(np.float64)
    poly = np.asarray(polygon, dtype=np.float64)
    ix0 = max(0, int(np.searchsorted(axis, poly[:, 0].min())) - 1)
    ix1 = min(n, int(np.searchsorted(axis, poly[:, 0].max())) + 1)
    iz0 = max(0, int(np.searchsorted(axis, poly[:, 1].min())) - 1)
    iz1 = min(n, int(np.searchsorted(axis, poly[:, 1].max())) + 1)
    mask = np.zeros((n, n), dtype=bool)
    if ix0 >= ix1 or iz0 >= iz1:
        return mask
    xs = axis[ix0:ix1][None, :]
    zs = axis[iz0:iz1][:, None]
    inside = np.zeros((iz1 - iz0, ix1 - ix0), dtype=bool)
    count = len(poly)
    for i in range(count):
        ax, az = poly[i]
        bx, bz = poly[(i + 1) % count]
        if az == bz:
            continue
        crosses = (az > zs) != (bz > zs)
        x_at = ax + (zs - az) * (bx - ax) / (bz - az)
        inside ^= crosses & (xs < x_at)
    mask[iz0:iz1, ix0:ix1] = inside
    return mask
