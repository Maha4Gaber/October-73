import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Terrain_Foundation.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Terrain_Foundation.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "reimport_validation.json")


def mesh_objects():
    return [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]


reopened = {
    "blend_exists": os.path.isfile(BLEND_PATH),
    "glb_exists": os.path.isfile(GLB_PATH),
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "mesh_count": len(mesh_objects()),
    "required_collections": {},
    "required_objects": {},
}

required_collections = [
    "TERRAIN_BASE", "TERRAIN_SOIL", "TERRAIN_FORMATIONS",
    "AIRPORT_RUNWAY", "AIRPORT_TAXIWAYS", "AIRPORT_APRON",
    "AIRPORT_ROADS", "GROUND_DRESSING", "REFERENCE_GUIDES",
]
for name in required_collections:
    reopened["required_collections"][name] = name in bpy.data.collections

required_objects = [
    "TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M",
    "APRON_140M_70M", "ROAD_ACCESS_MAIN",
]
for name in required_objects:
    reopened["required_objects"][name] = name in bpy.data.objects

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
reopened["terrain_object_exists"] = terrain is not None
reopened["terrain_dimensions_m"] = [
    round(terrain.dimensions.x, 3),
    round(terrain.dimensions.y, 3),
] if terrain else None
reopened["runway_object_exists"] = runway is not None
reopened["runway_dimensions_m"] = [
    round(runway.dimensions.x, 3),
    round(runway.dimensions.y, 3),
] if runway else None

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

reimported = {
    "glb_import_succeeded": len(mesh_objects()) > 0,
    "imported_mesh_count": len(mesh_objects()),
    "imported_objects": sorted(obj.name for obj in mesh_objects()),
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump({"reopened_blend": reopened, "reimported_glb": reimported}, handle, indent=2)

print(json.dumps({"reopened_blend": reopened, "reimported_glb": reimported}, indent=2))
