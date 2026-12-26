"""Dependency-free PNG previews (hillshade + material layers + roads)."""

import struct
import zlib

import numpy as np

from .common import PREVIEWS, ensure_dir, inside_environment
from .raster import resample

LAYER_COLORS = {
    "sand_fine": (214, 180, 128), "sand_rippled": (205, 170, 118), "sand_coarse": (190, 158, 112),
    "sand_gravel": (160, 138, 108), "sand_compacted": (176, 150, 112), "desert_soil": (168, 140, 104),
    "rock_bedrock": (120, 98, 84), "rock_eroded": (140, 116, 96),
    "soil_fertile": (74, 58, 42), "soil_agricultural": (104, 84, 58), "mud_dry": (132, 112, 86),
    "mud_wet": (70, 58, 46), "soil_sandy_mix": (150, 128, 94), "mud_track": (88, 72, 54),
    "grass_field": (88, 118, 58), "crop_stubble": (170, 150, 92),
    "sand_beach_dry": (222, 204, 164), "sand_beach_wet": (170, 150, 116), "rock_coastal": (110, 104, 96),
    "seabed_sand": (150, 160, 140), "seabed_rock": (84, 92, 88), "sand_dune_coastal": (226, 210, 170),
    "seabed_silt": (104, 112, 100), "shingle_beach": (150, 146, 138),
    "asphalt_road": (58, 60, 62), "concrete_slab": (150, 150, 146), "pavement_tiles": (168, 160, 150),
    "urban_soil": (120, 104, 84), "grass_lawn": (86, 122, 62), "gravel_urban": (140, 136, 128),
    "asphalt_patched": (70, 70, 72), "concrete_weathered": (128, 126, 120),
    "cobblestone": (126, 116, 102), "cobblestone_setts": (138, 132, 122),
    "stone_paving": (160, 148, 126), "plaster_ground": (190, 176, 150),
    "harbor_stone": (134, 128, 116), "earth_packed": (140, 118, 90),
}
ROAD_COLORS = {"asphalt": (40, 40, 44), "asphalt_old": (60, 58, 58), "concrete": (200, 200, 196),
               "gravel": (120, 106, 90), "dirt": (110, 86, 60), "mud": (70, 56, 44), "cobble": (96, 88, 78),
               "stone": (180, 170, 150), "sand_track": (150, 120, 84)}


def write_png(path, rgb):
    """Write an (h, w, 3) uint8 array as a PNG file."""
    path = inside_environment(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    height, width, _ = rgb.shape
    raw = np.zeros((height, width * 3 + 1), dtype=np.uint8)
    raw[:, 1:] = rgb.reshape(height, width * 3)

    def chunk(tag, data):
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw.tobytes(), 6)) + chunk(b"IEND", b"")
    path.write_bytes(png)
    return path


def overview(dataset, size=1024, name=None):
    """Top-down preview: layer colours, hillshade, water and roads."""
    height = resample(dataset.height[::max(1, (dataset.world.n - 1) // (size * 2)),
                                     ::max(1, (dataset.world.n - 1) // (size * 2))], size)
    spacing = dataset.world.extent / (size - 1)
    gz, gx = np.gradient(height, spacing)
    light = np.array([-0.55, 0.62, -0.56])
    length = np.sqrt(gx * gx + gz * gz + 1.0)
    shade = np.clip((-gx * light[0] + light[1] - gz * light[2]) / length, 0.0, 1.0)
    shade = 0.35 + 0.75 * shade
    weights = np.stack([resample(dataset.splat[..., i], size) for i in range(8)], axis=2)
    weights = weights / np.maximum(weights.sum(axis=2, keepdims=True), 1e-6)
    color = np.zeros((size, size, 3), dtype=np.float32)
    for layer in dataset.layers:
        rgb = LAYER_COLORS.get(layer["material"], (128, 128, 128))
        color += weights[..., layer["index"], None] * np.asarray(rgb, dtype=np.float32)
    color *= shade[..., None]
    if dataset.sea_level is not None:
        depth = dataset.sea_level - height
        water = depth > 0
        tint = np.clip(depth / 25.0, 0.0, 1.0)[..., None]
        sea = np.array([70, 150, 160], dtype=np.float32) * (1 - tint) + np.array([14, 50, 90], dtype=np.float32) * tint
        color = np.where(water[..., None], color * 0.25 + sea * 0.75, color)
    for body in dataset.water:
        if body.get("type") in ("canal", "drain", "river") and "points" in body:
            pts = np.asarray(body["points"], dtype=np.float64)
            ix = np.clip(((pts[:, 0] + dataset.world.half) / spacing).astype(int), 0, size - 1)
            iz = np.clip(((pts[:, -1] + dataset.world.half) / spacing).astype(int), 0, size - 1)
            color[iz, ix] = (40, 90, 120)
    for road in dataset.roads:
        rgb = ROAD_COLORS.get(road.surface, (30, 30, 30))
        ix = np.clip(((road.pts[:, 0] + dataset.world.half) / spacing + 0.5).astype(int), 0, size - 1)
        iz = np.clip(((road.pts[:, 1] + dataset.world.half) / spacing + 0.5).astype(int), 0, size - 1)
        color[iz, ix] = rgb
        if road.width > spacing * 1.5:
            for d in (-1, 1):
                color[np.clip(iz + d, 0, size - 1), ix] = rgb
                color[iz, np.clip(ix + d, 0, size - 1)] = rgb
    out = ensure_dir(PREVIEWS / "environments") / f"{name or dataset.id}_overview.png"
    return write_png(out, np.clip(color + 0.5, 0, 255).astype(np.uint8))
