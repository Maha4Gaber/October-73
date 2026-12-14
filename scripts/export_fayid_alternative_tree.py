"""Create a separate reduced GLB from the user-supplied Island Tree 02."""

import sys
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "research" / "assets" / "fayid-alternative" / "raw" / "island-tree-02" / "island_tree_02_1k.gltf"
OUTPUT = ROOT / "public" / "assets" / "models" / "fayid-alternative" / "island-tree-02-preview.glb"


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()


def triangle_count(objects):
    count = 0
    for obj in objects:
        obj.data.calc_loop_triangles()
        count += len(obj.data.loop_triangles)
    return count


def main():
    if not SOURCE.is_file():
        raise FileNotFoundError(f"Missing source model: {SOURCE}")
    if OUTPUT.exists():
        raise FileExistsError(f"Refusing to overwrite: {OUTPUT}")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(SOURCE))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if not meshes or any(not obj.data.materials for obj in meshes):
        raise RuntimeError("The source tree has no textured mesh.")
    before = triangle_count(meshes)
    print(f"Source triangles: {before}", flush=True)

    for obj in meshes:
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new(name="Preview reduction", type="DECIMATE")
        modifier.ratio = 0.12
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    after = triangle_count(meshes)
    if not 0 < after < before:
        raise RuntimeError(f"Invalid reduction: {before} -> {after}")
    print(f"Preview triangles: {after}", flush=True)

    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB")
    if not OUTPUT.is_file() or OUTPUT.stat().st_size == 0:
        raise RuntimeError("The preview GLB was not created.")
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    reimported = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    reimported_count = triangle_count(reimported)
    if reimported_count != after or not all(obj.data.materials for obj in reimported):
        raise RuntimeError("Re-imported GLB is missing geometry or materials.")
    print(f"Re-import verified: {reimported_count} triangles; {OUTPUT.stat().st_size} bytes", flush=True)


try:
    main()
except Exception as error:
    print(f"ALTERNATIVE TREE EXPORT FAILED: {type(error).__name__}: {error}", file=sys.stderr)
    sys.exit(1)
