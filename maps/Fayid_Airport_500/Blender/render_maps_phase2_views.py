import json
import math
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.blend"
PREVIEW = ROOT / "Preview"
REPORT = ROOT / "Tests" / "maps_phase2_blender_preview_views_v4.json"
VIEWS = [
    ("overview", (420, -520, 420), (0, 80, 0), False),
    ("low_aerial", (-215, -135, 32), (-145, -45, 0), False),
    ("sand_close", (-172, -70, 2.2), (-155, -52, 0), True),
    ("gravel_erosion", (205, -75, 4), (190, -55, 0), True),
    ("surface_transition", (0, 168, 12), (0, 190, 0), False),
    ("runway", (-200, 125, 35), (0, 200, 0), False),
    ("buildings", (-40, -150, 18), (0, -90, 2), False),
]


def terrain_height(terrain, x, y):
    inverse = terrain.matrix_world.inverted()
    origin = inverse @ Vector((x, y, 1000))
    direction = inverse.to_3x3() @ Vector((0, 0, -1))
    hit, point, _, _ = terrain.ray_cast(origin, direction)
    if not hit:
        raise RuntimeError(f"No terrain hit at ({x}, {y})")
    return (terrain.matrix_world @ point).z


def render():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    PREVIEW.mkdir(parents=True, exist_ok=True)
    paths = [PREVIEW / f"maps_phase2_blender_v4_{name}.png" for name, *_ in VIEWS]
    for path in [*paths, REPORT]:
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite {path}")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    scene = bpy.context.scene
    terrain = scene.objects.get("TERRAIN_500M_BASE")
    if terrain is None:
        raise RuntimeError("Missing terrain")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 586
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    camera_data = bpy.data.cameras.new("MAPS_PHASE2_REVIEW_CAMERA")
    camera_data.type = "PERSP"
    camera_data.sensor_fit = "VERTICAL"
    camera_data.angle = math.radians(42)
    camera = bpy.data.objects.new("MAPS_PHASE2_REVIEW_CAMERA", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    records = []
    for (name, position, target, relative), path in zip(VIEWS, paths):
        position = Vector(position)
        target = Vector(target)
        if relative:
            position.z += terrain_height(terrain, position.x, position.y)
            target.z += terrain_height(terrain, target.x, target.y)
        camera.location = position
        camera.rotation_euler = (target - position).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        if not path.is_file():
            raise RuntimeError(f"Render output not found: {path}")
        records.append({
            "view": name, "file": str(path.relative_to(ROOT)),
            "camera_blender_xyz": list(position), "target_blender_xyz": list(target),
            "vertical_fov_degrees": 42,
        })
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump({"status": "NEEDS_REVIEW", "views": records}, output, indent=2)
    print(f"MAPS PHASE 2 BLENDER VIEWS SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        render()
    except Exception as error:
        print(f"MAPS PHASE 2 RENDER FAILED: {error}")
        traceback.print_exc()
        raise
