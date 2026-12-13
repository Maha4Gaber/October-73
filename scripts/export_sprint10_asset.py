"""Export an isolated working copy of the illustrative earth-bank module."""

import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "research" / "blockouts" / "illustrative-earth-bank-kit.blend"
WORKING = ROOT / "research" / "blockouts" / "sprint10-earth-bank-working.blend"
EXPORT = ROOT / "public" / "assets" / "models" / "sprint10" / "illustrative-earth-bank.glb"
PREVIEW = ROOT / "docs" / "reports" / "SPRINT_10_BLENDER_PREVIEW.png"


def main():
    if not SOURCE.is_file():
        raise FileNotFoundError(f"Missing source Blender file: {SOURCE}")
    for output in (WORKING, EXPORT, PREVIEW):
        if output.exists():
            raise FileExistsError(f"Refusing to overwrite an existing file: {output}")
        output.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    obj = bpy.data.objects.get("ILLUSTRATIVE_Straight")
    if obj is None or obj.type != "MESH":
        raise RuntimeError("The source straight earth-bank mesh is missing.")
    if obj.location.length > 0.0001:
        raise RuntimeError("The source module pivot is not at the expected origin.")

    for other in list(bpy.data.objects):
        if other.type == "MESH" and other != obj:
            bpy.data.objects.remove(other, do_unlink=True)

    obj.data = obj.data.copy()
    obj.name = "ILLUSTRATIVE_EarthBank_Straight"
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh = bmesh.new()
    try:
        mesh.from_mesh(obj.data)
        if not mesh.faces or any(not edge.is_manifold for edge in mesh.edges):
            raise RuntimeError("The working mesh is empty or non-manifold.")
        if mesh.calc_volume(signed=True) <= 0:
            raise RuntimeError("The working mesh has inverted normals or zero volume.")
    finally:
        mesh.free()

    if not obj.data.uv_layers.active:
        raise RuntimeError("UV unwrapping did not produce a UV layer.")
    if not obj.data.materials:
        raise RuntimeError("The source mesh has no material.")
    material = obj.data.materials[0].copy()
    material.name = "MAT_IllustrativeEarth"
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    if principled is None:
        raise RuntimeError("The working material has no Principled BSDF.")
    principled.inputs["Base Color"].default_value = (0.42, 0.30, 0.16, 1.0)
    principled.inputs["Roughness"].default_value = 0.9
    obj.data.materials.clear()
    obj.data.materials.append(material)
    obj["historical_confidence"] = "illustrative only; not a historical reconstruction"

    camera = bpy.context.scene.camera
    if camera is None:
        raise RuntimeError("The source preview camera is missing.")
    camera.location = (9, -10, 8)
    camera.rotation_euler = (Vector((2, 2, 0.3)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 8.5
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = 800
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100
    scene.display.shading.color_type = "MATERIAL"
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(PREVIEW)

    bpy.ops.wm.save_as_mainfile(filepath=str(WORKING))
    bpy.ops.export_scene.gltf(
        filepath=str(EXPORT),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
    )
    bpy.ops.render.render(write_still=True)
    for output in (WORKING, EXPORT, PREVIEW):
        if not output.is_file() or output.stat().st_size == 0:
            raise RuntimeError(f"Expected output was not generated: {output}")
        print(f"CREATED {output} ({output.stat().st_size} bytes)")


try:
    main()
except Exception as error:
    print(f"SPRINT10 EXPORT FAILED: {type(error).__name__}: {error}", file=sys.stderr)
    sys.exit(1)
