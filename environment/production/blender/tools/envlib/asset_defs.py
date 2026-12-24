"""Procedural generators for every library asset (three LODs each).

Each generator returns a ``Mesh`` already fitted to the catalogue size from
``assets_spec``.  Geometry is generic production art: nothing here reproduces
a specific real building, vehicle, plant species or installation.
"""

import math

from mathutils import Vector

from .assets_spec import ASSETS
from .modeling import TAU, Mesh, move, rng, rot_x, rot_y, rot_z

GENERATORS = {}
NO_FOUNDATION = {"hst_quay_a", "prt_quay_a", "inf_culvert_a", "inf_bridge_a", "mil_berm_a", "prt_jetty_a", "hst_stairs_a",
                 "hst_arch_a", "mil_tent_a", "mil_watchtower_a", "inf_water_tower_a", "prt_crane_a", "apt_revetment_a"}
FOUNDATION = {"stone_masonry": "stone_weathered", "stone_weathered": "stone_weathered", "plaster_lime": "stone_masonry",
              "plaster_weathered": "stone_masonry", "mudbrick": "mudbrick", "brick_fired": "brick_fired"}


def asset(*ids):
    def register(function):
        for asset_id in ids:
            GENERATORS[asset_id] = function
        return function
    return register


def seed_of(asset_id):
    return sum(ord(c) * (i + 3) for i, c in enumerate(asset_id)) % 9973


def build(asset_id, lod):
    category, size, _, material = ASSETS[asset_id]
    mesh = GENERATORS[asset_id](asset_id, size, lod, material, rng(seed_of(asset_id)))
    if category in ("rock", "shrub", "tree", "micro"):
        mesh.fit(size)
    elif category == "building" and asset_id not in NO_FOUNDATION:
        # Foundation skirt below the floor line so buildings never float on sloping ground.
        mesh.box((size[0], size[1], 2.2), (0, 0, -1.1), FOUNDATION.get(material, "concrete_cast"), skip=("top", "bottom"))
    return mesh


# ===========================================================================
# rocks
# ===========================================================================
@asset("rock_boulder_a", "rock_boulder_b", "rock_boulder_c", "rock_coastal_a", "rock_seabed_a")
def boulder(asset_id, size, lod, material, r):
    m = Mesh()
    smooth = "coastal" in asset_id or "seabed" in asset_id
    m.blob(1.0, (0, 0, 0), material, (3, 2, 1)[lod], rough=0.2 if smooth else 0.36, seed=seed_of(asset_id),
           flatten=-0.5)
    return m


@asset("rock_slab_a", "rock_coastal_b")
def slab(asset_id, size, lod, material, r):
    m = Mesh()
    m.blob(1.0, (0, 0, 0), material, (3, 2, 1)[lod], squash=(1.0, 0.72, 0.34), rough=0.3, seed=seed_of(asset_id),
           flatten=-0.2)
    step = 0.09
    m.verts = [(x, y, round(z / step) * step * 0.75 + z * 0.25) for x, y, z in m.verts]
    return m


@asset("rock_outcrop_a")
def outcrop(asset_id, size, lod, material, r):
    m = Mesh()
    for i in range((6, 4, 2)[lod]):
        radius = r.uniform(0.45, 1.0)
        m.blob(radius, (r.uniform(-0.9, 0.9), r.uniform(-0.6, 0.6), radius * 0.45), material, (2, 1, 1)[lod],
               squash=(1.0, r.uniform(0.7, 1.0), r.uniform(0.8, 1.5)), rough=0.4, seed=i * 3.7 + 1, flatten=-0.6)
    return m


@asset("rock_rubble_a", "rock_pebbles_a")
def rubble(asset_id, size, lod, material, r):
    m = Mesh()
    pebbles = "pebbles" in asset_id
    for i in range((12, 7, 4)[lod]):
        radius = r.uniform(0.08, 0.2) if pebbles else r.uniform(0.12, 0.34)
        angle = r.uniform(0, TAU)
        distance = math.sqrt(r.random()) * 0.9
        m.blob(radius, (math.cos(angle) * distance, math.sin(angle) * distance, radius * 0.35), material,
               0 if pebbles or lod else 1, squash=(1.0, r.uniform(0.6, 1.0), r.uniform(0.45, 0.8)), rough=0.3,
               seed=i * 2.3 + 5, flatten=-0.5)
    return m


@asset("coral_head_a")
def coral(asset_id, size, lod, material, r):
    m = Mesh()
    m.blob(1.0, (0, 0, 0), material, (3, 2, 1)[lod], squash=(1, 1, 0.7), rough=0.22, seed=4.0, flatten=-0.3,
           frequency=4.5)
    return m


@asset("prt_breakwater_a")
def breakwater(asset_id, size, lod, material, r):
    m = Mesh()
    for i in range((11, 6, 3)[lod]):
        cube = r.uniform(1.4, 2.0)
        matrix = move(r.uniform(-3.4, 3.4), r.uniform(-2.5, 2.5), r.uniform(0.6, 2.4)) @ rot_z(r.uniform(0, TAU)) \
            @ rot_x(r.uniform(-0.5, 0.5)) @ rot_y(r.uniform(-0.5, 0.5))
        m.box((cube, cube, cube), (0, 0, 0), material, matrix)
    return m.fit(size)


# ===========================================================================
# vegetation
# ===========================================================================
def unit(yaw, spread):
    return Vector((math.cos(yaw) * math.sin(spread), math.sin(yaw) * math.sin(spread), math.cos(spread)))


@asset("shrub_desert_a", "shrub_desert_b")
def twig_shrub(asset_id, size, lod, material, r):
    m = Mesh()
    for i in range((44, 16, 6)[lod]):
        yaw = r.uniform(0, TAU)
        direction = unit(yaw, r.uniform(0.2, 1.2))
        length = r.uniform(0.55, 1.0)
        p0 = Vector((r.uniform(-0.06, 0.06), r.uniform(-0.06, 0.06), 0.0))
        p1 = p0 + direction * length * 0.55
        p2 = p1 + (direction + Vector((0, 0, -0.3))).normalized() * length * 0.45
        m.tube([p0, p1, p2], [0.022, 0.013, 0.004], 3, "veg_twig", caps=False)
        if lod < 2:
            for k in range(2 if lod else 4):
                at = p1 + (p2 - p1) * r.random()
                m.card(at, 0.1, 0.08, r.uniform(0, TAU), r.uniform(-0.6, 0.6), "veg_leaf_grey")
    return m


def canopy(m, r, lod, centre, radius, leaf, count, squash=(1.0, 1.0, 0.7), cards=24):
    for i in range(count):
        yaw = r.uniform(0, TAU)
        direction = unit(yaw, r.uniform(0, math.pi))
        distance = r.random() ** 0.6
        position = (centre[0] + direction.x * radius[0] * distance, centre[1] + direction.y * radius[1] * distance,
                    centre[2] + direction.z * radius[2] * distance)
        size = max(radius) * r.uniform(0.3, 0.5) * (1.0 if lod == 0 else 1.25)
        m.blob(size, position, leaf, 1 if lod == 0 else 0, squash=squash, rough=0.3, seed=i * 1.9 + 2)
        if lod == 0:
            for _ in range(cards // max(count, 1) + 1):
                offset = unit(r.uniform(0, TAU), r.uniform(0.2, 2.6)) * size * 0.95
                m.card((position[0] + offset.x, position[1] + offset.y, position[2] + offset.z * squash[2]),
                       size * 0.5, size * 0.4, r.uniform(0, TAU), r.uniform(-1.2, 1.2), leaf)


@asset("shrub_tamarisk_a", "bush_hedge_a")
def bush(asset_id, size, lod, material, r):
    m = Mesh()
    for i in range((7, 4, 0)[lod]):
        direction = unit(r.uniform(0, TAU), r.uniform(0.2, 0.8))
        m.tube([(0, 0, 0), tuple(direction * 0.45), tuple(direction * 0.8 + Vector((0, 0, 0.1)))],
               [0.05, 0.035, 0.015], 4, "veg_twig", caps=False)
    canopy(m, r, lod, (0, 0, 0.62), (0.75, 0.75, 0.4), material, (16, 7, 3)[lod])
    return m


@asset("tree_acacia_a", "tree_broadleaf_a", "tree_eucalyptus_a", "tree_street_a")
def tree(asset_id, size, lod, material, r):
    m = Mesh()
    shape = {"tree_acacia_a": ("umbrella", 0.62), "tree_broadleaf_a": ("round", 0.4),
             "tree_eucalyptus_a": ("column", 0.42), "tree_street_a": ("round", 0.45)}[asset_id]
    trunk_top = shape[1]
    lean = (r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05))
    sides = (8, 6, 4)[lod]
    points = [(lean[0] * t * 2, lean[1] * t * 2, trunk_top * t) for t in (0.0, 0.3, 0.65, 1.0)]
    base = 0.035 if shape[0] == "column" else 0.05
    m.tube(points, [base * 1.3, base, base * 0.85, base * 0.7], sides, "veg_bark")
    top = Vector(points[-1])
    if shape[0] == "umbrella":
        centre, radius, squash = (0, 0, 0.86), (0.5, 0.5, 0.1), (1.0, 1.0, 0.45)
    elif shape[0] == "column":
        centre, radius, squash = (0, 0, 0.72), (0.17, 0.17, 0.26), (1.0, 1.0, 1.25)
    else:
        centre, radius, squash = (0, 0, 0.7), (0.42, 0.42, 0.26), (1.0, 1.0, 0.8)
    for i in range((6, 4, 0)[lod]):
        yaw = TAU * i / 6 + r.uniform(-0.3, 0.3)
        end = Vector((centre[0] + math.cos(yaw) * radius[0] * 0.7, centre[1] + math.sin(yaw) * radius[1] * 0.7,
                      centre[2] + r.uniform(-0.3, 0.2) * radius[2]))
        mid = top + (end - top) * 0.5 + Vector((0, 0, 0.04))
        m.tube([tuple(top), tuple(mid), tuple(end)], [base * 0.6, base * 0.4, base * 0.2], 5 if lod == 0 else 4,
               "veg_bark", caps=False)
    canopy(m, r, lod, centre, radius, material, (26, 11, 5)[lod], squash)
    return m


@asset("tree_palm_date_a")
def palm(asset_id, size, lod, material, r):
    m = Mesh()
    height = 0.8
    lean = r.uniform(0.02, 0.06)
    points = [(lean * t * t, 0.0, height * t) for t in [i / 7.0 for i in range(8)]]
    radii = [0.034 if i else 0.05 for i in range(8)]
    m.tube(points, radii, (8, 6, 4)[lod], "veg_bark")
    crown = Vector(points[-1])
    for i in range((22, 13, 7)[lod]):
        yaw = TAU * i / (22, 13, 7)[lod] + r.uniform(-0.15, 0.15)
        rise = r.uniform(-0.1, 1.0)
        length = r.uniform(0.3, 0.38)
        segments = (7, 4, 2)[lod]
        spine = []
        for k in range(segments + 1):
            t = k / segments
            out = length * t
            z = math.sin(rise) * length * t - 0.42 * length * t * t
            spine.append(crown + Vector((math.cos(yaw) * out * math.cos(rise * 0.6), math.sin(yaw) * out * math.cos(rise * 0.6), z)))
        if lod == 0:
            m.tube([tuple(p) for p in spine], [0.008] * len(spine), 3, "veg_twig", caps=False)
            for k in range(1, segments + 1):
                for sub in (0.0, 0.5):
                    at = spine[k - 1] + (spine[k] - spine[k - 1]) * sub
                    for side in (-1, 1):
                        m.blade(tuple(at), 0.085 * (1.1 - k / (segments + 1) * 0.6), 0.014, yaw + side * 1.25, 1.25,
                                material, segments=1, curl=0.5)
        else:
            side = Vector((-math.sin(yaw), math.cos(yaw), 0.0))
            verts = []
            for k, p in enumerate(spine):
                width = 0.07 * (1.0 - k / segments * 0.7)
                verts += [tuple(p - side * width - Vector((0, 0, 0.012))), tuple(p), tuple(p + side * width - Vector((0, 0, 0.012)))]
            faces = []
            for k in range(segments):
                a = k * 3
                faces += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
            m.add(verts, faces, material, True)
    return m


def tuft(m, r, count, length, width, material, spread=0.35, lean=(0.05, 0.6), segments=2):
    for _ in range(count):
        angle = r.uniform(0, TAU)
        distance = r.random() * spread
        m.blade((math.cos(angle) * distance, math.sin(angle) * distance, 0.0), length * r.uniform(0.6, 1.0), width,
                r.uniform(0, TAU), r.uniform(*lean), material, segments=segments)


@asset("grass_tuft_dry_a", "grass_clump_a", "grass_tall_a", "weed_wild_a", "seagrass_a")
def grass(asset_id, size, lod, material, r):
    m = Mesh()
    count = {"grass_tuft_dry_a": (16, 7, 4), "grass_clump_a": (20, 8, 4), "grass_tall_a": (18, 8, 4),
             "weed_wild_a": (10, 5, 3), "seagrass_a": (14, 6, 3)}[asset_id][lod]
    wide = 0.11 if asset_id == "weed_wild_a" else 0.045
    tuft(m, r, count, 1.0, wide, material, lean=(0.05, 0.75) if asset_id != "grass_tall_a" else (0.02, 0.35),
         segments=2 if lod == 0 else 1)
    return m


@asset("reed_a", "crop_wheat_a", "crop_maize_a", "crop_clover_a", "seaweed_kelp_a")
def stalks(asset_id, size, lod, material, r):
    m = Mesh()
    if asset_id == "crop_clover_a":
        for _ in range((26, 10, 5)[lod]):
            angle, distance = r.uniform(0, TAU), math.sqrt(r.random()) * 0.5
            m.card((math.cos(angle) * distance, math.sin(angle) * distance, r.uniform(0.05, 0.28)), 0.16, 0.14,
                   r.uniform(0, TAU), r.uniform(1.0, 1.5), material)
        return m
    count = {"reed_a": (14, 6, 3), "crop_wheat_a": (22, 9, 4), "crop_maize_a": (4, 3, 2),
             "seaweed_kelp_a": (6, 4, 2)}[asset_id][lod]
    for _ in range(count):
        angle, distance = r.uniform(0, TAU), math.sqrt(r.random()) * 0.42
        base = (math.cos(angle) * distance, math.sin(angle) * distance, 0.0)
        height = r.uniform(0.75, 1.0)
        yaw = r.uniform(0, TAU)
        m.blade(base, height, 0.03 if asset_id != "seaweed_kelp_a" else 0.16, yaw, r.uniform(0.02, 0.18), material,
                segments=(3, 2, 1)[lod], curl=0.25)
        tip = (base[0], base[1], height * 0.92)
        if asset_id == "crop_wheat_a" and lod < 2:
            m.box((0.025, 0.025, 0.14), (tip[0], tip[1], height * 0.95), "veg_crop_gold")
        if asset_id == "reed_a" and lod < 2:
            m.blob(0.05, tip, "veg_grass_dry", 0, squash=(0.6, 0.6, 2.2))
        if asset_id == "crop_maize_a":
            for k in range((6, 4, 2)[lod]):
                m.blade((base[0], base[1], height * (0.2 + 0.11 * k)), 0.42, 0.09, yaw + k * 2.4, 0.9, material,
                        segments=2 if lod == 0 else 1, curl=0.9)
    return m


# ===========================================================================
# urban props
# ===========================================================================
def pole(m, height, radius, material, sides=8, x=0.0, y=0.0, taper=0.7):
    m.cylinder(radius, radius * taper, 0.0, height, sides, material, (x, y))


@asset("prop_streetlight_a")
def streetlight(asset_id, size, lod, material, r):
    m = Mesh()
    sides = (8, 6, 4)[lod]
    pole(m, 8.6, 0.1, material, sides)
    m.box((2.2, 0.08, 0.08), (1.0, 0, 8.7), material)
    m.box((0.7, 0.26, 0.12), (2.0, 0, 8.62), material)
    if lod == 0:
        m.box((0.6, 0.2, 0.03), (2.0, 0, 8.55), "glass_window")
        m.cylinder(0.16, 0.14, 0.0, 0.5, sides, "concrete_cast")
    return m


@asset("prop_traffic_light_a")
def traffic_light(asset_id, size, lod, material, r):
    m = Mesh()
    sides = (8, 6, 4)[lod]
    pole(m, 5.4, 0.09, material, sides)
    m.box((3.4, 0.08, 0.08), (1.7, 0, 5.3), material)
    for x in (0.0, 3.2):
        m.box((0.32, 0.26, 0.95), (x, -0.16, 4.75), "metal_cast")
        if lod == 0:
            for k, z in enumerate((5.05, 4.75, 4.45)):
                m.cylinder(0.09, 0.09, -0.3, -0.29, 8, "glass_window", (x, z), matrix=rot_x(math.pi / 2))
    return m


@asset("prop_bench_a")
def bench(asset_id, size, lod, material, r):
    m = Mesh()
    for x in (-0.75, 0.75):
        m.box((0.08, 0.5, 0.45), (x, 0, 0.225), "metal_cast")
        m.box((0.08, 0.08, 0.45), (x, 0.22, 0.67), "metal_cast")
    slats = (5, 2, 1)[lod]
    for i in range(slats):
        m.box((1.8, 0.5 / slats * 0.8, 0.04), (0, -0.2 + 0.4 * (i + 0.5) / slats, 0.47), material)
    m.box((1.8, 0.04, 0.3), (0, 0.24, 0.75), material)
    return m


@asset("prop_bin_a", "prop_hydrant_a", "prop_bollard_a", "prt_bollard_a")
def post_prop(asset_id, size, lod, material, r):
    m = Mesh()
    sides = (10, 6, 4)[lod]
    radius = size[0] / 2.0
    if asset_id == "prop_bin_a":
        m.cylinder(radius * 0.85, radius, 0.05, size[2] * 0.9, sides, material)
        m.cylinder(radius * 1.05, radius * 1.05, size[2] * 0.9, size[2], sides, "metal_cast")
    elif asset_id == "prop_hydrant_a":
        m.cylinder(radius * 0.7, radius * 0.6, 0.0, size[2] * 0.75, sides, material)
        m.blob(radius * 0.65, (0, 0, size[2] * 0.82), material, 1 if lod == 0 else 0)
        m.cylinder(radius * 0.3, radius * 0.3, -radius, radius, 6, "metal_cast", (0, size[2] * 0.5),
                   matrix=rot_y(math.pi / 2))
    elif asset_id == "prt_bollard_a":
        m.cylinder(radius * 0.7, radius * 0.6, 0.0, size[2] * 0.7, sides, material)
        m.cylinder(radius, radius * 0.8, size[2] * 0.7, size[2], sides, material)
    else:
        m.cylinder(radius, radius * 0.85, 0.0, size[2], sides, material)
    return m


@asset("prop_bus_shelter_a", "prop_kiosk_a")
def shelter(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, h = size
    if asset_id == "prop_kiosk_a":
        m.box((w, d, h * 0.82), (0, 0, h * 0.41), material)
        m.box((w * 1.1, d * 1.5, 0.08), (0, -d * 0.2, h * 0.86), "fabric_canvas")
        m.box((w * 0.8, 0.04, h * 0.3), (0, -d / 2 - 0.02, h * 0.55), "glass_window")
        return m
    for x in (-w / 2 + 0.06, w / 2 - 0.06):
        for y in (-d / 2 + 0.06, d / 2 - 0.06):
            m.box((0.08, 0.08, h), (x, y, h / 2), material)
    m.box((w, d, 0.08), (0, 0, h - 0.04), material)
    m.box((w - 0.2, 0.03, h * 0.6), (0, d / 2 - 0.06, h * 0.5), "glass_window")
    if lod == 0:
        m.box((w * 0.6, 0.4, 0.06), (0, d / 4, 0.48), "wood_weathered")
    return m


@asset("prop_sign_a", "apt_windsock_a", "prop_utility_pole_a")
def sign(asset_id, size, lod, material, r):
    m = Mesh()
    sides = (8, 6, 4)[lod]
    if asset_id == "prop_sign_a":
        pole(m, size[2], 0.035, "metal_cast", sides, taper=1.0)
        m.box((0.75, 0.03, 0.75), (0, -0.04, size[2] - 0.45), material)
    elif asset_id == "apt_windsock_a":
        pole(m, size[2], 0.06, "metal_cast", sides, taper=0.8)
        m.cylinder(0.28, 0.1, 0.0, 1.5, sides, "fabric_canvas", caps=(False, False),
                   matrix=move(0, 0, size[2] - 0.2) @ rot_y(math.pi / 2 * 0.92))
    else:
        pole(m, size[2], 0.14, material, sides)
        m.box((2.2, 0.1, 0.1), (0, 0, size[2] - 0.6), material)
        if lod == 0:
            for x in (-0.95, -0.35, 0.35, 0.95):
                m.cylinder(0.04, 0.03, size[2] - 0.55, size[2] - 0.35, 6, "glass_window", (x, 0))
    return m


@asset("prop_planter_a")
def planter(asset_id, size, lod, material, r):
    m = Mesh()
    m.box((size[0], size[1], size[2] * 0.7), (0, 0, size[2] * 0.35), material)
    m.blob(size[0] * 0.42, (0, 0, size[2] * 0.82), "veg_leaf_green", (1, 0, 0)[lod], squash=(1, 1, 0.55), rough=0.25)
    return m


@asset("prop_manhole_a", "prop_drain_a", "prop_speed_bump_a")
def flat_prop(asset_id, size, lod, material, r):
    m = Mesh()
    if asset_id == "prop_manhole_a":
        m.cylinder(size[0] / 2, size[0] / 2, 0.0, size[2], (16, 10, 8)[lod], material)
    elif asset_id == "prop_drain_a":
        m.box(size, (0, 0, size[2] / 2), material)
        if lod == 0:
            for i in range(6):
                m.box((0.04, size[1] * 0.8, size[2] * 1.3), (-size[0] / 2 + size[0] * (i + 0.5) / 6, 0, size[2] / 2),
                      "metal_painted")
    else:
        steps = (6, 4, 2)[lod]
        verts = []
        for i in range(steps + 1):
            a = math.pi * i / steps
            verts += [(-size[0] / 2, -math.cos(a) * size[1] / 2, math.sin(a) * size[2]),
                      (size[0] / 2, -math.cos(a) * size[1] / 2, math.sin(a) * size[2])]
        m.add(verts, [(i * 2 + 1, i * 2, i * 2 + 2, i * 2 + 3) for i in range(steps)], material, True)
    return m


# ===========================================================================
# buildings
# ===========================================================================
def wall_frame(origin, u, normal):
    origin, u, normal = Vector(origin), Vector(u), Vector(normal)

    def point(along, up, depth=0.0):
        return tuple(origin + u * along + Vector((0, 0, up)) - normal * depth)
    return point


def bay_wall(m, point, x0, x1, z0, z1, window, wall, glass, depth=0.2):
    """One wall bay with a recessed window; ``window`` is (a0, a1, b0, b1) or None."""
    if window is None:
        m.quad(point(x0, z0), point(x1, z0), point(x1, z1), point(x0, z1), wall)
        return
    a0, a1, b0, b1 = window
    P = point
    m.add([P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1), P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1),
           P(a0, b0, depth), P(a1, b0, depth), P(a1, b1, depth), P(a0, b1, depth)],
          [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (6, 7, 11, 10), (4, 8, 11, 7),
           (5, 6, 10, 9)], wall)
    m.quad(P(a0, b0, depth), P(a1, b0, depth), P(a1, b1, depth), P(a0, b1, depth), glass)


def walls_of(w, d):
    """(origin, u, normal, length) for the four walls of a w x d footprint, front first."""
    return [((-w / 2, -d / 2, 0), (1, 0, 0), (0, -1, 0), w), ((w / 2, -d / 2, 0), (0, 1, 0), (1, 0, 0), d),
            ((w / 2, d / 2, 0), (-1, 0, 0), (0, 1, 0), w), ((-w / 2, d / 2, 0), (0, -1, 0), (-1, 0, 0), d)]


def facade_box(m, w, d, height, floors, bay_material, bay_width=3.2):
    for origin, u, normal, length in walls_of(w, d):
        point = wall_frame(origin, u, normal)
        bays = max(1, round(length / bay_width))
        m.quad(point(0, 0), point(length, 0), point(length, height), point(0, height), bay_material,
               uvs=[(0, 0), (bays, 0), (bays, floors), (0, floors)])


def roof(m, w, d, z, lod, material="roof_tar", parapet=0.9, wall="concrete_cast", extras=True, r=None):
    m.quad((-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z), material)
    if lod < 2 and parapet:
        t = 0.25
        m.box((w, t, parapet), (0, -d / 2 + t / 2, z + parapet / 2), wall)
        m.box((w, t, parapet), (0, d / 2 - t / 2, z + parapet / 2), wall)
        m.box((t, d - 2 * t, parapet), (-w / 2 + t / 2, 0, z + parapet / 2), wall)
        m.box((t, d - 2 * t, parapet), (w / 2 - t / 2, 0, z + parapet / 2), wall)
    if lod == 0 and extras and r is not None:
        m.box((3.2, 2.8, 2.4), (w * 0.2, d * 0.15, z + 1.2), wall, top_material=material)
        for i in range(2):
            m.cylinder(0.7, 0.7, z + 0.3, z + 1.7, 10, "metal_painted", (-w * 0.25 + i * 1.8, -d * 0.2))


MODERN = {
    "bld_res_low_a": (3, "facade_plaster", "facade_plaster_bay", "res"),
    "bld_res_low_b": (4, "facade_plaster", "facade_plaster_bay", "res"),
    "bld_res_mid_a": (7, "facade_concrete", "facade_concrete_bay", "res"),
    "bld_res_mid_b": (9, "facade_concrete", "facade_concrete_bay", "res"),
    "bld_res_high_a": (16, "facade_concrete", "facade_concrete_bay", "res"),
    "bld_com_low_a": (2, "facade_stone", "facade_stone_bay", "com"),
    "bld_com_mid_a": (6, "facade_stone", "facade_stone_bay", "com"),
    "bld_admin_a": (5, "facade_concrete", "facade_concrete_bay", "admin"),
    "res_villa_a": (2, "facade_plaster", "facade_plaster_bay", "res"),
}


@asset(*MODERN.keys())
def modern_building(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    floors, wall, bay, kind = MODERN[asset_id]
    parapet = 0.9
    body = height - parapet
    floor_h = body / floors
    if lod > 0:
        facade_box(m, w, d, body, floors, bay)
        roof(m, w, d, body, lod, wall=wall)
        if lod == 1 and kind == "res" and floors > 2:
            for z in range(1, floors):
                m.box((w * 0.5, 1.0, 0.15), (0, -d / 2 - 0.5, z * floor_h), "concrete_cast")
        return m
    for index, (origin, u, normal, length) in enumerate(walls_of(w, d)):
        point = wall_frame(origin, u, normal)
        bays = max(1, round(length / 3.2))
        bay_w = length / bays
        for floor in range(floors):
            z0, z1 = floor * floor_h, (floor + 1) * floor_h
            for b in range(bays):
                x0, x1 = b * bay_w, (b + 1) * bay_w
                centre = (x0 + x1) / 2
                ground = floor == 0
                if ground and index == 0 and b == bays // 2:
                    window = (centre - 0.75, centre + 0.75, 0.02, min(2.4, floor_h - 0.3))
                    bay_wall(m, point, x0, x1, z0, z1, window, wall, "wood_painted", depth=0.3)
                    continue
                if ground and kind == "com":
                    window = (x0 + 0.25, x1 - 0.25, 0.35, floor_h - 0.5)
                else:
                    half = bay_w * (0.31 if kind == "admin" else 0.25)
                    window = (centre - half, centre + half, z0 + floor_h * 0.3, z0 + floor_h * 0.82)
                bay_wall(m, point, x0, x1, z0, z1, window, wall, "glass_window")
                if kind == "res" and floor > 0 and index in (0, 2) and b % 2 == 0 and floors > 2:
                    m.add([point(x0 + 0.3, z0, -1.1), point(x1 - 0.3, z0, -1.1), point(x1 - 0.3, z0 + 0.14, -1.1),
                           point(x0 + 0.3, z0 + 0.14, -1.1), point(x0 + 0.3, z0, 0), point(x1 - 0.3, z0, 0),
                           point(x1 - 0.3, z0 + 0.14, 0), point(x0 + 0.3, z0 + 0.14, 0)],
                          [(0, 1, 2, 3), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)], "concrete_cast")
                    m.quad(point(x0 + 0.3, z0 + 0.14, -1.08), point(x1 - 0.3, z0 + 0.14, -1.08),
                           point(x1 - 0.3, z0 + 1.05, -1.08), point(x0 + 0.3, z0 + 1.05, -1.08), "metal_painted")
    roof(m, w, d, body, lod, wall=wall, r=r)
    if kind == "com":
        m.box((w * 0.6, 0.3, 1.0), (0, -d / 2 - 0.15, floor_h + 0.2), "metal_painted")
    return m


@asset("bld_office_a", "bld_office_b", "bld_parking_a")
def tower(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if asset_id == "bld_parking_a":
        decks = 4
        deck_h = height / decks
        for i in range(decks + 1):
            m.box((w, d, 0.3), (0, 0, i * deck_h + (0.15 if i else 0.0)), material)
        if lod < 2:
            for i in range(decks):
                for origin, u, normal, length in walls_of(w, d):
                    point = wall_frame(origin, u, normal)
                    m.quad(point(0, i * deck_h + 0.3), point(length, i * deck_h + 0.3),
                           point(length, i * deck_h + 1.3), point(0, i * deck_h + 1.3), material)
        if lod == 0:
            for x in range(-2, 3):
                for y in range(-2, 3):
                    m.box((0.5, 0.5, height), (x * w / 5.0, y * d / 5.0, height / 2), material)
        else:
            m.box((w - 1.0, d - 1.0, height - 0.3), (0, 0, height / 2), "concrete_weathered", skip=("bottom", "top"))
        return m
    crown = 3.0
    body = height - crown
    for origin, u, normal, length in walls_of(w, d):
        point = wall_frame(origin, u, normal)
        m.quad(point(0, 0), point(length, 0), point(length, body), point(0, body), "facade_glass",
               uvs=[(0, 0), (length / 3.0, 0), (length / 3.0, body / 3.0), (0, body / 3.0)])
        if lod == 0:
            for i in range(int(length // 6) + 1):
                x = min(length - 0.1, i * 6.0 + 0.05)
                m.add([point(x - 0.12, 0, 0), point(x + 0.12, 0, 0), point(x + 0.12, body, 0), point(x - 0.12, body, 0),
                       point(x - 0.12, 0, -0.25), point(x + 0.12, 0, -0.25), point(x + 0.12, body, -0.25),
                       point(x - 0.12, body, -0.25)],
                      [(4, 5, 6, 7), (5, 1, 2, 6), (0, 4, 7, 3)], "metal_painted")
    m.box((w, d, 4.2), (0, 0, 2.1), "facade_stone", skip=("bottom", "top")) if lod < 2 else None
    m.box((w * 0.86, d * 0.86, crown), (0, 0, body + crown / 2), "metal_painted", skip=("bottom",),
          top_material="roof_tar")
    m.quad((-w / 2, -d / 2, body), (w / 2, -d / 2, body), (w / 2, d / 2, body), (-w / 2, d / 2, body), "roof_tar")
    if lod == 0:
        m.cylinder(0.12, 0.05, height, height + 9.0, 6, "metal_cast", (w * 0.2, 0))
    return m


# ---- historic coastal city ---------------------------------------------------
HISTORIC = {
    "hst_house_a": (2, "stone_masonry", "hst_stone_bay", False),
    "hst_house_b": (3, "plaster_lime", "hst_plaster_bay", False),
    "hst_house_c": (3, "plaster_weathered", "hst_plaster_bay", True),
    "hst_house_d": (2, "stone_masonry", "hst_stone_bay", False),
    "res_house_rural_a": (1, "mudbrick", "hst_stone_bay", False),
    "res_house_rural_b": (2, "mudbrick", "hst_stone_bay", False),
    "mil_barracks_a": (1, "plaster_weathered", "hst_plaster_bay", False),
    "ind_workshop_a": (2, "brick_fired", "facade_concrete_bay", False),
    "inf_pump_house_a": (1, "brick_fired", "facade_concrete_bay", False),
}


def arch_points(point, centre, half, spring, steps, depth=0.0):
    return [point(centre + math.cos(math.pi - math.pi * i / steps) * half,
                  spring + math.sin(math.pi * i / steps) * half, depth) for i in range(steps + 1)]


@asset(*HISTORIC.keys())
def masonry_house(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    floors, wall, bay, balcony = HISTORIC[asset_id]
    pitched = asset_id in ("mil_barracks_a", "ind_workshop_a")
    parapet = 0.0 if pitched else 0.7
    eave = height * 0.72 if pitched else height - parapet
    floor_h = eave / floors
    if lod > 0:
        facade_box(m, w, d, eave, floors, bay, bay_width=3.0)
    else:
        for index, (origin, u, normal, length) in enumerate(walls_of(w, d)):
            point = wall_frame(origin, u, normal)
            bays = max(1, round(length / 3.0))
            bay_w = length / bays
            for floor in range(floors):
                z0, z1 = floor * floor_h, (floor + 1) * floor_h
                for b in range(bays):
                    x0, x1 = b * bay_w, (b + 1) * bay_w
                    centre = (x0 + x1) / 2
                    if floor == 0 and index == 0 and b == bays // 2:
                        bay_wall(m, point, x0, x1, z0, z1, (centre - 0.6, centre + 0.6, 0.02, min(2.2, floor_h - 0.4)),
                                 wall, "wood_painted", depth=0.35)
                        steps = 6
                        ring = arch_points(point, centre, 0.75, min(2.2, floor_h - 0.4), steps, -0.06)
                        inner = arch_points(point, centre, 0.6, min(2.2, floor_h - 0.4), steps, -0.06)
                        m.add(ring + inner, [(i, i + 1, steps + 2 + i, steps + 1 + i) for i in range(steps)], "stone_weathered")
                        continue
                    blank = (b + floor + index) % 4 == 3
                    window = None if blank else (centre - 0.45, centre + 0.45, z0 + floor_h * 0.34, z0 + floor_h * 0.78)
                    bay_wall(m, point, x0, x1, z0, z1, window, wall, "glass_window", depth=0.32)
                    if window and not pitched:
                        for side in (-1, 1):
                            sx = centre + side * 0.68
                            m.add([point(sx - 0.2, window[2], -0.05), point(sx + 0.2, window[2], -0.05),
                                   point(sx + 0.2, window[3], -0.05), point(sx - 0.2, window[3], -0.05)],
                                  [(0, 1, 2, 3)], "wood_painted")
        if balcony:
            point = wall_frame((-w / 2, -d / 2, 0), (1, 0, 0), (0, -1, 0))
            z = floor_h * (floors - 1) + 0.35
            m.box((2.6, 0.95, 1.9), (0, -d / 2 - 0.47, z + 0.95), "wood_weathered")
            for x in (-1.1, 1.1):
                m.box((0.12, 0.8, 0.5), (x, -d / 2 - 0.4, z - 0.25), "wood_weathered")
            del point
    if pitched:
        ridge = height
        m.add([(-w / 2 - 0.3, -d / 2 - 0.3, eave), (w / 2 + 0.3, -d / 2 - 0.3, eave), (w / 2 + 0.3, 0, ridge),
               (-w / 2 - 0.3, 0, ridge), (-w / 2 - 0.3, d / 2 + 0.3, eave), (w / 2 + 0.3, d / 2 + 0.3, eave)],
              [(0, 1, 2, 3), (3, 2, 5, 4)], "metal_corrugated")
        m.add([(-w / 2, -d / 2, eave), (-w / 2, d / 2, eave), (-w / 2, 0, ridge), (w / 2, -d / 2, eave),
               (w / 2, d / 2, eave), (w / 2, 0, ridge)], [(0, 2, 1), (3, 4, 5)], wall)
    else:
        roof(m, w, d, eave, lod, material="earth_packed" if wall == "mudbrick" else "plaster_lime", parapet=parapet,
             wall=wall, extras=False)
    return m


@asset("hst_shop_row_a", "hst_khan_a")
def arcade(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    khan = asset_id == "hst_khan_a"
    if khan:
        t = 5.0
        for cx, cy, sx, sy in ((0, d / 2 - t / 2, w, t), (-w / 2 + t / 2, 0, t, d - 2 * t), (w / 2 - t / 2, 0, t, d - 2 * t)):
            m.box((sx, sy, height), (cx, cy, height / 2), material, skip=("bottom",), top_material="plaster_lime")
        for side in (-1, 1):
            m.box((w / 2 - 2.2, t, height), (side * (w / 4 + 1.1), -d / 2 + t / 2, height / 2), material, skip=("bottom",),
                  top_material="plaster_lime")
        m.box((4.4, t, height - 4.6), (0, -d / 2 + t / 2, 4.6 + (height - 4.6) / 2), material, top_material="plaster_lime")
        m.quad((-w / 2 + t, -d / 2 + t, 0.02), (w / 2 - t, -d / 2 + t, 0.02), (w / 2 - t, d / 2 - t, 0.02),
               (-w / 2 + t, d / 2 - t, 0.02), "stone_paving")
        if lod == 0:
            for i in range(5):
                x = -w / 2 + t + (w - 2 * t) * (i + 0.5) / 5
                m.box((0.6, 0.6, 3.4), (x, d / 2 - t - 0.8, 1.7), "stone_weathered")
        return m
    back = d * 0.55
    m.box((w, back, height), (0, d / 2 - back / 2, height / 2), material, skip=("bottom",), top_material="plaster_lime")
    bays = 4
    for i in range(bays + 1):
        m.box((0.7, 0.7, height - 1.1), (-w / 2 + 0.35 + (w - 0.7) * i / bays, -d / 2 + 0.35, (height - 1.1) / 2), material)
    m.box((w, d - back + 0.2, 1.1), (0, -d / 2 + (d - back) / 2, height - 0.55), material, top_material="plaster_lime")
    if lod == 0:
        for i in range(bays):
            x = -w / 2 + 0.35 + (w - 0.7) * (i + 0.5) / bays
            m.box(((w - 0.7) / bays - 0.9, 0.04, 2.3), (x, d / 2 - back - 0.03, 1.2), "wood_painted")
    return m


@asset("hst_tower_a", "hst_gate_a", "hst_wall_a", "hst_arch_a")
def fortification(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size

    def crenels(x0, x1, y, z, count, depth=0.6):
        for i in range(count):
            if i % 2 == 0:
                m.box(((x1 - x0) / count, depth, 0.9), (x0 + (x1 - x0) * (i + 0.5) / count, y, z + 0.45), material)

    if asset_id == "hst_wall_a":
        m.box((w, d, height - 0.9), (0, 0, (height - 0.9) / 2), material, skip=("bottom",), top_material="stone_paving")
        if lod < 2:
            crenels(-w / 2, w / 2, -d / 2 + 0.3, height - 0.9, 13)
    elif asset_id == "hst_tower_a":
        m.box((w, d, height - 0.9), (0, 0, (height - 0.9) / 2), material, skip=("bottom",), top_material="stone_paving")
        if lod < 2:
            for y in (-d / 2 + 0.3, d / 2 - 0.3):
                crenels(-w / 2, w / 2, y, height - 0.9, 7)
            for x in (-w / 2 + 0.3, w / 2 - 0.3):
                for i in range(0, 7, 2):
                    m.box((0.6, d / 7, 0.9), (x, -d / 2 + d * (i + 0.5) / 7, height - 0.45), material)
        if lod == 0:
            for z in (5.0, 10.0):
                m.box((0.25, 0.06, 1.4), (0, -d / 2 - 0.02, z), "glass_window")
    else:
        opening = w * 0.34 if asset_id == "hst_gate_a" else w * 0.7
        spring = height * 0.42 if asset_id == "hst_gate_a" else height * 0.55
        pier = (w - opening) / 2
        top = height - (0.9 if asset_id == "hst_gate_a" else 0.0)
        for side in (-1, 1):
            m.box((pier, d, top), (side * (opening / 2 + pier / 2), 0, top / 2), material, skip=("bottom",),
                  top_material="stone_paving")
        steps = (10, 6, 4)[lod]
        half = opening / 2
        for y in (-d / 2, d / 2):
            verts = [(math.cos(math.pi - math.pi * i / steps) * half, y, spring + math.sin(math.pi * i / steps) * half)
                     for i in range(steps + 1)]
            verts += [(-half, y, top), (half, y, top)]
            fan = [(i, i + 1, steps + 2) if i >= steps / 2 else (i, i + 1, steps + 1) for i in range(steps)]
            fan.append((steps // 2, steps + 2, steps + 1))
            if y > 0:
                fan = [tuple(reversed(face)) for face in fan]
            m.add(verts, fan, material)
        under = []
        for i in range(steps + 1):
            x = math.cos(math.pi - math.pi * i / steps) * half
            z = spring + math.sin(math.pi * i / steps) * half
            under += [(x, -d / 2, z), (x, d / 2, z)]
        m.add(under, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(steps)], "stone_weathered", True)
        m.quad((-half, -d / 2, top), (half, -d / 2, top), (half, d / 2, top), (-half, d / 2, top), "stone_paving")
        if asset_id == "hst_gate_a" and lod < 2:
            crenels(-w / 2, w / 2, -d / 2 + 0.3, top, 11)
            crenels(-w / 2, w / 2, d / 2 - 0.3, top, 11)
    return m


@asset("hst_stairs_a")
def stairs(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    steps = (16, 8, 4)[lod]
    for i in range(steps):
        z = height * (i + 1) / steps
        m.box((w, d / steps, z), (0, -d / 2 + d * (i + 0.5) / steps, z / 2), material, skip=("bottom",))
    if lod < 2:
        for side in (-1, 1):
            m.box((0.4, d, height + 0.6), (side * (w / 2 + 0.2), 0, (height + 0.6) / 2), "stone_weathered",
                  skip=("bottom",))
    return m


@asset("hst_quay_a", "prt_quay_a")
def quay(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    top = "stone_paving" if asset_id == "hst_quay_a" else "concrete_slab"
    m.box((w, d, height), (0, 0, -height / 2 + 0.0), material, top_material=top)
    if lod < 2:
        m.box((w, 0.5, 0.35), (0, -d / 2 + 0.25, 0.175), "stone_weathered" if asset_id == "hst_quay_a" else "concrete_cast")
    if lod == 0:
        for i in range(4):
            x = -w / 2 + w * (i + 0.5) / 4
            if asset_id == "hst_quay_a":
                m.blob(0.3, (x, -d / 2 + 0.9, 0.28), "stone_weathered", 1, squash=(1, 1, 1.2))
            else:
                m.box((0.3, 0.25, height * 0.8), (x, -d / 2 - 0.12, -height * 0.4), "wood_weathered")
    m.verts = [(x, y, z + 0.0) for x, y, z in m.verts]
    return m


@asset("hst_fountain_a")
def fountain(asset_id, size, lod, material, r):
    m = Mesh()
    sides = (8, 8, 6)[lod]
    m.cylinder(1.8, 1.8, 0.0, 0.6, sides, material, smooth=False)
    m.cylinder(1.55, 1.55, 0.5, 0.52, sides, "glass_window", caps=(False, True), smooth=False)
    m.cylinder(0.3, 0.22, 0.0, 1.5, sides, material)
    m.cylinder(0.25, 0.8, 1.5, 1.75, sides, material)
    if lod == 0:
        m.blob(0.22, (0, 0, 2.0), material, 1)
    return m


@asset("hst_stall_a", "mil_tent_a")
def canopy_frame(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if asset_id == "mil_tent_a":
        ridge = height
        eave = height * 0.35
        m.add([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, -d / 2, eave), (-w / 2, -d / 2, eave),
               (-w / 2, d / 2, 0), (w / 2, d / 2, 0), (w / 2, d / 2, eave), (-w / 2, d / 2, eave),
               (-w / 2, 0, ridge), (w / 2, 0, ridge)],
              [(0, 1, 2, 3), (5, 4, 7, 6), (3, 2, 9, 8), (6, 7, 8, 9), (4, 0, 3, 7), (7, 3, 8), (1, 5, 6, 2), (2, 6, 9)],
              material)
        return m
    for x in (-w / 2 + 0.06, w / 2 - 0.06):
        for y in (-d / 2 + 0.06, d / 2 - 0.06):
            m.box((0.08, 0.08, height - 0.3), (x, y, (height - 0.3) / 2), material)
    m.add([(-w / 2 - 0.2, -d / 2 - 0.4, height - 0.55), (w / 2 + 0.2, -d / 2 - 0.4, height - 0.55),
           (w / 2 + 0.2, d / 2 + 0.1, height), (-w / 2 - 0.2, d / 2 + 0.1, height)], [(0, 1, 2, 3)], "fabric_canvas")
    m.box((w - 0.2, d - 0.4, 0.08), (0, 0, 0.85), material)
    if lod == 0:
        for i in range(3):
            m.box((0.6, 0.5, 0.3), (-w / 3 + i * w / 3, 0, 1.04), "wood_painted")
    return m


@asset("hst_dome_a")
def dome(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    base = height * 0.52
    m.box((w, d, base), (0, 0, base / 2), material, skip=("bottom",))
    m.cylinder(w * 0.36, w * 0.36, base, base + 1.2, (16, 10, 8)[lod], material, caps=(False, False))
    rings = (8, 5, 3)[lod]
    sides = (16, 10, 8)[lod]
    radius = w * 0.36
    rise = height - base - 1.2 - 0.6
    for i in range(rings):
        a0 = math.pi / 2 * i / rings
        a1 = math.pi / 2 * (i + 1) / rings
        m.cylinder(radius * math.cos(a0), radius * math.cos(a1), base + 1.2 + rise * math.sin(a0),
                   base + 1.2 + rise * math.sin(a1), sides, "plaster_lime", caps=(False, False))
    if lod < 2:
        m.cylinder(0.12, 0.02, height - 0.7, height, 6, "metal_cast")
    if lod == 0:
        point = wall_frame((-w / 2, -d / 2, 0), (1, 0, 0), (0, -1, 0))
        steps = 8
        ring = arch_points(point, w / 2, 1.3, 2.4, steps, -0.05)
        inner = arch_points(point, w / 2, 1.0, 2.4, steps, -0.05)
        m.add(ring + inner, [(i, i + 1, steps + 2 + i, steps + 1 + i) for i in range(steps)], "stone_weathered")
        m.quad(point(w / 2 - 1.0, 0.02, -0.04), point(w / 2 + 1.0, 0.02, -0.04), point(w / 2 + 1.0, 2.4, -0.04),
               point(w / 2 - 1.0, 2.4, -0.04), "wood_painted")
    return m


# ===========================================================================
# kits: airport, military, port, industrial, infrastructure
# ===========================================================================
def shed(m, w, d, eave, ridge, wall, roof_material, lod, door=None, arched=False):
    if arched:
        steps = (12, 8, 4)[lod]
        verts = []
        for i in range(steps + 1):
            a = math.pi * i / steps
            x = -math.cos(a) * w / 2
            z = math.sin(a) * ridge
            verts += [(x, -d / 2, z), (x, d / 2, z)]
        m.add(verts, [(i * 2 + 1, i * 2, i * 2 + 2, i * 2 + 3) for i in range(steps)], roof_material, True)
        for y, flip in ((-d / 2, False), (d / 2, True)):
            ring = [(-math.cos(math.pi * i / steps) * w / 2, y, math.sin(math.pi * i / steps) * ridge)
                    for i in range(steps + 1)]
            face = tuple(range(steps + 1)) if not flip else tuple(reversed(range(steps + 1)))
            if y < 0 and door:
                continue
            m.add(ring, [face], wall)
        return
    m.box((w, d, eave), (0, 0, eave / 2), wall, skip=("bottom", "top"))
    m.add([(-w / 2 - 0.4, -d / 2 - 0.4, eave), (w / 2 + 0.4, -d / 2 - 0.4, eave), (w / 2 + 0.4, d / 2 + 0.4, eave),
           (-w / 2 - 0.4, d / 2 + 0.4, eave), (0, -d / 2 - 0.4, ridge), (0, d / 2 + 0.4, ridge)],
          [(0, 4, 5, 3), (4, 1, 2, 5)], roof_material)
    m.add([(-w / 2, -d / 2, eave), (w / 2, -d / 2, eave), (0, -d / 2, ridge), (-w / 2, d / 2, eave),
           (w / 2, d / 2, eave), (0, d / 2, ridge)], [(0, 1, 2), (4, 3, 5)], wall)
    if door and lod < 2:
        m.box((door[0], 0.1, door[1]), (0, -d / 2 - 0.05, door[1] / 2), "metal_painted")


@asset("apt_hangar_a", "mil_depot_a", "prt_warehouse_a")
def big_shed(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if asset_id == "apt_hangar_a":
        shed(m, w, d, 0, height, "metal_painted", material, lod, door=True, arched=True)
        if lod < 2:
            m.box((w * 0.92, 0.3, height * 0.12), (0, -d / 2 + 0.15, height * 0.9), "metal_painted")
            for side in (-1, 1):
                m.box((w * 0.16, 0.25, height * 0.55), (side * w * 0.4, -d / 2 + 0.2, height * 0.275), "metal_painted")
    else:
        shed(m, w, d, height * 0.7, height, material, material, lod, door=(w * 0.3, height * 0.55))
        if lod == 0 and asset_id == "prt_warehouse_a":
            for i in range(5):
                m.box((3.2, 0.1, 3.6), (-w / 2 + w * (i + 0.5) / 5, d / 2 + 0.05, 1.8), "metal_painted")
    return m


@asset("apt_tower_a", "inf_water_tower_a", "mil_watchtower_a")
def tall_tower(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    sides = (8, 8, 6)[lod]
    if asset_id == "apt_tower_a":
        m.box((w * 0.55, d * 0.55, height * 0.78), (0, 0, height * 0.39), material, skip=("bottom",))
        m.cylinder(w * 0.5, w * 0.42, height * 0.78, height * 0.8, sides, "concrete_cast", smooth=False)
        m.cylinder(w * 0.42, w * 0.5, height * 0.8, height * 0.93, sides, "glass_window", caps=(False, False), smooth=False)
        m.cylinder(w * 0.54, w * 0.54, height * 0.93, height * 0.96, sides, "roof_tar", smooth=False)
        if lod < 2:
            m.cylinder(0.08, 0.03, height * 0.96, height, 5, "metal_cast")
    elif asset_id == "inf_water_tower_a":
        radius = w / 2
        m.cylinder(radius * 0.25, radius, height * 0.6, height * 0.72, sides, material)
        m.cylinder(radius, radius, height * 0.72, height * 0.93, sides, material, caps=(False, False))
        m.cylinder(radius, 0.0, height * 0.93, height, sides, material, caps=(False, False))
        m.cylinder(radius * 0.18, radius * 0.18, 0.0, height * 0.6, sides, material)
        for i in range((6, 4, 3)[lod]):
            a = TAU * i / (6, 4, 3)[lod]
            m.tube([(math.cos(a) * radius * 0.95, math.sin(a) * radius * 0.95, 0.0),
                    (math.cos(a) * radius * 0.7, math.sin(a) * radius * 0.7, height * 0.66)], [0.3, 0.25], 5, material)
    else:
        for x in (-1, 1):
            for y in (-1, 1):
                m.tube([(x * w * 0.48, y * d * 0.48, 0), (x * w * 0.36, y * d * 0.36, height * 0.68)], [0.11, 0.09], 4,
                       material)
        m.box((w, d, 0.15), (0, 0, height * 0.68), material)
        m.box((w * 0.86, d * 0.86, height * 0.1), (0, 0, height * 0.74), material, skip=("bottom", "top"))
        m.add([(-w * 0.6, -d * 0.6, height * 0.9), (w * 0.6, -d * 0.6, height * 0.9), (w * 0.6, d * 0.6, height * 0.9),
               (-w * 0.6, d * 0.6, height * 0.9), (0, 0, height)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
              "metal_corrugated")
        if lod < 2:
            for x in (-1, 1):
                for y in (-1, 1):
                    m.box((0.1, 0.1, height * 0.16), (x * w * 0.4, y * d * 0.4, height * 0.82), material)
        if lod == 0:
            m.tube([(-w * 0.48, -d * 0.48, 0.3), (w * 0.4, -d * 0.4, height * 0.6)], [0.04, 0.04], 3, material)
            m.tube([(w * 0.48, d * 0.48, 0.3), (-w * 0.4, d * 0.4, height * 0.6)], [0.04, 0.04], 3, material)
    return m


@asset("apt_terminal_a")
def terminal(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if lod > 0:
        facade_box(m, w, d, height - 0.8, 2, "facade_concrete_bay")
    else:
        m.box((w, d, height - 0.8), (0, 0, (height - 0.8) / 2), material, skip=("bottom", "top", "front"))
        point = wall_frame((-w / 2, -d / 2, 0), (1, 0, 0), (0, -1, 0))
        m.quad(point(0, 0), point(w, 0), point(w, height - 0.8), point(0, height - 0.8), "facade_glass",
               uvs=[(0, 0), (w / 3, 0), (w / 3, (height - 0.8) / 3), (0, (height - 0.8) / 3)])
        for i in range(9):
            m.box((0.5, 0.5, height - 0.8), (-w / 2 + w * i / 8, -d / 2 - 2.6, (height - 0.8) / 2), "concrete_cast")
    roof(m, w, d, height - 0.8, lod, wall="concrete_cast", extras=False)
    if lod < 2:
        m.box((w, 3.4, 0.35), (0, -d / 2 - 1.5, height - 1.2), "concrete_cast")
    return m


@asset("apt_fuel_tank_a", "ind_tank_a", "ind_silo_a", "ind_chimney_a")
def vessel(asset_id, size, lod, material, r):
    m = Mesh()
    radius = size[0] / 2
    height = size[2]
    sides = (20, 12, 8)[lod]
    if asset_id == "ind_chimney_a":
        m.cylinder(radius, radius * 0.55, 0.0, height, sides, material)
        if lod < 2:
            for z in (height * 0.5, height * 0.97):
                m.cylinder(radius * 0.8, radius * 0.8, z, z + 0.4, sides, "concrete_cast")
    elif asset_id == "ind_silo_a":
        m.cylinder(radius, radius, height * 0.12, height * 0.86, sides, material, caps=(True, False))
        m.cylinder(radius, radius * 0.2, height * 0.86, height, sides, material)
        if lod < 2:
            for i in range(4):
                a = TAU * i / 4 + 0.4
                m.box((0.35, 0.35, height * 0.14), (math.cos(a) * radius * 0.8, math.sin(a) * radius * 0.8, height * 0.07),
                      material)
    else:
        m.cylinder(radius, radius, 0.0, height * 0.9, sides, material, caps=(True, False))
        m.cylinder(radius, radius * 0.1, height * 0.9, height, sides, material)
    if lod == 0:
        m.box((0.5, 0.08, height * 0.9), (0, -radius - 0.06, height * 0.45), "metal_cast")
        m.cylinder(radius * 1.03, radius * 1.03, height * 0.45, height * 0.47, sides, "metal_cast", caps=(False, False))
    return m


@asset("apt_revetment_a", "mil_bunker_a", "inf_culvert_a", "inf_bridge_a")
def concrete_works(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if asset_id == "apt_revetment_a":
        t = 2.2
        m.box((w, t, height), (0, d / 2 - t / 2, height / 2), material)
        for side in (-1, 1):
            m.box((t, d - t, height), (side * (w / 2 - t / 2), -t / 2, height / 2), material)
        if lod < 2:
            m.box((w - 2 * t, d - t, 0.2), (0, -t / 2, 0.1), "concrete_slab")
    elif asset_id == "mil_bunker_a":
        m.add([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0),
               (-w / 2 + 1.6, -d / 2 + 0.6, height), (w / 2 - 1.6, -d / 2 + 0.6, height),
               (w / 2 - 1.6, d / 2 - 1.6, height), (-w / 2 + 1.6, d / 2 - 1.6, height)],
              [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], material)
        if lod < 2:
            m.box((w * 0.45, 0.2, 0.35), (0, -d / 2 + 0.42, height * 0.62), "glass_window")
            m.box((1.2, 0.3, 1.9), (w * 0.28, d / 2 - 1.0, 0.95), "metal_cast")
    elif asset_id == "inf_culvert_a":
        for side in (-1, 1):
            m.box((0.4, d, height), (side * (w / 2 - 1.2), 0, height / 2 - height), material)
        m.box((w - 2.0, d, 0.4), (0, 0, -0.2), material)
        if lod < 2:
            for y in (-d / 2, d / 2):
                m.box((w, 0.4, height + 0.6), (0, y, -height / 2 + 0.3), material)
    else:
        m.box((w, d, 0.9), (0, 0, -0.45), material, top_material="asphalt_road")
        for side in (-1, 1):
            m.box((w, 0.35, 1.1), (0, side * (d / 2 - 0.18), 0.55), material)
        if lod < 2:
            for x in (-w / 2 + 0.6, w / 2 - 0.6):
                m.box((1.0, d * 0.8, 6.0), (x, 0, -3.9), material)
    return m


@asset("mil_sandbag_wall_a", "mil_berm_a", "mil_fence_a")
def barrier(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if asset_id == "mil_berm_a":
        m.blob(1.0, (0, 0, 0), material, (2, 1, 1)[lod], squash=(1.0, 0.5, 0.5), rough=0.12, seed=3.0, flatten=-0.05)
        return m.fit(size)
    if asset_id == "mil_sandbag_wall_a":
        courses = (4, 2, 1)[lod]
        for i in range(courses):
            inset = 0.05 * i
            m.box((w - inset * 2, d - inset * 2, height / courses), (0, 0, height * (i + 0.5) / courses), material,
                  skip=("bottom",) if i == 0 else ())
        return m
    posts = (5, 3, 2)[lod]
    for i in range(posts):
        m.box((0.08, 0.08, height), (-w / 2 + w * i / (posts - 1), 0, height / 2), "metal_cast")
    for i in range((7, 3, 1)[lod]):
        z = height * (i + 1) / ((7, 3, 1)[lod] + 1)
        m.box((w, 0.025, 0.025), (0, 0, z), material)
    if lod == 0:
        for i in range(20):
            m.box((0.02, 0.02, height * 0.86), (-w / 2 + w * (i + 0.5) / 20, 0, height * 0.45), material)
    return m


@asset("prt_crane_a", "ind_piperack_a", "inf_pylon_a", "inf_transformer_a")
def steelwork(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    if asset_id == "prt_crane_a":
        for x in (-w / 2 + 0.6, w / 2 - 0.6):
            for y in (-d / 2 + 0.6, d / 2 - 0.6):
                m.box((0.9, 0.9, height * 0.62), (x, y, height * 0.31), material)
        m.box((w, d, 1.4), (0, 0, height * 0.62), material)
        m.box((3.0, 3.0, 3.2), (0, 0, height * 0.62 + 2.3), material)
        m.box((1.2, d * 2.6, 1.2), (0, -d * 0.6, height * 0.78), material)
        if lod < 2:
            m.tube([(0, 0, height * 0.72), (0, 0, height)], [0.5, 0.3], 4, material)
            m.tube([(0, 0, height), (0, -d * 1.8, height * 0.8)], [0.12, 0.12], 3, "metal_cast")
            m.box((2.4, 2.0, 2.0), (0, d * 0.6, height * 0.76), "metal_cast")
    elif asset_id == "ind_piperack_a":
        for i in range((5, 3, 2)[lod]):
            x = -w / 2 + w * i / ((5, 3, 2)[lod] - 1)
            for y in (-d / 2 + 0.1, d / 2 - 0.1):
                m.box((0.2, 0.2, height), (x, y, height / 2), "metal_cast")
            m.box((0.2, d, 0.2), (x, 0, height * 0.78), "metal_cast")
        for i in range((4, 3, 2)[lod]):
            y = -d / 2 + 0.5 + (d - 1.0) * i / max((4, 3, 2)[lod] - 1, 1)
            m.cylinder(0.22, 0.22, -w / 2, w / 2, (8, 6, 4)[lod], material, (y, height * 0.78 + 0.33),
                       matrix=rot_y(math.pi / 2) @ rot_z(math.pi / 2))
    elif asset_id == "inf_pylon_a":
        for x in (-1, 1):
            for y in (-1, 1):
                m.tube([(x * w * 0.45, y * d * 0.45, 0), (x * 0.5, y * 0.5, height * 0.72), (x * 0.25, y * 0.25, height)],
                       [0.12, 0.09, 0.06], 3, material)
        for z, span in ((height * 0.7, w * 0.5), (height * 0.82, w * 0.42), (height * 0.94, w * 0.3)):
            m.box((span * 2, 0.18, 0.18), (0, 0, z), material)
        if lod == 0:
            for k in range(5):
                z0 = height * 0.12 * k
                z1 = z0 + height * 0.12
                s0 = 0.45 * w * (1 - z0 / height * 0.9)
                s1 = 0.45 * w * (1 - z1 / height * 0.9)
                for y in (-1, 1):
                    m.tube([(-s0, y * s0, z0), (s1, y * s1, z1)], [0.04, 0.04], 3, material)
                    m.tube([(y * s0, -s0, z0), (y * s1, s1, z1)], [0.04, 0.04], 3, material)
    else:
        m.box((w, d * 0.7, height * 0.7), (0, 0, height * 0.35), material)
        if lod < 2:
            for i in range(8):
                m.box((0.04, d, height * 0.5), (-w / 2 + w * (i + 0.5) / 8, 0, height * 0.35), material)
            for x in (-w / 4, 0, w / 4):
                m.cylinder(0.09, 0.05, height * 0.7, height, 6, "glass_window", (x, 0))
    return m


@asset("prt_container_a")
def container(asset_id, size, lod, material, r):
    m = Mesh()
    m.box(size, (0, 0, size[2] / 2), material)
    if lod == 0:
        for z in (0.3, size[2] - 0.3):
            m.box((0.06, size[1] + 0.06, 0.06), (size[0] / 2, 0, z), "metal_cast")
        m.box((0.05, 0.08, size[2] * 0.8), (size[0] / 2 + 0.03, 0, size[2] / 2), "metal_cast")
    return m


@asset("prt_jetty_a")
def jetty(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    m.box((w, d, 0.3), (0, 0, height - 0.15), material)
    piles = (8, 5, 3)[lod]
    for i in range(piles):
        for y in (-d / 2 + 0.3, d / 2 - 0.3):
            m.cylinder(0.2, 0.2, -2.5, height - 0.3, (8, 6, 4)[lod], material, (-w / 2 + 0.6 + (w - 1.2) * i / (piles - 1), y))
    if lod == 0:
        for i in range(piles):
            m.box((0.2, d, 0.25), (-w / 2 + 0.6 + (w - 1.2) * i / (piles - 1), 0, height - 0.42), material)
    return m


@asset("prt_boat_a")
def boat(asset_id, size, lod, material, r):
    m = Mesh()
    length, beam, height = size
    stations = (9, 6, 4)[lod]
    rows = []
    for i in range(stations):
        t = i / (stations - 1)
        x = -length / 2 + length * t
        half = beam / 2 * math.sin(math.pi * min(1.0, t * 1.25 + 0.12)) ** 0.7
        sheer = 0.95 + 0.35 * t * t
        rows.append([(x, -half, sheer), (x, -half * 0.75, 0.35), (x, 0, 0.0 + 0.25 * t * t), (x, half * 0.75, 0.35),
                     (x, half, sheer)])
    verts = [p for row in rows for p in row]
    faces = []
    for i in range(stations - 1):
        for k in range(4):
            a = i * 5 + k
            faces.append((a, a + 1, a + 6, a + 5))
    m.add(verts, faces, material, True)
    deck = [rows[i][0] for i in range(stations)] + [rows[i][4] for i in reversed(range(stations))]
    m.add([(x, y, z - 0.18) for x, y, z in deck], [tuple(range(len(deck)))], "wood_weathered")
    m.box((length * 0.22, beam * 0.5, 0.9), (-length * 0.18, 0, 1.25), material, top_material="wood_weathered")
    if lod < 2:
        m.cylinder(0.05, 0.03, 0.9, height, 6, "wood_weathered", (length * 0.1, 0))
    return m


@asset("ind_shed_a")
def factory(asset_id, size, lod, material, r):
    m = Mesh()
    w, d, height = size
    eave = height * 0.72
    m.box((w, d, eave), (0, 0, eave / 2), material, skip=("bottom", "top"))
    teeth = (5, 5, 2)[lod]
    for i in range(teeth):
        x0 = -w / 2 + w * i / teeth
        x1 = x0 + w / teeth
        m.add([(x0, -d / 2, eave), (x1, -d / 2, eave), (x0, -d / 2, height), (x0, d / 2, eave), (x1, d / 2, eave),
               (x0, d / 2, height)],
              [(0, 1, 2), (4, 3, 5), (1, 4, 5, 2)], "metal_corrugated")
        m.add([(x0, -d / 2, eave), (x0, -d / 2, height), (x0, d / 2, height), (x0, d / 2, eave)], [(0, 1, 2, 3)],
              "glass_window")
    if lod < 2:
        m.box((6.0, 0.15, 5.0), (0, -d / 2 - 0.08, 2.5), "metal_painted")
    return m


# ---------------------------------------------------------------------------
MISSING = sorted(set(ASSETS) - set(GENERATORS))
if MISSING:
    raise RuntimeError(f"Assets without a generator: {MISSING}")
