import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase7_Optimized.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase7_Optimized.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "phase7_reimport_validation.json")

reopened = {
    "blend_exists": os.path.isfile(BLEND_PATH),
    "glb_exists": os.path.isfile(GLB_PATH),
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "mesh_count": len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]),
    "lod_tagged_objects": len([obj for obj in bpy.data.objects if "lod_group" in obj.keys()]),
    "wind_action_count": len([action for action in bpy.data.actions if action.name.startswith("PH6_Wind_")]),
}

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
if terrain:
    reopened["terrain_dimensions_m"] = [round(terrain.dimensions.x, 3), round(terrain.dimensions.y, 3)]
if runway:
    reopened["runway_dimensions_m"] = [round(runway.dimensions.x, 3), round(runway.dimensions.y, 3)]

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
required = [
    "TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M",
    "PH4_HANGAR-01_SHELL", "PH4_ADMIN-01_SHELL", "PH5_DESERT_SHRUB_1",
]
imported_runway = bpy.data.objects.get("RUNWAY_440M")
imported_terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
reimported = {
    "glb_import_succeeded": len(imported_meshes) > 0,
    "imported_mesh_count": len(imported_meshes),
    "required_objects_present": all(name in bpy.data.objects for name in required),
    "imported_runway_dimensions_m": [
        round(imported_runway.dimensions.x, 3),
        round(imported_runway.dimensions.y, 3),
    ] if imported_runway else None,
    "imported_terrain_dimensions_m": [
        round(imported_terrain.dimensions.x, 3),
        round(imported_terrain.dimensions.y, 3),
    ] if imported_terrain else None,
    "imported_wind_action_count": len([action for action in bpy.data.actions if action.name.startswith("PH6_Wind_")]),
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump({"reopened_phase7_blend": reopened, "reimported_phase7_glb": reimported}, handle, indent=2)
print(json.dumps({"reopened_phase7_blend": reopened, "reimported_phase7_glb": reimported}, indent=2))
