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

from envlib.common import log  # noqa: E402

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


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser()
    parser.add_argument("--env", required=True, help="master id, variant id, 'all-variants:<family>' or 'all'")
    parser.add_argument("--blend", action="store_true", help="also author the Blender master scene and previews")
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
    for env_id in targets:
        started = time.time()
        module, params = resolve(env_id)
        dataset = module.build(params)
        manifest = dataset.publish(generator=generator)
        from envlib import preview
        log(f"{env_id}: preview {preview.overview(dataset)}")
        log(f"{env_id}: dataset done in {time.time() - started:.1f}s "
            f"({manifest['instances']['count']} instances, {manifest['roads']['count']} roads)")
        if args.blend:
            if bpy is None:
                raise SystemExit("--blend requires running inside Blender")
            from envlib import scene
            scene.author_master(dataset, manifest)
    from envlib import registry
    registry.write_index()


if __name__ == "__main__":
    main()
