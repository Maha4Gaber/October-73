"""Historic coastal city Master Environment and variants.

A synthetic walled old town on a low coastal hill: gates, curving main
streets, an irregular alley network, plazas and a market, contiguous stone
and plaster houses, a citadel tower and a harbour with quays and sea stairs.
INTERPRETED generic old-town study: it reproduces no real city and makes no
claim about a specific architectural tradition.
"""

import math

import numpy as np

from .. import kits
from ..assets_spec import ASSETS
from ..common import log
from ..dataset import Dataset
from ..noise import fbm, ridged
from ..raster import World, blur, polygon_mask, slope_degrees, smoothstep, upsample_cubic
from ..roads import Road, _gauss1d, carve, resample
from ..scatter import scatter
from .base import Occupancy, Placer, along_polyline, curve, paint_polyline, paint_rect, stamp_rect

LAYERS = [
    {"index": 0, "material": "cobblestone_setts", "tileMeters": 4.0, "role": "cobbled lanes and yards"},
    {"index": 1, "material": "stone_paving", "tileMeters": 4.0, "role": "paved plazas and main streets"},
    {"index": 2, "material": "earth_packed", "tileMeters": 4.0, "role": "packed earth outside the walls"},
    {"index": 3, "material": "harbor_stone", "tileMeters": 5.0, "role": "harbour quay stone"},
    {"index": 4, "material": "sand_beach_dry", "tileMeters": 3.0, "role": "beach sand"},
    {"index": 5, "material": "rock_coastal", "tileMeters": 6.0, "role": "coastal and seabed rock"},
    {"index": 6, "material": "seabed_sand_mottled", "tileMeters": 16.0, "role": "mottled seabed sand"},
    {"index": 7, "material": "soil_sandy_mix", "tileMeters": 4.0, "role": "hinterland sandy soil"},
]

SOILS = [
    {"layer": 0, "id": "cobbles", "traction": 0.62, "sinkageCm": 0.0, "dust": 0.1, "bearing": "very high"},
    {"layer": 1, "id": "stone_flags", "traction": 0.68, "sinkageCm": 0.0, "dust": 0.1, "bearing": "very high"},
    {"layer": 2, "id": "packed_earth", "traction": 0.58, "sinkageCm": 1.0, "dust": 0.7, "bearing": "high"},
    {"layer": 3, "id": "quay_stone", "traction": 0.6, "sinkageCm": 0.0, "dust": 0.0, "bearing": "very high"},
    {"layer": 4, "id": "beach_sand", "traction": 0.4, "sinkageCm": 8.0, "dust": 0.4, "bearing": "low"},
    {"layer": 5, "id": "coastal_rock", "traction": 0.7, "sinkageCm": 0.0, "dust": 0.0, "bearing": "very high"},
    {"layer": 6, "id": "seabed_sand_mottled", "traction": 0.4, "sinkageCm": 5.0, "dust": 0.0, "bearing": "low"},
    {"layer": 7, "id": "sandy_soil", "traction": 0.52, "sinkageCm": 3.0, "dust": 0.6, "bearing": "medium"},
]

GEOLOGY = {
    "dipPerMetre": [0.003, 0.01],
    "noiseMeters": 2.0,
    "strata": [
        {"id": "marl", "top": -12.0, "color": "#7f7b70", "hardness": 0.5},
        {"id": "calcarenite_ridge", "top": 6.0, "color": "#c2b28c", "hardness": 0.6},
        {"id": "occupation_layers_and_fill", "top": 400.0, "color": "#8f7f66", "hardness": 0.2},
    ],
    "surficial": ["street paving", "occupation debris", "beach sand"],
    "evidence": "INTERPRETED generic sequence under an old town; not an excavation record.",
}

DEFAULTS = {
    "id": "historic-city", "version": "1.0.0", "kind": "master",
    "title": {"en": "Historic Coastal City Master Environment", "ar": "بيئة المدينة الساحلية التاريخية الرئيسية"},
    "extent": 4096.0, "spacing": 2.0, "macro_spacing": 8.0, "splat": 2049, "seed": 1187,
    "city_radius": (520.0, 390.0), "walls": True, "stone": 0.5, "density": 1.0, "hill": 20.0, "domes": 3,
    "alley_spacing": 40.0, "suburbs": 1.0,
}

HOUSES_STONE = ["hst_house_a", "hst_house_d"]
HOUSES_PLASTER = ["hst_house_b", "hst_house_c"]


def build(params=None):
    p = dict(DEFAULTS)
    p.update(params or {})
    recorded = {k: (list(v) if isinstance(v, tuple) else v) for k, v in p.items() if k != "title"}
    ds = Dataset(p["id"], p["version"], p["kind"], p["extent"], p["spacing"], p["splat"], p["title"], p["seed"],
                 recorded, variant_of=p.get("variantOf"))
    world = ds.world
    extent = world.extent
    half = extent / 2.0
    seed = p["seed"]
    rng = np.random.default_rng(seed)
    ds.sea_level = 0.0
    factor = int(round(p["macro_spacing"] / p["spacing"]))
    macro = World(extent, p["macro_spacing"])
    mx, mz = macro.grid()
    scale = extent / 4096.0
    rx, rz = p["city_radius"][0] * scale ** 0.5, p["city_radius"][1] * scale ** 0.5

    def coastline(x):
        return -0.16 * extent + 0.03 * extent * fbm(x / (1700.0 * scale), np.zeros_like(x) + 1.3, seed + 1, 3) \
            - 0.035 * extent * np.exp(-(x / (0.2 * extent)) ** 2)

    city = (0.0, float(coastline(np.array([0.0]))[0]) + rz + 55.0)
    d = mz - coastline(mx)
    land = np.clip(d, 0.0, None)
    sea = np.clip(-d, 0.0, None)
    low = fbm(mx / 1100.0, mz / 1100.0, seed + 2, 4)
    hill = p["hill"] * np.exp(-(((mx - city[0]) / (rx * 1.15)) ** 2 + ((mz - city[1] - rz * 0.25) / (rz * 1.2)) ** 2))
    land_h = 1.9 * (1.0 - np.exp(-land / 14.0)) + smoothstep(40.0, 300.0, land) * (3.0 + land * 0.006 + 2.0 * low) + hill \
        + smoothstep(900.0 * scale, 1900.0 * scale, land) * (10.0 + 26.0 * ridged(mx / 900.0, mz / 900.0, seed + 3, 4))
    depth = 5.0 * (1.0 - np.exp(-sea / 90.0)) + np.minimum(sea * 0.014, 30.0) \
        - smoothstep(0.62, 0.74, 0.5 + 0.5 * fbm(mx / 380.0, mz / 380.0, seed + 4, 3)) * smoothstep(120.0, 300.0, sea) * 3.5
    blend = smoothstep(-5.0, 5.0, d)
    height = blur((-np.clip(depth, 0.0, 50.0) * (1.0 - blend) + land_h * blend).astype(np.float32), 0.8)
    full = upsample_cubic(height, factor)
    x, z = world.grid()
    full += fbm(x / 30.0, z / 30.0, seed + 5, 2) * 0.1
    del mx, mz

    # ---- city boundary ------------------------------------------------------------------
    def boundary(angle):
        wobble = 1.0 + 0.12 * math.sin(angle * 3.0 + 0.7) + 0.07 * math.sin(angle * 5.0 + 2.1)
        return city[0] + math.cos(angle) * rx * wobble, city[1] + math.sin(angle) * rz * wobble

    ring = [boundary(a) for a in np.linspace(0, math.tau, 180, endpoint=False)]
    inside_city = polygon_mask(world, ring)
    gates = {"south": math.pi / 2, "east": 0.12, "west": math.pi - 0.12, "sea": -math.pi / 2}
    gate_points = {name: boundary(angle) for name, angle in gates.items()}
    plaza = (city[0] + rng.uniform(-20, 20), city[1] + rng.uniform(-10, 20))
    market = (city[0] + 0.3 * rx * rng.uniform(-1, 1), city[1] + 0.55 * rz)

    # ---- harbour --------------------------------------------------------------------------
    hx = city[0]
    hz = float(coastline(np.array([hx]))[0]) + 4.0
    harbor = kits.Site("harbor_historic", hx, hz, 0.0, name=f"{ds.id}-harbour", level=1.9)
    sites = [harbor]
    full, pads = kits.prepare(ds, full, sites, falloff=18.0)
    basin = polygon_mask(world, [harbor.to_world(lx, lz) for lx, lz in ((-170, -3), (170, -3), (230, -190), (-230, -190))])
    soft = blur(basin.astype(np.float32), 3.0)
    full = np.where(soft > 0.02, np.minimum(full, full * (1.0 - soft) - 4.5 * soft), full)
    full = np.where(polygon_mask(world, [harbor.to_world(lx, lz) for lx, lz in ((-142, -7), (142, -7), (142, 4), (-142, 4))]), 1.9, full)
    for _, lx, lz, _ in harbor.layout["seabed"]:
        bx, bz = harbor.to_world(lx, lz)
        full = np.maximum(full, -5.5 + np.exp(-(((x - bx) / 8.0) ** 2 + ((z - bz) / 8.0) ** 2)) * 5.0)

    # ---- streets ----------------------------------------------------------------------------
    step = 2.0
    roads = []

    def street(road_id, kind, surface, width, waypoints, name, shoulder=0.4):
        pts = curve(waypoints, step)
        elev = _gauss1d(np.asarray(world.sample(full, pts[:, 0], pts[:, 1]), dtype=np.float64), 5.0)
        road = Road(road_id, kind, surface, width, shoulder, pts, elev, name=name)
        seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
        grade = np.abs(np.diff(elev)) / np.maximum(seg, 1e-6)
        road.extra = {"sidewalk": False, "stepped": bool(grade.max() > 0.12) if len(grade) else False}
        roads.append(road)
        return road

    def bent(a, b, jitter):
        mid = ((a[0] + b[0]) / 2 + rng.uniform(-jitter, jitter), (a[1] + b[1]) / 2 + rng.uniform(-jitter, jitter))
        return [a, mid, b]

    main_streets = []
    for name in ("south", "east", "west"):
        main_streets.append(street(f"main-{name}", "main", "stone", 6.5, bent(gate_points[name], plaza, 45.0 * scale),
                                   f"Main street to the {name} gate"))
    main_streets.append(street("main-harbour", "main", "stone", 7.0,
                               bent(plaza, harbor.to_world(0.0, 60.0), 30.0 * scale), "Harbour street"))
    street("market-street", "main", "stone", 5.5, bent(market, plaza, 20.0), "Market street")

    spacing = p["alley_spacing"]
    nodes = []
    for _ in range(4000):
        a = rng.uniform(0, math.tau)
        r = math.sqrt(rng.random()) * 0.96
        px, pz = city[0] + math.cos(a) * rx * r, city[1] + math.sin(a) * rz * r
        if all(math.hypot(px - q[0], pz - q[1]) > spacing for q in nodes):
            nodes.append((px, pz))
    nodes = np.asarray(nodes)
    edges = set()
    for i in range(len(nodes)):
        distance = np.hypot(nodes[:, 0] - nodes[i, 0], nodes[:, 1] - nodes[i, 1])
        for j in np.argsort(distance)[1:4]:
            if distance[j] < spacing * 2.3:
                edges.add((min(i, int(j)), max(i, int(j))))
    for number, (i, j) in enumerate(sorted(edges)):
        street(f"alley-{number}", "alley", "cobble", float(rng.uniform(2.6, 4.2)),
               bent(tuple(nodes[i]), tuple(nodes[j]), 5.0), f"Alley {number}", shoulder=0.2)
    alley_count = len(edges)

    outside = []
    for name in ("south", "east", "west"):
        gx, gz = gate_points[name]
        direction = (gx - city[0], gz - city[1])
        length = math.hypot(*direction)
        ux, uz = direction[0] / length, direction[1] / length
        end = (max(-half + 8, min(half - 8, gx + ux * 900.0 * scale + rng.uniform(-120, 120))),
               max(-half + 8, min(half - 8, gz + uz * 900.0 * scale + rng.uniform(-60, 160))))
        outside.append(street(f"road-{name}", "secondary", "dirt", 5.0, bent((gx + ux * 6.0, gz + uz * 6.0), end, 90.0 * scale),
                              f"Road from the {name} gate", shoulder=0.8))
    coast_way = [(px, float(coastline(np.array([px]))[0]) + 2.0 * rz + 240.0 * scale) for px in np.linspace(-half + 8, half - 8, 16)]
    outside.append(street("coast-road", "secondary", "dirt", 5.5, coast_way, "Coast road", shoulder=0.8))
    kit_roads = kits.site_roads(ds, full, sites)
    for road in kit_roads:
        road.extra = {"sidewalk": False, "stepped": False}
    roads += kit_roads
    log(f"{ds.id}: {alley_count} alleys, {len(roads)} streets, {sum(r.length() for r in roads) / 1000.0:.1f} km")

    # plazas flattened before carving
    plazas = [("central-plaza", plaza, 30.0), ("market-square", market, 24.0),
              ("harbour-square", harbor.to_world(0.0, 62.0), 22.0)]
    plaza_mask = np.zeros_like(full)
    for _, (px, pz), radius in plazas:
        stamp_rect(world, full, px, pz, radius * 1.7, radius * 1.7, 0.4, margin=0.0, blend=6.0)
        paint_rect(world, plaza_mask, px, pz, radius * 1.7, radius * 1.7, 0.4, 1.0, soft=2.0)
    full, road_dist = carve(world, full, roads, max_blend=6.0, min_blend=2.0, blend_per_metre=3.0)
    ds.roads = roads

    # ---- buildings ----------------------------------------------------------------------------
    occupancy = Occupancy(extent, 1.0)
    for road in roads:
        reach = road.width + 0.6
        for px, pz in road.pts:
            occupancy.mark(px, pz, reach, reach, 0.0)
    for _, (px, pz), radius in plazas:
        occupancy.mark(px, pz, radius * 1.7, radius * 1.7, 0.4)
    occupancy.mark_mask(world, full < 0.6)
    placer = Placer(ds)
    count = {"houses": 0}

    def house_at(px, pz):
        return HOUSES_STONE if rng.random() < p["stone"] else HOUSES_PLASTER

    def try_place(asset, px, pz, rotation, grow=0.0, flatten=True, scale=1.0):
        w, dd, _ = ASSETS[asset][1]
        w *= scale
        dd *= scale
        if not occupancy.free(px, pz, w, dd, rotation, grow=grow):
            return False
        occupancy.mark(px, pz, w, dd, rotation, grow=0.15)
        if flatten:
            stamp_rect(world, full, px, pz, w, dd, rotation, margin=0.3, blend=1.5)
        placer.add(asset, px, pz, rotation, scale)
        return True

    # landmarks first
    summit = (city[0] + rng.uniform(-30, 30), city[1] + rz * 0.25)
    try_place("hst_tower_a", summit[0] + 46.0, summit[1] - 30.0, 0.3)
    try_place("hst_khan_a", gate_points["south"][0] - 46.0, gate_points["south"][1] - 52.0, 0.1)
    try_place("hst_fountain_a", plaza[0], plaza[1], 0.0, flatten=False) or placer.add("hst_fountain_a", plaza[0], plaza[1], 0.0)
    for k in range(int(p["domes"])):
        base = plazas[k % len(plazas)][1]
        for _ in range(30):
            a = rng.uniform(0, math.tau)
            if try_place("hst_dome_a", base[0] + math.cos(a) * 44.0, base[1] + math.sin(a) * 44.0, -a + math.pi / 2):
                break
    for px, pz, heading in along_polyline(roads[4].pts, 17.0, 7.0, start=10.0):
        try_place("hst_shop_row_a", px, pz, heading + math.pi / 2)
    for k in range(18):
        a = k / 18.0 * math.tau
        placer.add("hst_stall_a", market[0] + math.cos(a) * 13.0, market[1] + math.sin(a) * 13.0, -a + math.pi / 2)
    # contiguous houses along every street inside the walls
    for road in roads:
        if road.road_class not in ("alley", "main"):
            continue
        for side in (-1, 1):
            station = float(rng.uniform(0.0, 4.0))
            total = road.length()
            while station < total - 3.0:
                options = house_at(0, 0)
                asset = options[int(rng.integers(0, len(options)))]
                w, dd, _ = ASSETS[asset][1]
                scale = float(rng.uniform(0.9, 1.08))
                placed = False
                for px, pz, heading in along_polyline(
                        road.pts, 1e9, side * (road.width / 2 + 0.5 + dd * scale / 2),
                        start=station + w * scale / 2):
                    if not (0 <= int((pz + half) / world.spacing) < world.n and 0 <= int((px + half) / world.spacing) < world.n):
                        break
                    if not inside_city[int((pz + half) / world.spacing), int((px + half) / world.spacing)]:
                        break
                    if rng.random() < p["density"]:
                        placed = try_place(asset, px, pz, heading + (math.pi / 2 if side > 0 else -math.pi / 2),
                                           scale=scale)
                        if placed:
                            count["houses"] += 1
                station += (w * scale + rng.uniform(0.4, 1.2)) if placed else 3.0
    for _ in range(int(2600 * p["density"])):
        a = rng.uniform(0, math.tau)
        r = math.sqrt(rng.random()) * 0.97
        px, pz = city[0] + math.cos(a) * rx * r, city[1] + math.sin(a) * rz * r
        options = house_at(px, pz)
        asset = options[int(rng.integers(0, len(options)))]
        if try_place(asset, px, pz, float(rng.integers(0, 4)) * math.pi / 2 + rng.uniform(-0.2, 0.2),
                     scale=float(rng.uniform(0.9, 1.08))):
            count["houses"] += 1
    arches = 0
    for road in roads:
        if road.road_class == "alley" and rng.random() < 0.16 and len(road.pts) > 10:
            index = len(road.pts) // 2
            heading = math.atan2(road.pts[index + 1][0] - road.pts[index - 1][0], road.pts[index + 1][1] - road.pts[index - 1][1])
            placer.add("hst_arch_a", float(road.pts[index][0]), float(road.pts[index][1]), heading, road.width / 3.3)
            arches += 1

    # ---- walls, towers and gates -----------------------------------------------------------------
    if p["walls"]:
        perimeter = np.asarray([boundary(a) for a in np.linspace(0, math.tau, 720, endpoint=False)])
        seg = np.hypot(np.diff(perimeter[:, 0], append=perimeter[0, 0]), np.diff(perimeter[:, 1], append=perimeter[0, 1]))
        total = float(seg.sum())
        modules = int(total / 20.0)
        for k in range(modules):
            a0 = math.tau * k / modules
            a1 = math.tau * (k + 1) / modules
            p0, p1 = boundary(a0), boundary(a1)
            mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            heading = math.atan2(p1[0] - p0[0], p1[1] - p0[1]) - math.pi / 2
            gate = next((name for name, angle in gates.items() if abs((a0 + a1) / 2 - (angle % math.tau)) < math.tau / modules * 0.6), None)
            if gate == "sea" or mid[1] < coastline(np.array([mid[0]]))[0] + 30.0:
                continue
            asset = "hst_gate_a" if gate else ("hst_tower_a" if k % 7 == 3 else "hst_wall_a")
            w, dd, _ = ASSETS[asset][1]
            stamp_rect(world, full, mid[0], mid[1], w, dd + 2.0, heading, margin=0.5, blend=2.0)
            occupancy.mark(mid[0], mid[1], w, dd, heading)
            placer.add(asset, mid[0], mid[1], heading)

    # ---- outskirts ------------------------------------------------------------------------------
    for road in outside:
        for side in (-1, 1):
            for px, pz, heading in along_polyline(road.pts, 34.0, side * 13.0, start=float(rng.uniform(30, 60))):
                if rng.random() < 0.45 * p["suburbs"] and abs(px) < half - 20 and abs(pz) < half - 20:
                    asset = "res_house_rural_a" if rng.random() < 0.6 else "res_house_rural_b"
                    try_place(asset, px, pz, heading + (math.pi / 2 if side > 0 else -math.pi / 2), grow=1.0)
    placer.flush()
    kits.populate(ds, full, sites)
    # House pads were levelled after the first carve; restore the exact street platforms.
    full, road_dist = carve(world, full, roads, max_blend=6.0, min_blend=2.0, blend_per_metre=3.0)
    ds.height = full.astype(np.float32)

    # ---- ground layers -----------------------------------------------------------------------------
    h = ds.height
    slope = slope_degrees(h, world.spacing)
    city_f = blur(inside_city.astype(np.float32), 2.0)
    above = smoothstep(-0.1, 0.3, h)
    main_mask = np.zeros_like(h)
    for road in roads:
        if road.road_class == "main":
            paint_polyline(world, main_mask, road.pts, road.width / 2 + 1.0, 1.0, soft=1.0)
    coast_d = z - coastline(x)
    beach = above * (1.0 - city_f) * (1.0 - smoothstep(25.0, 70.0, coast_d)) * (pads < 0.2)
    rock = np.clip(smoothstep(24.0, 34.0, slope) * (1.0 - city_f), 0.0, 1.0)
    splat = np.zeros((world.n, world.n, 8), dtype=np.float32)
    splat[..., 0] = above * city_f * (1.0 - np.clip(main_mask + plaza_mask, 0.0, 1.0))
    splat[..., 1] = above * np.clip(main_mask + plaza_mask, 0.0, 1.0)
    splat[..., 3] = above * pads * 1.5
    splat[..., 4] = beach * (1.0 - rock)
    splat[..., 5] = rock + (1.0 - above) * smoothstep(14.0, 26.0, slope)
    splat[..., 6] = (1.0 - above) * (1.0 - smoothstep(14.0, 26.0, slope))
    hinterland = above * (1.0 - city_f) * (1.0 - beach) * (1.0 - rock) * (pads < 0.2)
    near_road = ((road_dist < 5.0) & (road_dist >= 0.0)).astype(np.float32)
    splat[..., 2] = hinterland * np.clip(near_road + smoothstep(140.0, 30.0, np.hypot(x - city[0], z - city[1]) - max(rx, rz)), 0.0, 1.0)
    splat[..., 7] = hinterland * (1.0 - np.clip(splat[..., 2], 0.0, 1.0))
    ds.splat = splat
    ds.layers = LAYERS
    ds.soils = SOILS
    ds.geology = GEOLOGY
    ds.moisture = np.clip((1.0 - smoothstep(0.2, 1.6, h)) + city_f * smoothstep(120.0, 20.0, coast_d) * 0.35, 0.0, 1.0)
    ds.vegetation = np.clip(hinterland * (0.3 + 0.5 * (0.5 + 0.5 * fbm(x / 300.0, z / 300.0, seed + 8, 3))), 0.0, 1.0)

    km2 = 1.0e-6
    clear = ((road_dist > 3.0) & (pads < 0.1)).astype(np.float32)
    plan = [
        ("tree_palm_date_a", hinterland * 240.0 * km2, 22.0, (0.7, 1.15), 0.02),
        ("tree_broadleaf_a", hinterland * 160.0 * km2, 26.0, (0.6, 1.0), 0.02),
        ("shrub_tamarisk_a", hinterland * 500.0 * km2, 10.0, (0.5, 1.1), 0.04),
        ("rock_coastal_a", (beach * 600.0 + splat[..., 5] * above * 900.0) * km2, 8.0, (0.4, 1.3), 0.25),
        ("rock_seabed_a", (1.0 - above) * splat[..., 5] * 1200.0 * km2, 8.0, (0.5, 1.4), 0.25),
        ("seaweed_kelp_a", (1.0 - above) * splat[..., 5] * 5000.0 * km2, 4.0, (0.6, 1.3), 0.0),
    ]
    for index, (asset_id, density, cell, scale_range, sink) in enumerate(plan):
        ds.add_instances(placer.type_index(asset_id, sink),
                         scatter(extent, cell, (density * clear).astype(np.float32), seed + 800 + index * 7, scale_range))
    ds.micro = [
        {"asset": "weed_wild_a", "group": "vegetation", "cellMeters": 8.0, "radius": 30.0, "maxDensity": 0.05,
         "layerDensity": [[7, 0.05], [2, 0.02]], "scale": [0.5, 1.2], "sink": 0.0, "underwater": False},
        {"asset": "grass_tuft_dry_a", "group": "grass", "cellMeters": 8.0, "radius": 40.0, "maxDensity": 0.07,
         "layerDensity": [[7, 0.07]], "field": "vegetation", "scale": [0.7, 1.4], "sink": 0.02, "underwater": False},
        {"asset": "seagrass_a", "group": "vegetation", "cellMeters": 6.0, "radius": 32.0, "maxDensity": 0.3,
         "layerDensity": [[6, 0.3]], "scale": [0.7, 1.4], "sink": 0.0, "underwater": True},
        {"asset": "rock_pebbles_a", "group": "details", "cellMeters": 6.0, "radius": 30.0, "maxDensity": 0.08,
         "layerDensity": [[4, 0.05], [5, 0.08]], "scale": [0.6, 1.4], "sink": 0.03},
    ]
    for _, (px, pz), radius in plazas[:2]:
        for k in range(3):
            a = rng.uniform(0, math.tau)
            ds.decals.append({"type": "footprints", "width": 0.8, "opacity": 0.5,
                              "points": [[round(px + math.cos(a) * t, 2), round(pz + math.sin(a) * t, 2)]
                                         for t in np.arange(-radius * 0.7, radius * 0.7, 2.0)]})

    zones = [{"id": name, "type": "plaza", "x": px, "z": pz, "radius": 120.0} for name, (px, pz), _ in plazas]
    zones += [{"id": f"gate-{name}", "type": "city gate", "x": gx, "z": gz, "radius": 110.0}
              for name, (gx, gz) in gate_points.items() if name != "sea"]
    zones += [{"id": "citadel", "type": "hilltop tower", "x": summit[0] + 46.0, "z": summit[1] - 30.0, "radius": 150.0},
              {"id": "alley-quarter", "type": "dense alley quarter", "x": city[0] - rx * 0.45, "z": city[1] + rz * 0.1, "radius": 160.0},
              {"id": harbor.name, "type": "harbour kit, quay and sea stairs", "x": harbor.x, "z": harbor.z + 20.0, "radius": 300.0},
              {"id": "outskirts", "type": "extramural road and houses", "x": gate_points["south"][0], "z": gate_points["south"][1] + 260.0, "radius": 300.0}]
    for zone in zones:
        zone["y"] = round(float(world.sample(ds.height, zone["x"], zone["z"])), 2)
    ds.zones = zones
    stepped = sum(1 for road in roads if getattr(road, "extra", {}).get("stepped"))
    ds.features = {"spawn": {"x": round(plaza[0] + 12.0, 2), "z": round(plaza[1] + 6.0, 2)}, "palette": None,
                   "waterColors": {"shallow": "#58b0a2", "deep": "#134a66", "clarity": 0.34},
                   "houseCount": count["houses"], "alleyCount": alley_count, "arches": arches, "steppedStreets": stepped,
                   "highestPoint": {"y": round(float(ds.height.max()), 2)},
                   "lowestPoint": {"y": round(float(ds.height.min()), 2)}}
    ds.atmosphere = {"preset": "clear", "windSpeed": 5.0, "windDirectionDeg": 200.0}
    ds.notes = ["Synthetic INTERPRETED old town; no real city or documented architectural style is reproduced.",
                "Building ids are generic archetypes with weathering variants."]
    log(f"{ds.id}: {count['houses']} houses, {alley_count} alleys, {arches} arches, {stepped} stepped streets")
    return ds


VARIANTS = {
    "historic-stone-port": {"title": {"en": "Stone-built walled port town", "ar": "بلدة ميناء حجرية مسوّرة"},
                            "stone": 0.85, "walls": True, "domes": 2, "seed": 6101},
    "historic-whitewashed": {"title": {"en": "Whitewashed plaster hill town", "ar": "بلدة جصية بيضاء على تل"},
                             "stone": 0.12, "walls": False, "hill": 30.0, "domes": 4, "alley_spacing": 34.0,
                             "seed": 6102},
    "historic-fortified": {"title": {"en": "Fortified harbour citadel", "ar": "قلعة ميناء محصنة"},
                           "stone": 0.65, "walls": True, "hill": 26.0, "density": 0.8, "domes": 1,
                           "city_radius": (420.0, 330.0), "seed": 6103},
}


def variant_params(variant_id):
    params = {"id": variant_id, "kind": "variant", "variantOf": "historic-city", "extent": 2048.0, "spacing": 2.0,
              "macro_spacing": 8.0, "splat": 1025, "version": "1.0.0"}
    params.update(VARIANTS[variant_id])
    return params
