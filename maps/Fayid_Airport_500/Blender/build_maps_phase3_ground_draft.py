"""Create a non-destructive, preliminary Phase 3 ground-color draft."""

import hashlib
import json
from pathlib import Path

import bpy
import numpy as np


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase3_Baseline_v7.blend"
BLEND = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase3_Ground_Draft.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase3_Ground_Draft.glb"
REPORT = ROOT / "Tests" / "maps_phase3_ground_draft_validation.json"
EXPECTED_SOURCE = "3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f"


def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def smoothstep(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def build():
    if not SOURCE.is_file() or digest(SOURCE) != EXPECTED_SOURCE:
        raise RuntimeError("Phase 3 baseline missing or checksum mismatch")
    for path in (BLEND, GLB, REPORT):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite {path}")
        path.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    terrain = bpy.context.scene.objects.get("TERRAIN_500M_BASE")
    if terrain is None or terrain.type != "MESH" or len(terrain.data.materials) != 1:
        raise RuntimeError("Unexpected terrain or material slots")
    original = terrain.data.materials[0]
    if original.name != "MAT_MAPS_PHASE2_DESERT":
        raise RuntimeError("Unexpected Phase 2 terrain material")
    material = original.copy()
    material.name = "MAT_MAPS_PHASE3_DESERT_DRAFT"
    color_node = material.node_tree.nodes.get("Image Texture")
    if color_node is None or color_node.image is None:
        raise RuntimeError("Missing Phase 2 color image")
    source_image = color_node.image
    width, height = source_image.size
    if (width, height) != (1024, 1024) or source_image.colorspace_settings.name != "sRGB":
        raise RuntimeError("Unexpected Phase 2 color image")

    pixels = np.empty(width * height * 4, dtype=np.float32)
    source_image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(height, width, 4)
    u, v = np.meshgrid(
        (np.arange(width, dtype=np.float32) + 0.5) / width,
        (np.arange(height, dtype=np.float32) + 0.5) / height,
    )
    broad = (np.sin(8.7 * u + 2.4 * np.sin(6.1 * v))
             + np.sin(10.3 * v - 4.1 * u + 0.9)
             + np.sin(15.1 * u + 8.3 * v + 1.7)) / 3
    fine = smoothstep(0.10, 0.72, broad)
    dark_pattern = (np.sin(11.9 * u - 8.7 * v + 2.4)
                    + np.sin(8.2 * v + 2.0 * np.sin(7.5 * u))) / 2
    soil = smoothstep(0.38, 0.88, dark_pattern) * (1 - 0.7 * fine)
    before = pixels[:, :, :3].copy()
    pixels[:, :, :3] = np.clip(
        before + fine[:, :, None] * np.array([0.025, 0.022, 0.016], dtype=np.float32)
        - soil[:, :, None] * np.array([0.035, 0.031, 0.022], dtype=np.float32),
        0, 1,
    )
    image = bpy.data.images.new("MapsPhase3_Ground_BaseColor_Draft", width=width, height=height, alpha=True)
    image.colorspace_settings.name = "sRGB"
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    color_node.image = image
    terrain.data.materials[0] = material

    if "FINISHED" not in bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), copy=True):
        raise RuntimeError("Failed to save Phase 3 draft")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    if "FINISHED" not in bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True):
        raise RuntimeError("Failed to export Phase 3 draft GLB")
    data = {
        "status": "IN_PROGRESS",
        "source_sha256": EXPECTED_SOURCE,
        "blend_sha256": digest(BLEND),
        "glb_sha256": digest(GLB),
        "texture_size": [width, height],
        "texture_color_space": image.colorspace_settings.name,
        "terrain_vertex_count": len(terrain.data.vertices),
        "terrain_polygon_count": len(terrain.data.polygons),
        "terrain_geometry_changed_by_script": False,
        "fine_mask_mean": float(fine.mean()),
        "soil_mask_mean": float(soil.mean()),
        "maximum_linear_color_change": float(np.max(np.abs(pixels[:, :, :3] - before))),
        "limitations": [
            "Draft color variation only; not visually approved.",
            "No separate fine-sand material, soil roughness, tracks, erosion or new ripples.",
            "GLB reimport, protected-surface checks and Blender/R3F visual comparisons not yet performed.",
        ],
    }
    REPORT.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print("Phase 3 ground-color draft saved:", BLEND, GLB, REPORT)


if __name__ == "__main__":
    build()
