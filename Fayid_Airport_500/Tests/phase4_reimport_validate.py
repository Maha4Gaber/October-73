import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase4_Military_Facilities.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase4_Military_Facilities.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "phase4_reimport_validation.json")

reopened = {
    "blend_exists": os.path.isfile(BLEND_PATH),
    "glb_exists": os.path.isfile(GLB_PATH),
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "mesh_count": len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]),
    "building_shell_count": len([obj for obj in bpy.data.objects if obj.name.startswith("PH4_") and obj.name.endswith("_SHELL")]),
    "building_collection_count": len([coll for coll in bpy.data.collections if coll.name in [
        "HANGAR_BUILDINGS", "CONTROL_FACILITIES", "ADMINISTRATIVE_BUILDINGS",
        "COMMUNICATIONS_FACILITIES", "MAINTENANCE_WORKSHOP", "SUPPLY_STORAGE",
        "VEHICLE_SERVICE_AREA", "FUEL_STORAGE", "BARRACKS_MESS",
        "MEDICAL_FACILITY", "WATER_INFRASTRUCTURE", "GUARD_POSTS_PERIMETER",
    ]]),
}

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
required = [
    "TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M",
    "PH4_HANGAR-01_SHELL", "PH4_CONTROL-01_SHELL", "PH4_ADMIN-01_SHELL",
    "PH4_COMMS-01_SHELL", "PH4_WORKSHOP-01_SHELL", "PH4_STORE-01_SHELL",
    "PH4_VEHICLE-01_SHELL", "PH4_FUEL-01_SHELL", "PH4_BARRACK-01_SHELL",
    "PH4_CLINIC-01_SHELL", "PH4_MESS-01_SHELL", "PH4_WATER-01_SHELL",
]
reimported = {
    "glb_import_succeeded": len(imported_meshes) > 0,
    "imported_mesh_count": len(imported_meshes),
    "required_objects_present": all(name in bpy.data.objects for name in required),
    "imported_building_shell_count": len([obj for obj in bpy.data.objects if obj.name.startswith("PH4_") and obj.name.endswith("_SHELL")]),
    "imported_objects_sample": sorted(obj.name for obj in imported_meshes)[:80],
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump({"reopened_phase4_blend": reopened, "reimported_phase4_glb": reimported}, handle, indent=2)
print(json.dumps({"reopened_phase4_blend": reopened, "reimported_phase4_glb": reimported}, indent=2))
