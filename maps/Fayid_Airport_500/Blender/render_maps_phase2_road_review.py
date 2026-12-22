import json
import math
import shutil
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.blend"
PREVIEW = ROOT / "Preview"
REPORT = ROOT / "Tests" / "maps_phase2_layout_visual_review.json"
VIEWS = (
    ("maps_phase2_roads_topdown_v6.png", (0, 0, 700), (0, 0, 0), 550),
    ("maps_phase2_roads_admin_v6.png", (20, -145, 55), (0, -100, 0), 65),
    ("maps_phase2_roads_hangar_v6.png", (82, 65, 50), (55, 102, 0), 65),
    ("maps_phase2_roads_apron_north_v6.png", (-30, 55, 55), (-8, 90, 0), 75),
    ("maps_phase2_roads_apron_east_v6.png", (55, 70, 55), (16, 96, 0), 75),
    ("maps_phase2_roads_junction_v6.png", (115, -48, 65), (85, -15, 0), 85),
    ("maps_phase2_roads_airport_overview_v6.png", (390, -450, 470), (0, 0, 0), 590),
)


def run():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    if REPORT.exists():
        existing = json.loads(REPORT.read_text(encoding="utf-8"))
        if not existing.get("source", "").endswith("Road_Correction_Working_v5.blend"):
            raise FileExistsError(f"Refusing to replace non-v5 report: {REPORT}")
        if REPORT.with_name(REPORT.stem + "_candidate_v5.json").exists():
            raise FileExistsError("Previous review archive already exists")
    for name, *_ in VIEWS:
        if (PREVIEW / name).exists():
            raise FileExistsError(PREVIEW / name)
    comparison = PREVIEW / "maps_phase2_roads_blender_comparison_v6.png"
    if comparison.exists():
        raise FileExistsError(comparison)
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 16
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    camera_data = bpy.data.cameras.new("MAPS_PHASE2_ROAD_REVIEW_CAMERA")
    camera_data.type = "ORTHO"
    camera = bpy.data.objects.new("MAPS_PHASE2_ROAD_REVIEW_CAMERA", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    output_views = []
    for name, position, target, scale in VIEWS:
        camera.location = position
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera_data.ortho_scale = scale
        scene.render.filepath = str(PREVIEW / name)
        bpy.ops.render.render(write_still=True)
        if not (PREVIEW / name).is_file():
            raise RuntimeError(f"Preview missing: {name}")
        output_views.append({"image": str((PREVIEW / name).relative_to(ROOT)),
                             "camera_position_xyz_m": position, "target_xyz_m": target,
                             "camera_type": "ORTHO", "ortho_scale_m": scale})
    camera_data.type = "PERSP"
    camera_data.sensor_fit = "VERTICAL"
    camera_data.lens = camera_data.sensor_height / (2 * math.tan(math.radians(42) / 2))
    camera_data.clip_start = 5
    camera_data.clip_end = 1400
    scene.render.resolution_x = 1023
    scene.render.resolution_y = 723
    camera.location = (420, -520, 420)
    target = Vector((0, 80, 0))
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(comparison)
    bpy.ops.render.render(write_still=True)
    if not comparison.is_file():
        raise RuntimeError(f"Comparison render missing: {comparison}")
    report = {
        "status": "IN_PROGRESS", "source": str(SOURCE.relative_to(ROOT)), "blender_views": output_views,
        "blender_comparison": {"image": str(comparison.relative_to(ROOT)),
                               "camera_position_xyz_m": [420, -520, 420],
                               "target_xyz_m": list(target), "vertical_fov_degrees": 42,
                               "viewport_pixels": [1023, 723]},
        "r3f_matching_camera_comparison": "NOT_DONE",
        "limitations": [
            "These are actual Blender renders, not approval of road edges, grounding, or appearance.",
            "A matching-camera R3F capture and visual comparison remain outstanding.",
        ],
    }
    if REPORT.exists():
        with REPORT.open("rb") as source, REPORT.with_name(REPORT.stem + "_candidate_v5.json").open("xb") as target:
            shutil.copyfileobj(source, target)
    with REPORT.open("w", encoding="utf-8") as file:
        json.dump(report, file, indent=2, allow_nan=False)
    print(f"ROAD REVIEW VIEWS SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"ROAD REVIEW VIEWS FAILED: {error}")
        traceback.print_exc()
        raise
