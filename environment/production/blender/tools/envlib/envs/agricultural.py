"""Agricultural and muddy Master Environment and variants.

A synthetic irrigated plain: canals, drains, ponds, a marsh, bunded field
parcels with different crops and moisture, farm tracks, bridges and villages.
INTERPRETED study of an irrigated landscape; not survey or cadastral data.
"""

import math

import numpy as np

from .. import kits
from ..common import log
from ..dataset import Dataset
from ..noise import cells, fbm, hash01, warp
from ..raster import World, accumulate_polyline, blur, slope_degrees, smoothstep, upsample_cubic
from ..roads import Network, _gauss1d, carve
from ..scatter import scatter
from .base import Placer, along_polyline, curve

LAYERS = [
    {"index": 0, "material": "soil_fertile", "tileMeters": 4.0, "role": "fertile cropped soil"},
    {"index": 1, "material": "soil_agricultural", "tileMeters": 4.0, "role": "ploughed and furrowed soil"},
    {"index": 2, "material": "mud_dry_mottled", "tileMeters": 24.0, "role": "dry cracked mud, bunds and yards"},
    {"index": 3, "material": "mud_wet", "tileMeters": 4.0, "role": "wet mud, irrigated ground and banks"},
    {"index": 4, "material": "soil_sandy_mix", "tileMeters": 4.0, "role": "sandy loam rise"},
    {"index": 5, "material": "mud_track", "tileMeters": 4.0, "role": "churned muddy ground"},
    {"index": 6, "material": "grass_field", "tileMeters": 4.0, "role": "ground cover, clover and levee grass"},
    {"index": 7, "material": "crop_stubble", "tileMeters": 4.0, "role": "harvested stubble"},
]

SOILS = [
    {"layer": 0, "id": "fertile_clay_loam", "traction": 0.5, "sinkageCm": 3.0, "dust": 0.3, "bearing": "medium"},
    {"layer": 1, "id": "ploughed_clay_loam", "traction": 0.42, "sinkageCm": 7.0, "dust": 0.35, "bearing": "low"},
    {"layer": 2, "id": "dry_cracked_mud", "traction": 0.6, "sinkageCm": 1.0, "dust": 0.6, "bearing": "high"},
    {"layer": 3, "id": "wet_mud", "traction": 0.22, "sinkageCm": 14.0, "dust": 0.0, "bearing": "very low"},
    {"layer": 4, "id": "sandy_loam", "traction": 0.55, "sinkageCm": 3.0, "dust": 0.5, "bearing": "medium"},
    {"layer": 5, "id": "churned_mud", "traction": 0.26, "sinkageCm": 11.0, "dust": 0.0, "bearing": "very low"},
    {"layer": 6, "id": "sod_and_cover_crop", "traction": 0.48, "sinkageCm": 2.5, "dust": 0.05, "bearing": "medium"},
    {"layer": 7, "id": "stubble_field", "traction": 0.55, "sinkageCm": 2.0, "dust": 0.4, "bearing": "medium"},
]

GEOLOGY = {
    "dipPerMetre": [0.0, 0.0004],
    "noiseMeters": 1.0,
    "strata": [
        {"id": "basal_sand_and_gravel", "top": -22.0, "color": "#b7a37a", "hardness": 0.3},
        {"id": "grey_silty_clay", "top": -8.0, "color": "#6f6a60", "hardness": 0.2},
        {"id": "brown_alluvial_clay", "top": 2.0, "color": "#6b4f38", "hardness": 0.2},
        {"id": "cultivated_topsoil", "top": 400.0, "color": "#4a3828", "hardness": 0.1},
    ],
    "surficial": ["cultivated topsoil", "canal spoil", "marsh mud"],
    "evidence": "INTERPRETED synthetic alluvial sequence; not a borehole record.",
}

DEFAULTS = {
    "id": "agricultural", "version": "1.0.0", "kind": "master",
    "title": {"en": "Agricultural and Muddy Master Environment", "ar": "البيئة الزراعية والطينية الرئيسية"},
    "extent": 8192.0, "spacing": 4.0, "macro_spacing": 16.0, "splat": 2049, "seed": 1952,
    "marsh": 1.0, "wetness": 0.0, "canals": 1.0, "villages": 2, "irrigated": 0.22, "fallow": 0.14,
    "parcel_warp_meters": 0.0,
}

CROPS = ["wheat", "clover", "maize", "fallow", "stubble", "orchard", "vegetables"]


def parcel_coordinates(x, z, angle, seed, warp_meters):
    if warp_meters:
        x, z = warp(x, z, seed, scale=360.0, strength=warp_meters, octaves=2)
    c, s = np.cos(angle), np.sin(angle)
    return x * c + z * s, -x * s + z * c


def channel(world, height, pts, levels, half, depth, road_dist=None, levee=0.45):
    """Carve a canal or drain; returns the distance raster to its centreline."""
    n = world.n
    dist = np.full((n, n), np.float32(1e9), dtype=np.float32)
    level = np.zeros((n, n), dtype=np.float32)
    edge = half * 1.15
    reach = edge + 9.0
    accumulate_polyline(world, dist, level, pts, reach + world.spacing, values=levels)
    near = dist < reach
    bank_top = level + 0.9 + levee
    rise = np.clip((dist - edge) * 0.55, 0.0, 0.9 + levee)
    profile = np.where(dist <= edge, level - depth * np.clip(1.15 - dist / half, 0.0, 1.0) ** 0.6, level + rise)
    profile = np.minimum(profile, bank_top)
    weight = np.where(near, 1.0 - smoothstep(edge + 3.5, reach, dist), 0.0)
    if road_dist is not None:
        weight = np.where((road_dist < 0.5) & (dist > edge), 0.0, weight)
    height[...] = height * (1.0 - weight) + profile * weight
    return dist


def build(params=None):
    p = dict(DEFAULTS)
    p.update(params or {})
    recorded = {k: v for k, v in p.items() if k != "title"}
    ds = Dataset(p["id"], p["version"], p["kind"], p["extent"], p["spacing"], p["splat"], p["title"], p["seed"],
                 recorded, variant_of=p.get("variantOf"))
    world = ds.world
    extent = world.extent
    half = extent / 2.0
    seed = p["seed"]
    factor = int(round(p["macro_spacing"] / p["spacing"]))
    macro = World(extent, p["macro_spacing"])
    mx, mz = macro.grid()
    log(f"{ds.id}: plain {extent / 1000:.1f} km, grid {world.n}^2")
    rise_mask = np.exp(-(((mx + 0.28 * extent) / (0.1 * extent)) ** 2 + ((mz - 0.22 * extent) / (0.08 * extent)) ** 2))
    marsh_mask = np.exp(-(((mx - 0.3 * extent) / (0.13 * extent)) ** 2 + ((mz + 0.3 * extent) / (0.1 * extent)) ** 2))
    marsh_mask = np.clip(marsh_mask * (1.0 + 0.5 * fbm(mx / 700.0, mz / 700.0, seed + 3, 3)) * p["marsh"], 0.0, 1.0)
    base = 8.0 + mz / extent * 3.0 + 1.1 * fbm(mx / 2600.0, mz / 2600.0, seed + 1, 4) \
        + rise_mask * (5.5 + 1.5 * fbm(mx / 500.0, mz / 500.0, seed + 2, 3)) - marsh_mask * 1.7
    full = upsample_cubic(base.astype(np.float32), factor)
    marsh = upsample_cubic(marsh_mask.astype(np.float32), factor)
    rise = upsample_cubic(rise_mask.astype(np.float32), factor)
    del mx, mz
    x, z = world.grid()
    full += 0.1 * fbm(x / 60.0, z / 60.0, seed + 5, 3)

    # ---- water network definition -------------------------------------------
    step = world.spacing
    canal_defs = [("main-canal", "canal", 7.0, 2.6,
                   [(-half, 0.05 * extent), (-0.2 * extent, -0.02 * extent), (0.1 * extent, 0.06 * extent), (half, 0.0)])]
    if p["canals"] > 0:
        canal_defs += [
            ("branch-south-1", "canal", 3.0, 1.6, [(-0.3 * extent, 0.02 * extent), (-0.33 * extent, 0.25 * extent), (-0.31 * extent, half)]),
            ("branch-north-1", "canal", 3.0, 1.6, [(-0.05 * extent, 0.0), (-0.07 * extent, -0.24 * extent), (-0.04 * extent, -half)]),
            ("branch-south-2", "canal", 3.0, 1.6, [(0.2 * extent, 0.05 * extent), (0.18 * extent, 0.28 * extent), (0.21 * extent, half)]),
            ("drain-north", "drain", 2.0, 2.0, [(-half, -0.27 * extent), (-0.1 * extent, -0.3 * extent), (0.25 * extent, -0.27 * extent), (half, -0.31 * extent)]),
            ("drain-south", "drain", 2.0, 2.0, [(-half, 0.36 * extent), (0.0, 0.33 * extent), (half, 0.37 * extent)]),
        ]
    if p["canals"] > 1.2:
        canal_defs += [
            ("branch-north-2", "canal", 3.0, 1.6, [(0.3 * extent, 0.02 * extent), (0.33 * extent, -0.2 * extent), (0.3 * extent, -half)]),
            ("branch-south-3", "canal", 2.5, 1.4, [(-0.06 * extent, 0.02 * extent), (-0.04 * extent, 0.3 * extent), (-0.07 * extent, half)]),
            ("drain-mid", "drain", 2.0, 2.0, [(-half, 0.18 * extent), (0.1 * extent, 0.2 * extent), (half, 0.17 * extent)]),
        ]
    channels = []
    for name, kind, hw, depth, way in canal_defs:
        pts = curve(way, step)
        levels = _gauss1d(np.asarray(world.sample(full, pts[:, 0], pts[:, 1]), dtype=np.float64), 400.0 / step)
        levels -= 0.9 if kind == "canal" else 1.5
        channels.append({"name": name, "kind": kind, "half": hw, "depth": depth, "pts": pts, "levels": levels})

    # ---- roads (profiled on the natural plain, bridges over channels) ---------
    net = Network(world, full, full[::8, ::8], step * 8)

    def offset_curve(pts, distance):
        result = []
        for i in range(len(pts)):
            a = pts[max(0, i - 1)]
            b = pts[min(len(pts) - 1, i + 1)]
            d = b - a
            length = math.hypot(d[0], d[1]) or 1.0
            result.append((pts[i][0] - d[1] / length * distance, pts[i][1] + d[0] / length * distance))
        return [pt for pt in result if abs(pt[0]) < half - 2 and abs(pt[1]) < half - 2]

    main = channels[0]
    net.add("canal-road", "secondary", "asphalt_old", 6.0, 1.0, offset_curve(main["pts"][::6], -(main["half"] + 12.0)),
            straight=True, max_grade=0.04, smooth_m=60.0, name="Canal bank road", markings=True)
    net.add("north-south-road-1", "secondary", "gravel", 5.5, 1.0,
            list(curve([(-0.18 * extent, -half + 4), (-0.16 * extent, -0.1 * extent), (-0.19 * extent, 0.2 * extent),
                        (-0.17 * extent, half - 4)], step * 6)), straight=True, max_grade=0.05, smooth_m=40.0,
            name="West farm road")
    net.add("north-south-road-2", "secondary", "gravel", 5.5, 1.0,
            list(curve([(0.26 * extent, -half + 4), (0.24 * extent, -0.12 * extent), (0.27 * extent, 0.18 * extent),
                        (0.25 * extent, half - 4)], step * 6)), straight=True, max_grade=0.05, smooth_m=40.0,
            name="East farm road")
    for index, zf in enumerate((-0.14, 0.14, -0.4, 0.43)):
        surface = "mud" if index == 2 else "dirt"
        net.add(f"farm-track-{index + 1}", "track", surface, 3.6, 0.4,
                list(curve([(-half + 4, zf * extent), (-0.2 * extent, (zf + 0.012) * extent), (0.2 * extent, (zf - 0.01) * extent),
                            (half - 4, zf * extent)], step * 6)), straight=True, max_grade=0.06, smooth_m=30.0,
                name=f"Farm track {index + 1}")
    for item in channels[1:4]:
        pts = offset_curve(item["pts"][::6], item["half"] + 6.5)
        if len(pts) > 4:
            net.add(f"{item['name']}-track", "track", "dirt", 3.2, 0.4, pts, straight=True, max_grade=0.06,
                    smooth_m=30.0, name=f"{item['name']} bank track")
    net.add("marsh-track", "track", "mud", 3.4, 0.4,
            list(curve([(0.26 * extent, -0.13 * extent), (0.31 * extent, -0.22 * extent), (0.36 * extent, -0.34 * extent),
                        (0.44 * extent, -0.38 * extent)], step * 6)), straight=True, max_grade=0.06, smooth_m=30.0,
            name="Marsh mud track")

    sites = []
    spots = [(-0.31 * extent, -0.2 * extent, 0.2), (0.12 * extent, 0.25 * extent, -0.3), (0.38 * extent, 0.1 * extent, 0.1)]
    for index in range(int(p["villages"])):
        sx, sz, rot = spots[index % len(spots)]
        sites.append(kits.Site("village", sx, sz, rot, name=f"{ds.id}-village-{index + 1}"))
    full, pads = kits.prepare(ds, full, sites)
    for site in sites:
        gate = site.to_world(*site.layout["gate"])
        nearest = min(net.roads, key=lambda r: float(np.min(np.hypot(r.pts[:, 0] - gate[0], r.pts[:, 1] - gate[1]))))
        net.add(f"{site.name}-access", "track", "dirt", 4.0, 0.5, [net.snap(nearest, gate), gate], straight=True,
                max_grade=0.06, smooth_m=20.0, name=f"{site.name} access")
    roads = net.roads + kits.site_roads(ds, full, sites)

    # bridges: lift the deck and skip carving where a road crosses a channel
    centre = np.full((world.n, world.n), np.float32(1e9), dtype=np.float32)
    dummy = np.zeros((1, 1), dtype=np.float32)
    for item in channels:
        accumulate_polyline(world, centre, dummy, item["pts"], item["half"] * 1.3 + 6.0, offset=item["half"] * 1.15)
    for road in roads:
        d = np.asarray(world.sample(centre, road.pts[:, 0], road.pts[:, 1]))
        over = d < 1.5
        if not over.any():
            continue
        lift = _gauss1d(over.astype(np.float64), 5.0)
        road.elev = road.elev + np.clip(lift * 2.2, 0.0, 1.5)
        index = 0
        while index < len(over):
            if over[index]:
                start = index
                while index < len(over) and over[index]:
                    index += 1
                road.bridges.append((max(0, start - 1), min(len(over) - 1, index)))
            index += 1
    full, road_dist = carve(world, full, roads, max_blend=14.0, min_blend=3.0)
    ds.roads = roads

    channel_dist = np.full((world.n, world.n), np.float32(1e9), dtype=np.float32)
    for item in channels:
        d = channel(world, full, item["pts"], item["levels"], item["half"], item["depth"], road_dist)
        channel_dist = np.minimum(channel_dist, d - item["half"] * 1.15)
        ds.water.append({
            "id": item["name"], "type": item["kind"], "width": round(item["half"] * 2.3, 2), "depth": item["depth"],
            "shallow": "#7a8a5c" if item["kind"] == "canal" else "#5f6a4c",
            "deep": "#4a5a3c" if item["kind"] == "canal" else "#3a4232", "clarity": 1.6, "amplitude": 0.05,
            "points": [[round(float(px), 2), round(float(level), 3), round(float(pz), 2)]
                       for (px, pz), level in zip(item["pts"][::2], item["levels"][::2])],
        })

    # ponds
    rng = np.random.default_rng(seed + 20)
    pond_mask = np.zeros((world.n, world.n), dtype=np.float32)
    for index in range(5):
        for _ in range(40):
            px = rng.uniform(-half * 0.85, half * 0.85)
            pz = rng.uniform(-half * 0.85, half * 0.85)
            if world.sample(channel_dist, px, pz) > 60 and world.sample(road_dist, px, pz) > 40 \
                    and world.sample(pads, px, pz) < 0.01:
                break
        rx, rz = rng.uniform(18, 46), rng.uniform(14, 34)
        angle = rng.uniform(0, math.pi)
        c, s = math.cos(angle), math.sin(angle)
        lx = (x - px) * c + (z - pz) * s
        lz = -(x - px) * s + (z - pz) * c
        r = np.sqrt((lx / rx) ** 2 + (lz / rz) ** 2)
        rim = float(world.sample(full, px, pz))
        bowl = np.clip(1.0 - r, 0.0, 1.0)
        full = np.where(r < 1.25, np.minimum(full, rim - 1.9 * bowl ** 0.7 + 0.25 * np.clip(r - 1.0, 0, 0.25) * 4), full)
        pond_mask = np.maximum(pond_mask, (r < 1.3).astype(np.float32))
        polygon = [[round(px + math.cos(a) * rx * 0.86 * c - math.sin(a) * rz * 0.86 * s, 2),
                    round(pz + math.cos(a) * rx * 0.86 * s + math.sin(a) * rz * 0.86 * c, 2)]
                   for a in np.linspace(0, math.tau, 28, endpoint=False)]
        ds.water.append({"id": f"pond-{index + 1}", "type": "pond", "level": round(rim - 0.45, 3), "depth": 1.4,
                         "shallow": "#74845a", "deep": "#3f4a36", "clarity": 1.8, "amplitude": 0.03, "polygon": polygon})

    # ---- field parcels ---------------------------------------------------------
    log(f"{ds.id}: parcels, crops and moisture")
    f1, f2, district = cells(x / 900.0, z / 900.0, seed + 30)
    angle = district * math.pi
    width = 52.0 + 60.0 * hash01(np.floor(district * 977).astype(np.int64), np.zeros_like(district, dtype=np.int64), seed + 31)
    length = 190.0 + 170.0 * hash01(np.floor(district * 977).astype(np.int64), np.ones_like(district, dtype=np.int64), seed + 32)
    u, v = parcel_coordinates(x, z, angle, seed + 35, p["parcel_warp_meters"])
    pu = np.floor(u / width)
    pv = np.floor(v / length)
    edge = np.minimum(np.minimum(u / width - pu, 1.0 - (u / width - pu)) * width,
                      np.minimum(v / length - pv, 1.0 - (v / length - pv)) * length)
    edge = np.minimum(edge, (f2 - f1) * 450.0)
    parcel = hash01(pu.astype(np.int64) + np.floor(district * 7919).astype(np.int64),
                    pv.astype(np.int64) - np.floor(district * 104729).astype(np.int64), seed + 33)
    irrigated = hash01(pu.astype(np.int64), pv.astype(np.int64) + np.floor(district * 31337).astype(np.int64),
                       seed + 34) < p["irrigated"]
    del f1, f2, u, v, pu, pv, width, length, angle
    fallow = p["fallow"]
    bounds = np.cumsum([0.27, 0.22, 0.16, fallow, 0.1, 0.06, 0.06])
    bounds = bounds / bounds[-1]
    crop = np.searchsorted(bounds, parcel).astype(np.int8)
    crop = np.minimum(crop, len(CROPS) - 1)

    in_water = channel_dist < 0.0
    bank = (channel_dist >= 0.0) & (channel_dist < 9.0)
    built = np.clip(pads * 1.2 + (road_dist < 1.0), 0.0, 1.0)
    farmland = (1.0 - built) * (~in_water) * (~bank) * (pond_mask < 0.5) * (1.0 - smoothstep(0.35, 0.7, marsh))
    farmland *= 1.0 - smoothstep(0.3, 0.7, rise)
    bund = (1.0 - smoothstep(0.6, 2.6, edge)) * farmland
    full += bund * 0.28

    def is_crop(name):
        return (crop == CROPS.index(name)).astype(np.float32) * farmland * (1.0 - bund)

    wet = irrigated.astype(np.float32) * farmland
    splat = np.zeros((world.n, world.n, 8), dtype=np.float32)
    splat[..., 0] = is_crop("wheat") + is_crop("vegetables") * 0.4
    splat[..., 1] = is_crop("fallow") + is_crop("maize")
    splat[..., 2] = bund * 1.2 + built * 0.9 + bank * 0.35
    splat[..., 3] = (in_water * 2.0 + (channel_dist < 2.5) * 0.8 + smoothstep(0.35, 0.8, marsh) * 1.3
                     + pond_mask * 1.5 + wet * 0.55 + p["wetness"] * farmland * 0.5)
    splat[..., 4] = smoothstep(0.3, 0.7, rise) * 1.4 * (1.0 - built)
    splat[..., 5] = ((road_dist > 0.0) & (road_dist < 4.0)) * 0.5 * (1.0 + marsh) + built * 0.25
    splat[..., 6] = is_crop("clover") + is_crop("orchard") + is_crop("vegetables") * 0.6 + bank * 0.9 \
        + smoothstep(0.3, 0.6, marsh) * 0.4
    splat[..., 7] = is_crop("stubble")
    ds.splat = splat
    ds.layers = LAYERS
    ds.soils = SOILS
    ds.geology = GEOLOGY
    moisture = np.clip(0.28 + wet * 0.55 + smoothstep(0.2, 0.8, marsh) * 0.7 + (channel_dist < 14.0) * 0.25
                       + pond_mask * 0.6 + p["wetness"] * 0.4 - smoothstep(0.3, 0.7, rise) * 0.3, 0.0, 1.0)
    ds.moisture = blur(moisture.astype(np.float32), 1.0)
    cropped = is_crop("wheat") + is_crop("clover") + is_crop("maize") + is_crop("vegetables") + is_crop("orchard") * 0.3
    ds.vegetation = np.clip(cropped, 0.0, 1.0)
    ds.height = full.astype(np.float32)

    # ---- trees, hedges, reeds ---------------------------------------------------
    placer = Placer(ds)
    for item in channels:
        if item["kind"] != "canal":
            continue
        for side in (-1, 1):
            for px, pz, _ in along_polyline(item["pts"], 26.0, side * (item["half"] * 1.15 + 5.0), start=rng.uniform(0, 20)):
                if abs(px) < half - 8 and abs(pz) < half - 8 and world.sample(road_dist, px, pz) > 1.5 and rng.random() < 0.7:
                    placer.add("tree_palm_date_a" if rng.random() < 0.6 else "tree_broadleaf_a",
                               px + rng.uniform(-2, 2), pz + rng.uniform(-2, 2), rng.uniform(0, math.tau), rng.uniform(0.75, 1.15))
    for road in roads[1:3]:
        for side in (-1, 1):
            for px, pz, _ in along_polyline(road.pts, 15.0, side * 6.5):
                if abs(px) < half - 8 and abs(pz) < half - 8 and world.sample(channel_dist, px, pz) > 3.0 \
                        and world.sample(road_dist, px, pz) > 1.0:
                    placer.add("tree_eucalyptus_a", px, pz, rng.uniform(0, math.tau), rng.uniform(0.8, 1.15))
    line = np.linspace(0.0, 1.0, int(extent / 290.0))
    for t in line[1:-1]:
        px = -half + extent * t
        pz = -0.42 * extent + 0.07 * extent * t
        if world.sample(channel_dist, px, pz) > 10 and world.sample(road_dist, px, pz) > 6:
            placer.add("inf_pylon_a", px, pz, 0.12)
    for item in channels[1:4]:
        junction = item["pts"][0]
        placer.add("inf_pump_house_a", junction[0] + 14.0, junction[1] + 16.0, 0.3)
        placer.add("inf_transformer_a", junction[0] + 22.0, junction[1] + 15.0, 0.3)
    placer.flush()
    kits.populate(ds, ds.height, sites)

    km2 = 1.0e-6
    clear = (1.0 - built) * (~in_water) * (road_dist > 2.0)
    orchard = is_crop("orchard")
    plan = [
        ("tree_broadleaf_a", orchard * 0.011 * clear, 9.0, (0.55, 0.85), 0.02),
        ("reed_a", (bank * 0.02 + smoothstep(0.4, 0.8, marsh) * 0.008 + pond_mask * (1 - (channel_dist < 0)) * 0.004) * (road_dist > 2.0), 3.0, (0.7, 1.3), 0.05),
        ("bush_hedge_a", bund * 0.006 * clear * (district > 0.55), 4.0, (0.7, 1.2), 0.04),
        ("shrub_tamarisk_a", smoothstep(0.3, 0.8, marsh) * 260.0 * km2 * clear, 12.0, (0.6, 1.1), 0.04),
        ("tree_palm_date_a", (pads > 0.3) * 320.0 * km2 * (road_dist > 3.0), 18.0, (0.7, 1.1), 0.02),
    ]
    for index, (asset_id, density, cell, scale, sink) in enumerate(plan):
        ds.add_instances(placer.type_index(asset_id, sink), scatter(extent, cell, density.astype(np.float32), seed + 600 + index * 13, scale))
    ds.micro = [
        {"asset": "crop_wheat_a", "group": "vegetation", "cellMeters": 6.0, "radius": 38.0, "maxDensity": 0.36,
         "layerDensity": [[0, 0.36]], "field": "vegetation", "scale": [0.85, 1.2], "sink": 0.0},
        {"asset": "crop_clover_a", "group": "vegetation", "cellMeters": 6.0, "radius": 34.0, "maxDensity": 0.3,
         "layerDensity": [[6, 0.3]], "field": "vegetation", "scale": [0.8, 1.3], "sink": 0.0},
        {"asset": "crop_maize_a", "group": "vegetation", "cellMeters": 6.0, "radius": 44.0, "maxDensity": 0.13,
         "layerDensity": [[1, 0.13]], "field": "vegetation", "scale": [0.8, 1.15], "sink": 0.0},
        {"asset": "grass_clump_a", "group": "grass", "cellMeters": 6.0, "radius": 30.0, "maxDensity": 0.3,
         "layerDensity": [[6, 0.3], [2, 0.05]], "scale": [0.7, 1.4], "sink": 0.0},
        {"asset": "grass_tall_a", "group": "grass", "cellMeters": 6.0, "radius": 36.0, "maxDensity": 0.16,
         "layerDensity": [[3, 0.16], [6, 0.03]], "field": "moisture", "scale": [0.7, 1.3], "sink": 0.0},
        {"asset": "weed_wild_a", "group": "vegetation", "cellMeters": 8.0, "radius": 32.0, "maxDensity": 0.05,
         "layerDensity": [[2, 0.05], [4, 0.03], [7, 0.012]], "scale": [0.6, 1.3], "sink": 0.0},
    ]

    # ---- surface decals: tractor tracks and footpaths ----------------------------
    decals = []
    for road in roads:
        if road.road_class == "track":
            decals.append({"type": "tire_tracks", "width": 2.2, "opacity": 0.8,
                           "points": [[round(float(px), 2), round(float(pz), 2)] for px, pz in road.pts[::2]]})
    for _ in range(26):
        px, pz = rng.uniform(-half * 0.9, half * 0.9), rng.uniform(-half * 0.9, half * 0.9)
        if world.sample(farmland, px, pz) < 0.9:
            continue
        heading = float(world.sample(district, px, pz)) * math.pi + (math.pi / 2 if rng.random() < 0.7 else 0.0)
        pts = [[round(px + math.cos(heading) * t, 2), round(pz + math.sin(heading) * t, 2)] for t in np.arange(-70, 70, 4.0)]
        pts = [pt for pt in pts if abs(pt[0]) < half - 4 and abs(pt[1]) < half - 4]
        if len(pts) > 12:
            decals.append({"type": "tire_tracks", "width": 2.0, "opacity": 0.6, "points": pts})
    for site in sites:
        for k in range(4):
            a = rng.uniform(0, math.tau)
            pts = [[round(site.x + math.cos(a) * t + math.sin(t / 9.0) * 2.0, 2), round(site.z + math.sin(a) * t + math.cos(t / 7.0) * 2.0, 2)]
                   for t in np.arange(150, 260, 3.0)]
            pts = [pt for pt in pts if abs(pt[0]) < half - 4 and abs(pt[1]) < half - 4]
            if len(pts) > 8:
                decals.append({"type": "footprints", "width": 0.8, "opacity": 0.7, "points": pts})
    ds.decals = decals

    start = roads[0].pts[len(roads[0].pts) // 2]
    marsh_at = (0.3 * extent, -0.3 * extent)
    zones = [
        {"id": "main-canal", "type": "irrigation canal", "x": float(main["pts"][len(main["pts"]) // 2][0]),
         "z": float(main["pts"][len(main["pts"]) // 2][1]), "radius": 500.0},
        {"id": "marsh", "type": "wet muddy lowland", "x": marsh_at[0], "z": marsh_at[1], "radius": 900.0},
        {"id": "sandy-rise", "type": "sandy loam rise", "x": -0.28 * extent, "z": 0.22 * extent, "radius": 700.0},
        {"id": "fields", "type": "bunded field parcels", "x": 0.05 * extent, "z": 0.16 * extent, "radius": 800.0},
    ]
    zones += [{"id": site.name, "type": "village kit", "x": site.x, "z": site.z, "radius": 300.0} for site in sites]
    zones += [{"id": body["id"], "type": "pond", "x": body["polygon"][0][0], "z": body["polygon"][0][1], "radius": 120.0}
              for body in ds.water if body["type"] == "pond"][:2]
    for zone in zones:
        zone["y"] = round(float(world.sample(ds.height, zone["x"], zone["z"])), 2)
    ds.zones = zones
    ds.features = {"spawn": {"x": round(float(start[0]), 2), "z": round(float(start[1]) - 14.0, 2)},
                   "crops": CROPS, "palette": None,
                   "highestPoint": {"y": round(float(ds.height.max()), 2)},
                   "lowestPoint": {"y": round(float(ds.height.min()), 2)}}
    ds.atmosphere = {"preset": "haze", "windSpeed": 3.0, "windDirectionDeg": 320.0}
    ds.notes = ["Synthetic INTERPRETED irrigated plain; parcel pattern is procedural, not cadastral data.",
                "Crop and tree ids are generic production labels."]
    if p["parcel_warp_meters"]:
        ds.notes.append("Field boundaries use a continuous world-coordinate warp; roads and canals retain their source layout.")
    slope = slope_degrees(ds.height, world.spacing)
    log(f"{ds.id}: height {ds.height.min():.1f}..{ds.height.max():.1f} m, max slope {slope.max():.0f} deg, "
        f"{len(ds.water)} water bodies, {len(roads)} roads")
    return ds


VARIANTS = {
    "agri-land": {"title": {"en": "Agricultural land", "ar": "أراضٍ زراعية"}, "marsh": 0.3, "villages": 1,
                  "seed": 3101},
    "agri-wet-mud": {"title": {"en": "Wet muddy land", "ar": "أراضٍ طينية رطبة"}, "marsh": 1.6, "wetness": 0.8,
                     "irrigated": 0.5, "fallow": 0.3, "villages": 0, "seed": 3102},
    "agri-rural-fields": {"title": {"en": "Rural fields and villages", "ar": "حقول ريفية وقرى"}, "marsh": 0.2,
                          "villages": 3, "irrigated": 0.15, "seed": 3103},
    "agri-irrigation": {"title": {"en": "Irrigation area", "ar": "منطقة ري وقنوات"}, "marsh": 0.5, "canals": 1.5,
                        "irrigated": 0.38, "villages": 1, "seed": 3104},
}


def variant_params(variant_id):
    params = {"id": variant_id, "kind": "variant", "variantOf": "agricultural", "extent": 4096.0, "spacing": 4.0,
              "macro_spacing": 16.0, "splat": 1025, "version": "1.0.0"}
    params.update(VARIANTS[variant_id])
    return params
