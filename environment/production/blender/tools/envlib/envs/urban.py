"""Modern urban Master Environment and variants.

A synthetic city: arterial grid with a diagonal boulevard and a highway,
secondary streets and lanes, roundabouts and signalled junctions, zoned
blocks of residential, commercial, office and civic buildings, parks,
parking, an industrial kit and street furniture.  INTERPRETED generic city;
it does not reproduce any real city plan.
"""

import math

import numpy as np

from .. import kits
from ..assets_spec import ASSETS
from ..common import log
from ..dataset import Dataset
from ..noise import fbm
from ..raster import World, smoothstep, upsample_cubic
from ..roads import Road, _gauss1d, carve, resample
from .base import Occupancy, Placer, along_polyline, paint_rect, stamp_rect

LAYERS = [
    {"index": 0, "material": "asphalt_road", "tileMeters": 6.0, "role": "road base, yards and parking"},
    {"index": 1, "material": "concrete_slab", "tileMeters": 6.0, "role": "plazas and hardstanding"},
    {"index": 2, "material": "pavement_tiles", "tileMeters": 4.0, "role": "sidewalks and paved lots"},
    {"index": 3, "material": "urban_soil", "tileMeters": 4.0, "role": "bare urban soil and vacant lots"},
    {"index": 4, "material": "grass_lawn", "tileMeters": 3.0, "role": "parks, medians and verges"},
    {"index": 5, "material": "gravel_urban", "tileMeters": 3.0, "role": "gravel yards"},
    {"index": 6, "material": "asphalt_patched", "tileMeters": 6.0, "role": "old patched asphalt"},
    {"index": 7, "material": "concrete_weathered", "tileMeters": 5.0, "role": "weathered industrial concrete"},
]

SOILS = [
    {"layer": 0, "id": "asphalt", "traction": 0.85, "sinkageCm": 0.0, "dust": 0.05, "bearing": "very high"},
    {"layer": 1, "id": "concrete_slab", "traction": 0.8, "sinkageCm": 0.0, "dust": 0.05, "bearing": "very high"},
    {"layer": 2, "id": "paving", "traction": 0.75, "sinkageCm": 0.0, "dust": 0.05, "bearing": "very high"},
    {"layer": 3, "id": "urban_fill_soil", "traction": 0.5, "sinkageCm": 3.0, "dust": 0.6, "bearing": "medium"},
    {"layer": 4, "id": "lawn", "traction": 0.45, "sinkageCm": 2.0, "dust": 0.0, "bearing": "medium"},
    {"layer": 5, "id": "gravel", "traction": 0.6, "sinkageCm": 1.5, "dust": 0.3, "bearing": "high"},
    {"layer": 6, "id": "patched_asphalt", "traction": 0.78, "sinkageCm": 0.0, "dust": 0.1, "bearing": "very high"},
    {"layer": 7, "id": "weathered_concrete", "traction": 0.76, "sinkageCm": 0.0, "dust": 0.15, "bearing": "very high"},
]

GEOLOGY = {
    "dipPerMetre": [0.0, 0.0],
    "noiseMeters": 1.0,
    "strata": [
        {"id": "dense_sand", "top": 2.0, "color": "#bfa878", "hardness": 0.4},
        {"id": "stiff_clay", "top": 11.0, "color": "#7a6450", "hardness": 0.3},
        {"id": "made_ground_fill", "top": 400.0, "color": "#8c8478", "hardness": 0.2},
    ],
    "surficial": ["made ground", "pavement layers"],
    "evidence": "INTERPRETED generic urban ground model.",
}

DEFAULTS = {
    "id": "modern-city", "version": "1.0.0", "kind": "master",
    "title": {"en": "Modern Urban Master Environment", "ar": "البيئة الحضرية الحديثة الرئيسية"},
    "extent": 4096.0, "spacing": 2.0, "macro_spacing": 8.0, "splat": 2049, "seed": 2006,
    "rotation_deg": 12.0, "arterial": 512.0, "block": 128.0, "towers": 1.0, "density": 1.0, "parks": 0.07,
    "lanes": 0.3, "port": False, "industrial": True, "refined_urban": False, "district_warp": False,
}

ZONES = {
    "cbd": ["bld_office_a", "bld_office_b", "bld_com_mid_a", "bld_admin_a", "bld_res_high_a", "bld_parking_a"],
    "mid": ["bld_res_mid_a", "bld_res_mid_b", "bld_res_high_a", "bld_com_mid_a", "bld_res_low_b"],
    "low": ["bld_res_low_a", "bld_res_low_b", "res_villa_a", "bld_res_low_a", "bld_com_low_a"],
    "commercial": ["bld_com_low_a", "bld_com_mid_a", "bld_res_mid_a", "bld_admin_a"],
}

ROAD_CLASSES = {
    "highway": ("asphalt", 18.0, 2.0, False, True),
    "arterial": ("asphalt", 14.0, 3.5, True, True),
    "boulevard": ("asphalt", 16.0, 4.0, True, True),
    "street": ("asphalt_old", 8.0, 2.4, True, True),
    "lane": ("asphalt_old", 4.6, 1.0, False, False),
}


def local_street_intervals(lines, rng):
    """Keep local street sections between arterial corridors, ending at through streets."""
    arterials = [position for position, kind in lines if kind == "arterial"]
    intervals = [(a - 18.0, b + 18.0) for a, b in zip(arterials, arterials[1:])]
    if not intervals:
        return []
    selected = [interval for interval in intervals if rng.random() < 0.58]
    if not selected:
        selected = [intervals[int(rng.integers(len(intervals)))]]
    merged = []
    for start, end in selected:
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], end)
        else:
            merged.append((start, end))
    return merged


def district_coordinates(u, v):
    """Smooth, shared deformation for streets and their surrounding lots."""
    return (
        u + 70.0 * math.sin(v / 430.0) + 25.0 * math.sin((u + v) / 700.0),
        v + 65.0 * math.sin(u / 500.0) + 25.0 * math.sin((u - v) / 750.0),
    )


def _place_clearance_asset(occupancy, asset, x, z, rotation=0.0, max_distance=128.0):
    width, depth, _ = ASSETS[asset][1]
    position = occupancy.find_free(x, z, width, depth, rotation, max_distance=max_distance, step=4.0, grow=1.0)
    if position is None:
        raise RuntimeError(f"No road-clear placement found for {asset}")
    occupancy.mark(position[0], position[1], width, depth, rotation, grow=1.5)
    return position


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
    rng = np.random.default_rng(seed)
    factor = int(round(p["macro_spacing"] / p["spacing"]))
    macro = World(extent, p["macro_spacing"])
    mx, mz = macro.grid()
    base = 18.0 + mx * 0.0012 - mz * 0.0016 + 2.2 * fbm(mx / 1500.0, mz / 1500.0, seed + 1, 3) \
        + 9.0 * np.exp(-(((mx - 0.3 * extent) / (0.18 * extent)) ** 2 + ((mz + 0.28 * extent) / (0.16 * extent)) ** 2))
    shore = None
    if p["port"]:
        ds.sea_level = 0.0
        shore = -0.3 * extent
        seaward = smoothstep(shore + 40.0, shore - 60.0, mz)
        base = base * (1.0 - seaward) + (-9.0 - (shore - mz) * 0.01) * seaward
        base = np.where(mz > shore, np.maximum(base, 2.6), base)
    full = upsample_cubic(base.astype(np.float32), factor)
    del mx, mz

    theta = math.radians(p["rotation_deg"])
    cos_t, sin_t = math.cos(theta), math.sin(theta)

    def to_world(u, v):
        if p["district_warp"]:
            u, v = district_coordinates(u, v)
        return u * cos_t - v * sin_t, u * sin_t + v * cos_t

    limit = half - 14.0
    land_min_z = (shore + 70.0) if shore is not None else -limit

    def inside(x, z):
        return abs(x) <= limit and land_min_z <= z <= limit

    # ---- street lines in the rotated grid -----------------------------------------
    reach = extent * 0.75
    arterial_step = p["arterial"]
    block = p["block"]

    def line_positions():
        count = int(reach / block)
        ratio = max(1, int(round(arterial_step / block)))
        segments = int(math.ceil(count / ratio))
        result = []
        for segment in range(-segments, segments):
            start = segment * arterial_step
            result.append((start, "arterial"))
            subdivisions = int(np.clip(round(ratio + rng.uniform(-1.0, 1.0)), 3, 5))
            weights = rng.uniform(0.58, 1.42, subdivisions)
            for fraction in np.cumsum(weights[:-1]) / weights.sum():
                position = start + arterial_step * fraction
                if -reach < position < reach:
                    result.append((position, "street"))
        end = segments * arterial_step
        if end <= reach:
            result.append((end, "arterial"))
        return sorted(result)

    u_lines = line_positions()
    v_lines = line_positions()
    wobble_u = [rng.uniform(0, math.tau) for _ in u_lines]
    wobble_v = [rng.uniform(0, math.tau) for _ in v_lines]

    def u_line_point(index, v):
        position, kind = u_lines[index]
        return position + (12.0 * math.sin(v / 260.0 + wobble_u[index]) if kind == "arterial" else 0.0)

    def v_line_point(index, u):
        position, kind = v_lines[index]
        return position + (12.0 * math.sin(u / 260.0 + wobble_v[index]) if kind == "arterial" else 0.0)

    step = 4.0
    roads = []
    road_specs = []

    def add_road(road_id, kind, points, name):
        runs = []
        current = []
        for point in points:
            if inside(point[0], point[1]):
                current.append(point)
            else:
                if len(current) > 6:
                    runs.append(current)
                current = []
        if len(current) > 6:
            runs.append(current)
        for number, run in enumerate(runs):
            surface, width, sidewalk, has_walk, markings = ROAD_CLASSES[kind]
            pts = resample(run, step)
            elev = _gauss1d(np.asarray(world.sample(full, pts[:, 0], pts[:, 1]), dtype=np.float64), 12.0)
            road = Road(f"{road_id}-{number}" if len(runs) > 1 else road_id, kind, surface, width, sidewalk, pts, elev,
                        name=name, markings=markings, lanes=4 if width > 12 else 2)
            road.extra = {"sidewalk": has_walk, "curbHeight": 0.15 if has_walk else 0.0}
            roads.append(road)
            road_specs.append((road, kind))

    samples = np.arange(-reach, reach + step, step)
    u_sections = {}
    for index, (position, kind) in enumerate(u_lines):
        if p["refined_urban"] and kind == "street":
            u_sections[index] = local_street_intervals(v_lines, rng)
            for section, (start, end) in enumerate(u_sections[index]):
                segment = np.linspace(start, end, max(2, int(math.ceil((end - start) / step)) + 1))
                add_road(f"{kind}-ns-{index}-section-{section}", kind,
                         [to_world(u_line_point(index, v), v) for v in segment], f"Street NS {index}")
        else:
            add_road(f"{kind}-ns-{index}", kind, [to_world(u_line_point(index, v), v) for v in samples],
                     f"{'Avenue' if kind == 'arterial' else 'Street'} NS {index}")
    for index, (position, kind) in enumerate(v_lines):
        add_road(f"{kind}-ew-{index}", kind, [to_world(u, v_line_point(index, u)) for u in samples],
                 f"{'Avenue' if kind == 'arterial' else 'Street'} EW {index}")
    diagonal = [(-limit + (2 * limit) * t, (-0.62 + 1.2 * t) * limit + 60.0 * math.sin(t * 5.0)) for t in np.linspace(0, 1, 500)]
    add_road("boulevard-diagonal", "boulevard", diagonal, "Diagonal boulevard")
    highway_z = limit - 70.0
    add_road("ring-highway", "highway", [(x, highway_z + 26.0 * math.sin(x / 700.0)) for x in np.arange(-limit, limit, step)],
             "Ring highway")
    lane_count = 0
    for i in range(len(u_lines) - 1):
        for j in range(len(v_lines) - 1):
            cu = (u_lines[i][0] + u_lines[i + 1][0]) / 2
            cv = (v_lines[j][0] + v_lines[j + 1][0]) / 2
            cx, cz = to_world(cu, cv)
            if not inside(cx, cz) or rng.random() > p["lanes"] or math.hypot(cx, cz) < 500:
                continue
            if p["district_warp"]:
                start = v_line_point(j, cu)
                end = v_line_point(j + 1, cu)
                samples_lane = np.linspace(start, end, max(2, int(math.ceil((end - start) / step)) + 1))
                pts = [to_world(cu, v) for v in samples_lane]
            elif rng.random() < 0.5:
                pts = [to_world(cu, v) for v in np.arange(v_lines[j][0] + 5, v_lines[j + 1][0] - 5, step)]
            else:
                pts = [to_world(u, cv) for u in np.arange(u_lines[i][0] + 5, u_lines[i + 1][0] - 5, step)]
            add_road(f"lane-{lane_count}", "lane", pts, f"Lane {lane_count}")
            lane_count += 1

    # ---- junctions ------------------------------------------------------------------
    junctions = []
    centre_i = min(range(len(u_lines)), key=lambda k: abs(u_lines[k][0]))
    centre_j = min(range(len(v_lines)), key=lambda k: abs(v_lines[k][0]))
    for i, (_, kind_u) in enumerate(u_lines):
        for j, (_, kind_v) in enumerate(v_lines):
            u = u_lines[i][0]
            v = v_lines[j][0]
            for _ in range(3):
                u = u_line_point(i, v)
                v = v_line_point(j, u)
            if i in u_sections and not any(start <= v <= end for start, end in u_sections[i]):
                continue
            x, z = to_world(u, v)
            if not inside(x, z):
                continue
            both = kind_u == "arterial" and kind_v == "arterial"
            offset_u = abs(u_lines[i][0] - u_lines[centre_i][0])
            offset_v = abs(v_lines[j][0] - v_lines[centre_j][0])
            outer_roundabout = (
                math.isclose(offset_u, 2 * arterial_step, abs_tol=0.1)
                and math.isclose(offset_v, 2 * arterial_step, abs_tol=0.1)
            )
            roundabout = both and ((i == centre_i and j == centre_j) or outer_roundabout)
            width = max(ROAD_CLASSES[kind_u][1], ROAD_CLASSES[kind_v][1])
            junctions.append({"x": round(x, 2), "z": round(z, 2), "y": 0.0, "radius": 24.0 if roundabout else width / 2 + 1.5,
                              "kind": "roundabout" if roundabout else ("signal" if both else "cross"),
                              "heading": round(theta, 4)})

    # ---- occupancy, sites, carving -----------------------------------------------------
    occupancy = Occupancy(extent, 2.0)
    for road, kind in road_specs:
        reach_r = road.width / 2 + road.shoulder + 1.0
        for px, pz in road.pts[::2]:
            occupancy.mark(px, pz, reach_r * 2, reach_r * 2, 0.0)
    for junction in junctions:
        if junction["kind"] == "roundabout":
            occupancy.mark(junction["x"], junction["z"], 60.0, 60.0, 0.0)
    sites = []
    if p["industrial"]:
        sites.append(kits.Site("industrial", 0.33 * extent, 0.24 * extent, theta, name=f"{ds.id}-industrial"))
    if p["port"]:
        sites.append(kits.Site("harbor", -0.05 * extent, shore + 6.0, 0.0, name=f"{ds.id}-port", level=2.6))
    full, pads = kits.prepare(ds, full, sites, falloff=20.0)
    for site in sites:
        width, depth = site.layout["pad"]
        ox, oz = site.layout.get("pad_offset", (0.0, 0.0))
        cx, cz = site.to_world(ox, oz)
        occupancy.mark(cx, cz, width + 20.0, depth + 20.0, site.rotation)
    if p["port"]:
        x, z = world.grid()
        port = sites[-1]
        from ..raster import blur, polygon_mask
        basin = polygon_mask(world, [port.to_world(lx, lz) for lx, lz in ((-170, -4), (170, -4), (230, -190), (-230, -190))])
        soft = blur(basin.astype(np.float32), 3.0)
        full = np.where(soft > 0.02, np.minimum(full, full * (1.0 - soft) - 6.0 * soft), full)
        full = np.where(polygon_mask(world, [port.to_world(lx, lz) for lx, lz in ((-142, -9), (142, -9), (142, 4), (-142, 4))]), 2.6, full)
        for _, lx, lz, _ in port.layout["seabed"]:
            bx, bz = port.to_world(lx, lz)
            full = np.maximum(full, -7.0 + np.exp(-(((x - bx) / 9.0) ** 2 + ((z - bz) / 9.0) ** 2)) * 6.4)
        del x, z
    kit_roads = [road for road in kits.site_roads(ds, full, sites)]
    for road in kit_roads:
        road.extra = {"sidewalk": False, "curbHeight": 0.0}
    all_roads = roads + kit_roads
    road_safe_placements = bool(p.get("road_safe_placements", False))
    kit_placement_occupancy = None
    if road_safe_placements:
        for road in kit_roads:
            occupancy.mark_road(road)
        kit_placement_occupancy = Occupancy(extent, 2.0)
        for road in all_roads:
            kit_placement_occupancy.mark_road(road)
    log(f"{ds.id}: carving {len(all_roads)} streets, {sum(r.length() for r in all_roads) / 1000.0:.1f} km")
    full, road_dist = carve(world, full, all_roads, max_blend=7.0, min_blend=2.5, blend_per_metre=3.0)
    ds.roads = all_roads
    for junction in junctions:
        junction["y"] = round(float(world.sample(full, junction["x"], junction["z"])) + 0.15, 3)

    # ---- blocks and buildings -------------------------------------------------------------
    log(f"{ds.id}: zoning blocks and placing buildings")
    placer = Placer(ds)
    n = world.n
    ground = {name: np.zeros((n, n), dtype=np.float32) for name in ("paved", "lawn", "soil", "concrete", "asphalt", "old", "gravel")}
    block_zones = []
    building_count = 0

    def zone_of(cx, cz):
        radial = math.hypot(cx, cz)
        noise = float(fbm(np.array([cx / 900.0]), np.array([cz / 900.0]), seed + 9, 2)[0])
        if radial < 620 + noise * 250:
            return "cbd"
        if radial < 1350 + noise * 300:
            return "mid" if noise > -0.25 else "commercial"
        return "low"

    for i in range(len(u_lines) - 1):
        for j in range(len(v_lines) - 1):
            u0 = u_lines[i][0] + ROAD_CLASSES[u_lines[i][1]][1] / 2 + ROAD_CLASSES[u_lines[i][1]][2] + 14.0 * (u_lines[i][1] == "arterial")
            u1 = u_lines[i + 1][0] - ROAD_CLASSES[u_lines[i + 1][1]][1] / 2 - ROAD_CLASSES[u_lines[i + 1][1]][2] - 14.0 * (u_lines[i + 1][1] == "arterial")
            v0 = v_lines[j][0] + ROAD_CLASSES[v_lines[j][1]][1] / 2 + ROAD_CLASSES[v_lines[j][1]][2] + 14.0 * (v_lines[j][1] == "arterial")
            v1 = v_lines[j + 1][0] - ROAD_CLASSES[v_lines[j + 1][1]][1] / 2 - ROAD_CLASSES[v_lines[j + 1][1]][2] - 14.0 * (v_lines[j + 1][1] == "arterial")
            if u1 - u0 < 30 or v1 - v0 < 30:
                continue
            cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
            cx, cz = to_world(cu, cv)
            if not inside(cx, cz) or abs(cx) > limit - 60 or cz > highway_z - 70 or cz < land_min_z + 40:
                continue
            if not occupancy.free(cx, cz, 20.0, 20.0, theta):
                continue
            zone = zone_of(cx, cz)
            roll = rng.random()
            width_b, depth_b = u1 - u0, v1 - v0
            if roll < p["parks"]:
                paint_rect(world, ground["lawn"], cx, cz, width_b, depth_b, theta, 1.0, soft=2.0)
                block_zones.append(("park", cx, cz))
                for _ in range(int(width_b * depth_b / 260.0)):
                    lu, lv = rng.uniform(u0 + 4, u1 - 4), rng.uniform(v0 + 4, v1 - 4)
                    tx, tz = to_world(lu, lv)
                    if occupancy.free(tx, tz, 3.0, 3.0, 0.0):
                        placer.add("tree_street_a" if rng.random() < 0.7 else "tree_broadleaf_a", tx, tz, rng.uniform(0, math.tau), rng.uniform(0.8, 1.3))
                for k in range(6):
                    bu, bv = rng.uniform(u0 + 6, u1 - 6), rng.uniform(v0 + 6, v1 - 6)
                    bx, bz = to_world(bu, bv)
                    placer.add("prop_bench_a", bx, bz, rng.uniform(0, math.tau))
                    placer.add("prop_bin_a", bx + 1.6, bz + 0.4, 0.0)
                occupancy.mark(cx, cz, width_b, depth_b, theta)
                continue
            if roll < p["parks"] + 0.035:
                paint_rect(world, ground["asphalt"], cx, cz, width_b, depth_b, theta, 1.0, soft=1.0)
                block_zones.append(("parking", cx, cz))
                stamp_rect(world, full, cx, cz, width_b, depth_b, theta, margin=0.0, blend=3.0)
                for row in np.arange(v0 + 9.0, v1 - 6.0, 17.0):
                    a = to_world(u0 + 5.0, row)
                    b = to_world(u1 - 5.0, row)
                    ds.decals.append({"type": "parking", "width": 5.0, "opacity": 0.85,
                                      "points": [[round(a[0] + (b[0] - a[0]) * t, 2), round(a[1] + (b[1] - a[1]) * t, 2)]
                                                 for t in np.linspace(0, 1, max(4, int((u1 - u0) / 4.0)))]})
                occupancy.mark(cx, cz, width_b, depth_b, theta)
                continue
            block_zones.append((zone, cx, cz))
            paint_rect(world, ground["old" if zone == "low" and rng.random() < 0.4 else "paved"], cx, cz, width_b, depth_b, theta,
                       1.0, soft=1.5)
            if zone == "low":
                paint_rect(world, ground["soil"], cx, cz, width_b * 0.5, depth_b * 0.5, theta, 0.9, soft=4.0)
            # perimeter lots: (edge origin in uv, direction, outward normal, edge length)
            edges = [((u0, v0), (1, 0), (0, -1), width_b), ((u1, v0), (0, 1), (1, 0), depth_b),
                     ((u1, v1), (-1, 0), (0, 1), width_b), ((u0, v1), (0, -1), (-1, 0), depth_b)]
            for (eu, ev), (du, dv), (nu, nv), length in edges:
                cursor = rng.uniform(1.0, 5.0)
                previous_asset = None
                while cursor < length - 8.0:
                    options = ZONES[zone]
                    if p["refined_urban"] and previous_asset is not None:
                        options = [option for option in options if option != previous_asset]
                    asset = options[int(rng.integers(0, len(options)))]
                    if zone == "cbd" and rng.random() > p["towers"]:
                        asset = "bld_com_mid_a"
                    if rng.random() > p["density"]:
                        cursor += 18.0
                        continue
                    scale = rng.uniform(0.88, 1.12) if p["refined_urban"] else 1.0
                    base_w, base_d, _ = ASSETS[asset][1]
                    w, d = base_w * scale, base_d * scale
                    if cursor + w > length - 1.0:
                        break
                    setback = rng.uniform(2.0, 9.0) if p["refined_urban"] else rng.uniform(1.5, 4.0)
                    lu = eu + du * (cursor + w / 2) - nu * (d / 2 + setback)
                    lv = ev + dv * (cursor + w / 2) - nv * (d / 2 + setback)
                    bx, bz = to_world(lu, lv)
                    wnx, wnz = nu * cos_t - nv * sin_t, nu * sin_t + nv * cos_t
                    rotation = math.atan2(wnx, wnz)
                    if occupancy.free(bx, bz, w, d, rotation, grow=1.0):
                        occupancy.mark(bx, bz, w, d, rotation, grow=1.5)
                        stamp_rect(world, full, bx, bz, w, d, rotation, margin=1.0, blend=3.0)
                        placer.add(asset, bx, bz, rotation, scale)
                        building_count += 1
                        previous_asset = asset
                    cursor += w + rng.uniform(2.0, 7.0)
            if zone == "cbd" and rng.random() < 0.3:
                placer.add("prop_kiosk_a", *to_world(u0 + 3.0, v0 + 3.0), theta)

    # ---- street furniture --------------------------------------------------------------------
    def clear_of_junction(x, z, margin=6.0):
        return all(math.hypot(x - junction["x"], z - junction["z"]) > junction["radius"] + margin for junction in near_junctions(x, z))

    grid = {}
    for junction in junctions:
        grid.setdefault((int(junction["x"] // 128), int(junction["z"] // 128)), []).append(junction)

    def near_junctions(x, z):
        result = []
        for gx in (-1, 0, 1):
            for gz in (-1, 0, 1):
                result += grid.get((int(x // 128) + gx, int(z // 128) + gz), [])
        return result

    for road, kind in road_specs:
        hw = road.width / 2
        if kind in ("arterial", "boulevard"):
            for side in (-1, 1):
                for x, z, heading in along_polyline(road.pts, 36.0, side * (hw + 0.9), start=10.0 if side > 0 else 28.0):
                    if clear_of_junction(x, z):
                        placer.add("prop_streetlight_a", x, z, heading + (math.pi / 2 if side > 0 else -math.pi / 2) + math.pi / 2)
                for x, z, heading in along_polyline(road.pts, 16.0, side * (hw + 2.4), start=4.0):
                    if clear_of_junction(x, z, 10.0) and rng.random() < 0.8:
                        placer.add("tree_street_a", x, z, rng.uniform(0, math.tau), rng.uniform(0.8, 1.15))
                for x, z, heading in along_polyline(road.pts, 420.0, side * (hw + 2.0), start=120.0):
                    if clear_of_junction(x, z, 14.0):
                        placer.add("prop_bus_shelter_a", x, z, heading + (math.pi / 2 if side < 0 else -math.pi / 2))
                        placer.add("prop_bench_a", x + 4.0 * math.sin(heading), z + 4.0 * math.cos(heading), heading + math.pi / 2)
                        placer.add("prop_bin_a", x - 3.2 * math.sin(heading), z - 3.2 * math.cos(heading), 0.0)
                for x, z, heading in along_polyline(road.pts, 150.0, side * (hw + 0.6), start=70.0):
                    if clear_of_junction(x, z):
                        placer.add("prop_hydrant_a", x, z, heading)
        elif kind == "street":
            for x, z, heading in along_polyline(road.pts, 48.0, hw + 0.7, start=20.0):
                if clear_of_junction(x, z):
                    placer.add("prop_streetlight_a", x, z, heading + math.pi)
            for x, z, heading in along_polyline(road.pts, 26.0, -(hw + 1.4), start=9.0):
                if clear_of_junction(x, z, 8.0) and rng.random() < 0.55:
                    placer.add("tree_street_a", x, z, rng.uniform(0, math.tau), rng.uniform(0.7, 1.0))
            for x, z, heading in along_polyline(road.pts, 230.0, 0.0, start=115.0):
                if clear_of_junction(x, z, 20.0) and rng.random() < 0.35:
                    placer.add("prop_speed_bump_a", x - 1.9 * math.cos(heading), z + 1.9 * math.sin(heading), heading)
                    placer.add("prop_speed_bump_a", x + 1.9 * math.cos(heading), z - 1.9 * math.sin(heading), heading)
        elif kind == "lane":
            for x, z, heading in along_polyline(road.pts, 40.0, hw + 0.5, start=12.0):
                placer.add("prop_utility_pole_a", x, z, heading)
        elif kind == "highway":
            for x, z, heading in along_polyline(road.pts, 44.0, hw + 1.2, start=10.0):
                placer.add("prop_streetlight_a", x, z, heading + math.pi)
        if kind != "lane":
            for x, z, heading in along_polyline(road.pts, 64.0, hw * 0.45, start=30.0):
                if clear_of_junction(x, z, 3.0):
                    placer.add("prop_manhole_a", x, z, 0.0)
            for x, z, heading in along_polyline(road.pts, 44.0, hw - 0.35, start=14.0):
                if clear_of_junction(x, z, 3.0):
                    placer.add("prop_drain_a", x, z, heading + math.pi / 2)
    for junction in junctions:
        if junction["kind"] == "signal":
            for k in range(4):
                a = theta + math.pi / 4 + k * math.pi / 2
                r = junction["radius"] + 1.2
                placer.add("prop_traffic_light_a", junction["x"] + math.cos(a) * r, junction["z"] + math.sin(a) * r,
                           -a + math.pi * 0.75)
            for k in range(4):
                a = theta + k * math.pi / 2
                r = junction["radius"] + 3.0
                cx, cz = junction["x"] + math.cos(a) * r, junction["z"] + math.sin(a) * r
                ds.decals.append({"type": "crosswalk", "width": 3.0, "opacity": 0.9,
                                  "points": [[round(cx - math.sin(a) * t, 2), round(cz + math.cos(a) * t, 2)]
                                             for t in np.arange(-junction["radius"] + 2.0, junction["radius"] - 1.9, 2.0)]})
        if junction["kind"] == "roundabout":
            for k in range(6):
                a = k * math.tau / 6
                placer.add("tree_palm_date_a", junction["x"] + math.cos(a) * 7.0, junction["z"] + math.sin(a) * 7.0, a, 0.9)
            placer.add("prop_planter_a", junction["x"], junction["z"], 0.0, 1.6)
            for k in range(8):
                a = k * math.tau / 8
                placer.add("prop_sign_a", junction["x"] + math.cos(a) * 26.5, junction["z"] + math.sin(a) * 26.5, -a)
    line = np.linspace(0.02, 0.98, int(extent / 300.0))
    for t in line:
        px = -half + extent * t
        if abs(px) < limit:
            placer.add("inf_pylon_a", px, min(half - 12.0, highway_z + 62.0), 0.0)
    tower_x, tower_z = -0.36 * extent, 0.33 * extent
    if road_safe_placements:
        tower_x, tower_z = _place_clearance_asset(occupancy, "inf_water_tower_a", tower_x, tower_z)
    placer.add("inf_water_tower_a", tower_x, tower_z, 0.0)
    placer.flush()
    kits.populate(ds, full, sites, placement_occupancy=kit_placement_occupancy)
    # Lots were levelled after the first carve; restore the exact street platforms.
    full, road_dist = carve(world, full, all_roads, max_blend=7.0, min_blend=2.5, blend_per_metre=3.0)
    ds.height = full.astype(np.float32)

    # ---- ground layers -----------------------------------------------------------------------
    on_road = (road_dist < 0.0).astype(np.float32)
    verge = ((road_dist >= 0.0) & (road_dist < 3.0)).astype(np.float32)
    splat = np.zeros((n, n, 8), dtype=np.float32)
    splat[..., 0] = on_road * 1.5 + ground["asphalt"] * 1.3
    splat[..., 1] = pads * 0.9 + ground["concrete"]
    splat[..., 2] = ground["paved"] * (1.0 - ground["soil"] * 0.8) + verge * 0.6
    splat[..., 3] = 0.12 + ground["soil"]
    splat[..., 4] = ground["lawn"] * 1.4
    splat[..., 5] = ground["gravel"]
    splat[..., 6] = ground["old"]
    splat[..., 7] = pads * 0.5
    ds.splat = splat
    ds.layers = LAYERS
    ds.soils = SOILS
    ds.geology = GEOLOGY
    ds.moisture = np.clip(ground["lawn"] * 0.35, 0.0, 1.0)
    ds.vegetation = np.clip(ground["lawn"], 0.0, 1.0)
    ds.micro = [
        {"asset": "grass_clump_a", "group": "grass", "cellMeters": 6.0, "radius": 30.0, "maxDensity": 0.4,
         "layerDensity": [[4, 0.4]], "scale": [0.6, 1.2], "sink": 0.0},
        {"asset": "weed_wild_a", "group": "vegetation", "cellMeters": 8.0, "radius": 28.0, "maxDensity": 0.03,
         "layerDensity": [[3, 0.03]], "scale": [0.5, 1.1], "sink": 0.0},
    ]
    for road, kind in road_specs:
        if kind in ("street", "lane") and rng.random() < 0.25:
            start_index = int(rng.integers(0, max(1, len(road.pts) - 30)))
            ds.decals.append({"type": "cracks", "width": road.width * 0.8, "opacity": 0.8,
                              "points": [[round(float(px), 2), round(float(pz), 2)] for px, pz in road.pts[start_index:start_index + 30]]})

    def pick(zone):
        candidates = [item for item in block_zones if item[0] == zone]
        return candidates[len(candidates) // 2] if candidates else None

    zones = [{"id": "city-centre", "type": "central roundabout and CBD", "x": 0.0, "z": 0.0, "radius": 500.0}]
    for zone, label in (("cbd", "office and commercial towers"), ("mid", "mid-rise residential"), ("low", "low-rise residential"),
                        ("park", "park"), ("parking", "surface parking")):
        found = pick(zone)
        if found:
            zones.append({"id": zone, "type": label, "x": found[1], "z": found[2], "radius": 260.0})
    zones.append({"id": "highway", "type": "ring highway", "x": 0.0, "z": highway_z, "radius": 400.0})
    zones += [{"id": site.name, "type": f"{site.layout['category']} kit", "x": site.x, "z": site.z, "radius": 350.0} for site in sites]
    for zone in zones:
        zone["y"] = round(float(world.sample(ds.height, zone["x"], zone["z"])), 2)
    ds.zones = zones
    centre = next(junction for junction in junctions if junction["kind"] == "roundabout") if any(
        junction["kind"] == "roundabout" for junction in junctions) else junctions[len(junctions) // 2]
    ds.features = {"spawn": {"x": centre["x"] + 40.0, "z": centre["z"] + 6.0}, "junctions": junctions, "palette": None,
                   "buildingCount": building_count,
                   "highestPoint": {"y": round(float(ds.height.max()), 2)},
                   "lowestPoint": {"y": round(float(ds.height.min()), 2)}}
    ds.atmosphere = {"preset": "haze", "windSpeed": 3.0, "windDirectionDeg": 330.0}
    ds.notes = ["Synthetic INTERPRETED city plan; not a real city.", "Building ids are generic archetypes."]
    log(f"{ds.id}: {building_count} buildings, {len(junctions)} junctions, {len(ds.decals)} decals")
    return ds


VARIANTS = {
    "city-egyptian-modern": {"title": {"en": "Modern Egyptian-style city district", "ar": "حي مدينة مصرية حديثة"},
                             "towers": 0.35, "density": 1.0, "lanes": 0.5, "parks": 0.04, "rotation_deg": 8.0,
                             "seed": 5101},
    "city-port": {"title": {"en": "Port city district", "ar": "حي مدينة ميناء"}, "port": True, "towers": 0.4,
                  "industrial": True, "rotation_deg": 0.0, "seed": 5102},
    "city-dense": {"title": {"en": "Dense urban core", "ar": "مركز حضري كثيف"}, "towers": 1.0, "density": 1.0,
                   "block": 96.0, "arterial": 384.0, "parks": 0.03, "lanes": 0.6, "industrial": False, "seed": 5103},
}


def variant_params(variant_id):
    params = {"id": variant_id, "kind": "variant", "variantOf": "modern-city", "extent": 2048.0, "spacing": 2.0,
              "macro_spacing": 8.0, "splat": 1025, "version": "1.0.0"}
    params.update(VARIANTS[variant_id])
    return params
