"""Road routing, vertical profiles and terrain carving."""

import heapq
import math

import numpy as np

from .raster import accumulate_polyline, smoothstep

_MOVES = []
for _dz, _dx in ((1, 0), (0, 1), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
    _length = math.hypot(_dz, _dx)
    _MOVES.append((_dz, _dx, _length))
    _MOVES.append((-_dz, -_dx, _length))

SURFACES = {
    "asphalt": {"material": "asphalt_road", "friction": 0.85, "rolling": 0.012},
    "asphalt_old": {"material": "asphalt_patched", "friction": 0.8, "rolling": 0.014},
    "concrete": {"material": "concrete_slab", "friction": 0.8, "rolling": 0.012},
    "gravel": {"material": "road_gravel", "friction": 0.6, "rolling": 0.03},
    "dirt": {"material": "track_dirt", "friction": 0.55, "rolling": 0.045},
    "mud": {"material": "track_mud", "friction": 0.35, "rolling": 0.12},
    "cobble": {"material": "cobblestone_setts", "friction": 0.65, "rolling": 0.03},
    "stone": {"material": "stone_paving", "friction": 0.7, "rolling": 0.025},
    "sand_track": {"material": "track_sand", "friction": 0.45, "rolling": 0.09},
}


def route(height, half, cell, start, goal, max_grade=0.10, slope_weight=6.0, penalty=None):
    """A* route on a coarse grid; returns a list of (x, z) metres."""
    n = height.shape[0]
    rows = height.tolist()
    extra = penalty.tolist() if penalty is not None else None

    def to_cell(point):
        return (min(n - 1, max(0, int(round((point[1] + half) / cell)))),
                min(n - 1, max(0, int(round((point[0] + half) / cell)))))

    sz, sx = to_cell(start)
    gz, gx = to_cell(goal)
    infinity = float("inf")
    best = [[infinity] * n for _ in range(n)]
    parent = {}
    best[sz][sx] = 0.0
    heap = [(0.0, 0.0, sz, sx)]
    found = False
    while heap:
        _, cost, z, x = heapq.heappop(heap)
        if z == gz and x == gx:
            found = True
            break
        if cost > best[z][x]:
            continue
        here = rows[z][x]
        for dz, dx, length in _MOVES:
            nz = z + dz
            nx = x + dx
            if nz < 0 or nx < 0 or nz >= n or nx >= n:
                continue
            run = length * cell
            grade = abs(rows[nz][nx] - here) / run
            ratio = grade / max_grade
            step = run * (1.0 + slope_weight * ratio * ratio + (extra[nz][nx] if extra else 0.0))
            candidate = cost + step
            if candidate < best[nz][nx]:
                best[nz][nx] = candidate
                parent[(nz, nx)] = (z, x)
                heapq.heappush(heap, (candidate + math.hypot(nz - gz, nx - gx) * cell, candidate, nz, nx))
    if not found:
        raise RuntimeError(f"No route between {start} and {goal}")
    cells = [(gz, gx)]
    while cells[-1] != (sz, sx):
        cells.append(parent[cells[-1]])
    cells.reverse()
    points = [(x * cell - half, z * cell - half) for z, x in cells]
    points[0] = (float(start[0]), float(start[1]))
    points[-1] = (float(goal[0]), float(goal[1]))
    return points


def resample(points, step):
    pts = np.asarray(points, dtype=np.float64)
    seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
    keep = np.concatenate([[True], seg > 1e-6])
    pts = pts[keep]
    seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
    s = np.concatenate([[0.0], np.cumsum(seg)])
    count = max(2, int(math.ceil(s[-1] / step)) + 1)
    t = np.linspace(0.0, s[-1], count)
    return np.stack([np.interp(t, s, pts[:, 0]), np.interp(t, s, pts[:, 1])], axis=1)


def _gauss1d(values, sigma):
    radius = max(1, int(sigma * 3))
    kernel = np.exp(-0.5 * (np.arange(-radius, radius + 1) / max(sigma, 1e-6)) ** 2)
    kernel /= kernel.sum()
    return np.convolve(np.pad(values, radius, mode="edge"), kernel, mode="valid")


def smooth_path(points, step=4.0, relax=60.0):
    """Resample a routed path and relax its corners while keeping the endpoints."""
    pts = resample(points, step)
    sigma = relax / step
    smooth = np.stack([_gauss1d(pts[:, 0], sigma), _gauss1d(pts[:, 1], sigma)], axis=1)
    seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
    s = np.concatenate([[0.0], np.cumsum(seg)])
    w0 = np.exp(-s / relax)[:, None]
    w1 = np.exp(-(s[-1] - s) / relax)[:, None]
    smooth += (pts[0] - smooth[0]) * w0 + (pts[-1] - smooth[-1]) * w1
    smooth[0] = pts[0]
    smooth[-1] = pts[-1]
    return resample(smooth, step)


def profile(world, height, pts, step, smooth_m=80.0, max_grade=0.10, pin_start=None, pin_end=None, lift=0.0):
    """Vertical alignment: smoothed terrain with a grade limit and pinned junctions."""
    h = np.asarray(world.sample(height, pts[:, 0], pts[:, 1]), dtype=np.float64) + lift
    h = _gauss1d(h, smooth_m / step)
    seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
    s = np.concatenate([[0.0], np.cumsum(seg)])
    blend = 90.0
    if pin_start is not None:
        t = np.clip(s / blend, 0.0, 1.0)
        t = t * t * (3 - 2 * t)
        h = pin_start + (h - pin_start) * t
    if pin_end is not None:
        t = np.clip((s[-1] - s) / blend, 0.0, 1.0)
        t = t * t * (3 - 2 * t)
        h = pin_end + (h - pin_end) * t
    limits = np.maximum(seg, 1e-6) * max_grade
    forward = h.copy()
    for i in range(1, len(h)):
        forward[i] = min(max(forward[i], forward[i - 1] - limits[i - 1]), forward[i - 1] + limits[i - 1])
    backward = h.copy()
    for i in range(len(h) - 2, -1, -1):
        backward[i] = min(max(backward[i], backward[i + 1] - limits[i]), backward[i + 1] + limits[i])
    result = (forward + backward) * 0.5
    if pin_start is not None:
        result[0] = pin_start
    if pin_end is not None:
        result[-1] = pin_end
    return result


class Road:
    def __init__(self, road_id, road_class, surface, width, shoulder, pts, elev, bridges=None, name=None,
                 lanes=2, markings=False):
        self.id = road_id
        self.road_class = road_class
        self.surface = surface
        self.width = float(width)
        self.shoulder = float(shoulder)
        self.pts = np.asarray(pts, dtype=np.float64)
        self.elev = np.asarray(elev, dtype=np.float64)
        self.bridges = bridges or []
        self.name = name or road_id
        self.lanes = lanes
        self.markings = markings

    def length(self):
        return float(np.hypot(np.diff(self.pts[:, 0]), np.diff(self.pts[:, 1])).sum())

    def max_grade(self):
        seg = np.hypot(np.diff(self.pts[:, 0]), np.diff(self.pts[:, 1]))
        return float(np.max(np.abs(np.diff(self.elev)) / np.maximum(seg, 1e-6))) if len(seg) else 0.0

    def to_json(self):
        surface = SURFACES[self.surface]
        return {
            "id": self.id,
            "name": self.name,
            "class": self.road_class,
            "surface": self.surface,
            "material": surface["material"],
            "friction": surface["friction"],
            "rollingResistance": surface["rolling"],
            "width": self.width,
            "shoulder": self.shoulder,
            "lanes": self.lanes,
            "markings": self.markings,
            "lengthMeters": round(self.length(), 1),
            "maxGrade": round(self.max_grade(), 4),
            "bridges": [[int(a), int(b)] for a, b in self.bridges],
            **getattr(self, "extra", {}),
            "points": [[round(float(x), 2), round(float(y), 3), round(float(z), 2)]
                       for (x, z), y in zip(self.pts, self.elev)],
        }


class Network:
    """Routes, smooths and profiles a connected road network over a terrain."""

    def __init__(self, world, height, route_height, route_cell, penalty=None, step=None):
        self.world = world
        self.height = height
        self.route_height = route_height
        self.route_cell = route_cell
        self.penalty = penalty
        self.step = step or world.spacing
        self.roads = []
        self.junctions = {}

    @staticmethod
    def _key(point):
        return (round(float(point[0]), 1), round(float(point[1]), 1))

    def snap(self, road, point):
        """Nearest point of an existing road; registers it as a junction."""
        d = np.hypot(road.pts[:, 0] - point[0], road.pts[:, 1] - point[1])
        index = int(np.argmin(d))
        snapped = (float(road.pts[index, 0]), float(road.pts[index, 1]))
        self.junctions[self._key(snapped)] = float(road.elev[index])
        return snapped

    def add(self, road_id, road_class, surface, width, shoulder, waypoints, max_grade=0.08, slope_weight=8.0,
            relax=70.0, smooth_m=90.0, straight=False, name=None, markings=False, lanes=2, lift=0.0,
            penalty=None):
        legs = []
        for a, b in zip(waypoints[:-1], waypoints[1:]):
            path = [tuple(a), tuple(b)] if straight else route(
                self.route_height, self.world.half, self.route_cell, a, b, max_grade, slope_weight,
                self.penalty if penalty is None else penalty)
            legs.extend(path if not legs else path[1:])
        pts = smooth_path(legs, self.step, relax) if not straight else resample(legs, self.step)
        pin_start = self.junctions.get(self._key(pts[0]))
        pin_end = self.junctions.get(self._key(pts[-1]))
        elev = profile(self.world, self.height, pts, self.step, smooth_m, max_grade, pin_start, pin_end, lift)
        self.junctions.setdefault(self._key(pts[0]), float(elev[0]))
        self.junctions.setdefault(self._key(pts[-1]), float(elev[-1]))
        road = Road(road_id, road_class, surface, width, shoulder, pts, elev, name=name, lanes=lanes,
                    markings=markings)
        self.roads.append(road)
        return road


def carve(world, height, roads, drop=0.15, min_blend=5.0, max_blend=45.0, blend_per_metre=1.6):
    """Cut and fill the terrain along road corridors.

    Returns (new height, signed distance to the nearest road platform in metres).
    The platform is widened by 1.6 grid cells so cut slopes never start inside
    the shoulder between grid nodes.
    """
    n = world.n
    dist = np.full((n, n), np.float32(1e9), dtype=np.float32)
    target = np.zeros((n, n), dtype=np.float32)
    margin = world.spacing * 1.6
    for road in roads:
        core = road.width / 2.0 + road.shoulder + margin
        mask = np.ones(len(road.pts), dtype=bool)
        for a, b in road.bridges:
            mask[a:b + 1] = False
        if mask.any():
            accumulate_polyline(world, dist, target, road.pts[mask], core + max_blend,
                                values=road.elev[mask], offset=core)
    near = dist < max_blend
    blend = np.clip(np.abs(height - (target - drop)) * blend_per_metre, min_blend, max_blend)
    weight = np.where(near, 1.0 - smoothstep(0.0, 1.0, np.clip(dist, 0.0, None) / blend), 0.0).astype(np.float32)
    carved = height * (1.0 - weight) + (target - drop) * weight
    return carved.astype(np.float32), dist


def junction_height(world, height, point, radius=40.0):
    """Mean terrain height around a junction node."""
    samples = []
    for angle in np.linspace(0, 2 * math.pi, 12, endpoint=False):
        samples.append(float(world.sample(height, point[0] + math.cos(angle) * radius * 0.5,
                                          point[1] + math.sin(angle) * radius * 0.5)))
    samples.append(float(world.sample(height, point[0], point[1])))
    return float(np.mean(samples))
