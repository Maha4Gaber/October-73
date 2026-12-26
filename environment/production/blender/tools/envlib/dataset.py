"""Dataset container and publisher for Master Environments and variants.

Published layout (under viewer/public/environments/<id>/):
  manifest.json            contract, generator provenance and file hashes
  tiles/L<k>/<tx>_<tz>.bin uint16-LE height tiles, 257x257 nodes, quadtree pyramid
  splat_a.bin splat_b.bin  RGBA8 weights of the eight terrain layers
  normal.bin               RGBA8 macro normal (Three.js Y-up) for distant shading
  fields.bin               RGBA8: moisture, water depth code, cavity AO, vegetation
  instances.bin            float32 records x,y,z,rotY,scale,type sorted by cell
  roads.json features.json roads, decals, water bodies, geology, soils, kit sites
"""

import datetime

import numpy as np

from . import PIPELINE_VERSION
from .common import PUBLISHED, ensure_dir, log, release_guard, write_bytes, write_json
from .raster import World, area_mean, blur, normals_rgb, resample
from .scatter import pack_instances

TILE_CELLS = 256
MAX_DEPTH_METERS = 64.0


def encode_depth(depth):
    """Water depth (m) -> byte code with extra precision in the shallows."""
    return np.clip(np.sqrt(np.clip(depth, 0.0, MAX_DEPTH_METERS) / MAX_DEPTH_METERS) * 255.0 + 0.5, 0, 255)


class Dataset:
    def __init__(self, env_id, version, kind, extent, spacing, splat_size, title, seed, params,
                 variant_of=None, evidence="INTERPRETED"):
        self.id = env_id
        self.version = version
        self.kind = kind
        self.variant_of = variant_of
        self.title = title
        self.seed = int(seed)
        self.params = params
        self.evidence = evidence
        self.world = World(extent, spacing)
        cells = self.world.n - 1
        tiles = cells // TILE_CELLS
        if cells % TILE_CELLS or tiles & (tiles - 1):
            raise ValueError("Extent/spacing must give a power-of-two number of 256-cell tiles")
        self.levels = int(np.log2(tiles)) + 1
        self.splat_size = int(splat_size)
        self.height = None
        self.layers = []
        self.splat = None
        self.moisture = None
        self.vegetation = None
        self.sea_level = None
        self.water = []
        self.roads = []
        self.decals = []
        self.instance_types = []
        self.instance_groups = []
        self.features = {}
        self.geology = []
        self.soils = []
        self.kit_sites = []
        self.zones = []
        self.atmosphere = {}
        self.micro = []
        self.notes = []

    # ---- authoring helpers -------------------------------------------------
    def raster_world(self):
        return World(self.world.extent, self.world.extent / (self.splat_size - 1))

    def to_raster(self, full):
        """Area-average a full resolution grid down to the splat raster."""
        factor = (self.world.n - 1) // (self.splat_size - 1)
        return area_mean(full, factor) if factor >= 1 else resample(full, self.splat_size)

    def add_type(self, asset, category, sink=0.05, align=False, cast_shadow=True, collide=None, lod_bias=1.0):
        self.instance_types.append({
            "index": len(self.instance_types), "asset": asset, "category": category,
            "sink": sink, "alignToSlope": bool(align), "collide": collide, "lodBias": lod_bias,
        })
        return len(self.instance_types) - 1

    def add_instances(self, type_index, items, y=None):
        """Queue instances [k,4] (x, z, rotY, scale); ``y`` overrides ground snapping."""
        if len(items):
            self.instance_groups.append((type_index, np.asarray(items, dtype=np.float32),
                                         self.instance_types[type_index]["sink"], y))

    # ---- publishing --------------------------------------------------------
    def publish(self, folder=None, generator=None):
        folder = folder or PUBLISHED / self.id
        release_guard(folder)
        if folder.exists() and any(folder.iterdir()):
            raise FileExistsError(f"Refusing to overwrite a dataset: {folder}")
        folder = ensure_dir(folder)
        files = []

        def put(relative, data):
            record = write_bytes(folder / relative, data)
            files.append({"path": relative, **record})

        height = self.height.astype(np.float32)
        h_min = float(np.floor(height.min() - 1.0))
        h_max = float(np.ceil(height.max() + 1.0))
        scale = 65535.0 / (h_max - h_min)
        quantized = np.clip((height - h_min) * scale + 0.5, 0, 65535).astype("<u2")
        tile_count = 0
        for level in range(self.levels):
            grid = quantized[::1 << level, ::1 << level]
            tiles = (grid.shape[0] - 1) // TILE_CELLS
            for tz in range(tiles):
                for tx in range(tiles):
                    tile = grid[tz * TILE_CELLS:tz * TILE_CELLS + TILE_CELLS + 1,
                                tx * TILE_CELLS:tx * TILE_CELLS + TILE_CELLS + 1]
                    put(f"tiles/L{level}/{tx}_{tz}.bin", np.ascontiguousarray(tile).tobytes())
                    tile_count += 1
        log(f"{self.id}: wrote {tile_count} height tiles, range {h_min:.1f}..{h_max:.1f} m")

        size = self.splat_size
        decoded = quantized.astype(np.float32) / scale + h_min
        raster_height = self.to_raster(decoded)
        raster_spacing = self.world.extent / (size - 1)
        weights = np.clip(self.splat.astype(np.float32), 0.0, None)
        total = weights.sum(axis=2, keepdims=True)
        weights = np.where(total > 1e-6, weights / np.maximum(total, 1e-6), 0.0)
        weights[..., 0] = np.where(total[..., 0] > 1e-6, weights[..., 0], 1.0)
        splat = np.clip(weights * 255.0 + 0.5, 0, 255).astype(np.uint8)
        put("splat_a.bin", np.ascontiguousarray(splat[..., 0:4]).tobytes())
        put("splat_b.bin", np.ascontiguousarray(splat[..., 4:8]).tobytes())
        put("normal.bin", normals_rgb(raster_height, raster_spacing).tobytes())
        aux = np.zeros((size, size, 4), dtype=np.uint8)
        if self.moisture is not None:
            aux[..., 0] = np.clip(self.moisture * 255.0 + 0.5, 0, 255)
        if self.sea_level is not None:
            aux[..., 1] = encode_depth(self.sea_level - raster_height)
        cavity = np.clip(1.0 - np.clip(blur(raster_height, 3.0) - raster_height, 0.0, None)
                         / max(raster_spacing * 0.6, 1.0), 0.35, 1.0)
        aux[..., 2] = np.clip(cavity * 255.0 + 0.5, 0, 255)
        if self.vegetation is not None:
            aux[..., 3] = np.clip(self.vegetation * 255.0 + 0.5, 0, 255)
        put("fields.bin", aux.tobytes())

        data, table, cells_per_side = pack_instances(self.world, decoded, self.instance_groups)
        put("instances.bin", data.astype("<f4").tobytes())
        log(f"{self.id}: packed {len(data)} instances in {cells_per_side}x{cells_per_side} cells")

        roads_json = {
            "schemaVersion": 1,
            "roads": [road.to_json() for road in self.roads],
            "decals": self.decals,
        }
        write_json(folder / "roads.json", roads_json, compact=True)
        features_json = {
            "schemaVersion": 1,
            "features": self.features,
            "water": self.water,
            "geology": self.geology,
            "soils": self.soils,
            "kitSites": self.kit_sites,
            "zones": self.zones,
            "atmosphere": self.atmosphere,
            "micro": self.micro,
        }
        write_json(folder / "features.json", features_json, compact=True)
        from .common import file_record
        for name in ("roads.json", "features.json"):
            files.append(file_record(folder, folder / name))

        counts = {}
        for entry in self.instance_types:
            counts[entry["asset"]] = int((data[:, 5] == entry["index"]).sum()) if len(data) else 0
        manifest = {
            "schemaVersion": 1,
            "id": self.id,
            "version": self.version,
            "kind": self.kind,
            "family": self.params.get("family", self.variant_of or self.id),
            "variantOf": self.variant_of,
            "title": self.title,
            "releaseStatus": "CANDIDATE",
            "evidence": self.evidence,
            "coordinateNote": "Fictional local grid in metres; not survey or GIS data.",
            "units": "metre",
            "axes": {"x": "east", "y": "up", "z": "south", "blender": "X east, Y north (= -z), Z up"},
            "extentMeters": self.world.extent,
            "spacingMeters": self.world.spacing,
            "tileCells": TILE_CELLS,
            "levels": self.levels,
            "height": {"min": h_min, "max": h_max, "encoding": "uint16-le",
                       "metersPerUnit": (h_max - h_min) / 65535.0},
            "rasters": {"size": size, "splatA": "splat_a.bin", "splatB": "splat_b.bin",
                        "normal": "normal.bin", "fields": "fields.bin",
                        "fieldChannels": ["moisture", "waterDepthCode", "cavity", "vegetation"],
                        "maxDepthMeters": MAX_DEPTH_METERS},
            "layers": self.layers,
            "seaLevel": self.sea_level,
            "instances": {"file": "instances.bin", "count": int(len(data)), "stride": 6,
                          "fields": ["x", "y", "z", "rotY", "scale", "type"],
                          "cellMeters": 512.0, "cellsPerSide": cells_per_side, "cells": table,
                          "types": self.instance_types, "countsByAsset": counts},
            "roads": {"file": "roads.json", "count": len(self.roads),
                      "totalLengthMeters": round(sum(road.length() for road in self.roads), 1)},
            "features": "features.json",
            "generator": {
                "pipelineVersion": PIPELINE_VERSION,
                "seed": self.seed,
                "params": self.params,
                "generatedAt": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
                **(generator or {}),
            },
            "notes": self.notes,
            "files": files,
        }
        write_json(folder / "manifest.json", manifest)
        total_bytes = sum(item["bytes"] for item in files)
        log(f"{self.id}: published {len(files)} files, {total_bytes / 1e6:.1f} MB -> {folder}")
        return manifest
