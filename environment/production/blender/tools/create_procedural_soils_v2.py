"""Generate a separate, lighter Blender-authored soil candidate."""

import importlib.util
from pathlib import Path


HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("procedural_soils_v1", HERE / "create_procedural_soils.py")
if spec is None or spec.loader is None:
    raise RuntimeError("Cannot load the procedural soil generator")
generator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generator)


def main():
    generator.TILE_METERS = 32.0
    generator.OUTPUT_ROOT = HERE.parent / "materials" / "procedural-soils-v2"
    viewer_folders = {
        "sand": generator.VIEWER_ASSETS / "procedural-sand-v2",
        "compacted_soil": generator.VIEWER_ASSETS / "procedural-compacted-soil-v2",
    }
    if generator.OUTPUT_ROOT.exists() or any(folder.exists() for folder in viewer_folders.values()):
        raise FileExistsError("Soil v2 output already exists; preserve it before generating a new candidate")
    generator.main(
        descriptions={
            "sand": {"seed": 1973, "palette": (0.76, 0.66, 0.49), "roughness": 0.93},
            "compacted_soil": {"seed": 19731, "palette": (0.58, 0.49, 0.36), "roughness": 0.88},
        },
        viewer_folders=viewer_folders,
        legacy_textures={},
        version="2.0.0",
        generator_script=Path(__file__).name,
    )


if __name__ == "__main__":
    main()
