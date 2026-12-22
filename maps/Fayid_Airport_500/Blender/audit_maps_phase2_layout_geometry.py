import json
import math
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"
INVENTORY = ROOT / "Tests" / "maps_phase2_layout_baseline_inventory.json"
OUTPUTS = {
    "distribution": ROOT / "Tests" / "maps_phase2_building_distribution_report_top_faces.json",
    "roads": ROOT / "Tests" / "maps_phase2_road_network_validation_top_faces.json",
    "ground": ROOT / "Tests" / "maps_phase2_ground_contact_validation_top_faces.json",
}
EPS = 1e-8


def cross(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def area(poly):
    return abs(sum(a[0] * b[1] - b[0] * a[1]
                   for a, b in zip(poly, poly[1:] + poly[:1]))) / 2 if poly else 0


def projected_triangles(obj):
    obj.data.calc_loop_triangles()
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    normal_matrix = obj.matrix_world.to_3x3().inverted().transposed()
    unique = {}
    for tri in obj.data.loop_triangles:
        normal = normal_matrix @ obj.data.polygons[tri.polygon_index].normal
        if normal.z <= EPS:
            continue
        points = [vertices[index] for index in tri.vertices]
        triangle = [(p.x, p.y) for p in points]
        signed = cross(*triangle)
        if abs(signed) < EPS:
            continue
        if signed < 0:
            triangle.reverse()
        key = tuple(sorted((round(x, 6), round(y, 6)) for x, y in triangle))
        unique[key] = triangle
    return list(unique.values())


def intersection_area(subject, clip):
    polygon = list(subject)
    for a, b in zip(clip, clip[1:] + clip[:1]):
        previous = polygon
        polygon = []
        if not previous:
            break
        for start, end in zip(previous, previous[1:] + previous[:1]):
            ds, de = cross(a, b, start), cross(a, b, end)
            if (ds >= -EPS) != (de >= -EPS):
                t = ds / (ds - de)
                polygon.append((start[0] + t * (end[0] - start[0]),
                                start[1] + t * (end[1] - start[1])))
            if de >= -EPS:
                polygon.append(end)
    return area(polygon)


def overlap(first, second):
    return sum(intersection_area(a, b) for a in first for b in second)


def bounds(obj):
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return [[min(p[i] for p in points) for i in range(3)],
            [max(p[i] for p in points) for i in range(3)]]


def sample_foundation(terrain, obj, triangles):
    box = bounds(obj)
    inverse = terrain.matrix_world.inverted()
    direction = inverse.to_3x3() @ Vector((0, 0, -1))
    gaps, cover = [], []
    missed = 0
    for x in range(math.ceil(box[0][0]), math.floor(box[1][0]) + 1):
        for y in range(math.ceil(box[0][1]), math.floor(box[1][1]) + 1):
            point = (x, y)
            if not any(all(cross(a, b, point) >= -EPS
                           for a, b in zip(tri, tri[1:] + tri[:1])) for tri in triangles):
                continue
            hit, local, _, _ = terrain.ray_cast(inverse @ Vector((x, y, 1000)), direction)
            if not hit:
                missed += 1
                continue
            height = (terrain.matrix_world @ local).z
            gaps.append(max(0.0, box[0][2] - height))
            cover.append(max(0.0, height - box[1][2]))
    if not gaps:
        raise RuntimeError(f"No ground samples for {obj.name}")
    return {
        "foundation_z_bounds_m": box[0][2:3] + box[1][2:3],
        "grid_spacing_m": 1,
        "samples": len(gaps),
        "missed_terrain_rays": missed,
        "max_gap_below_foundation_m": max(gaps),
        "samples_gap_over_0_05m": sum(gap > 0.05 for gap in gaps),
        "max_terrain_above_foundation_top_m": max(cover),
        "samples_above_top_over_0_05m": sum(value > 0.05 for value in cover),
    }


def run():
    for path in (SOURCE, INVENTORY):
        if not path.is_file():
            raise FileNotFoundError(path)
    for path in OUTPUTS.values():
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite {path}")
    inventory = json.loads(INVENTORY.read_text(encoding="utf-8"))
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    root = scene.objects.get("FAYID_500_ORIGINAL_BUILDINGS")
    terrain = scene.objects.get("TERRAIN_500M_BASE")
    if root is None or terrain is None:
        raise RuntimeError("Building group or terrain missing")

    roads = {name: projected_triangles(scene.objects[name]) for name in inventory["roads"]}
    surfaces = {name: projected_triangles(scene.objects[name]) for name in inventory["operational_surfaces"]}
    foundations = {}
    for group in root.children:
        for obj in group.children_recursive:
            if obj.type == "MESH" and "FOUNDATION" in obj.name.upper():
                foundations[obj.name] = (group.name, obj, projected_triangles(obj))
    if not foundations:
        raise RuntimeError("No building foundations found")

    road_surface_overlaps = []
    road_foundation_overlaps = []
    for road, road_triangles in roads.items():
        for surface, surface_triangles in surfaces.items():
            value = overlap(road_triangles, surface_triangles)
            if value > 0.01:
                road_surface_overlaps.append({"road": road, "surface": surface, "projected_area_m2": value})
        for name, (building, _, triangles) in foundations.items():
            value = overlap(road_triangles, triangles)
            if value > 0.01:
                road_foundation_overlaps.append(
                    {"road": road, "building": building, "foundation": name, "projected_area_m2": value})

    connection_areas = []
    names = sorted(roads)
    for index, name in enumerate(names):
        for other in names[index + 1:]:
            value = overlap(roads[name], roads[other])
            if value > 0.01:
                connection_areas.append({"roads": [name, other], "projected_area_m2": value})

    groups = {}
    for name, group in inventory["building_groups"].items():
        box = group["bounds_xyz_m"]
        groups[name] = {
            "origin_xyz_m": group["origin_xyz_m"],
            "bounds_xyz_m": box,
            "dimensions_xyz_m": group["dimensions_xyz_m"],
            "mesh_count": group["mesh_count"],
            "relocated": False,
        }
    ground_samples = {name: {"building": group, **sample_foundation(terrain, obj, triangles)}
                      for name, (group, obj, triangles) in foundations.items()}
    shared = {
        "status": "IN_PROGRESS",
        "scope": "Baseline v4, before layout correction; not a final acceptance result.",
        "source": str(SOURCE.relative_to(ROOT)),
    }
    reports = {
        "distribution": {
            **shared, "coordinate_system": inventory["coordinate_system"], "buildings": groups,
            "relocations": [],
            "observations": [
                "The hangar group includes an aircraft-apron connector; group bounds alone cannot establish a building collision.",
                "No relocation has been performed; empty space is not evidence that a building should be moved.",
                "Administration and accommodation are south of the operational area; hangar, control and workshop are closer to it.",
            ],
            "limitations": [
                "Access suitability, historical zoning and visual composition remain to be reviewed.",
                "Bounds include accessory meshes and cannot prove geometry clearance.",
            ],
        },
        "roads": {
            **shared,
            "method": "Sum of intersections of upward-facing XY-projected mesh triangles, not 3D volume collisions.",
            "road_surface_projected_overlaps": road_surface_overlaps,
            "road_foundation_projected_overlaps": road_foundation_overlaps,
            "road_pair_projected_overlaps": connection_areas,
            "limitations": [
                "Projected area may include intentional connections; height and design intent need separate review.",
                "The projected-triangle sum can overcount if an object has multiple overlapping upward-facing surfaces.",
                "Road pairs touching only at an edge are not listed; building doors and road widths need further review.",
                "Other components, non-foundation obstacles, turns and the revised network are not yet checked.",
            ],
        },
        "ground": {
            **shared,
            "method": "Vertical terrain raycasts on a 1 m XY grid within projected foundation triangles.",
            "foundation_samples": ground_samples,
            "limitations": [
                "Measured gaps compare terrain with the foundation's world bounding-box bottom, not its complete underside.",
                "Rays sample at 1 m spacing and cannot rule out defects between samples.",
                "Roads, rocks, other props, and buildings without a named foundation are not covered by this test.",
                "A terrain height above the slab top is a review flag, not proof that walls are buried.",
            ],
        },
    }
    for name, report in reports.items():
        with OUTPUTS[name].open("x", encoding="utf-8") as output:
            json.dump(report, output, indent=2, allow_nan=False)
        print(f"MAPS PHASE 2 BASELINE AUDIT SAVED: {OUTPUTS[name]}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"MAPS PHASE 2 BASELINE AUDIT FAILED: {error}")
        traceback.print_exc()
        raise
