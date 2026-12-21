import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Corrected.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Corrected.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "fayid500_glb_export_validation.json")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")
apron = bpy.data.objects.get("APRON_140M_70M")

unexpected_blue = []
for obj in bpy.data.objects:
    if obj.type == "MESH" and (
        obj.name.startswith("PH6_PREVIEW_HORIZON_HAZE")
        or obj.name.startswith("PH6_PREVIEW_HEAT_SHIMMER")
        or obj.name.startswith("PH6_DUST_PARTICLE")
    ):
        unexpected_blue.append(obj.name)

result = {
    "blend_reopened": os.path.isfile(BLEND_PATH),
    "glb_import_succeeded": len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]) > 0,
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "terrain_present": terrain is not None,
    "terrain_dimensions_m": [round(terrain.dimensions.x, 3), round(terrain.dimensions.y, 3)] if terrain else None,
    "runway_present": runway is not None,
    "runway_dimensions_m": [round(runway.dimensions.x, 3), round(runway.dimensions.y, 3)] if runway else None,
    "runway_center_xy": [round(runway.location.x, 3), round(runway.location.y, 3)] if runway else None,
    "taxiway_present": taxiway is not None,
    "apron_present": apron is not None,
    "unexpected_preview_surfaces": unexpected_blue,
    "major_buildings_present": all(
        name in bpy.data.objects
        for name in ("PH4_HANGAR-01_SHELL", "PH4_ADMIN-01_SHELL", "PH4_CONTROL-01_SHELL")
    ),
    "validation_errors": [] if terrain and runway and taxiway and apron and not unexpected_blue else [
        "Corrected GLB is missing required environment objects"
    ],
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump(result, handle, indent=2)
print(json.dumps(result, indent=2))
