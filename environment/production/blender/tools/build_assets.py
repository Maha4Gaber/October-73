"""Generate the asset library in Blender: meshes, LODs, GLB export and catalogue.

  blender --background --factory-startup --python-exit-code 1 ^
      --python environment\\production\\blender\\tools\\build_assets.py -- [--only id,id] [--no-render]

Outputs
  viewer/public/library/<id>.glb (nodes LOD0, LOD1, LOD2) and library/index.json
  catalog/assets.json (same catalogue for tooling)
  production/blender/assets/environment_assets.blend (editable source, procedural materials)
  previews/assets/*.png
"""

import argparse
import math
import shutil
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402

from envlib import PIPELINE_VERSION  # noqa: E402
from envlib import asset_defs  # noqa: E402
from envlib.assets_spec import ASSETS  # noqa: E402
from envlib.common import (ASSETS_PUBLIC, CATALOG, MATERIALS_PUBLIC, PREVIEWS, PRODUCTION, ensure_dir, log, read_json,  # noqa: E402
                           sha256_file, write_json)
from envlib.modeling import to_blender_mesh  # noqa: E402

LIBRARY_VERSION = "1.0.0"
MATERIAL_BLEND = PRODUCTION / "blender" / "materials" / "library-v1" / "environment_materials.blend"
CATEGORY_ORDER = ["rock", "micro", "shrub", "tree", "prop", "building"]


def load_materials(needed):
    """Append the procedural node materials from the material library source."""
    names = [f"ENV_MAT_{material}" for material in sorted(needed)]
    if not MATERIAL_BLEND.is_file():
        raise FileNotFoundError(f"Material library source missing: {MATERIAL_BLEND}; run build_materials.py first")
    with bpy.data.libraries.load(str(MATERIAL_BLEND), link=False) as (source, target):
        missing = [name for name in names if name not in source.materials]
        if missing:
            raise KeyError(f"Materials missing from the library source: {missing}")
        target.materials = list(names)
    return {name[len("ENV_MAT_"):]: bpy.data.materials[name] for name in names}


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="")
    parser.add_argument("--no-render", action="store_true")
    args = parser.parse_args(argv)
    only = {item for item in args.only.split(",") if item}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    index = {item["id"]: item for item in read_json(MATERIALS_PUBLIC / "index.json")["materials"]}
    tiles = {material: (entry["tileMeters"], entry["tileMeters"]) for material, entry in index.items()}

    built = {}
    needed = set()
    started = time.time()
    for asset_id in ASSETS:
        if only and asset_id not in only:
            continue
        meshes = [asset_defs.build(asset_id, lod) for lod in range(3)]
        for mesh in meshes:
            needed.update(mesh.slots)
        built[asset_id] = meshes
    unknown = needed - set(index)
    if unknown:
        raise KeyError(f"Assets reference materials that are not in the library: {sorted(unknown)}")
    materials = load_materials(needed)
    log(f"generated {len(built)} assets x 3 LODs in {time.time() - started:.1f}s, {len(materials)} materials")

    ensure_dir(ASSETS_PUBLIC)
    previous_path = ASSETS_PUBLIC / "index.json"
    previous = {item["id"]: item for item in read_json(previous_path)["assets"]} if previous_path.is_file() else {}
    collections = {}
    for category in CATEGORY_ORDER:
        collections[category] = bpy.data.collections.new(f"ENV_ASSETS_{category}")
        scene.collection.children.link(collections[category])
    cursor = {category: 0.0 for category in CATEGORY_ORDER}
    entries = dict(previous)
    for asset_id, meshes in built.items():
        category, size, collide, material = ASSETS[asset_id]
        objects = []
        lods = []
        row = CATEGORY_ORDER.index(category) * 140.0
        for lod, mesh in enumerate(meshes):
            data = to_blender_mesh(mesh, f"{asset_id}_LOD{lod}", tiles, bpy)
            for slot in mesh.slots:
                data.materials.append(materials[slot])
            obj = bpy.data.objects.new(f"{asset_id}_LOD{lod}", data)
            obj["env_asset"] = asset_id
            obj["env_lod"] = lod
            collections[category].objects.link(obj)
            objects.append(obj)
            lods.append({"level": lod, "triangles": mesh.triangles(), "vertices": len(mesh.verts)})
        # export with canonical node names, at the origin
        for obj in bpy.context.selected_objects:
            obj.select_set(False)
        for lod, obj in enumerate(objects):
            obj.name = f"LOD{lod}"
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        path = ASSETS_PUBLIC / f"{asset_id}.glb"
        bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True)
        if not path.is_file() or path.stat().st_size == 0:
            raise RuntimeError(f"GLB export failed for {asset_id}")
        width = max(size[0], 2.0) + 4.0
        for lod, obj in enumerate(objects):
            obj.name = f"{asset_id}_LOD{lod}"
            obj.select_set(False)
            obj.location = (cursor[category] + width / 2.0, row + lod * 45.0, 0.0)
        cursor[category] += width
        (bmin, bmax) = meshes[0].bounds()
        entries[asset_id] = {
            "id": asset_id, "version": LIBRARY_VERSION, "category": category,
            "size": [round(v, 3) for v in size], "collide": collide, "primaryMaterial": material,
            "materials": sorted({slot for mesh in meshes for slot in mesh.slots}),
            "file": f"{asset_id}.glb", "bytes": path.stat().st_size, "sha256": sha256_file(path),
            "lods": lods,
            "bounds": {"min": [round(v, 3) for v in (bmin[0], bmin[2], -bmax[1])],
                       "max": [round(v, 3) for v in (bmax[0], bmax[2], -bmin[1])]},
            "front": "+Z in glTF (-Y in Blender)",
            "evidence": "INTERPRETED",
            "license": "project-authored procedural geometry",
            "generator": {"script": "environment/production/blender/tools/build_assets.py",
                          "definition": "envlib/asset_defs.py", "seed": asset_defs.seed_of(asset_id),
                          "blenderVersion": bpy.app.version_string, "pipelineVersion": PIPELINE_VERSION},
        }
    ordered = [entries[asset_id] for asset_id in ASSETS if asset_id in entries]
    catalogue = {"schemaVersion": 1, "libraryVersion": LIBRARY_VERSION, "assets": ordered}
    write_json(previous_path, catalogue)
    write_json(ensure_dir(CATALOG) / "assets.json", catalogue)
    total = sum(entry["bytes"] for entry in ordered)
    log(f"exported {len(built)} GLBs; catalogue has {len(ordered)} assets, {total / 1e6:.1f} MB")

    if only:
        return
    output = ensure_dir(PRODUCTION / "blender" / "assets")
    blend = output / "environment_assets.blend"
    if blend.exists():
        shutil.move(str(blend), str(output / f"environment_assets_{time.strftime('%Y%m%d-%H%M%S')}.blend"))
    if not args.no_render:
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = 16
        scene.render.resolution_x = 1600
        scene.render.resolution_y = 700
        scene.render.image_settings.file_format = "PNG"
        world = bpy.data.worlds.new("ENV_Assets_World")
        world.use_nodes = True
        world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.62, 0.72, 0.82, 1)
        world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.9
        scene.world = world
        bpy.ops.object.light_add(type="SUN", location=(0, 0, 200))
        sun = bpy.context.object
        sun.rotation_euler = (math.radians(52), 0, math.radians(-35))
        sun.data.energy = 3.2
        bpy.ops.mesh.primitive_plane_add(size=4000, location=(600, 300, -0.02))
        ground = bpy.context.object
        ground.name = "ENV_AssetPreviewGround"
        ground.data.materials.append(materials.get("concrete_slab") or next(iter(materials.values())))
        bpy.ops.object.camera_add()
        camera = bpy.context.object
        scene.camera = camera
        ensure_dir(PREVIEWS / "assets")
        for category in CATEGORY_ORDER:
            span = cursor[category]
            if span <= 0:
                continue
            row = CATEGORY_ORDER.index(category) * 140.0
            tallest = max((ASSETS[a][1][2] for a in built if ASSETS[a][0] == category), default=5.0)
            segments = max(1, math.ceil(span / (60.0 if tallest < 12 else 150.0)))
            for part in range(segments):
                x0 = span * part / segments
                x1 = span * (part + 1) / segments
                width = x1 - x0
                distance = max(width * 0.62, tallest * 1.6) + 6.0
                camera.location = ((x0 + x1) / 2.0, row - distance, max(tallest * 0.75, distance * 0.28))
                target = ((x0 + x1) / 2.0, row, tallest * 0.4)
                direction = (target[0] - camera.location.x, target[1] - camera.location.y, target[2] - camera.location.z)
                from mathutils import Vector
                camera.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()
                camera.data.lens = 35
                camera.data.clip_end = 5000
                scene.render.filepath = str(PREVIEWS / "assets" / f"{category}_{part + 1}.png")
                bpy.ops.render.render(write_still=True)
                log(f"preview {scene.render.filepath}")
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), check_existing=False)
    write_json(output / "assets_manifest.json", {
        "schemaVersion": 1, "libraryVersion": LIBRARY_VERSION, "blenderVersion": bpy.app.version_string,
        "assets": list(built), "blend": {"path": blend.name, "bytes": blend.stat().st_size, "sha256": sha256_file(blend)},
        "note": "Editable asset source with procedural library materials; GLBs are published to viewer/public/library.",
    })
    log(f"saved editable source: {blend}")


if __name__ == "__main__":
    main()
