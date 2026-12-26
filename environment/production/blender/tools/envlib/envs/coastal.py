"""Coastal and marine Master Environment and variants.

Synthetic coast with beaches, dunes, a rocky headland, pocket shingle coves,
islets and a modelled seabed (shoreface, bars, shelf, reefs, deeper trough).
INTERPRETED study; depths are not bathymetric survey data.
"""

import math

import numpy as np

from .. import kits
from ..assets_spec import ASSETS
from ..common import log
from ..dataset import Dataset
from ..noise import fbm, perlin, ridged
from ..raster import World, blur, polygon_mask, resample, slope_degrees, smoothstep, upsample_cubic, upsample_linear
from ..roads import Network, carve
from ..scatter import scatter
from .base import curve

LAYERS = [
    {"index": 0, "material": "sand_beach_dry", "tileMeters": 3.0, "role": "dry beach and coastal plain sand"},
    {"index": 1, "material": "sand_beach_wet", "tileMeters": 3.0, "role": "wet swash-zone sand"},
    {"index": 2, "material": "sand_dune_coastal", "tileMeters": 4.0, "role": "coastal dunes"},
    {"index": 3, "material": "rock_coastal", "tileMeters": 6.0, "role": "coastal rock, cliffs and platforms"},
    {"index": 4, "material": "shingle_beach", "tileMeters": 3.0, "role": "shingle and pebble coves"},
    {"index": 5, "material": "seabed_sand_mottled", "tileMeters": 16.0, "role": "mottled marine sand"},
    {"index": 6, "material": "seabed_rock", "tileMeters": 6.0, "role": "reef and seabed rock"},
    {"index": 7, "material": "seabed_silt", "tileMeters": 5.0, "role": "deep and lagoon silt"},
]

SOILS = [
    {"layer": 0, "id": "dry_beach_sand", "traction": 0.4, "sinkageCm": 8.0, "dust": 0.5, "bearing": "low"},
    {"layer": 1, "id": "wet_beach_sand", "traction": 0.55, "sinkageCm": 2.5, "dust": 0.0, "bearing": "medium"},
    {"layer": 2, "id": "dune_sand", "traction": 0.36, "sinkageCm": 10.0, "dust": 0.7, "bearing": "low"},
    {"layer": 3, "id": "coastal_rock", "traction": 0.7, "sinkageCm": 0.0, "dust": 0.0, "bearing": "very high"},
    {"layer": 4, "id": "shingle", "traction": 0.5, "sinkageCm": 4.0, "dust": 0.0, "bearing": "medium"},
    {"layer": 5, "id": "seabed_sand_mottled", "traction": 0.4, "sinkageCm": 5.0, "dust": 0.0, "bearing": "low"},
    {"layer": 6, "id": "seabed_rock", "traction": 0.6, "sinkageCm": 0.0, "dust": 0.0, "bearing": "very high"},
    {"layer": 7, "id": "seabed_silt", "traction": 0.2, "sinkageCm": 18.0, "dust": 0.0, "bearing": "very low"},
]

GEOLOGY = {
    "dipPerMetre": [0.004, 0.012],
    "noiseMeters": 3.0,
    "strata": [
        {"id": "marl_basement", "top": -30.0, "color": "#7d7a70", "hardness": 0.5},
        {"id": "calcarenite", "top": -6.0, "color": "#b9a987", "hardness": 0.6},
        {"id": "beachrock_and_reef_limestone", "top": 12.0, "color": "#cdbf9f", "hardness": 0.75},
        {"id": "aeolianite_ridge", "top": 400.0, "color": "#d9c9a3", "hardness": 0.55},
    ],
    "surficial": ["beach sand", "dune sand", "shingle", "marine sand and silt"],
    "evidence": "INTERPRETED synthetic coastal sequence; not a geological survey.",
}

DEFAULTS = {
    "id": "coastal", "version": "1.0.0", "kind": "master",
    "title": {"en": "Coastal and Marine Master Environment", "ar": "البيئة الساحلية والبحرية الرئيسية"},
    "extent": 8192.0, "spacing": 4.0, "macro_spacing": 16.0, "splat": 1025, "seed": 1956,
    "headland": 1.0, "dunes": 1.0, "bay": 1.0, "reefs": 1.0, "fringing_reef": 0.0, "cliffs": 1.0, "shingle": 1.0,
    "hills": 1.0, "harbor": True, "coral": 0.0, "vegetation": 1.0,
    "water": {"shallow": "#4fb3a8", "deep": "#0b3a5c", "clarity": 0.3},
}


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
    ms = macro.spacing
    mx, mz = macro.grid()
    ds.sea_level = 0.0
    scale = extent / 8192.0
    head_x = 0.3 * extent

    def coastline(x):
        return (-0.08 * extent + 0.05 * extent * fbm(x / (3500.0 * scale), np.zeros_like(x) + 3.7, seed + 1, 3)
                + p["bay"] * 0.055 * extent * np.exp(-((x + 0.02 * extent) / (0.17 * extent)) ** 2)
                - p["headland"] * 0.075 * extent * np.exp(-((x - head_x) / (0.07 * extent)) ** 2))

    d = mz - coastline(mx)                       # metres inland (+) or offshore (-)
    land = np.clip(d, 0.0, None)
    sea = np.clip(-d, 0.0, None)
    head = p["headland"] * np.exp(-((mx - head_x) / (0.085 * extent)) ** 2)
    low = fbm(mx / 1800.0, mz / 1800.0, seed + 2, 4)

    beach = 1.7 * (1.0 - np.exp(-land / 18.0))
    belt = smoothstep(60.0, 150.0, land) * (1.0 - smoothstep(330.0, 520.0, land)) * (1.0 - head)
    dune_ridge = 1.0 - np.abs(perlin((d + 120.0 * low) / 85.0, mx / 520.0, seed + 3))
    dune_h = p["dunes"] * belt * (2.5 + 9.5 * dune_ridge ** 1.8)
    plain = smoothstep(120.0, 500.0, land) * (3.0 + land * 0.0035 + 2.5 * low)
    hills = p["hills"] * smoothstep(1500.0 * scale, 3300.0 * scale, land) * (18.0 + 46.0 * ridged(mx / 1700.0, mz / 1700.0, seed + 4, 4))
    cliff = p["cliffs"] * head * smoothstep(-15.0, 30.0, d) * (20.0 + 18.0 * ridged(mx / 420.0, mz / 420.0, seed + 5, 4))
    land_h = np.maximum(beach + dune_h + plain + hills, cliff)

    shoreface = 6.5 * (1.0 - np.exp(-sea / 140.0))
    shelf = np.minimum(sea * 0.0105, 40.0)
    bars = 0.9 * np.sin(sea / 52.0 + 2.0 * low) * np.exp(-sea / 420.0) * smoothstep(40.0, 120.0, sea)
    trough = 14.0 * np.exp(-(((mx - 0.34 * extent) / (0.16 * extent)) ** 2 + ((mz + 0.42 * extent) / (0.08 * extent)) ** 2))
    reef_noise = 0.5 + 0.5 * fbm(mx / 620.0, mz / 620.0, seed + 6, 4)
    reef = p["reefs"] * smoothstep(0.6, 0.72, reef_noise) * smoothstep(250.0, 500.0, sea) * (1.0 - smoothstep(2200.0, 3000.0, sea))
    reef_h = reef * (3.0 + 5.5 * ridged(mx / 160.0, mz / 160.0, seed + 7, 3))
    depth = shoreface + shelf + trough - bars - reef_h
    if p["fringing_reef"] > 0:
        flat = smoothstep(15.0, 60.0, sea) * (1.0 - smoothstep(260.0, 330.0, sea))
        depth = depth * (1.0 - flat * p["fringing_reef"]) + flat * p["fringing_reef"] * (1.1 + 0.5 * reef_noise)
        depth += p["fringing_reef"] * smoothstep(300.0, 420.0, sea) * 16.0
        reef = np.maximum(reef, flat * p["fringing_reef"])
    platform = head * smoothstep(0.0, 25.0, sea) * (1.0 - smoothstep(70.0, 130.0, sea))
    depth = depth * (1.0 - platform * 0.92) + platform * 0.55
    sea_h = -np.clip(depth, 0.0, 58.0)
    islets = np.zeros_like(mx)
    for ix, iz, radius, top in ((head_x + 0.03 * extent, -0.27 * extent, 90.0, 9.0),
                                (head_x - 0.05 * extent, -0.3 * extent, 60.0, 6.0),
                                (-0.3 * extent, -0.22 * extent, 75.0, 4.0)):
        islets = np.maximum(islets, np.exp(-(((mx - ix) / (radius * scale + 30)) ** 2 + ((mz - iz) / (radius * scale + 30)) ** 2)) * (top + 14.0))
    blend = smoothstep(-6.0, 6.0, d)
    height = (sea_h * (1.0 - blend) + land_h * blend).astype(np.float32)
    height = np.maximum(height, sea_h + islets * p["headland"]).astype(np.float32)
    height = blur(height, 0.8)
    rock_m = np.clip(head * smoothstep(-140.0, 40.0, d) + reef + (islets > 2.0) + smoothstep(22.0, 34.0, slope_degrees(height, ms)), 0.0, 1.0)

    log(f"{ds.id}: upsampling and detail")
    full = upsample_cubic(height, factor)
    rock_full = upsample_linear(rock_m.astype(np.float32), factor)
    belt_full = upsample_linear((belt * p["dunes"]).astype(np.float32), factor)
    x, z = world.grid()
    full += rock_full * ((ridged(x / 70.0, z / 70.0, seed + 8, 3, sharpness=1.5) - 0.45) * 3.2 + fbm(x / 22.0, z / 22.0, seed + 9, 2) * 0.6)
    full += belt_full * (1.0 - np.abs(perlin(x / 38.0, z / 150.0, seed + 10))) ** 2 * 0.8
    full += fbm(x / 40.0, z / 40.0, seed + 11, 2) * 0.12
    del rock_full, belt_full

    # ---- harbour kit, basin and breakwater mound --------------------------------
    sites = []
    if p["harbor"]:
        hx = -0.02 * extent
        hz = float(coastline(np.array([hx]))[0]) + 4.0
        site = kits.Site("harbor", hx, hz, 0.0, name=f"{ds.id}-harbor", level=1.9)
        sites.append(site)
        full, pads = kits.prepare(ds, full, sites, falloff=30.0)
        basin = polygon_mask(world, [site.to_world(lx, lz) for lx, lz in ((-170, -4), (170, -4), (230, -190), (-230, -190))])
        soft = blur(basin.astype(np.float32), 3.0)
        full = np.where(soft > 0.02, np.minimum(full, full * (1.0 - soft) + (-5.5) * soft), full)
        quay = polygon_mask(world, [site.to_world(lx, lz) for lx, lz in ((-142, -9), (142, -9), (142, 4), (-142, 4))])
        full = np.where(quay, 1.9, full)
        for _, lx, lz, _ in site.layout["seabed"]:
            bx, bz = site.to_world(lx, lz)
            mound = np.exp(-(((x - bx) / 9.0) ** 2 + ((z - bz) / 9.0) ** 2))
            full = np.maximum(full, -6.0 + mound * 5.4)
    else:
        pads = np.zeros_like(full)

    # ---- roads --------------------------------------------------------------------
    step = world.spacing
    xs = np.linspace(-half + 6, half - 6, 60)
    coast_road = [(float(px), float(coastline(np.array([px]))[0] + 560.0 * scale + 180.0 * p["headland"] * math.exp(-((px - head_x) / (0.12 * extent)) ** 2)))
                  for px in xs]
    net = Network(world, full, full[::8, ::8], step * 8)
    road = net.add("coast-road", "secondary", "asphalt", 7.0, 1.5, list(curve(coast_road, step * 8)), straight=True,
                   max_grade=0.06, smooth_m=80.0, name="Coast road", markings=True)
    if p["headland"] > 0.3:
        tip = (head_x, float(coastline(np.array([head_x]))[0]) + 60.0)
        net.add("headland-track", "track", "dirt", 3.6, 0.4, [net.snap(road, (head_x, tip[1] + 600.0)), tip],
                straight=True, max_grade=0.14, smooth_m=40.0, name="Headland track")
    beach_x = -0.26 * extent
    net.add("beach-track", "track", "sand_track", 3.6, 0.4,
            [net.snap(road, (beach_x, 0.0)), (beach_x, float(coastline(np.array([beach_x]))[0]) + 40.0)], straight=True,
            max_grade=0.14, smooth_m=30.0, name="Beach access track")
    for site in sites:
        gate = site.to_world(*site.layout["gate"])
        net.add(f"{site.name}-access", "service", "asphalt_old", 6.0, 1.0, [net.snap(road, gate), gate], straight=True,
                max_grade=0.08, smooth_m=30.0, name="Harbour access")
    roads = net.roads + kits.site_roads(ds, full, sites)
    full, road_dist = carve(world, full, roads, max_blend=30.0)
    ds.roads = roads
    ds.height = full.astype(np.float32)

    # ---- layers ---------------------------------------------------------------------
    size = ds.splat_size
    rw = ds.raster_world()
    sx, sz = rw.grid()
    h_s = ds.to_raster(ds.height)
    slope_s = ds.to_raster(slope_degrees(ds.height, world.spacing))
    d_s = sz - coastline(sx)
    head_s = p["headland"] * np.exp(-((sx - head_x) / (0.085 * extent)) ** 2)
    belt_s = resample((belt * p["dunes"]).astype(np.float32), size)
    reef_s = resample(reef.astype(np.float32), size)
    pads_s = ds.to_raster(pads)
    above = smoothstep(-0.15, 0.25, h_s)
    under = 1.0 - above
    rock = np.clip(smoothstep(22.0, 32.0, slope_s) + head_s * smoothstep(-150.0, 30.0, d_s) * 0.95 + (h_s > 2.5) * resample((islets > 2.0).astype(np.float32), size), 0.0, 1.0)
    cove = p["shingle"] * np.exp(-((np.abs(sx - head_x) - 0.115 * extent) / (0.03 * extent)) ** 2) * (h_s < 3.0)
    splat = np.zeros((size, size, 8), dtype=np.float32)
    sandy = above * (1.0 - rock) * (1.0 - pads_s)
    wet = 1.0 - smoothstep(0.35, 0.95, h_s)
    splat[..., 1] = sandy * wet * (1.0 - cove)
    splat[..., 4] = sandy * cove * 1.3
    splat[..., 2] = sandy * (1.0 - wet) * np.clip(belt_s + smoothstep(600.0, 1600.0, d_s) * 0.45, 0.0, 1.0)
    splat[..., 0] = sandy * (1.0 - wet) * (1.0 - np.clip(belt_s, 0.0, 1.0)) * (1.0 - cove) + pads_s * 0.2
    splat[..., 3] = above * rock + pads_s * 0.8
    seabed_rock = np.clip(reef_s * 1.4 + smoothstep(16.0, 28.0, slope_s) + head_s * smoothstep(-200.0, 0.0, d_s), 0.0, 1.0)
    deep = smoothstep(22.0, 34.0, -h_s)
    splat[..., 6] = under * seabed_rock
    splat[..., 7] = under * (1.0 - seabed_rock) * deep
    splat[..., 5] = under * (1.0 - seabed_rock) * (1.0 - deep)
    ds.splat = splat
    ds.layers = LAYERS
    ds.soils = SOILS
    ds.geology = GEOLOGY
    ds.moisture = np.clip(1.0 - smoothstep(0.2, 1.4, h_s), 0.0, 1.0)

    # ---- instances -------------------------------------------------------------------
    km2 = 1.0e-6
    clear = (1.0 - np.clip(ds.to_raster((road_dist < 6.0).astype(np.float32)) * 4.0 + pads_s * 3.0, 0.0, 1.0))
    depth_s = np.clip(-h_s, 0.0, None)
    shallow = smoothstep(1.5, 4.0, depth_s) * (1.0 - smoothstep(14.0, 22.0, depth_s))
    veg = p["vegetation"]
    plain_s = above * (1.0 - rock) * smoothstep(350.0, 900.0, d_s)
    plan = [
        ("rock_coastal_a", (splat[..., 3] * 520.0 + cove * above * 300.0) * km2, 9.0, (0.5, 1.5), 0.25),
        ("rock_coastal_b", splat[..., 3] * (h_s < 4.0) * 700.0 * km2, 11.0, (0.6, 1.4), 0.2),
        ("rock_seabed_a", splat[..., 6] * 900.0 * km2, 8.0, (0.5, 1.6), 0.25),
        ("seaweed_kelp_a", splat[..., 6] * shallow * 5200.0 * km2, 4.0, (0.6, 1.4), 0.0),
        ("shrub_desert_b", (belt_s * above * 900.0 + plain_s * 500.0) * km2 * veg, 7.0, (0.6, 1.4), 0.04),
        ("shrub_tamarisk_a", plain_s * 260.0 * km2 * veg, 14.0, (0.6, 1.2), 0.04),
        ("tree_palm_date_a", plain_s * 70.0 * km2 * veg, 30.0, (0.7, 1.15), 0.02),
    ]
    if p["coral"] > 0:
        plan.append(("coral_head_a", splat[..., 6] * shallow * 2600.0 * km2 * p["coral"], 5.0, (0.5, 1.5), 0.15))
    for index, (asset_id, density, cell, scale_range, sink) in enumerate(plan):
        category, _, collide, _ = ASSETS[asset_id]
        type_index = ds.add_type(asset_id, category, sink=sink, collide=collide)
        ds.add_instances(type_index, scatter(extent, cell, (density * clear).astype(np.float32), seed + 700 + index * 11, scale_range))
    kits.populate(ds, ds.height, sites)
    ds.vegetation = np.clip(splat[..., 5] * shallow * 0.9 + belt_s * above * 0.5, 0.0, 1.0)
    ds.micro = [
        {"asset": "seagrass_a", "group": "vegetation", "cellMeters": 6.0, "radius": 34.0, "maxDensity": 0.5,
         "layerDensity": [[5, 0.5]], "field": "vegetation", "scale": [0.7, 1.5], "sink": 0.0, "underwater": True},
        {"asset": "grass_tuft_dry_a", "group": "grass", "cellMeters": 6.0, "radius": 44.0, "maxDensity": 0.09,
         "layerDensity": [[2, 0.09]], "scale": [0.8, 1.6], "sink": 0.02, "underwater": False},
        {"asset": "rock_pebbles_a", "group": "details", "cellMeters": 6.0, "radius": 36.0, "maxDensity": 0.12,
         "layerDensity": [[4, 0.12], [3, 0.04], [6, 0.05]], "scale": [0.6, 1.5], "sink": 0.03},
    ]
    ds.decals = [{"type": "tire_tracks", "width": 2.3, "opacity": 0.7,
                  "points": [[round(float(px), 2), round(float(pz), 2)] for px, pz in road_item.pts[::2]]}
                 for road_item in roads if road_item.road_class == "track"]

    def ground(px, pz):
        return round(float(world.sample(ds.height, px, pz)), 2)

    c0 = float(coastline(np.array([-0.2 * extent]))[0])
    zones = [
        {"id": "sandy-beach", "type": "sandy beach and swash zone", "x": -0.2 * extent, "z": c0 + 25.0, "radius": 400.0},
        {"id": "coastal-dunes", "type": "coastal dune belt", "x": -0.2 * extent, "z": c0 + 230.0, "radius": 500.0},
        {"id": "shoreface", "type": "shallow seabed and sand bars", "x": -0.2 * extent, "z": c0 - 180.0, "radius": 400.0},
        {"id": "reef", "type": "offshore reef and seabed rock", "x": 0.0, "z": c0 - 1200.0 * scale, "radius": 900.0},
        {"id": "deep-trough", "type": "deep seabed", "x": 0.34 * extent, "z": -0.42 * extent, "radius": 900.0},
    ]
    if p["headland"] > 0.3:
        hc = float(coastline(np.array([head_x]))[0])
        zones += [{"id": "headland", "type": "rocky headland and cliffs", "x": head_x, "z": hc + 120.0, "radius": 600.0},
                  {"id": "shingle-cove", "type": "shingle cove", "x": head_x - 0.115 * extent,
                   "z": float(coastline(np.array([head_x - 0.115 * extent]))[0]) + 12.0, "radius": 250.0}]
    zones += [{"id": site.name, "type": "harbour kit", "x": site.x, "z": site.z + 30.0, "radius": 400.0} for site in sites]
    for zone in zones:
        zone["y"] = ground(zone["x"], zone["z"])
    ds.zones = zones
    start = roads[0].pts[len(roads[0].pts) // 3]
    ds.features = {"spawn": {"x": round(float(start[0]), 2), "z": round(float(start[1]) - 16.0, 2)},
                   "waterColors": p["water"], "palette": None,
                   "highestPoint": {"y": round(float(ds.height.max()), 2)},
                   "lowestPoint": {"y": round(float(ds.height.min()), 2)},
                   "maxDepthMeters": round(float(-ds.height.min()), 2)}
    ds.atmosphere = {"preset": "clear", "windSpeed": 6.0, "windDirectionDeg": 200.0}
    ds.notes = ["Synthetic INTERPRETED coast; seabed depths are modelled, not surveyed.",
                "Marine plant and coral ids are generic production labels."]
    log(f"{ds.id}: height {ds.height.min():.1f}..{ds.height.max():.1f} m, {len(roads)} roads")
    return ds


VARIANTS = {
    "coast-mediterranean": {"title": {"en": "Mediterranean-like sandy coast", "ar": "ساحل رملي على نمط المتوسط"},
                            "headland": 0.5, "dunes": 0.8, "reefs": 0.5, "harbor": False, "seed": 4101,
                            "water": {"shallow": "#5fb7a6", "deep": "#12506b", "clarity": 0.32}},
    "coast-red-sea": {"title": {"en": "Red Sea-like reef coast", "ar": "ساحل شعاب على نمط البحر الأحمر"},
                      "headland": 0.6, "dunes": 0.15, "fringing_reef": 1.0, "coral": 1.0, "hills": 1.6,
                      "vegetation": 0.25, "harbor": False, "seed": 4102,
                      "water": {"shallow": "#3fd0c0", "deep": "#06305f", "clarity": 0.16}},
    "coast-rocky": {"title": {"en": "Rocky cliff coast", "ar": "ساحل صخري وجروف"}, "headland": 1.6, "cliffs": 1.5,
                    "dunes": 0.2, "bay": 0.4, "shingle": 1.5, "reefs": 1.4, "harbor": False, "seed": 4103},
    "coast-sandy": {"title": {"en": "Sandy dune coast", "ar": "ساحل رملي وكثبان"}, "headland": 0.0, "dunes": 1.6,
                    "bay": 0.6, "reefs": 0.3, "shingle": 0.0, "harbor": False, "seed": 4104},
    "coast-harbor": {"title": {"en": "Harbour coast", "ar": "ساحل ميناء"}, "headland": 0.7, "dunes": 0.5, "bay": 1.3,
                     "harbor": True, "seed": 4105},
}


def variant_params(variant_id):
    params = {"id": variant_id, "kind": "variant", "variantOf": "coastal", "extent": 4096.0, "spacing": 4.0,
              "macro_spacing": 16.0, "splat": 513, "version": "1.0.0"}
    params.update(VARIANTS[variant_id])
    return params
