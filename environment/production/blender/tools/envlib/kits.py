"""Built Environment Kits: reusable site layouts that sit on any terrain.

A kit is a layout in local site coordinates (metres, +x right, +z towards the
site front).  ``prepare`` flattens a building pad in the heightfield before
roads are carved; ``populate`` adds the modules and internal roads.  Kits never
reference a specific map, Fayid or any game system.
"""

import math

import numpy as np

from .assets_spec import ASSETS
from .raster import polygon_mask, blur
from .roads import Road


def _fence_ring(asset, width, depth, gate_center=0.0, gate_width=18.0, step=10.0):
    modules = []
    half_w, half_d = width / 2.0, depth / 2.0
    count_w = int(round(width / step))
    count_d = int(round(depth / step))
    for i in range(count_w):
        x = -half_w + (i + 0.5) * step
        modules.append((asset, x, -half_d, 0.0))
        if abs(x - gate_center) > gate_width / 2.0:
            modules.append((asset, x, half_d, 0.0))
    for i in range(count_d):
        z = -half_d + (i + 0.5) * step
        modules.append((asset, -half_w, z, math.pi / 2))
        modules.append((asset, half_w, z, math.pi / 2))
    return modules


def military_outpost():
    modules = _fence_ring("mil_fence_a", 240.0, 180.0)
    for corner_x in (-112.0, 112.0):
        for corner_z in (-82.0, 82.0):
            modules.append(("mil_watchtower_a", corner_x, corner_z, 0.0))
    for index in range(4):
        modules.append(("mil_barracks_a", -70.0 + (index % 2) * 44.0, -40.0 + (index // 2) * 26.0, 0.0))
    modules += [("mil_depot_a", 62.0, -48.0, 0.0), ("mil_depot_a", 62.0, -22.0, 0.0)]
    modules += [("mil_bunker_a", -96.0, 40.0, math.pi / 2), ("mil_bunker_a", 96.0, 40.0, -math.pi / 2),
                ("mil_bunker_a", 0.0, -78.0, math.pi)]
    for index in range(6):
        modules.append(("mil_tent_a", -30.0 + index * 12.0, 36.0, 0.0))
    for side in (-1, 1):
        modules.append(("mil_sandbag_wall_a", side * 14.0, 84.0, 0.0))
        modules.append(("mil_sandbag_wall_a", side * 14.0, 76.0, math.pi / 2))
    for index in range(10):
        angle = index / 10.0 * math.tau
        modules.append(("mil_berm_a", math.cos(angle) * 150.0, math.sin(angle) * 118.0, -angle + math.pi / 2))
    modules += [("apt_fuel_tank_a", 86.0, 10.0, 0.0), ("apt_fuel_tank_a", 98.0, 10.0, 0.0),
                ("inf_water_tower_a", -98.0, -66.0, 0.0), ("inf_transformer_a", 40.0, 60.0, 0.0)]
    roads = [("service", "gravel", 6.0, 0.5, [(0.0, 130.0), (0.0, 60.0), (0.0, 0.0)]),
             ("service", "gravel", 5.0, 0.5, [(-90.0, 0.0), (0.0, 0.0), (90.0, 0.0)])]
    return {"id": "military_outpost", "category": "military", "pad": (300.0, 240.0), "modules": modules,
            "roads": roads, "gate": (0.0, 130.0)}


def airstrip():
    modules = [("apt_tower_a", -120.0, 96.0, 0.0), ("apt_terminal_a", -30.0, 104.0, 0.0),
               ("apt_hangar_a", 110.0, 112.0, 0.0), ("apt_hangar_a", 170.0, 112.0, 0.0),
               ("apt_windsock_a", -700.0, 46.0, 0.0), ("apt_windsock_a", 700.0, 46.0, 0.0)]
    for index in range(3):
        modules.append(("apt_fuel_tank_a", 250.0 + index * 12.0, 118.0, 0.0))
    for index in range(4):
        modules.append(("apt_revetment_a", -420.0 + index * 40.0, 98.0, 0.0))
    roads = [("runway", "concrete", 45.0, 6.0, [(-900.0, 0.0), (900.0, 0.0)]),
             ("taxiway", "asphalt", 18.0, 2.0, [(-600.0, 0.0), (-560.0, 30.0), (-520.0, 62.0), (300.0, 62.0),
                                                (560.0, 62.0), (600.0, 30.0), (640.0, 0.0)]),
             ("apron", "concrete", 60.0, 1.0, [(-160.0, 84.0), (220.0, 84.0)]),
             ("service", "asphalt_old", 6.0, 1.0, [(-30.0, 150.0), (-30.0, 122.0)])]
    return {"id": "airstrip", "category": "airport", "pad": (2000.0, 320.0), "modules": modules,
            "roads": roads, "gate": (-30.0, 150.0)}


def harbor(historic=False):
    quay = "hst_quay_a" if historic else "prt_quay_a"
    quay_depth = 6.0 if historic else 8.0
    modules = []
    for index in range(14):
        modules.append((quay, -130.0 + index * 20.0, -quay_depth / 2.0, 0.0))
    for index in range(7):
        modules.append(("prt_bollard_a", -120.0 + index * 40.0, 3.0, 0.0))
    if historic:
        modules += [("hst_stairs_a", -150.0, -4.0, 0.0), ("hst_stairs_a", 150.0, -4.0, 0.0)]
        for index in range(5):
            modules.append(("hst_stall_a", -60.0 + index * 9.0, 22.0, 0.0))
        modules += [("hst_shop_row_a", -90.0, 44.0, 0.0), ("hst_shop_row_a", 60.0, 44.0, 0.0),
                    ("hst_khan_a", -10.0, 70.0, 0.0)]
    else:
        modules += [("prt_warehouse_a", -80.0, 58.0, 0.0), ("prt_warehouse_a", -20.0, 58.0, 0.0),
                    ("prt_warehouse_a", 60.0, 58.0, 0.0), ("prt_crane_a", -70.0, 12.0, 0.0),
                    ("prt_crane_a", 50.0, 12.0, 0.0)]
        for row in range(3):
            for column in range(6):
                modules.append(("prt_container_a", 100.0 + row * 3.2, 20.0 + column * 13.0, math.pi / 2))
    floating = [("prt_jetty_a", -60.0, -quay_depth - 15.0, math.pi / 2),
                ("prt_jetty_a", 60.0, -quay_depth - 15.0, math.pi / 2)]
    boats = [("prt_boat_a", -74.0, -24.0, 0.3), ("prt_boat_a", -46.0, -30.0, -0.2),
             ("prt_boat_a", 46.0, -22.0, 1.4), ("prt_boat_a", 76.0, -34.0, 0.1), ("prt_boat_a", 0.0, -52.0, 2.0)]
    breakwater = []
    for index in range(22):
        angle = -0.9 + index * 0.085
        breakwater.append(("prt_breakwater_a", math.sin(angle) * 250.0, -150.0 * math.cos(angle) - 20.0, index * 0.7))
    roads = [("service", "stone" if historic else "concrete", 10.0, 1.0, [(-140.0, 12.0), (140.0, 12.0)]),
             ("service", "cobble" if historic else "asphalt_old", 6.0, 0.5, [(0.0, 12.0), (0.0, 110.0)])]
    return {"id": "harbor_historic" if historic else "harbor", "category": "harbor", "pad": (320.0, 130.0),
            "pad_offset": (0.0, 60.0), "modules": modules, "floating": floating + boats, "seabed": breakwater,
            "roads": roads, "gate": (0.0, 110.0), "quay_level": 1.9}


def industrial():
    modules = _fence_ring("mil_fence_a", 360.0, 260.0, gate_width=22.0)
    modules += [("ind_shed_a", -100.0, -60.0, 0.0), ("ind_shed_a", -100.0, 0.0, 0.0), ("ind_shed_a", -30.0, 66.0, 0.0),
                ("ind_workshop_a", 30.0, -80.0, 0.0), ("ind_workshop_a", 64.0, -80.0, 0.0),
                ("ind_chimney_a", -40.0, -30.0, 0.0), ("ind_chimney_a", 96.0, 70.0, 0.0),
                ("inf_transformer_a", 150.0, 100.0, 0.0), ("inf_water_tower_a", 150.0, -100.0, 0.0)]
    for index in range(4):
        modules.append(("ind_tank_a", 80.0 + (index % 2) * 18.0, -20.0 + (index // 2) * 18.0, 0.0))
    for index in range(3):
        modules.append(("ind_silo_a", 20.0 + index * 9.0, 20.0, 0.0))
    for index in range(5):
        modules.append(("ind_piperack_a", -30.0 + index * 20.0, -8.0, 0.0))
    roads = [("service", "asphalt_old", 8.0, 1.0, [(0.0, 170.0), (0.0, 100.0), (0.0, -100.0)]),
             ("service", "asphalt_old", 7.0, 1.0, [(-150.0, 36.0), (150.0, 36.0)])]
    return {"id": "industrial", "category": "industrial", "pad": (420.0, 320.0), "modules": modules,
            "roads": roads, "gate": (0.0, 170.0)}


def village(seed=7):
    rng = np.random.default_rng(seed)
    modules = []
    lanes = [("lane", "dirt", 4.5, 0.5, [(-150.0, 0.0), (-50.0, 6.0), (50.0, -4.0), (150.0, 2.0)]),
             ("lane", "dirt", 4.0, 0.5, [(0.0, 150.0), (4.0, 50.0), (-4.0, -50.0), (2.0, -130.0)])]
    for index in range(34):
        along = -140.0 + (index // 2) * 17.0
        side = 1 if index % 2 else -1
        asset = ("res_house_rural_a", "res_house_rural_b", "res_villa_a")[int(rng.integers(0, 3))]
        depth = ASSETS[asset][1][1]
        if index < 18:
            modules.append((asset, along + rng.uniform(-2, 2), side * (4.0 + depth / 2 + rng.uniform(1.5, 5)),
                            0.0 if side > 0 else math.pi))
        else:
            along = -120.0 + (index - 18) // 2 * 16.0
            modules.append((asset, side * (4.0 + depth / 2 + rng.uniform(1.5, 5)), along + rng.uniform(-2, 2),
                            math.pi / 2 if side < 0 else -math.pi / 2))
    modules += [("inf_water_tower_a", 60.0, 60.0, 0.0), ("inf_pump_house_a", -60.0, -60.0, 0.0),
                ("inf_transformer_a", 30.0, -30.0, 0.0)]
    for index in range(10):
        modules.append(("prop_utility_pole_a", -140.0 + index * 30.0, -3.4, 0.0))
    return {"id": "village", "category": "residential", "pad": (330.0, 320.0), "modules": modules,
            "roads": lanes, "gate": (150.0, 2.0), "soft_pad": True}


KITS = {
    "military_outpost": military_outpost,
    "airstrip": airstrip,
    "harbor": harbor,
    "harbor_historic": lambda: harbor(historic=True),
    "industrial": industrial,
    "village": village,
}


class Site:
    def __init__(self, kit_id, x, z, rotation, name=None, level=None):
        self.kit_id = kit_id
        self.layout = KITS[kit_id]()
        self.x = float(x)
        self.z = float(z)
        self.rotation = float(rotation)
        self.name = name or kit_id
        self.level = level
        self.elevation = None

    def to_world(self, lx, lz):
        c, s = math.cos(self.rotation), math.sin(self.rotation)
        return self.x + lx * c + lz * s, self.z - lx * s + lz * c

    def pad_polygon(self, grow=0.0):
        width, depth = self.layout["pad"]
        ox, oz = self.layout.get("pad_offset", (0.0, 0.0))
        hw, hd = width / 2.0 + grow, depth / 2.0 + grow
        return [self.to_world(ox + sx * hw, oz + sz * hd) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def prepare(dataset, height, sites, falloff=60.0):
    """Flatten kit pads into the heightfield (returns the new height and pad mask)."""
    world = dataset.world
    pads = np.zeros(height.shape, dtype=np.float32)
    cells = max(1.0, falloff / world.spacing / 2.0)
    for site in sites:
        inner = polygon_mask(world, site.pad_polygon())
        if not inner.any():
            raise ValueError(f"Kit site {site.name} is outside the world")
        if site.level is not None:
            site.elevation = float(site.level)
        else:
            site.elevation = float(np.median(height[inner]))
        wide = polygon_mask(world, site.pad_polygon(grow=falloff)).astype(np.float32)
        weight = np.clip(blur(wide, cells) * 1.0, 0.0, 1.0)
        weight = np.maximum(weight * weight * (3 - 2 * weight), inner.astype(np.float32))
        if site.layout.get("soft_pad"):
            weight *= 0.75
        height = height * (1.0 - weight) + site.elevation * weight
        pads = np.maximum(pads, weight)
    return height.astype(np.float32), pads


def site_roads(dataset, height, sites, step=None):
    """Internal kit roads as Road objects (carved together with the network)."""
    from .roads import _gauss1d, resample
    world = dataset.world
    step = step or world.spacing
    result = []
    for site in sites:
        for index, (road_class, surface, width, shoulder, local) in enumerate(site.layout["roads"]):
            pts = resample([site.to_world(lx, lz) for lx, lz in local], step)
            elev = np.asarray(world.sample(height, pts[:, 0], pts[:, 1]), dtype=np.float64)
            elev = _gauss1d(elev, 24.0 / step)
            result.append(Road(f"{site.name}-{road_class}-{index}", road_class, surface, width, shoulder,
                               pts, elev, name=f"{site.name} {road_class}",
                               markings=road_class in ("runway", "taxiway")))
    return result


def _safe_module_position(site, asset, lx, lz, rotation, occupancy, max_distance=128.0):
    width, depth, _ = ASSETS[asset][1]
    global_rotation = rotation + site.rotation
    pad_width, pad_depth = site.layout["pad"]
    offset_x, offset_z = site.layout.get("pad_offset", (0.0, 0.0))
    limit_x = pad_width / 2.0 - width / 2.0 - 2.0
    limit_z = pad_depth / 2.0 - depth / 2.0 - 2.0

    def inside_pad(x, z):
        dx, dz = x - site.x, z - site.z
        c, s = math.cos(site.rotation), math.sin(site.rotation)
        local_x = dx * c - dz * s
        local_z = dx * s + dz * c
        return abs(local_x - offset_x) <= limit_x and abs(local_z - offset_z) <= limit_z

    x, z = site.to_world(lx, lz)
    position = occupancy.find_free(x, z, width, depth, global_rotation, max_distance=max_distance, step=4.0,
                                   grow=1.0, predicate=inside_pad)
    if position is None:
        raise RuntimeError(f"No road-clear placement found for {asset} at site {site.name}")
    occupancy.mark(position[0], position[1], width, depth, global_rotation, grow=1.5)
    return position


def populate(dataset, height, sites, placement_occupancy=None):
    """Add kit modules and site metadata to the dataset."""
    type_index = {entry["asset"]: entry["index"] for entry in dataset.instance_types}

    def type_for(asset):
        if asset not in type_index:
            category, _, collide, _ = ASSETS[asset]
            type_index[asset] = dataset.add_type(asset, category, sink=0.0, collide=collide)
        return type_index[asset]

    for number, site in enumerate(sites):
        groups = {}
        explicit = {}
        for asset, lx, lz, rot in site.layout["modules"]:
            rotation = rot + site.rotation
            if placement_occupancy is not None and ASSETS[asset][0] == "building":
                x, z = _safe_module_position(site, asset, lx, lz, rot, placement_occupancy)
            else:
                x, z = site.to_world(lx, lz)
            groups.setdefault(asset, []).append((x, z, rotation, 1.0))
        for asset, lx, lz, rot in site.layout.get("floating", []):
            x, z = site.to_world(lx, lz)
            explicit.setdefault((asset, "sea"), []).append((x, z, rot + site.rotation, 1.0))
        for asset, lx, lz, rot in site.layout.get("seabed", []):
            x, z = site.to_world(lx, lz)
            groups.setdefault(asset, []).append((x, z, rot + site.rotation, 1.0))
        for asset, items in groups.items():
            dataset.add_instances(type_for(asset), np.asarray(items, dtype=np.float32))
        for (asset, _), items in explicit.items():
            level = (dataset.sea_level or 0.0)
            offset = 0.25 if asset == "prt_boat_a" else -2.2
            dataset.add_instances(type_for(asset), np.asarray(items, dtype=np.float32),
                                  y=np.full(len(items), level + offset, dtype=np.float32))
        dataset.kit_sites.append({
            "id": f"{site.name}-{number}", "kit": site.kit_id, "category": site.layout["category"],
            "name": site.name, "x": round(site.x, 2), "z": round(site.z, 2), "rotation": round(site.rotation, 4),
            "elevation": round(site.elevation, 2),
            "pad": [[round(px, 2), round(pz, 2)] for px, pz in site.pad_polygon()],
            "gate": [round(v, 2) for v in site.to_world(*site.layout["gate"])],
            "moduleCount": len(site.layout["modules"]) + len(site.layout.get("floating", []))
                           + len(site.layout.get("seabed", [])),
        })
