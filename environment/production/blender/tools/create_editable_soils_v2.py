"""Create a separate Blender source retaining both generated soil materials."""

import importlib.util
import json
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
ROOT = HERE.parent / "materials" / "procedural-soils-v2"
spec = importlib.util.spec_from_file_location("procedural_soils", HERE / "create_procedural_soils.py")
if spec is None or spec.loader is None:
    raise RuntimeError("Cannot load the procedural soil generator")
generator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generator)


def main():
    if not bpy.app.background:
        raise RuntimeError("Run in a separate background Blender process")
    manifest_path = ROOT / "generation_manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"Missing generation manifest: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    source = ROOT / manifest["blend"]["path"]
    output = ROOT / "procedural_soils_editable.blend"
    record = ROOT / "editable_source_manifest.json"
    if output.exists() or record.exists():
        raise FileExistsError("Editable soil source already exists; preserve it before regenerating")
    for item in [manifest["blend"], *manifest["materials"]["compacted_soil"]["files"]]:
        path = ROOT / item["path"]
        if not path.is_file() or path.stat().st_size != item["bytes"] or generator.digest(path) != item["sha256"]:
            raise ValueError(f"Input failed its generation manifest check: {path}")
    bpy.ops.wm.open_mainfile(filepath=str(source))
    sand = bpy.data.materials.get("ENV_SOIL_sand_v1")
    if sand is None or bpy.data.materials.get("ENV_SOIL_compacted_soil_v1") is not None:
        raise RuntimeError("Unexpected material state in original soil source")
    generator.TILE_METERS = manifest["tileMeters"]
    soil = generator.load_material("compacted_soil", ROOT / "compacted_soil")
    sand.use_fake_user = True
    soil.use_fake_user = True
    result = bpy.ops.wm.save_as_mainfile(filepath=str(output), check_existing=False)
    if "FINISHED" not in result or not output.is_file():
        raise RuntimeError("Failed to save the editable soil source")
    record.write_text(json.dumps({
        "schemaVersion": 1,
        "generator": Path(__file__).name,
        "source": manifest["blend"],
        "blend": {"path": output.name, "bytes": output.stat().st_size, "sha256": generator.digest(output)},
        "materials": [sand.name, soil.name],
        "externalTextureSources": [],
    }, indent=2) + "\n", encoding="utf-8")
    print(f"Saved separate editable soil source: {output}", flush=True)


if __name__ == "__main__":
    main()
