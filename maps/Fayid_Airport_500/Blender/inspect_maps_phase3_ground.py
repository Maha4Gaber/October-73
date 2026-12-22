"""Inspect candidate track clearance and rock-to-terrain vertex contact."""

import json
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase3_Baseline_v7.blend"
OUTPUT = ROOT / "Tests" / "maps_phase3_ground_contact_inspection.json"
PATHS = [
    [(-225, -160), (-210, -145), (-194, -129), (-179, -110)],
    [(-222, -35), (-205, -14), (-190, 10), (-177, 33)],
    [(180, -190), (190, -171), (203, -149), (216, -130)],
]


def ground(terrain, x, y):
    inverse = terrain.matrix_world.inverted()
    hit, point, _, _ = terrain.ray_cast(
        inverse @ Vector((x, y, 1000)), inverse.to_3x3() @ Vector((0, 0, -1))
    )
    if not hit:
        raise RuntimeError(f"No terrain at {x}, {y}")
    return (terrain.matrix_world @ point).z


def world_tree(obj, depsgraph):
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    try:
        vertices = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
        polygons = [tuple(poly.vertices) for poly in mesh.polygons]
        return BVHTree.FromPolygons(vertices, polygons)
    finally:
        evaluated.to_mesh_clear()


def bounds(obj):
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (
        min(p.x for p in points), max(p.x for p in points),
        min(p.y for p in points), max(p.y for p in points),
    )


def sample_path(points):
    for start, end in zip(points, points[1:]):
        a, b = Vector(start), Vector(end)
        steps = max(1, int((b - a).length / 1.0))
        for index in range(steps + 1):
            yield a.lerp(b, index / steps)


def inspect():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    if OUTPUT.exists():
        raise FileExistsError(OUTPUT)
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    terrain = bpy.context.scene.objects["TERRAIN_500M_BASE"]
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and o != terrain]
    entries = [(o, bounds(o)) for o in meshes]
    trees = {}
    paths = []
    for points in PATHS:
        blockers = {}
        for p in sample_path(points):
            z = ground(terrain, p.x, p.y)
            for obj, (x0, x1, y0, y1) in entries:
                if not (x0 - 5 <= p.x <= x1 + 5 and y0 - 5 <= p.y <= y1 + 5):
                    continue
                if obj.name not in trees:
                    trees[obj.name] = world_tree(obj, depsgraph)
                nearest = trees[obj.name].find_nearest(Vector((p.x, p.y, z)), 5)
                if nearest[0] is not None:
                    blockers[obj.name] = min(blockers.get(obj.name, 5), nearest[3])
        paths.append({"points_xy_m": points, "blockers_within_5m": blockers})

    rocks = []
    for obj in meshes:
        if not (obj.name.startswith("ROCK_") or obj.name.startswith("PH5_DESERT_ROCK_")):
            continue
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        try:
            vertices = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
            gaps = [p.z - ground(terrain, p.x, p.y) for p in vertices]
            rocks.append({
                "object": obj.name, "sampled_vertices": len(vertices),
                "minimum_vertex_gap_m": min(gaps), "maximum_vertex_gap_m": max(gaps),
                "mesh_height_m": max(p.z for p in vertices) - min(p.z for p in vertices),
            })
        finally:
            evaluated.to_mesh_clear()
    with OUTPUT.open("x", encoding="utf-8") as file:
        json.dump({"status": "INSPECTION_ONLY", "paths": paths, "rocks": rocks}, file, indent=2)
    print("INSPECTION", OUTPUT, "rocks", len(rocks))
    for item in paths:
        print("PATH", item)
    for rock in rocks:
        print("ROCK", rock)


if __name__ == "__main__":
    inspect()
