"""Author editable, self-contained Blender scenes from verified published grids."""

import time

import bpy
import numpy as np

from .common import (MATERIALS_PUBLIC, PRODUCTION, ensure_dir, file_record, log,
                     read_json, sha256_file, write_json)
from .matlib import create_blended_terrain_material
from .material_defs import DEFINITIONS
from .published import Published

MODERN_V4_MATERIALS = {
    "glass_window": "modern_window_daylight_v4",
    "facade_plaster_bay": "modern_plaster_bay_v4",
    "facade_concrete_bay": "modern_concrete_bay_v4",
    "facade_stone_bay": "modern_stone_bay_v4",
}
MODERN_V5_MATERIALS = {
    **MODERN_V4_MATERIALS,
    "facade_plaster": "modern_plaster_wall_v5",
    "facade_concrete": "modern_concrete_wall_v5",
    "facade_stone": "modern_stone_wall_v5",
}


def _append(folder, manifest_name, kind, names):
    record = read_json(folder / manifest_name)["blend"]
    path = folder / record["path"]
    if sha256_file(path) != record["sha256"]:
        raise ValueError(f"Source hash mismatch: {path}")
    with bpy.data.libraries.load(str(path), link=False) as (source, dest):
        missing = set(names) - set(getattr(source, kind))
        if missing:
            raise KeyError(f"{path}: missing {sorted(missing)}")
        setattr(dest, kind, list(names))
    return dict(zip(names, getattr(dest, kind), strict=True))


def _object(collection, name, vertices, faces, materials=(), uv=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    for material in materials:
        mesh.materials.append(material)
    mesh.update()
    if uv is not None:
        indices = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get("vertex_index", indices)
        layer = mesh.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", np.asarray(uv, dtype=np.float32)[indices].ravel())
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


def _terrain(data, collection, level, terrain_material):
    layers = data.manifest["layers"]
    if len(layers) != 8:
        raise ValueError(f"Expected 8 terrain splat layers, found {len(layers)}")
    step = data.spacing * (1 << level)
    cells = data.tile_cells
    n = cells + 1
    i, j = np.meshgrid(np.arange(n), np.arange(n))
    start = (j[:-1, :-1] * n + i[:-1, :-1]).ravel()
    faces = np.column_stack((start, start + n, start + n + 1, start + 1)).tolist()
    weights = data.splat()
    for tz in range((data.level_nodes(level) - 1) // cells):
        for tx in range((data.level_nodes(level) - 1) // cells):
            x = (tx * cells + i) * step - data.half
            z = (tz * cells + j) * step - data.half
            y = data.tile(level, tx, tz) * data.h_scale + data.h_min
            coords = np.column_stack((x.ravel(), -z.ravel(), y.ravel()))
            obj = _object(collection, f"Terrain_L{level}_{tx}_{tz}", coords.tolist(), faces,
                          [terrain_material])
            obj["collision"] = "heightfield"
            obj["spacingMeters"] = step
            mesh = obj.data
            mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
            vertex_weights = data.sample_raster(weights, x, z).astype(np.float32)
            totals = vertex_weights.sum(axis=2, keepdims=True)
            vertex_weights /= np.maximum(totals, 1e-6)
            face_vertices = np.asarray(faces, dtype=np.int32)
            for index, layer in enumerate(layers):
                if layer.get("index") != index:
                    raise ValueError(f"Terrain layer order mismatch at index {index}")
                attribute = mesh.attributes.new(
                    name=f"envlib_weight_{index}", type="FLOAT", domain="POINT")
                attribute.data.foreach_set("value", vertex_weights[..., index].ravel())
                uv = mesh.uv_layers.new(name=f"ENV_UV_{layer['material']}")
                uv.data.foreach_set(
                    "uv",
                    (coords[face_vertices, :2] / float(layer["tileMeters"])).astype(np.float32).ravel(),
                )
            mesh.update()


def _strip(collection, entry, material, tile, road=True):
    points = np.asarray(entry["points"], dtype=float)
    tangent = np.gradient(points[:, [0, 2]], axis=0)
    tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-8)
    station = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points[:, [0, 2]], axis=0), axis=1))]
    half = entry["width"] / 2
    vertices, faces, uv = [], [], []
    for k, ((x, y, z), (dx, dz)) in enumerate(zip(points, tangent)):
        for side in (-1, 0, 1):
            crown = half * 0.02 if road and side == 0 else 0
            vertices.append((x - dz * half * side, -z - dx * half * side, y + crown))
            uv.append(((side + 1) / 2, station[k] / tile))
        if k:
            for a in (k * 3 - 3, k * 3 - 2):
                faces.append((a, a + 1, a + 4, a + 3))
    obj = _object(collection, entry["id"], vertices, faces, [material], uv)
    if road:
        obj["collision"] = "deck"
        obj["friction"] = entry["friction"]


def _instances(data, collection, prototypes):
    # One point cloud per asset; the modifier keeps every placement editable without 100k objects.
    points = data.instances
    for spec in data.instance_types():
        rows = points[points[:, 5] == spec["index"]]
        if not len(rows):
            continue
        name = spec["asset"]
        obj = _object(collection, name, np.column_stack((rows[:, 0], -rows[:, 2], rows[:, 1])).tolist(), [])
        obj["collision"] = spec["collide"] or "none"
        group = bpy.data.node_groups.new(f"Scatter_{name}", "GeometryNodeTree")
        for direction in ("INPUT", "OUTPUT"):
            group.interface.new_socket(name="Geometry", in_out=direction, socket_type="NodeSocketGeometry")
        nodes, link = group.nodes, group.links.new
        source = nodes.new("GeometryNodeObjectInfo")
        source.inputs["Object"].default_value = prototypes[f"{name}_LOD1"]
        scatter = nodes.new("GeometryNodeInstanceOnPoints")
        link(nodes.new("NodeGroupInput").outputs[0], scatter.inputs["Points"])
        link(source.outputs["Geometry"], scatter.inputs["Instance"])
        for attr, col, socket in (("yaw", 3, "Rotation"), ("scale_factor", 4, "Scale")):
            values = obj.data.attributes.new(attr, "FLOAT", "POINT")
            values.data.foreach_set("value", rows[:, col].copy())
            node = nodes.new("GeometryNodeInputNamedAttribute")
            node.data_type = "FLOAT"
            node.inputs["Name"].default_value = attr
            output = node.outputs["Attribute"]
            if col == 3:
                rotation = nodes.new("ShaderNodeCombineXYZ")
                link(output, rotation.inputs["Z"])
                output = rotation.outputs[0]
            link(output, scatter.inputs[socket])
        link(scatter.outputs["Instances"], nodes.new("NodeGroupOutput").inputs[0])
        obj.modifiers.new("Placements", "NODES").node_group = group


def author_master(env_id, max_nodes=1025):
    started = time.perf_counter()

    def stage(message):
        if env_id in ("modern-urban-master-v4", "modern-urban-master-v5"):
            log(f"{env_id}: {message} at {time.perf_counter() - started:.1f}s")

    data = Published(env_id)
    errors = data.verify_files()
    if errors:
        raise ValueError(errors[:5])
    if not bpy.app.background:
        raise RuntimeError("Run in a fresh background Blender process")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    level = data.level_for_nodes(max_nodes)
    scene["dataset"] = env_id
    scene["terrainLOD"] = level
    scene["manifestSHA256"] = sha256_file(data.folder / "manifest.json")
    scene["axes"] = "X east, Y north (-Z viewer), Z up; metres"
    layers = {}
    for name in ("Terrain", "Roads", "Instances", "Water"):
        layers[name] = bpy.data.collections.new(name)
        scene.collection.children.link(layers[name])
    base = PRODUCTION / "blender"
    tiles = {e["id"]: e["tileMeters"] for e in read_json(MATERIALS_PUBLIC / "index.json")["materials"]}
    instance_types = data.instance_types()
    has_office = any(t["asset"].startswith("bld_office_") for t in instance_types)
    needed = {road["material"] for road in data.roads["roads"]}
    if has_office:
        needed.add("facade_glass_daylight")
    replacements = (MODERN_V5_MATERIALS if env_id == "modern-urban-master-v5" else
                    MODERN_V4_MATERIALS if env_id == "modern-urban-master-v4" else {})
    needed.update(replacements.values())
    material_source = None
    missing_by_source = {}
    versions = (("v7", "v6", "v5", "v4", "v3", "v2", "v1") if env_id == "modern-urban-master-v5" else
                ("v6", "v5", "v4", "v3", "v2", "v1") if env_id == "modern-urban-master-v4" else
                ("v5", "v4", "v3", "v2", "v1"))
    for version in versions:
        candidate = base / "materials" / f"library-{version}"
        manifest_path = candidate / "library_manifest.json"
        if not manifest_path.is_file():
            continue
        available = set(read_json(manifest_path)["materials"])
        missing = needed - available
        if not missing:
            material_source = candidate
            break
        missing_by_source[version] = sorted(missing)
    if material_source is None:
        raise FileNotFoundError(
            f"No material library contains all required materials {sorted(needed)}; "
            f"missing by library: {missing_by_source}. Build the matching Blender material library "
            "before authoring this scene")
    source_manifest = read_json(material_source / "library_manifest.json")
    mats = _append(material_source, "library_manifest.json", "materials",
                   [f"ENV_MAT_{name}" for name in sorted(needed)])
    materials = {name.removeprefix("ENV_MAT_"): mat for name, mat in mats.items()}
    stage("materials appended")
    definitions = {definition["id"]: definition for definition in DEFINITIONS}
    terrain_definitions = []
    for index, layer in enumerate(data.manifest["layers"]):
        definition = definitions.get(layer["material"])
        if definition is None:
            raise KeyError(f"No procedural material definition for terrain layer {layer['material']}")
        terrain_definitions.append({
            **definition,
            "weight_attribute": f"envlib_weight_{index}",
            "uv_layer": f"ENV_UV_{layer['material']}",
        })
    terrain_material = create_blended_terrain_material(
        terrain_definitions, int(data.manifest["generator"]["seed"]))
    _terrain(data, layers["Terrain"], level, terrain_material)
    stage("terrain created")
    for road in data.roads["roads"]:
        _strip(layers["Roads"], road, materials[road["material"]], tiles[road["material"]])
    stage("roads created")
    prototypes = _append(base / "assets", "assets_manifest.json", "objects",
                         [f"{t['asset']}_LOD1" for t in instance_types])
    if has_office:
        daylight = materials["facade_glass_daylight"]
        for name, prototype in prototypes.items():
            if not name.startswith(("bld_office_a_", "bld_office_b_")):
                continue
            for index, material in enumerate(prototype.data.materials):
                if material and material.name.removeprefix("ENV_MAT_") == "facade_glass":
                    prototype.data.materials[index] = daylight
    if replacements:
        for name, prototype in prototypes.items():
            if not name.startswith(("bld_", "res_villa_")):
                continue
            for index, material in enumerate(prototype.data.materials):
                if material:
                    replacement = replacements.get(material.name.removeprefix("ENV_MAT_"))
                    if replacement:
                        prototype.data.materials[index] = materials[replacement]
    _instances(data, layers["Instances"], prototypes)
    stage("instances created")
    sea = data.manifest["seaLevel"]
    if sea is not None or data.features["water"]:
        water = bpy.data.materials.new("Water")
        water.use_nodes = True
        shader = water.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (0.028, 0.18, 0.22, 1)
        shader.inputs["Roughness"].default_value = 0.14
        shader.inputs["Transmission Weight"].default_value = 0.55
        if sea is not None:
            h = data.half
            _object(layers["Water"], "Sea", [(-h,-h,sea), (h,-h,sea), (h,h,sea), (-h,h,sea)],
                    [(0, 1, 2, 3)], [water])
        for body in data.features["water"]:
            if "points" in body:
                _strip(layers["Water"], body, water, 4, False)
            elif "polygon" in body:
                vertices = [(x, -z, body["level"]) for x, z in body["polygon"]]
                _object(layers["Water"], body["id"], vertices, [tuple(range(len(vertices)))], [water])
            else:
                raise ValueError(f"Unsupported water body {body['id']}")
    for name in ("manifest.json", "features.json", "roads.json"):
        bpy.data.texts.new(name).write((data.folder / name).read_text(encoding="utf-8"))
    folder = ensure_dir(base / "working" / env_id) / str(time.time_ns())
    folder.mkdir()
    path = folder / f"{env_id}.blend"
    stage("starting compressed save")
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    stage("compressed save completed")
    write_json(folder / "source.json", {"dataset": env_id, "manifestSHA256": scene["manifestSHA256"],
               "level": level, "blend": file_record(folder, path), "blender": bpy.app.version_string})
    log(f"Saved {path}")
