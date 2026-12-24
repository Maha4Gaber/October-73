"""Read a published dataset back from disk (the same contract the viewer loads).

Used by the Blender master-scene author, the region extraction tool and the
verification scripts, so every consumer goes through the on-disk contract
instead of private generator state.
"""

from pathlib import Path

import numpy as np

from .common import PUBLISHED, read_json, sha256_file


class Published:
    def __init__(self, env_id, root=None):
        self.id = env_id
        self.folder = Path(root or PUBLISHED) / env_id
        manifest_path = self.folder / "manifest.json"
        if not manifest_path.is_file():
            raise FileNotFoundError(f"No published dataset at {self.folder}")
        self.manifest = read_json(manifest_path)
        self.extent = float(self.manifest["extentMeters"])
        self.spacing = float(self.manifest["spacingMeters"])
        self.half = self.extent / 2.0
        self.levels = int(self.manifest["levels"])
        self.tile_cells = int(self.manifest["tileCells"])
        self.h_min = float(self.manifest["height"]["min"])
        self.h_scale = float(self.manifest["height"]["metersPerUnit"])
        self._roads = None
        self._features = None
        self._instances = None
        self._rasters = {}

    # ---- integrity ---------------------------------------------------------
    def verify_files(self):
        """Return a list of (path, problem) for missing or corrupted files."""
        problems = []
        for record in self.manifest["files"]:
            path = self.folder / record["path"]
            if not path.is_file():
                problems.append((record["path"], "missing"))
            elif path.stat().st_size != record["bytes"]:
                problems.append((record["path"], "size mismatch"))
            elif sha256_file(path) != record["sha256"]:
                problems.append((record["path"], "sha256 mismatch"))
        return problems

    # ---- heights -----------------------------------------------------------
    def level_nodes(self, level):
        return (int(round(self.extent / self.spacing)) >> level) + 1

    def tile(self, level, tx, tz):
        path = self.folder / "tiles" / f"L{level}" / f"{tx}_{tz}.bin"
        side = self.tile_cells + 1
        data = np.fromfile(path, dtype="<u2")
        if data.size != side * side:
            raise ValueError(f"{path} has {data.size} samples, expected {side * side}")
        return data.reshape(side, side)

    def heights(self, level=0, window=None):
        """Height grid (float32 metres) for a level.

        ``window`` = (ix0, iz0, nx, nz) in node indices of that level; the
        default is the whole environment.
        """
        if not 0 <= level < self.levels:
            raise ValueError(f"level {level} outside 0..{self.levels - 1}")
        total = self.level_nodes(level)
        ix0, iz0, nx, nz = window or (0, 0, total, total)
        if ix0 < 0 or iz0 < 0 or ix0 + nx > total or iz0 + nz > total:
            raise ValueError("height window outside the environment")
        out = np.empty((nz, nx), dtype=np.float32)
        cells = self.tile_cells
        tiles = (total - 1) // cells
        for tz in range(min(iz0 // cells, tiles - 1), min((iz0 + nz - 1) // cells, tiles - 1) + 1):
            for tx in range(min(ix0 // cells, tiles - 1), min((ix0 + nx - 1) // cells, tiles - 1) + 1):
                tile = self.tile(level, tx, tz)
                gx0, gz0 = tx * cells, tz * cells
                x0, x1 = max(ix0, gx0), min(ix0 + nx, gx0 + cells + 1)
                z0, z1 = max(iz0, gz0), min(iz0 + nz, gz0 + cells + 1)
                out[z0 - iz0:z1 - iz0, x0 - ix0:x1 - ix0] = \
                    tile[z0 - gz0:z1 - gz0, x0 - gx0:x1 - gx0].astype(np.float32) * self.h_scale + self.h_min
        return out

    def level_for_nodes(self, max_nodes):
        """Smallest level whose full grid has at most ``max_nodes`` nodes per side."""
        for level in range(self.levels):
            if self.level_nodes(level) <= max_nodes:
                return level
        return self.levels - 1

    # ---- rasters -----------------------------------------------------------
    def raster(self, key):
        """RGBA8 raster [size, size, 4]; key in splatA, splatB, normal, fields."""
        if key not in self._rasters:
            size = int(self.manifest["rasters"]["size"])
            data = np.fromfile(self.folder / self.manifest["rasters"][key], dtype=np.uint8)
            if data.size != size * size * 4:
                raise ValueError(f"raster {key} has {data.size} bytes, expected {size * size * 4}")
            self._rasters[key] = data.reshape(size, size, 4)
        return self._rasters[key]

    def splat(self):
        """Eight layer weights as uint8 [size, size, 8]."""
        return np.concatenate([self.raster("splatA"), self.raster("splatB")], axis=2)

    def sample_raster(self, raster, xs, zs):
        """Bilinear sample of a raster at world coordinates (arrays)."""
        size = raster.shape[0]
        scale = (size - 1) / self.extent
        fx = np.clip((np.asarray(xs, dtype=np.float64) + self.half) * scale, 0, size - 1)
        fz = np.clip((np.asarray(zs, dtype=np.float64) + self.half) * scale, 0, size - 1)
        ix = np.minimum(size - 2, np.floor(fx).astype(np.int64))
        iz = np.minimum(size - 2, np.floor(fz).astype(np.int64))
        u = (fx - ix)[..., None]
        v = (fz - iz)[..., None]
        a = raster[iz, ix].astype(np.float32)
        b = raster[iz, ix + 1].astype(np.float32)
        c = raster[iz + 1, ix].astype(np.float32)
        d = raster[iz + 1, ix + 1].astype(np.float32)
        top = a + (b - a) * u
        bottom = c + (d - c) * u
        return top + (bottom - top) * v

    # ---- vector data -------------------------------------------------------
    @property
    def roads(self):
        if self._roads is None:
            self._roads = read_json(self.folder / "roads.json")
        return self._roads

    @property
    def features(self):
        if self._features is None:
            self._features = read_json(self.folder / "features.json")
        return self._features

    @property
    def instances(self):
        """float32 [count, 6]: x, y, z, rotY, scale, type index."""
        if self._instances is None:
            info = self.manifest["instances"]
            data = np.fromfile(self.folder / info["file"], dtype="<f4")
            if data.size != info["count"] * info["stride"]:
                raise ValueError("instances.bin does not match the manifest count")
            self._instances = data.reshape(-1, info["stride"])
        return self._instances

    def instance_types(self):
        return self.manifest["instances"]["types"]


def published_ids(root=None):
    root = Path(root or PUBLISHED)
    return sorted(item.name for item in root.iterdir() if (item / "manifest.json").is_file()) if root.is_dir() else []
