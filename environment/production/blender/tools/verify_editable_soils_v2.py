"""Verify the independently saved Blender soil source without modifying it."""

import hashlib
import json
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parent.parent / "materials" / "procedural-soils-v2"


def main():
    record = json.loads((ROOT / "editable_source_manifest.json").read_text(encoding="utf-8"))
    entry = record["blend"]
    source = ROOT / entry["path"]
    if not source.is_file() or source.stat().st_size != entry["bytes"]:
        raise ValueError(f"Editable Blender source is missing or has an invalid size: {source}")
    if hashlib.sha256(source.read_bytes()).hexdigest() != entry["sha256"]:
        raise ValueError(f"Editable Blender source hash mismatch: {source}")
    bpy.ops.wm.open_mainfile(filepath=str(source))
    for name in ("ENV_SOIL_sand_v1", "ENV_SOIL_compacted_soil_v1"):
        material = bpy.data.materials.get(name)
        if material is None or material.node_tree is None or not material.use_fake_user:
            raise ValueError(f"Editable material is missing or not retained: {name}")
        images = [node.image for node in material.node_tree.nodes if node.type == "TEX_IMAGE"]
        if len(images) != 3 or any(image is None or not image.packed_file for image in images):
            raise ValueError(f"Material does not contain three packed maps: {name}")
    print("Both editable soil materials and their packed maps verified.", flush=True)


if __name__ == "__main__":
    main()
