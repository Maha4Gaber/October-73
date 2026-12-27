"""Author the procedural material library in Blender and bake runtime maps.

  blender --background --factory-startup --python-exit-code 1 ^
      --python environment\\production\\blender\\tools\\build_materials.py -- [--only id,id] [--size 128]
      [--skip-existing]

Outputs
  viewer/public/materials/<id>/{basecolor,normal,rhm}.png and materials/index.json
  production/blender/materials/library-v1/environment_materials.blend (editable node graphs)
  previews/materials/contact_sheet.png
"""

import argparse
import sys
import time
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402
import numpy as np  # noqa: E402

from envlib import PIPELINE_VERSION, matlib  # noqa: E402
from envlib.common import (MATERIALS_PUBLIC, PREVIEWS, PRODUCTION, ensure_dir, file_record, log, read_json,  # noqa: E402
                           sha256_file, write_json)
from envlib.material_defs import DEFINITIONS  # noqa: E402
from envlib.preview import write_png  # noqa: E402

LIBRARY_VERSION = "1.0.0"


def to_bytes(image):
    return np.clip(image * 255.0 + 0.5, 0, 255).astype(np.uint8)


def thumbnail(folder, size=160):
    """Lit thumbnail from published maps (used for the contact sheet)."""
    import struct

    def read_png(path):
        data = path.read_bytes()
        width, height = struct.unpack(">II", data[16:24])
        position = 8
        chunks = []
        while position < len(data):
            length, tag = struct.unpack(">I4s", data[position:position + 8])
            if tag == b"IDAT":
                chunks.append(data[position + 8:position + 8 + length])
            position += 12 + length
        raw = np.frombuffer(zlib.decompress(b"".join(chunks)), dtype=np.uint8).reshape(height, width * 3 + 1)
        return raw[:, 1:].reshape(height, width, 3)

    color = read_png(folder / "basecolor.png").astype(np.float32) / 255.0
    normal = read_png(folder / "normal.png").astype(np.float32) / 255.0 * 2.0 - 1.0
    step = max(1, color.shape[0] // size)
    color = color[::step, ::step][:size, :size]
    normal = normal[::step, ::step][:size, :size]
    light = np.array([-0.5, 0.55, 0.67], dtype=np.float32)
    shade = np.clip((normal * light).sum(axis=2) * 1.6, 0.0, 1.4)
    return to_bytes(np.clip(color * (0.25 + 0.85 * shade[..., None]), 0, 1))


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="")
    parser.add_argument("--size", type=int, default=0)
    parser.add_argument("--samples", type=int, default=0)
    parser.add_argument("--skip-existing", action="store_true")
    parser.add_argument("--no-blend", action="store_true")
    parser.add_argument("--library-version", default=LIBRARY_VERSION)
    parser.add_argument("--source-library-version", default="v1")
    parser.add_argument("--contact-sheet-name", default="contact_sheet.png")
    parser.add_argument("--index-name", default="index.json")
    parser.add_argument("--save-source", action="store_true")
    args = parser.parse_args(argv)
    if not args.source_library_version.replace("-", "").replace("_", "").isalnum():
        parser.error("--source-library-version must contain only letters, numbers, hyphens, or underscores")
    if Path(args.contact_sheet_name).name != args.contact_sheet_name or not args.contact_sheet_name.endswith(".png"):
        parser.error("--contact-sheet-name must be a PNG filename")
    if Path(args.index_name).name != args.index_name or not args.index_name.endswith(".json"):
        parser.error("--index-name must be a JSON filename")
    source_path = PRODUCTION / "blender" / "materials" / f"library-{args.source_library_version}"
    if args.save_source and (source_path / "environment_materials.blend").exists():
        raise FileExistsError(f"Refusing to overwrite material source: {source_path / 'environment_materials.blend'}")
    contact_sheet_path = PREVIEWS / "materials" / args.contact_sheet_name
    if args.contact_sheet_name != "contact_sheet.png" and contact_sheet_path.exists():
        raise FileExistsError(f"Refusing to overwrite contact sheet: {contact_sheet_path}")
    only = {item for item in args.only.split(",") if item}
    unknown = only - {definition["id"] for definition in DEFINITIONS}
    if unknown:
        raise SystemExit(f"Unknown material ids: {sorted(unknown)}")
    if args.index_name != "index.json":
        if not only or (MATERIALS_PUBLIC / args.index_name).exists():
            parser.error("--index-name requires --only and a filename that does not exist")
        existing = [item for item in only if (MATERIALS_PUBLIC / item).exists()]
        if existing:
            raise FileExistsError(f"Refusing to overwrite material folders: {sorted(existing)}")

    plane = matlib.setup_bake_scene()
    ensure_dir(MATERIALS_PUBLIC)
    index_path = MATERIALS_PUBLIC / args.index_name
    base_index_path = MATERIALS_PUBLIC / "index.json"
    previous = {item["id"]: item for item in read_json(base_index_path)["materials"]} if base_index_path.is_file() else {}
    entries = {}
    started = time.time()
    for number, definition in enumerate(DEFINITIONS):
        material_id = definition["id"]
        seed = zlib.crc32(material_id.encode("utf-8")) % 100000
        material, graph, channels = matlib.create_material(definition, seed)
        folder = MATERIALS_PUBLIC / material_id
        complete = all((folder / name).is_file() for name in ("basecolor.png", "normal.png", "hrm.png"))
        wanted = not only or material_id in only
        if not wanted or (args.skip_existing and complete and material_id in previous):
            if material_id in previous:
                entries[material_id] = previous[material_id]
            continue
        t0 = time.time()
        maps = matlib.bake_material(plane, material, graph, channels, definition,
                                    size=args.size or None, samples=args.samples or None)
        ensure_dir(folder)
        write_png(folder / "basecolor.png", to_bytes(maps["basecolor"]))
        write_png(folder / "normal.png", to_bytes(maps["normal"]))
        write_png(folder / "hrm.png", to_bytes(maps["hrm"]))
        mean = matlib.linear_to_srgb(maps["mean_linear"])
        entries[material_id] = {
            "id": material_id,
            "version": args.library_version,
            "category": definition["category"],
            "tileMeters": definition["tile"],
            "reliefMeters": definition["relief"],
            "resolution": maps["size"],
            "meanColor": [round(float(c), 4) for c in mean],
            "meanRoughness": round(maps["mean_rough"], 4),
            "heightRange": [round(v, 4) for v in maps["height_range"]],
            "wetDarkening": definition["meta"].get("wet", 0.3),
            "tintable": bool(definition["meta"].get("tintable", False)),
            "channels": {"basecolor.png": "sRGB base colour",
                         "normal.png": "OpenGL tangent normal",
                         "hrm.png": "R height, G roughness, B metallic (opacity for decals)"},
            "source": "Blender shader nodes (procedural); no external image texture",
            "license": "project-authored",
            "generator": {"script": "environment/production/blender/tools/build_materials.py",
                          "recipe": "envlib/material_defs.py", "seed": seed,
                          "nodeCount": len(material.node_tree.nodes),
                          "blenderVersion": bpy.app.version_string, "pipelineVersion": PIPELINE_VERSION},
            "files": [file_record(folder, folder / name) for name in ("basecolor.png", "normal.png", "hrm.png")],
        }
        log(f"[{number + 1}/{len(DEFINITIONS)}] {material_id}: {maps['size']}px, "
            f"{len(material.node_tree.nodes)} nodes, {time.time() - t0:.1f}s")
    ordered = [entries[definition["id"]] for definition in DEFINITIONS if definition["id"] in entries]
    write_json(index_path, {"schemaVersion": 1, "libraryVersion": args.library_version, "materials": ordered})
    log(f"materials index: {len(ordered)} of {len(DEFINITIONS)} in {time.time() - started:.1f}s")

    columns = 10
    size = 160
    rows = (len(ordered) + columns - 1) // columns
    sheet = np.full((rows * size, columns * size, 3), 24, dtype=np.uint8)
    for position, entry in enumerate(ordered):
        tile = thumbnail(MATERIALS_PUBLIC / entry["id"], size)
        r, c = divmod(position, columns)
        sheet[r * size:r * size + tile.shape[0], c * size:c * size + tile.shape[1]] = tile
    sheet_path = ensure_dir(PREVIEWS / "materials") / args.contact_sheet_name
    write_png(sheet_path, sheet)
    log(f"contact sheet: {sheet_path}")

    if args.save_source or (not args.no_blend and not only and not args.size):
        output = ensure_dir(source_path)
        blend = output / "environment_materials.blend"
        if blend.exists() and (args.save_source or args.source_library_version != "v1"):
            raise FileExistsError(f"Refusing to overwrite material source: {blend}")
        if blend.exists():
            backup = output / f"environment_materials_{time.strftime('%Y%m%d-%H%M%S')}.blend"
            blend.rename(backup)
            log(f"kept previous source as {backup.name}")
        bpy.ops.wm.save_as_mainfile(filepath=str(blend), check_existing=False)
        write_json(output / "library_manifest.json", {
            "schemaVersion": 1, "libraryVersion": args.library_version, "blenderVersion": bpy.app.version_string,
            "materials": [definition["id"] for definition in DEFINITIONS],
            "externalTextureSources": [],
            "blend": {"path": blend.name, "bytes": blend.stat().st_size, "sha256": sha256_file(blend)},
            "note": "Editable procedural node graphs; baked maps are published to viewer/public/materials.",
        })
        log(f"saved editable source: {blend}")


if __name__ == "__main__":
    main()
