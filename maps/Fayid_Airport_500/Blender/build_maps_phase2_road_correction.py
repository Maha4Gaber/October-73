import hashlib
import json
import math
import traceback
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"
INVENTORY = ROOT / "Tests" / "maps_phase2_layout_baseline_inventory.json"
BLEND = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.glb"
REPORT = ROOT / "Tests" / "maps_phase2_road_correction_build_v6.json"
STEP = 0.5
GAP = 0.05
ROUTES = (
    ("main_gate", 10, ((-100, -249), (-100, -205), (-100, -185))),
    ("administration", 6, ((-100, -185), (-70, -155), (-35, -122), (-10, -110),
                           (0, -104), (0, -100.7))),
    ("gate_guard", 3, ((-100, -215), (-82, -215), (-80, -215.5))),
    ("water", 6, ((-70, -155), (-104, -143), (-122, -128))),
    ("personnel", 6, ((-10, -110), (30, -124), (65, -137), (105, -137), (125, -136.1))),
    ("clinic", 6, ((30, -124), (30, -140), (32, -140))),
    ("mess", 6, ((105, -137), (145, -145), (157, -160))),
    ("service_spine", 6, ((-10, -110), (30, -100), (60, -75), (85, -55), (85, 30), (85, 80))),
    ("store", 6, ((85, -15), (125, -15), (155, -15), (155, -8.2))),
    ("workshop", 6, ((85, 38), (125, 40), (125, 45.9))),
    ("control", 6, ((85, 80), (110, 90), (110, 97))),
    ("communications", 6, ((110, 90), (135, 90), (137, 95))),
    ("hangar_personnel", 6, ((85, 80), (55, 80), (55, 96.5))),
    ("apron_service", 6, ((55, 80), (20, 86.5), (-10, 86.9))),
    ("apron_east_service", 6, ((55, 80), (30, 90), (16, 96))),
    ("fuel_service", 6, ((125, -15), (168, -15), (170, 14), (185, 33))),
)


def protected_rectangles(inventory):
    rectangles = [(name, item["bounds_xyz_m"])
                  for name, item in inventory["building_groups"].items()]
    rectangles.extend(inventory["operational_surfaces"].items())
    rectangles.append(("FAYID_500_ORIGINAL_FUEL", [[168, 37, 0], [202, 43, 6.1]]))
    return rectangles


def cell_blocked(i, j, rectangles):
    x, y = i * STEP, j * STEP
    if x < -250 or y < -250 or x + STEP > 250 or y + STEP > 250:
        return True
    for name, b in rectangles:
        margin = 0 if name in {"RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M"} else GAP
        if (x < b[1][0] + margin and x + STEP > b[0][0] - margin
                and y < b[1][1] + margin and y + STEP > b[0][1] - margin):
            return True
    return False


def rasterize(rectangles):
    cells = set()
    for _, width, points in ROUTES:
        radius = width / 2
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            dx, dy = x2 - x1, y2 - y1
            length_squared = dx * dx + dy * dy
            if length_squared == 0:
                raise ValueError("A road segment has zero length")
            for i in range(math.floor((min(x1, x2) - radius) / STEP),
                           math.ceil((max(x1, x2) + radius) / STEP)):
                for j in range(math.floor((min(y1, y2) - radius) / STEP),
                               math.ceil((max(y1, y2) + radius) / STEP)):
                    x, y = (i + 0.5) * STEP, (j + 0.5) * STEP
                    t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / length_squared))
                    if ((x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2 <= radius ** 2
                            and not cell_blocked(i, j, rectangles)):
                        cells.add((i, j))
    if not cells:
        raise RuntimeError("Road raster is empty")
    return cells


def connected_components(cells):
    remaining = set(cells)
    result = []
    while remaining:
        first = remaining.pop()
        stack = [first]
        component = {first}
        while stack:
            i, j = stack.pop()
            for neighbour in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
                if neighbour in remaining:
                    remaining.remove(neighbour)
                    component.add(neighbour)
                    stack.append(neighbour)
        result.append(component)
    return sorted(result, key=len, reverse=True)


def summarize_components(components):
    return [{"cells": len(part), "bounds_xy_m": [
        [min(i for i, _ in part) * STEP, min(j for _, j in part) * STEP],
        [(max(i for i, _ in part) + 1) * STEP, (max(j for _, j in part) + 1) * STEP],
    ]} for part in components]


def smoothed_boundary(cells, rectangles):
    edges = []
    for i, j in cells:
        for neighbour, edge in (
            ((i, j - 1), ((i, j), (i + 1, j))),
            ((i + 1, j), ((i + 1, j), (i + 1, j + 1))),
            ((i, j + 1), ((i + 1, j + 1), (i, j + 1))),
            ((i - 1, j), ((i, j + 1), (i, j))),
        ):
            if neighbour not in cells:
                edges.append(edge)
    neighbours = {}
    for a, b in edges:
        neighbours.setdefault(a, []).append(b)
        neighbours.setdefault(b, []).append(a)
    original = {key: (key[0] * STEP, key[1] * STEP) for key in neighbours}
    positions = dict(original)
    for _ in range(4):
        updated = dict(positions)
        for key, adjacent in neighbours.items():
            if len(adjacent) != 2:
                continue
            x, y = original[key]
            if abs(x) >= 249 or abs(y) >= 249:
                continue
            if any(b[0][0] - 1 <= x <= b[1][0] + 1
                   and b[0][1] - 1 <= y <= b[1][1] + 1 for _, b in rectangles):
                continue
            a, b = (positions[value] for value in adjacent)
            px, py = positions[key]
            nx, ny = (px + (a[0] + b[0]) / 2) / 2, (py + (a[1] + b[1]) / 2) / 2
            dx, dy = nx - x, ny - y
            length = math.hypot(dx, dy)
            if length > STEP * 0.4:
                nx, ny = x + dx * STEP * 0.4 / length, y + dy * STEP * 0.4 / length
            updated[key] = (nx, ny)
        positions = updated
    while True:
        reset = set()
        for i, j in cells:
            keys = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
            corners = [positions.get(key, (key[0] * STEP, key[1] * STEP)) for key in keys]
            for a, b, c in zip(corners, corners[1:] + corners[:1], corners[2:] + corners[:2]):
                if (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 1e-8:
                    reset.update(key for key in keys if key in positions and positions[key] != original[key])
                    break
        if not reset:
            break
        for key in reset:
            positions[key] = original[key]
    return positions, edges


def build():
    import bpy
    from mathutils import Matrix, Vector

    for path in (SOURCE, INVENTORY):
        if not path.is_file():
            raise FileNotFoundError(path)
    for path in (BLEND, GLB, REPORT):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite {path}")
    inventory = json.loads(INVENTORY.read_text(encoding="utf-8"))
    with SOURCE.open("rb") as source:
        source_hash = hashlib.file_digest(source, "sha256").hexdigest()
    if source_hash != inventory["backup_sha256"]["blend"]:
        raise RuntimeError("Baseline hash differs from saved inventory")
    rectangles = protected_rectangles(inventory)
    cells = rasterize(rectangles)
    components = connected_components(cells)
    if len(components) != 1:
        raise RuntimeError(f"Road raster disconnected: {summarize_components(components)}")
    boundary_positions, _ = smoothed_boundary(cells, rectangles)
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    terrain = scene.objects.get("TERRAIN_500M_BASE")
    subgrade = scene.objects.get("SOIL_APRON_SUBGRADE")
    old_roads = [scene.objects.get(name) for name in inventory["roads"]]
    if terrain is None or subgrade is None or any(obj is None or obj.type != "MESH" for obj in old_roads):
        raise RuntimeError("Terrain, apron subgrade, or required old road mesh missing")
    subgrade_points = [subgrade.matrix_world @ Vector(corner) for corner in subgrade.bound_box]
    subgrade_bounds = [[min(point[i] for point in subgrade_points) for i in range(3)],
                       [max(point[i] for point in subgrade_points) for i in range(3)]]
    material = old_roads[0].data.materials[0]
    if material is None:
        raise RuntimeError("Existing road material missing")
    inverse = terrain.matrix_world.inverted()
    direction = inverse.to_3x3() @ Vector((0, 0, -1))
    vertices, faces, index, ground = [], [], {}, []

    def ground_at(x, y):
        sx = max(-249.9999, min(249.9999, x))
        sy = max(-249.9999, min(249.9999, y))
        hit, local, _, _ = terrain.ray_cast(inverse @ Vector((sx, sy, 1000)), direction)
        if not hit:
            raise RuntimeError(f"Terrain ray missed road vertex ({x}, {y})")
        return (terrain.matrix_world @ local).z

    def vertex(i, j):
        key = (i, j)
        if key not in index:
            x, y = boundary_positions.get(key, (i * STEP, j * STEP))
            height = ground_at(x, y)
            z = height + 0.025
            dx = max(subgrade_bounds[0][0] - x, 0, x - subgrade_bounds[1][0])
            dy = max(subgrade_bounds[0][1] - y, 0, y - subgrade_bounds[1][1])
            blend = max(0, min(1, 1 - math.hypot(dx, dy) / 4))
            blend = blend * blend * (3 - 2 * blend)
            z += max(0, subgrade_bounds[1][2] + 0.005 - z) * blend
            if -125 <= x <= 15 and 82 <= y <= 90:
                blend = max(0, min(1, (y - 82) / 8))
                blend = blend * blend * (3 - 2 * blend)
                z += (0.18 - z) * blend
            elif 15 <= x <= 23 and 90 <= y <= 160:
                blend = max(0, min(1, (23 - x) / 8))
                blend = blend * blend * (3 - 2 * blend)
                z += (0.18 - z) * blend
            index[key] = len(vertices)
            vertices.append((x, y, z))
            ground.append(height)
        return index[key]

    for i, j in sorted(cells):
        faces.append((vertex(i, j), vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1)))

    def attach_to_entry(name, start_j, start_i, end_i, height_from_top):
        entry = scene.objects.get(name)
        if entry is None or entry.type != "MESH":
            raise RuntimeError(f"Missing entrance mesh: {name}")
        corners = [entry.matrix_world @ Vector(corner) for corner in entry.bound_box]
        end_y = min(point.y for point in corners)
        end_z = (max(point.z for point in corners) if height_from_top
                 else min(point.z for point in corners) + 0.02)
        new = []
        for i in range(start_i, end_i + 1):
            if (i, start_j) not in index:
                raise RuntimeError(f"Road edge missing at entrance: {name} {(i, start_j)}")
            x = i * STEP
            new.append(len(vertices))
            vertices.append((x, end_y, end_z))
            ground.append(ground_at(x, end_y))
        for i in range(start_i, end_i):
            if (i, start_j - 1) not in cells or (i, start_j) in cells:
                raise RuntimeError(f"Entrance approach is not a road boundary: {name} {(i, start_j)}")
            n = i - start_i
            faces.append((index[(i, start_j)], index[(i + 1, start_j)], new[n + 1], new[n]))

    attach_to_entry("ADMIN-01-ENTRANCE-LOWER-STEP", -196, -2, 2, False)
    attach_to_entry("HANGAR-01-SIDE-ENTRY-ROAD-CONNECTOR", 199, 108, 112, True)
    top_faces = len(faces)
    edge_counts = {}
    for face in faces:
        for a, b in zip(face, face[1:] + face[:1]):
            key = tuple(sorted((a, b)))
            if key not in edge_counts:
                edge_counts[key] = [0, (a, b)]
            edge_counts[key][0] += 1
    boundary_edges = [value[1] for value in edge_counts.values() if value[0] == 1]
    if any(value[0] > 2 for value in edge_counts.values()):
        raise RuntimeError("Road top surface has non-manifold shared edges")
    bottom = {}
    for a, b in boundary_edges:
        for top_index in (a, b):
            if top_index not in bottom:
                top = vertices[top_index]
                bottom[top_index] = len(vertices)
                vertices.append((top[0], top[1], ground[top_index] - 0.02))
                ground.append(ground[top_index])
        faces.append((a, bottom[a], bottom[b], b))
    mesh = bpy.data.meshes.new("MapsPhase2_CorrectedServiceRoadMesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.materials.append(material)
    uv = mesh.uv_layers.new(name="GLTF_SurfaceBake")
    for loop in mesh.loops:
        x, y, _ = vertices[loop.vertex_index]
        uv.data[loop.index].uv = (0.008 + (x + 250) / 500 * 0.06,
                                  0.01 + (y + 250) / 500 * 0.98)
    road = bpy.data.objects.new("MAPS_PHASE2_CORRECTED_SERVICE_ROADS", mesh)
    scene.collection.objects.link(road)

    fence = scene.objects.get("PH4_PERIMETER_FENCE_NORTH")
    gate = scene.objects.get("PH4_GATE-01_GATE")
    if fence is None or gate is None or fence.type != "MESH" or gate.type != "MESH":
        raise RuntimeError("Expected existing gate and fence meshes are missing")
    fence_corners = [fence.matrix_world @ Vector(corner) for corner in fence.bound_box]
    gate_corners = [gate.matrix_world @ Vector(corner) for corner in gate.bound_box]
    fmin = [min(point[i] for point in fence_corners) for i in range(3)]
    fmax = [max(point[i] for point in fence_corners) for i in range(3)]
    gate_min = min(point.x for point in gate_corners)
    gate_max = max(point.x for point in gate_corners)
    if not (fmin[0] < gate_min < gate_max < fmax[0]):
        raise RuntimeError("Gate is not inside the expected fence span")
    fence_vertices, fence_faces = [], []
    for left, right in ((fmin[0], gate_min), (gate_max, fmax[0])):
        start = len(fence_vertices)
        fence_vertices.extend(((left, fmin[1], fmin[2]), (right, fmin[1], fmin[2]),
                               (right, fmax[1], fmin[2]), (left, fmax[1], fmin[2]),
                               (left, fmin[1], fmax[2]), (right, fmin[1], fmax[2]),
                               (right, fmax[1], fmax[2]), (left, fmax[1], fmax[2])))
        fence_faces.extend(tuple(start + i for i in face) for face in
                           ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                            (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)))
    fence_mesh = bpy.data.meshes.new("MapsPhase2_GateOpeningFenceMesh")
    fence_mesh.from_pydata(fence_vertices, [], fence_faces)
    fence_mesh.update()
    for fence_material in fence.data.materials:
        fence_mesh.materials.append(fence_material)
    fence.data = fence_mesh
    fence.matrix_world = Matrix.Identity(4)

    trolley = scene.objects.get("PH5_SERVICE_TROLLEY_5")
    debris = scene.objects.get("PH3_DEBRIS_SERVICE_EDGE")
    if trolley is None or debris is None:
        raise RuntimeError("Expected obstructing props are missing")
    trolley_origin = trolley.matrix_world.translation
    debris_origin = debris.matrix_world.translation
    trolley_dz = ground_at(trolley_origin.x + 12, trolley_origin.y) - ground_at(trolley_origin.x, trolley_origin.y)
    debris_dz = ground_at(debris_origin.x - 8, debris_origin.y - 12) - ground_at(debris_origin.x, debris_origin.y)
    moved = {}
    for name, delta in (
        ("PH5_SERVICE_TROLLEY_5", (12, 0, trolley_dz)),
        ("PH5_SERVICE_WHEEL_5_A", (12, 0, trolley_dz)),
        ("PH5_SERVICE_WHEEL_5_B", (12, 0, trolley_dz)),
        ("PH3_DEBRIS_SERVICE_EDGE", (-8, -12, debris_dz)),
    ):
        obj = scene.objects.get(name)
        if obj is None or obj.type != "MESH":
            raise RuntimeError(f"Expected service prop missing: {name}")
        before = obj.matrix_world.translation.copy()
        matrix = obj.matrix_world.copy()
        matrix.translation = before + Vector(delta)
        obj.matrix_world = matrix
        moved[name] = {"old_xyz_m": list(before), "new_xyz_m": list(matrix.translation)}
    for obj in old_roads:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), copy=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    result = bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True)
    if "FINISHED" not in result or not GLB.is_file():
        raise RuntimeError(f"GLB export failed: {result}")
    report = {
        "status": "IN_PROGRESS", "source_sha256": source_hash,
        "working_blend": str(BLEND.relative_to(ROOT)), "working_glb": str(GLB.relative_to(ROOT)),
        "road_surface": road.name, "grid_spacing_m": STEP, "vertices": len(vertices),
        "top_quads": top_faces, "boundary_skirt_quads": len(boundary_edges),
        "road_uv": "GLTF_SurfaceBake, restricted to the verified non-black top-surface island of the existing road bake",
        "components": summarize_components(components),
        "gate_fence_opening_x_m": [gate_min, gate_max],
        "gate_mesh_unchanged_and_closed": True,
        "relocated_obstructing_service_props": moved,
        "routes": [{"name": name, "width_m": width, "points_xy_m": points} for name, width, points in ROUTES],
        "replaced_road_objects": list(inventory["roads"]),
        "limitations": [
            "Experimental smoothed raster surface; turning radii and edge appearance require visual review.",
            "Building envelopes used to protect all original components can leave short approach gaps.",
            "The original closed gate remains in place; no gate-opening gameplay is implemented.",
            "Only the network mesh connectivity is measured here; entrance connections and 3D clearances need validation.",
            "Road edge skirt follows terrain samples; GLB reimport and Blender/R3F comparison remain pending.",
        ],
    }
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2, allow_nan=False)
    print(f"ROAD CORRECTION WORKING COPY SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        build()
    except Exception as error:
        print(f"ROAD CORRECTION FAILED: {error}")
        traceback.print_exc()
        raise
