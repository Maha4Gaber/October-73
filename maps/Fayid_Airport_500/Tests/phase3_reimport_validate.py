import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase3_Airport_Surfaces.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase3_Airport_Surfaces.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "phase3_reimport_validation.json")

reopened = {
    "blend_exists": os.path.isfile(BLEND_PATH),
    "glb_exists": os.path.isfile(GLB_PATH),
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "mesh_count": len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]),
}

for name in ("RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M"):
    obj = bpy.data.objects.get(name)
    reopened[name + "_exists"] = obj is not None
    if obj:
        reopened[name + "_dimensions_m"] = [round(obj.dimensions.x, 3), round(obj.dimensions.y, 3)]

reopened["phase3_marking_count"] = len([obj for obj in bpy.data.objects if obj.name.startswith("PH3_RUNWAY") or obj.name.startswith("PH3_PARKING") or obj.name.startswith("PH3_TAXIWAY")])
reopened["phase3_collection_count"] = len([coll for coll in bpy.data.collections if coll.name.startswith("AIRPORT_")])

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
required = [
    "TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M",
    "PH3_RUNWAY_SHOULDER", "PH3_TAXIWAY_CENTRE_DASH",
]
reimported = {
    "glb_import_succeeded": len(imported_meshes) > 0,
    "imported_mesh_count": len(imported_meshes),
    "required_objects_present": all(name in bpy.data.objects for name in required),
    "imported_objects": sorted(obj.name for obj in imported_meshes),
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump({"reopened_phase3_blend": reopened, "reimported_phase3_glb": reimported}, handle, indent=2)
print(json.dumps({"reopened_phase3_blend": reopened, "reimported_phase3_glb": reimported}, indent=2))
