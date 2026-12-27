"""Build and publish a Master Environment or variant dataset.

Run inside Blender (preferred, so the same interpreter authors the .blend
master) or with Blender's bundled Python for a data-only build:

  blender --background --factory-startup --python-exit-code 1 ^
      --python environment\\production\\blender\\tools\\build_environment.py -- --env desert

  "<Blender>\\5.3\\python\\bin\\python.exe" build_environment.py --env desert-dunes
"""

import argparse
import importlib
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from envlib.common import PUBLISHED, log, read_json  # noqa: E402

FAMILIES = {
    "desert": "envlib.envs.desert",
    "agricultural": "envlib.envs.agricultural",
    "coastal": "envlib.envs.coastal",
    "modern-city": "envlib.envs.urban",
    "historic-city": "envlib.envs.historic",
}


def resolve(env_id):
    """Return (module, params) for a master id or a variant id."""
    if env_id in FAMILIES:
        return importlib.import_module(FAMILIES[env_id]), None
    for family, module_name in FAMILIES.items():
        module = importlib.import_module(module_name)
        if env_id in getattr(module, "VARIANTS", {}):
            return module, module.variant_params(env_id)
    manifest_path = PUBLISHED / env_id / "manifest.json"
    if manifest_path.is_file():
        family = read_json(manifest_path).get("family")
        if family in FAMILIES:
            return importlib.import_module(FAMILIES[family]), None
    raise SystemExit(f"Unknown environment or variant id: {env_id}")


def all_ids(include_variants=True):
    result = []
    for family, module_name in FAMILIES.items():
        try:
            module = importlib.import_module(module_name)
        except ModuleNotFoundError:
            continue
        result.append(family)
        if include_variants:
            result.extend(getattr(module, "VARIANTS", {}).keys())
    return result


def _validate_road_safe_placements(args, targets, parser):
    if args.road_safe_placements and (
        not args.new_id or targets != ["modern-city"] or not args.refined_urban
    ):
        parser.error("--road-safe-placements requires --new-id, --env modern-city and --refined-urban")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser()
    parser.add_argument("--env", required=True, help="master id, variant id, 'all-variants:<family>' or 'all'")
    parser.add_argument("--blend", action="store_true", help="author Blender scenes, reusing existing publications")
    parser.add_argument("--max-nodes", type=int, default=1025, help="maximum terrain nodes per axis in the editable scene")
    parser.add_argument("--new-id", default="", help="publish a new master id without replacing an existing dataset")
    parser.add_argument("--new-version", default="2.0.0", help="version for a dataset created with --new-id")
    parser.add_argument("--warped-parcels", action="store_true",
                        help="use gently curved parcels for a new agricultural master")
    parser.add_argument("--refined-urban", action="store_true",
                        help="use varied local streets and building lots for a new modern-city master")
    parser.add_argument("--urban-district-warp", action="store_true",
                        help="use smoothly curved districts for a new refined modern-city master")
    parser.add_argument("--road-safe-placements", action="store_true",
                        help="avoid road/building overlaps in a new refined modern-city master")
    parser.add_argument("--index-name", default="index.json",
                        help="write a separate new index rather than replacing the standard index")
    args = parser.parse_args(argv)
    if args.env == "all":
        targets = all_ids()
    elif args.env.startswith("all-variants:"):
        family = args.env.split(":", 1)[1]
        targets = list(importlib.import_module(FAMILIES[family]).VARIANTS.keys())
    else:
        targets = [item.strip() for item in args.env.split(",") if item.strip()]
    try:
        import bpy
        generator = {"blenderVersion": bpy.app.version_string, "interpreter": "blender"}
    except ImportError:
        bpy = None
        generator = {"blenderVersion": None, "interpreter": "blender-bundled-python"}
    generator["script"] = "environment/production/blender/tools/build_environment.py"
    if args.blend and bpy is None:
        raise SystemExit("--blend requires running inside Blender")
    if args.max_nodes < 257:
        parser.error("--max-nodes must allow at least the root tile (257)")
    if args.new_id and (len(targets) != 1 or targets[0] not in FAMILIES):
        parser.error("--new-id requires exactly one master environment")
    if args.warped_parcels and (not args.new_id or targets != ["agricultural"]):
        parser.error("--warped-parcels requires --new-id and --env agricultural")
    if args.refined_urban and (not args.new_id or targets != ["modern-city"]):
        parser.error("--refined-urban requires --new-id and --env modern-city")
    if args.urban_district_warp and not args.refined_urban:
        parser.error("--urban-district-warp requires --refined-urban")
    _validate_road_safe_placements(args, targets, parser)
    if Path(args.index_name).name != args.index_name or not args.index_name.endswith(".json"):
        parser.error("--index-name must be a JSON filename")
    if args.index_name != "index.json" and (not args.new_id or (PUBLISHED / args.index_name).exists()):
        parser.error("--index-name requires --new-id and a filename that does not exist")
    for env_id in targets:
        started = time.time()
        module, params = resolve(env_id)
        target_id = args.new_id or env_id
        if args.new_id:
            if not target_id.replace("-", "").isalnum() or target_id.lower() != target_id:
                parser.error("--new-id must be a lowercase alphanumeric id with optional hyphens")
            params = dict(module.DEFAULTS)
            params.update({"id": target_id, "version": args.new_version, "family": env_id})
            if args.warped_parcels:
                params["parcel_warp_meters"] = 24.0
            if args.refined_urban:
                params["refined_urban"] = True
            if args.urban_district_warp:
                params["district_warp"] = True
            if args.road_safe_placements:
                params["road_safe_placements"] = True
        target_folder = PUBLISHED / target_id
        manifest_path = target_folder / "manifest.json"
        if manifest_path.is_file():
            if args.new_id:
                raise FileExistsError(f"Refusing to overwrite existing dataset: {target_id}")
            log(f"{target_id}: preserving existing publication")
        else:
            if target_folder.exists():
                raise FileExistsError(f"Refusing to publish into non-empty/incomplete dataset folder: {target_folder}")
            from envlib import preview, registry
            dataset = module.build(params)
            manifest = dataset.publish(generator=generator)
            log(f"{target_id}: preview {preview.overview(dataset)}")
            registry.write_index(args.index_name)
            log(f"{target_id}: dataset done in {time.time() - started:.1f}s "
                f"({manifest['instances']['count']} instances, {manifest['roads']['count']} roads)")
            del dataset
        if args.blend:
            from envlib import scene
            scene.author_master(target_id, args.max_nodes)


if __name__ == "__main__":
    main()
