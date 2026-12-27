import json
import math
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "production" / "blender" / "tools"))

from envlib import kits
from envlib.assets_spec import ASSETS
from envlib.envs.base import Occupancy
from envlib.envs.urban import _place_clearance_asset, district_coordinates, local_street_intervals


ROOT = Path(__file__).resolve().parents[1]
URBAN_V5 = ROOT / "viewer" / "public" / "environments" / "modern-urban-master-v5"


def published_roads():
    with (URBAN_V5 / "roads.json").open(encoding="utf-8") as source:
        return json.load(source)["roads"]


def occupancy_from_published_roads(roads, center_x, center_z, radius, extent=4096.0):
    occupancy = Occupancy(extent, 2.0)
    min_x, max_x = center_x - radius, center_x + radius
    min_z, max_z = center_z - radius, center_z + radius
    for road in roads:
        points = road["points"]
        if (max(point[0] for point in points) < min_x or min(point[0] for point in points) > max_x
                or max(point[2] for point in points) < min_z or min(point[2] for point in points) > max_z):
            continue
        occupancy.mark_road(SimpleNamespace(
            pts=np.asarray([(point[0], point[2]) for point in points]),
            width=road["width"],
            shoulder=road["shoulder"],
        ))
    return occupancy


class _MemoryDataset:
    def __init__(self):
        self.instance_types = []
        self.instances = []
        self.kit_sites = []
        self.sea_level = None

    def add_type(self, asset, category, sink=0.0, collide=None):
        index = len(self.instance_types)
        self.instance_types.append({"index": index, "asset": asset, "category": category})
        return index

    def add_instances(self, type_index, items, y=None):
        self.instances.append((type_index, np.asarray(items, dtype=np.float32).copy()))


class UrbanRefinementTests(unittest.TestCase):
    def test_district_warp_changes_street_heading_without_folding(self):
        angles = []
        for u in range(-2000, 2001, 200):
            for v in range(-2000, 2001, 200):
                origin = np.array(district_coordinates(u, v))
                along_u = np.array(district_coordinates(u + 1, v)) - origin
                along_v = np.array(district_coordinates(u, v + 1)) - origin
                self.assertGreater(np.linalg.det(np.array([along_u, along_v])), 0.8)
                angles.append(np.arctan2(along_u[1], along_u[0]))
        self.assertGreater(max(angles) - min(angles), 0.2)

    def test_sections_are_reproducible_and_reach_arterial_corridors(self):
        lines = [(0.0, "arterial"), (120.0, "street"), (512.0, "arterial"),
                 (1024.0, "arterial"), (1536.0, "arterial"), (2048.0, "arterial")]
        first = local_street_intervals(lines, np.random.default_rng(42))
        second = local_street_intervals(lines, np.random.default_rng(42))
        self.assertEqual(first, second)
        self.assertTrue(first)
        starts = {-18.0, 494.0, 1006.0, 1518.0}
        ends = {530.0, 1042.0, 1554.0, 2066.0}
        for start, end in first:
            self.assertIn(start, starts)
            self.assertIn(end, ends)
            self.assertLess(start, end)
        for left, right in zip(first, first[1:]):
            self.assertLess(left[1], right[0])
        self.assertLess(sum(end - start for start, end in first), 2084.0)

    def test_no_corridors_produces_no_sections(self):
        self.assertEqual(local_street_intervals([(0.0, "street")], np.random.default_rng(1)), [])

    def test_opt_in_moves_water_tower_off_its_published_street(self):
        roads = published_roads()
        x, z = -0.36 * 4096.0, 0.33 * 4096.0
        road_occupancy = occupancy_from_published_roads(roads, x, z, 150.0)
        width, depth, _ = ASSETS["inf_water_tower_a"][1]
        self.assertFalse(road_occupancy.free(x, z, width, depth, 0.0, grow=1.0))
        placement_occupancy = occupancy_from_published_roads(roads, x, z, 150.0)

        placed = _place_clearance_asset(placement_occupancy, "inf_water_tower_a", x, z)

        self.assertNotEqual(placed, (x, z))
        self.assertTrue(road_occupancy.free(placed[0], placed[1], width, depth, 0.0, grow=1.0))

    def test_kit_buildings_clear_published_city_and_kit_roads_only_when_opted_in(self):
        roads = published_roads()
        site_x, site_z = 0.33 * 4096.0, 0.24 * 4096.0
        site = kits.Site("industrial", site_x, site_z, math.radians(12.0), name="industrial-test")
        site.elevation = 0.0
        road_occupancy = occupancy_from_published_roads(roads, site_x, site_z, 340.0)
        target_x, target_z = site.to_world(-30.0, 66.0)
        target_rotation = math.radians(12.0)
        width, depth, _ = ASSETS["ind_shed_a"][1]
        self.assertFalse(road_occupancy.free(target_x, target_z, width, depth, target_rotation, grow=1.0))

        default_dataset = _MemoryDataset()
        kits.populate(default_dataset, None, [site])
        default_sheds = [items for type_index, items in default_dataset.instances
                         if default_dataset.instance_types[type_index]["asset"] == "ind_shed_a"]
        self.assertTrue(any(math.hypot(item[0] - target_x, item[1] - target_z) < 0.01
                            for items in default_sheds for item in items))

        safe_site = kits.Site("industrial", site_x, site_z, math.radians(12.0), name="industrial-safe-test")
        safe_site.elevation = 0.0
        placement_occupancy = occupancy_from_published_roads(roads, site_x, site_z, 340.0)
        safe_dataset = _MemoryDataset()
        kits.populate(safe_dataset, None, [safe_site], placement_occupancy=placement_occupancy)

        for type_index, items in safe_dataset.instances:
            asset = safe_dataset.instance_types[type_index]["asset"]
            if ASSETS[asset][0] != "building":
                continue
            width, depth, _ = ASSETS[asset][1]
            for x, z, rotation, scale in items:
                self.assertTrue(road_occupancy.free(x, z, width * scale, depth * scale, rotation, grow=1.0),
                                f"{asset} overlaps a published road at {(float(x), float(z))}")
        safe_sheds = [items for type_index, items in safe_dataset.instances
                      if safe_dataset.instance_types[type_index]["asset"] == "ind_shed_a"]
        self.assertFalse(any(math.hypot(item[0] - target_x, item[1] - target_z) < 0.01
                             for items in safe_sheds for item in items))


if __name__ == "__main__":
    unittest.main()
