"""Desert Master Environment and its parametric variants.

Everything here is synthetic and INTERPRETED: landforms are composed from
noise, drainage erosion and aeolian dune models.  Nothing is survey data and
no real location is reproduced.
"""

import math

import numpy as np

from .. import kits
from ..assets_spec import ASSETS
from ..common import log
from ..dataset import Dataset
from ..erosion import deposit_flats, fluvial_carve, thermal
from ..noise import billow, fbm, perlin, ridged, warp
from ..raster import World, blur, resample, slope_degrees, smoothstep, upsample_cubic, upsample_linear
from ..roads import Network, carve
from ..scatter import scatter

LAYERS = [
    {"index": 0, "material": "sand_fine", "tileMeters": 3.0, "role": "dune slip-face sand"},
    {"index": 1, "material": "sand_rippled", "tileMeters": 4.0, "role": "wind-rippled sand"},
    {"index": 2, "material": "sand_coarse", "tileMeters": 3.0, "role": "wadi bed and sand sheet"},
    {"index": 3, "material": "sand_gravel", "tileMeters": 4.0, "role": "gravel plain (reg)"},
    {"index": 4, "material": "sand_compacted", "tileMeters": 4.0, "role": "compacted ground, pads, verges"},
    {"index": 5, "material": "desert_soil", "tileMeters": 5.0, "role": "silty desert soil and playa crust"},
    {"index": 6, "material": "rock_bedrock", "tileMeters": 9.0, "role": "exposed bedrock"},
    {"index": 7, "material": "rock_eroded", "tileMeters": 6.0, "role": "weathered rock and scree"},
]

SOILS = [
    {"layer": 0, "id": "aeolian_fine_sand", "traction": 0.38, "sinkageCm": 9.0, "dust": 0.9, "bearing": "low"},
    {"layer": 1, "id": "aeolian_rippled_sand", "traction": 0.42, "sinkageCm": 6.0, "dust": 0.8, "bearing": "low"},
    {"layer": 2, "id": "alluvial_coarse_sand", "traction": 0.5, "sinkageCm": 4.0, "dust": 0.5, "bearing": "medium"},
    {"layer": 3, "id": "gravelly_sand_reg", "traction": 0.62, "sinkageCm": 1.5, "dust": 0.35, "bearing": "high"},
    {"layer": 4, "id": "compacted_sand", "traction": 0.68, "sinkageCm": 0.8, "dust": 0.45, "bearing": "high"},
    {"layer": 5, "id": "silty_desert_soil", "traction": 0.55, "sinkageCm": 2.5, "dust": 1.0, "bearing": "medium"},
    {"layer": 6, "id": "bedrock", "traction": 0.8, "sinkageCm": 0.0, "dust": 0.05, "bearing": "very high"},
    {"layer": 7, "id": "weathered_rock_scree", "traction": 0.6, "sinkageCm": 1.0, "dust": 0.2, "bearing": "high"},
]

GEOLOGY = {
    "dipPerMetre": [0.035, -0.012],
    "noiseMeters": 9.0,
    "strata": [
        {"id": "basement_granitoid", "top": 300.0, "color": "#8a5f55", "hardness": 0.95},
        {"id": "lower_sandstone", "top": 470.0, "color": "#a8694a", "hardness": 0.6},
        {"id": "mudstone_band", "top": 520.0, "color": "#7b5a4a", "hardness": 0.35},
        {"id": "upper_sandstone", "top": 680.0, "color": "#c39a67", "hardness": 0.65},
        {"id": "limestone_cap", "top": 860.0, "color": "#d6c7a6", "hardness": 0.85},
        {"id": "dolomite_summit", "top": 4000.0, "color": "#9c958a", "hardness": 0.9},
    ],
    "surficial": ["aeolian sand", "wadi alluvium", "playa silt", "colluvium and scree"],
    "evidence": "INTERPRETED synthetic stratigraphy for visual and cutaway use; not a geological survey.",
}

DEFAULTS = {
    "id": "desert", "version": "1.0.0", "kind": "master", "layout": "master",
    "title": {"en": "Desert Master Environment", "ar": "البيئة الصحراوية الرئيسية"},
    "extent": 16384.0, "spacing": 4.0, "macro_spacing": 16.0, "splat": 1025, "seed": 1973,
    "base": 230.0, "tilt": (-0.004, 0.0032),
    "mountains": 1.0, "mountains_cover": 0.0, "peak": 880.0, "range_width": 1850.0, "mountain_scale": 4200.0,
    "massif_height": 560.0,
    "plateau": 165.0, "plateau_cover": 0.0,
    "dunes": 1.0, "dunes_cover": 0.0, "dune_height": 36.0, "dune_spacing": 420.0, "wind_deg": 300.0,
    "basin": 42.0, "wadi_depth": 40.0, "channel_area": 250000.0,
    "rock_detail": 1.0, "vegetation": 1.0, "rocks": 1.0, "cliffs": 1.0,
    "palette": "sinai",
}


def _cover(noise01, amount):
    if amount <= 0.0:
        return np.zeros_like(noise01)
    if amount >= 1.0:
        return np.ones_like(noise01)
    centre = 0.78 - 0.56 * amount
    return smoothstep(centre - 0.12, centre + 0.12, noise01)


def _add_detail(world, height, rock, dune, seed, p):
    axis = world.axis()
    n = world.n
    wind = math.radians(p["wind_deg"])
    wx, wz = math.cos(wind), math.sin(wind)
    for r0 in range(0, n, 256):
        r1 = min(n, r0 + 256)
        x = np.broadcast_to(axis[None, :], (r1 - r0, n))
        z = np.broadcast_to(axis[r0:r1, None], (r1 - r0, n))
        r = rock[r0:r1]
        d = dune[r0:r1]
        detail = (ridged(x / 150.0, z / 150.0, seed + 301, 4, sharpness=1.6) - 0.42) * (16.0 * p["rock_detail"]) * r
        detail += fbm(x / 42.0, z / 42.0, seed + 302, 3) * (2.4 * p["rock_detail"]) * r
        detail += fbm(x / 300.0, z / 300.0, seed + 303, 3) * 3.0 * (1.0 - d) * (1.0 - r)
        along = x * wx + z * wz
        cross = -x * wz + z * wx
        ripple = 1.0 - np.abs(perlin(along / 52.0 + 0.6 * perlin(x / 400.0, z / 400.0, seed + 304),
                                     cross / 420.0, seed + 305))
        detail += (ripple * ripple - 0.3) * 1.3 * d
        detail += fbm(x / 24.0, z / 24.0, seed + 306, 2) * 0.22
        height[r0:r1] += detail.astype(np.float32)


def build(params=None):
    p = dict(DEFAULTS)
    p.update(params or {})
    recorded = {k: (list(v) if isinstance(v, tuple) else v) for k, v in p.items() if k != "title"}
    ds = Dataset(p["id"], p["version"], p["kind"], p["extent"], p["spacing"], p["splat"], p["title"],
                 p["seed"], recorded, variant_of=p.get("variantOf"))
    world = ds.world
    extent = world.extent
    seed = p["seed"]
    factor = int(round(p["macro_spacing"] / p["spacing"]))
    macro = World(extent, p["macro_spacing"])
    ms = macro.spacing
    mx, mz = macro.grid()
    log(f"{ds.id}: macro grid {macro.n}^2 at {ms} m, full grid {world.n}^2 at {world.spacing} m")

    def n01(offset, scale, octaves=3):
        return 0.5 + 0.5 * fbm(mx / scale, mz / scale, seed + offset, octaves)

    low = fbm(mx / 5200.0, mz / 5200.0, seed + 11, 4)
    zeros = np.zeros_like(mx)
    if p["layout"] == "master":
        dir_x, dir_z = 0.9701, 0.2425
        rel_x = mx + extent / 2.0
        rel_z = mz + 0.25 * extent
        along = rel_x * dir_x + rel_z * dir_z
        across = -rel_x * dir_z + rel_z * dir_x + 1300.0 * fbm(mx / 6500.0, mz / 6500.0, seed + 21, 3)
        band = np.exp(-(across / p["range_width"]) ** 2)
        saddles = 0.58 + 0.42 * (0.5 + 0.5 * perlin(along / 3600.0, np.full_like(along, 0.37), seed + 22))
        pass_along = (0.16 * extent + extent / 2.0) * dir_x
        gap = 1.0 - 0.6 * np.exp(-((along - pass_along) / 650.0) ** 2)
        mountain = band * saddles * gap
        massif = np.exp(-(((mx + 0.30 * extent) / 2300.0) ** 2 + ((mz - 0.31 * extent) / 2000.0) ** 2))
        massif = np.clip(massif * (1.0 + 0.5 * low), 0.0, 1.0)
        plateau = smoothstep(2500.0, 2950.0, -across + 750.0 * low)
        dune_d = np.hypot((mx - 0.27 * extent) / 4300.0, (mz - 0.24 * extent) / 3300.0) + 0.3 * low
        dunes = 1.0 - smoothstep(0.72, 1.05, dune_d)
        basin = np.exp(-(((mx + 0.05 * extent) / 1500.0) ** 2 + ((mz - 0.17 * extent) / 1250.0) ** 2))
    else:
        mountain = _cover(n01(31, 2600.0), p["mountains_cover"])
        massif = zeros
        plateau = _cover(n01(51, 3000.0), p["plateau_cover"])
        dunes = _cover(n01(61, 2800.0), p["dunes_cover"]) * (1.0 - 0.8 * mountain)
        basin = np.exp(-((mx / (0.16 * extent)) ** 2 + (mz / (0.16 * extent)) ** 2)) if p["basin"] > 0 else zeros

    height = (p["base"] + mx * p["tilt"][0] + mz * p["tilt"][1]
              + 26.0 * fbm(mx / 7000.0, mz / 7000.0, seed + 1, 4)).astype(np.float32)
    wx_, wz_ = warp(mx, mz, seed + 40, 3200.0, 650.0)
    rid = ridged(wx_ / p["mountain_scale"], wz_ / p["mountain_scale"], seed + 41, 5, sharpness=2.0)
    relief = mountain ** 0.9 * (0.28 + 0.72 * rid) * p["peak"]
    relief += np.sqrt(mountain) * billow(mx / 1400.0, mz / 1400.0, seed + 42, 3) * 70.0
    relief += massif * (0.35 + 0.65 * ridged(wx_ / 2600.0, wz_ / 2600.0, seed + 43, 5)) * p["massif_height"]
    plateau_h = plateau * (p["plateau"] + 22.0 * fbm(mx / 2400.0, mz / 2400.0, seed + 52, 3))
    edge = np.clip(blur(plateau, 500.0 / ms) * 1.6, 0.0, 1.0) * (1.0 - plateau)
    mesas = smoothstep(0.60, 0.66, n01(53, 1300.0)) * edge * p["plateau"] * 0.9
    height += (relief * p["mountains"] + plateau_h + mesas).astype(np.float32)
    height -= (basin * p["basin"]).astype(np.float32)
    playa = smoothstep(0.55, 0.9, basin)
    if (playa > 0.5).any():
        level = float(height[playa > 0.5].mean())
        height = height * (1.0 - playa) + level * playa
    rocky0 = np.clip(mountain * 1.4 + massif * 1.4 + edge * 1.2, 0.0, 1.0)
    height += rocky0 * 1.1 * (0.4 + 0.6 * n01(54, 700.0)) * np.sin(height * (2.0 * math.pi / 52.0))

    log(f"{ds.id}: fluvial and thermal erosion")
    threshold = p["channel_area"] / (ms * ms)
    carve_depth = p["wadi_depth"] * np.clip(0.22 + 0.78 * rocky0, 0.0, 1.0)
    height, channel = fluvial_carve(height, carve_depth, threshold, iterations=2, widen=(1.2, 3.0, 7.0),
                                    seed_noise=0.4 * perlin(mx / 90.0, mz / 90.0, seed + 70))
    cliff = smoothstep(0.52, 0.62, n01(71, 900.0))
    height = thermal(height, ms, 35.0, iterations=14, rate=0.22, mask=(1.0 - 0.85 * cliff))
    # Escarpments: compress each strata band's rise into a cliff face with a bench above it.
    band = 58.0
    level = height / band
    stepped = (np.floor(level) + smoothstep(0.3, 0.62, level - np.floor(level))) * band
    scarp = np.clip(cliff * rocky0 * 1.25, 0.0, 0.85) * p["cliffs"]
    height = height + (stepped - height) * scarp
    height = deposit_flats(height, slope_degrees(height, ms), max_slope=5.0, radius=2.5, amount=0.5)

    wind = math.radians(p["wind_deg"])
    wind_x, wind_z = math.cos(wind), math.sin(wind)
    slope_m = slope_degrees(height, ms)
    dune = dunes * (1.0 - smoothstep(9.0, 24.0, slope_m)) * (1.0 - 0.75 * channel) * (1.0 - playa)
    if p["dunes"] > 0 and dune.max() > 0.01:
        along_w = mx * wind_x + mz * wind_z
        cross_w = -mx * wind_z + mz * wind_x
        lam = p["dune_spacing"]
        phase = 0.9 * fbm(mx / 1900.0, mz / 1900.0, seed + 62, 2)

        def crest(shift):
            return 1.0 - np.abs(perlin((along_w + shift) / lam + phase, cross_w / (lam * 5.5), seed + 61))

        c0 = crest(0.0)
        c1 = crest(-c0 * lam * 0.16)
        amp = p["dune_height"] * (0.5 + 0.5 * n01(63, 2600.0))
        dune_h = np.clip(c1, 0, 1) ** 2.1 * amp
        dune_h += (1.0 - np.abs(perlin(along_w / (lam / 3.3) + phase * 2.0, cross_w / (lam * 1.1), seed + 64))) ** 2 \
            * amp * 0.15
        height = height + (blur(height, 80.0 / ms) - height) * 0.7 * dune + dune_h * dune * p["dunes"]
    height = height.astype(np.float32)

    log(f"{ds.id}: upsampling x{factor} and adding surface detail")
    rock_m = np.clip(smoothstep(13.0, 30.0, slope_degrees(height, ms)) * (1.0 - dune)
                     + 0.45 * np.clip(mountain + massif, 0.0, 1.0), 0.0, 1.0)
    full = upsample_cubic(height, factor)
    rock_full = upsample_linear(rock_m, factor)
    dune_full = upsample_linear(dune, factor)
    _add_detail(world, full, rock_full, dune_full, seed, p)
    del rock_full, dune_full

    # ---- kit sites and roads ----------------------------------------------
    half = extent / 2.0
    sites = []
    if p["layout"] == "master":
        sites = [kits.Site("airstrip", -0.265 * extent, 0.135 * extent, math.radians(12.0), name="desert-airstrip"),
                 kits.Site("military_outpost", 0.175 * extent, 0.055 * extent, math.radians(-8.0),
                           name="desert-outpost")]
    elif p.get("kit"):
        sites = [kits.Site(p["kit"], 0.18 * extent, 0.2 * extent, 0.2, name=f"{ds.id}-{p['kit']}")]
    full, pads = kits.prepare(ds, full, sites)

    route_cell = ms * 2.0
    route_h = full[::factor * 2, ::factor * 2]
    penalty = (dune * 1.6 + channel * 0.25)[::2, ::2]
    net = Network(world, full, route_h, route_cell, penalty)
    if p["layout"] == "master":
        w_edge = (-half, 0.07 * extent)
        j1 = (-0.16 * extent, 0.05 * extent)
        j2 = (0.15 * extent, 0.02 * extent)
        e_edge = (half, 0.11 * extent)
        highway = net.add("desert-highway", "highway", "asphalt", 7.5, 2.0, [w_edge, j1, j2, e_edge],
                          max_grade=0.06, slope_weight=10.0, name="Desert highway", markings=True)
        a = net.snap(highway, j2)
        net.add("mountain-road", "secondary", "asphalt_old", 6.5, 1.5, [a, (0.12 * extent, -half)],
                max_grade=0.085, slope_weight=9.0, relax=55.0, name="Mountain pass road", markings=True)
        b = net.snap(highway, j1)
        net.add("south-road", "secondary", "gravel", 6.0, 1.0, [b, (-0.2 * extent, half)],
                max_grade=0.09, name="South gravel road")
        dune_penalty = (dune * 0.2 + channel * 0.1)[::2, ::2]
        net.add("dune-track", "track", "sand_track", 4.0, 0.5,
                [b, (-0.05 * extent, 0.17 * extent), (0.27 * extent, 0.24 * extent)],
                max_grade=0.14, slope_weight=5.0, relax=40.0, smooth_m=50.0, name="Dune field track",
                penalty=dune_penalty)
        net.add("wadi-track", "track", "dirt", 4.0, 0.5, [b, (-0.1 * extent, -0.15 * extent)],
                max_grade=0.14, slope_weight=5.0, relax=40.0, smooth_m=50.0, name="Wadi track")
        for site in sites:
            gate = site.to_world(*site.layout["gate"])
            nearest = min(net.roads[:2], key=lambda r: float(np.min(np.hypot(r.pts[:, 0] - gate[0],
                                                                              r.pts[:, 1] - gate[1]))))
            net.add(f"{site.name}-access", "service", "gravel", 5.0, 0.5, [net.snap(nearest, gate), gate],
                    max_grade=0.1, relax=30.0, smooth_m=40.0, name=f"{site.name} access")
    else:
        net.add(f"{ds.id}-road", "secondary", "asphalt_old", 6.5, 1.5,
                [(-half, -0.08 * extent), (0.0, 0.05 * extent), (half, 0.1 * extent)],
                max_grade=0.085, name="Variant road", markings=True)
        net.add(f"{ds.id}-track", "track", "sand_track" if p["dunes_cover"] > 0.5 else "dirt", 4.0, 0.5,
                [net.snap(net.roads[0], (0.0, 0.05 * extent)), (0.1 * extent, half)],
                max_grade=0.14, slope_weight=5.0, relax=40.0, smooth_m=50.0, name="Variant track",
                penalty=penalty * 0.15)
        for site in sites:
            gate = site.to_world(*site.layout["gate"])
            net.add(f"{site.name}-access", "service", "gravel", 5.0, 0.5,
                    [net.snap(net.roads[0], gate), gate], max_grade=0.1, relax=30.0, smooth_m=40.0)
    all_roads = net.roads + kits.site_roads(ds, full, sites)
    log(f"{ds.id}: carving {len(all_roads)} roads, {sum(r.length() for r in all_roads) / 1000.0:.1f} km")
    full, road_dist = carve(world, full, all_roads)
    ds.roads = all_roads
    ds.height = full

    # ---- material layers ----------------------------------------------------
    log(f"{ds.id}: material layers and scatter")
    size = ds.splat_size
    rw = ds.raster_world()
    rs = rw.spacing
    sx, sz = rw.grid()
    slope_s = ds.to_raster(slope_degrees(full, world.spacing))
    h_s = ds.to_raster(full)
    dune_s = resample(dune, size)
    chan_s = resample(channel, size)
    mount_s = resample(np.clip(mountain + massif, 0.0, 1.0), size)
    plateau_s = resample(plateau, size)
    playa_s = resample(playa, size)
    pads_s = ds.to_raster(pads)
    corridor = np.clip(ds.to_raster((road_dist < 1.0).astype(np.float32)) * 3.0, 0.0, 1.0)
    clear = 1.0 - np.clip(ds.to_raster((road_dist < 7.0).astype(np.float32)) * 4.0 + pads_s * 2.0, 0.0, 1.0)
    gz, gx = np.gradient(h_s, rs)
    lee = smoothstep(0.05, 0.3, -(gx * wind_x + gz * wind_z))
    bedrock = smoothstep(27.0, 39.0, slope_s)
    scree = np.clip(blur(bedrock, 2.0) * 1.3, 0.0, 1.0) * (1.0 - bedrock)
    eroded = np.clip(smoothstep(12.0, 27.0, slope_s) * (1.0 - bedrock) + scree * 0.8
                     + mount_s * 0.25 * (1.0 - bedrock), 0.0, 1.0)
    free = 1.0 - np.clip(bedrock + eroded, 0.0, 1.0)
    patch = 0.5 + 0.5 * fbm(sx / 900.0, sz / 900.0, seed + 81, 4)
    gravelly = smoothstep(0.35, 0.6, patch)
    wadi = np.clip(chan_s * 1.5, 0.0, 1.0)
    margin = np.clip(blur(dune_s, 300.0 / rs) * 1.5, 0.0, 1.0) * (1.0 - dune_s)
    built = np.clip(corridor * 1.5 + pads_s, 0.0, 1.0)
    natural = 1.0 - built * 0.85
    splat = np.zeros((size, size, 8), dtype=np.float32)
    splat[..., 0] = dune_s * free * (0.35 + 0.65 * lee) * natural
    splat[..., 1] = dune_s * free * (1.0 - 0.6 * lee) * 0.9 * natural
    splat[..., 2] = (free * (1.0 - dune_s) * wadi + free * margin * 0.7) * natural
    splat[..., 3] = free * (1.0 - dune_s) * (1.0 - wadi) * gravelly * natural
    splat[..., 4] = built * 1.5 + free * playa_s * 0.6
    splat[..., 5] = free * (1.0 - dune_s) * ((1.0 - gravelly) * 0.8 + playa_s * 2.0 + plateau_s * 0.5) * natural
    splat[..., 6] = bedrock * natural
    splat[..., 7] = eroded * natural
    ds.splat = splat
    ds.layers = LAYERS
    ds.soils = SOILS
    ds.geology = GEOLOGY
    ds.moisture = np.clip(chan_s * 0.18 + playa_s * 0.12, 0.0, 1.0)

    # ---- rocks and vegetation ----------------------------------------------
    km2 = 1.0e-6
    rocks_amount = p["rocks"]
    veg_amount = p["vegetation"]
    plain = free * (1.0 - dune_s)
    shrub_density = (wadi ** 0.7 * 2600.0 + plain * 160.0 + margin * 220.0) * km2 * clear * veg_amount
    ds.vegetation = np.clip(shrub_density / (2600.0 * km2), 0.0, 1.0)
    plan = [
        ("rock_outcrop_a", bedrock * (1.0 - smoothstep(50.0, 60.0, slope_s)) * 22.0 * km2 * rocks_amount, 48.0,
         (0.7, 1.5), 0.3),
        ("rock_boulder_b", (scree * 150.0 + eroded * 60.0) * km2 * rocks_amount, 24.0, (0.6, 1.4), 0.25),
        ("rock_boulder_a", (scree * 420.0 + eroded * 200.0 + wadi * 60.0) * km2 * rocks_amount, 14.0,
         (0.5, 1.3), 0.22),
        ("rock_slab_a", bedrock * 170.0 * km2 * rocks_amount, 20.0, (0.6, 1.5), 0.3),
        ("rock_boulder_c", (eroded * 700.0 + wadi * 260.0 + gravelly * plain * 50.0) * km2 * rocks_amount, 9.0,
         (0.5, 1.4), 0.2),
        ("rock_rubble_a", (eroded * 900.0 + scree * 600.0 + wadi * 300.0) * km2 * rocks_amount, 8.0,
         (0.6, 1.5), 0.1),
        ("shrub_desert_a", shrub_density * 0.55, 7.0, (0.6, 1.3), 0.04),
        ("shrub_desert_b", shrub_density * 0.45, 6.0, (0.6, 1.4), 0.04),
        ("shrub_tamarisk_a", smoothstep(0.45, 0.8, chan_s) * 380.0 * km2 * clear * veg_amount, 16.0,
         (0.7, 1.3), 0.05),
        ("tree_acacia_a", smoothstep(0.35, 0.8, chan_s) * (1.0 - mount_s * 0.6) * 55.0 * km2 * clear * veg_amount,
         40.0, (0.75, 1.25), 0.03),
    ]
    for index, (asset, density, cell, scale, sink) in enumerate(plan):
        category, _, collide, _ = ASSETS[asset]
        type_index = ds.add_type(asset, category, sink=sink, collide=collide, align=category == "rock")
        ds.add_instances(type_index, scatter(extent, cell, density * clear, seed + 500 + index * 17, scale))
    kits.populate(ds, full, sites)
    ds.micro = [
        {"asset": "rock_pebbles_a", "group": "details", "cellMeters": 8.0, "radius": 46.0, "maxDensity": 0.06,
         "layerDensity": [[3, 0.06], [7, 0.05], [2, 0.022], [6, 0.012]], "scale": [0.6, 1.5], "sink": 0.03},
        {"asset": "grass_tuft_dry_a", "group": "grass", "cellMeters": 8.0, "radius": 55.0, "maxDensity": 0.03,
         "layerDensity": [[2, 0.03], [5, 0.012], [3, 0.006]], "scale": [0.7, 1.5], "sink": 0.02},
    ]

    # ---- decals, features, zones -------------------------------------------
    rng = np.random.default_rng(seed + 900)
    decals = []
    for road in all_roads:
        if road.road_class == "track":
            decals.append({"type": "tire_tracks", "width": 2.3, "opacity": 0.75,
                           "points": [[round(float(x), 2), round(float(z), 2)] for x, z in road.pts[::2]]})
    attempts = 0
    while len(decals) < 16 and attempts < 200:
        attempts += 1
        x = rng.uniform(-half * 0.9, half * 0.9)
        z = rng.uniform(-half * 0.9, half * 0.9)
        heading = rng.uniform(0, math.tau)
        points = []
        for _ in range(int(rng.uniform(120, 320))):
            if abs(x) > half - 50 or abs(z) > half - 50:
                break
            fx, fz = rw.index(x, z)
            if slope_s[int(fz), int(fx)] > 9.0:
                break
            points.append([round(x, 2), round(z, 2)])
            heading += float(perlin(np.array([x / 180.0]), np.array([z / 180.0]), seed + 901)[0]) * 0.12
            x += math.cos(heading) * 4.0
            z += math.sin(heading) * 4.0
        if len(points) > 60:
            decals.append({"type": "tire_tracks", "width": 2.3, "opacity": 0.55, "points": points})
    ds.decals = decals

    def ground(x, z):
        return round(float(world.sample(full, x, z)), 2)

    peak_index = np.unravel_index(int(np.argmax(full)), full.shape)
    axis = world.axis()
    peak = (float(axis[peak_index[1]]), float(axis[peak_index[0]]))
    zones = [{"id": "summit", "type": "mountain peak", "x": peak[0], "z": peak[1], "radius": 900.0}]
    if p["layout"] == "master":
        zones += [
            {"id": "mountain-range", "type": "mountain range", "x": 0.0, "z": -0.19 * extent, "radius": 5200.0},
            {"id": "pass", "type": "mountain pass", "x": 0.14 * extent, "z": -0.2 * extent, "radius": 900.0},
            {"id": "plateau", "type": "plateau and mesas", "x": -0.2 * extent, "z": -0.42 * extent, "radius": 2600.0},
            {"id": "massif", "type": "isolated massif", "x": -0.30 * extent, "z": 0.31 * extent, "radius": 2400.0},
            {"id": "dune-field", "type": "dune field", "x": 0.27 * extent, "z": 0.24 * extent, "radius": 3600.0},
            {"id": "playa", "type": "natural depression", "x": -0.05 * extent, "z": 0.17 * extent, "radius": 1300.0},
            {"id": "gravel-plain", "type": "desert plain", "x": -0.16 * extent, "z": 0.05 * extent, "radius": 2000.0},
        ]
    for zone in zones:
        zone["y"] = ground(zone["x"], zone["z"])
    ds.zones = zones
    start = all_roads[0].pts[len(all_roads[0].pts) // 3]
    ds.features = {
        "spawn": {"x": round(float(start[0]) + 12.0, 2), "z": round(float(start[1]) + 12.0, 2)},
        "windDirectionDeg": p["wind_deg"],
        "highestPoint": {"x": peak[0], "z": peak[1], "y": round(float(full.max()), 2)},
        "lowestPoint": {"y": round(float(full.min()), 2)},
        "palette": p["palette"],
    }
    ds.atmosphere = {"preset": "desert_clear", "fogDensity": 0.000045, "dust": 0.25, "windSpeed": 6.0,
                     "windDirectionDeg": p["wind_deg"]}
    ds.notes = ["Synthetic INTERPRETED desert; no survey data.", "Vegetation and rock ids are generic labels."]
    return ds


VARIANTS = {
    "desert-sinai": {"title": {"en": "Sinai-like mountain desert", "ar": "صحراء جبلية على نمط سيناء"},
                     "mountains_cover": 0.62, "plateau_cover": 0.15, "dunes_cover": 0.12, "peak": 620.0,
                     "mountain_scale": 2600.0, "wadi_depth": 46.0, "basin": 0.0, "palette": "sinai", "seed": 2101},
    "desert-negev": {"title": {"en": "Negev-like plateau desert", "ar": "صحراء هضبية على نمط النقب"},
                     "mountains_cover": 0.18, "plateau_cover": 0.7, "dunes_cover": 0.05, "peak": 260.0,
                     "plateau": 120.0, "wadi_depth": 55.0, "basin": 60.0, "palette": "negev", "seed": 2102},
    "desert-rocky": {"title": {"en": "Rocky desert (hamada)", "ar": "صحراء صخرية"},
                     "mountains_cover": 0.3, "plateau_cover": 0.45, "dunes_cover": 0.0, "peak": 180.0,
                     "plateau": 70.0, "rock_detail": 1.5, "rocks": 2.2, "basin": 0.0, "palette": "hamada",
                     "seed": 2103},
    "desert-dunes": {"title": {"en": "Sand dune sea", "ar": "بحر الكثبان الرملية"},
                     "mountains_cover": 0.0, "plateau_cover": 0.0, "dunes_cover": 1.0, "dune_height": 46.0,
                     "dune_spacing": 380.0, "basin": 0.0, "rocks": 0.1, "vegetation": 0.3, "palette": "erg",
                     "seed": 2104},
    "desert-mountain": {"title": {"en": "High mountain desert", "ar": "صحراء جبلية مرتفعة"},
                        "mountains_cover": 1.0, "plateau_cover": 0.0, "dunes_cover": 0.0, "peak": 900.0,
                        "mountain_scale": 3000.0, "wadi_depth": 60.0, "basin": 0.0, "rocks": 1.6,
                        "palette": "sinai", "seed": 2105},
    "desert-valleys": {"title": {"en": "Wadi and canyon country", "ar": "أودية وأخاديد صحراوية"},
                       "mountains_cover": 0.35, "plateau_cover": 0.85, "dunes_cover": 0.0, "peak": 220.0,
                       "plateau": 190.0, "wadi_depth": 95.0, "channel_area": 120000.0, "basin": 0.0,
                       "palette": "canyon", "seed": 2106},
    "desert-mixed": {"title": {"en": "Mixed sand and rock desert", "ar": "صحراء مختلطة رمل وصخر"},
                     "mountains_cover": 0.3, "plateau_cover": 0.2, "dunes_cover": 0.5, "peak": 340.0,
                     "dune_height": 24.0, "basin": 20.0, "palette": "mixed", "seed": 2107,
                     "kit": "military_outpost"},
}


def variant_params(variant_id):
    params = {"id": variant_id, "kind": "variant", "variantOf": "desert", "layout": "uniform",
              "extent": 4096.0, "spacing": 4.0, "macro_spacing": 8.0, "splat": 513, "version": "1.0.0"}
    params.update(VARIANTS[variant_id])
    return params
