"""Environment Library production pipeline (runs inside Blender's bundled Python).

Numeric modules (noise, raster, erosion, roads, scatter, export, envs) only need
numpy and can be exercised without ``bpy``.  Modules that author Blender data
(materials, assets, scene) import ``bpy`` lazily.
"""

PIPELINE_VERSION = "1.0.0"
