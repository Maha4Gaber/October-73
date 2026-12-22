import json
import traceback
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_WithFuel_Working.blend"
BLEND = ROOT / "Blender" / "Fayid_Airport_500_SurfaceBake2_Working.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_SurfaceBake2_Working.glb"
REPORT = ROOT / "Tests" / "fayid500_surface_bake2_working.json"
MATERIALS = {
    "MAT_AIRPORT_CONCRETE",
    "MAT_GRAVEL_SMALL_STONES",
    "MAT_COARSE_DESERT_SAND",
    "MAT_RUBBLE_DEBRIS",
    "MAT_COMPACTED_ROAD",
    "MAT_WEATHERED_ASPHALT",
    "MAT_COMPACTED_SANDY_SOIL",
    "MAT_DRY_DUSTY_SOIL",
}


def bake():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    for path in (BLEND, GLB, REPORT):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite: {path}")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    scene = bpy.context.scene
    original_engine = scene.render.engine
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    targets = [
        obj for obj in scene.objects
        if obj.type == "MESH" and any(
            slot.material and slot.material.name in MATERIALS for slot in obj.material_slots
        )
    ]
    if not targets:
        raise RuntimeError("No matching procedural surfaces found.")
    if any(len(obj.material_slots) != 1 for obj in targets):
        raise RuntimeError("A target has multiple material slots; manual inspection required.")
    found = {obj.material_slots[0].material.name for obj in targets}
    if found != MATERIALS:
        raise RuntimeError(f"Unexpected material set: {sorted(found)}")

    baked = []
    for obj in sorted(targets, key=lambda item: item.name):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        obj.data = obj.data.copy()
        material = obj.material_slots[0].material.copy()
        obj.data.materials[0] = material
        nodes = material.node_tree.nodes
        links = material.node_tree.links
        shader = next((node for node in nodes if node.type == "BSDF_PRINCIPLED"), None)
        output = next((node for node in nodes if node.type == "OUTPUT_MATERIAL" and node.is_active_output), None)
        if shader is None or output is None:
            raise RuntimeError(f"Expected principled material on {obj.name}.")
        color_input = shader.inputs["Base Color"]
        if not color_input.is_linked:
            raise RuntimeError(f"Expected procedural base color on {obj.name}.")
        source_socket = color_input.links[0].from_socket
        surface = output.inputs["Surface"]
        if len(surface.links) != 1 or surface.links[0].from_node != shader:
            raise RuntimeError(f"Unexpected shader output on {obj.name}.")

        obj.data.uv_layers.new(name="GLTF_SurfaceBake")
        obj.data.uv_layers.active = obj.data.uv_layers["GLTF_SurfaceBake"]
        obj.data.uv_layers["GLTF_SurfaceBake"].active_render = True
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(island_margin=0.01)
        bpy.ops.object.mode_set(mode="OBJECT")

        image = bpy.data.images.new(f"SurfaceBake_{obj.name}", width=512, height=512, alpha=False)
        image.colorspace_settings.name = "sRGB"
        image_node = nodes.new("ShaderNodeTexImage")
        image_node.image = image
        uv_node = nodes.new("ShaderNodeUVMap")
        uv_node.uv_map = "GLTF_SurfaceBake"
        links.new(uv_node.outputs["UV"], image_node.inputs["Vector"])
        nodes.active = image_node
        emission = nodes.new("ShaderNodeEmission")
        links.new(source_socket, emission.inputs["Color"])
        links.new(emission.outputs["Emission"], surface)
        if "FINISHED" not in bpy.ops.object.bake(type="EMIT", margin=8):
            raise RuntimeError(f"Bake failed for {obj.name}.")
        image.pack()
        links.new(shader.outputs["BSDF"], surface)
        links.new(image_node.outputs["Color"], color_input)
        nodes.remove(emission)
        baked.append({"object": obj.name, "source_material": material.name, "image": image.name})

    scene.render.engine = original_engine
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), copy=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    if "FINISHED" not in bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True):
        raise RuntimeError("GLB export failed.")
    return {
        "status": "BLOCKED",
        "source": "Blender/Fayid_Airport_500_WithFuel_Working.blend",
        "working_blend": "Blender/Fayid_Airport_500_SurfaceBake2_Working.blend",
        "working_glb": "Exports/Fayid_Airport_500_SurfaceBake2_Working.glb",
        "baked_surfaces": baked,
        "limitations": [
            "Procedural base color baked at 512 pixels per object; normal/bump was not baked.",
            "Visual equivalence and GLB reimport must be verified.",
        ],
    }


if __name__ == "__main__":
    try:
        result = bake()
        with REPORT.open("x", encoding="utf-8") as output:
            json.dump(result, output, indent=2, allow_nan=False)
        print(f"SURFACE BAKE WORKING COPY SAVED: {REPORT}")
    except Exception as error:
        print(f"SURFACE BAKE FAILED: {error}")
        traceback.print_exc()
        raise
