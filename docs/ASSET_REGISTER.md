# Asset Register

Every imported or created asset needs a row before use. Do not add assets without checking license, redistribution rights and attribution requirements.

The Fayid-specific environment assets are tracked in the [Fayid Air Base Asset Register](world/fayid/FAYID_ASSET_REGISTER.md).

| File | Creator / source | License | Download date | Modifications | Target use | Approx. size | Evidence type (historical evidence / artistic reconstruction) |
|---|---|---|---|---|---|---|---|
| `public/assets/textures/scene01/dirt_aerial_03_diff_2k.jpg`; `public/assets/textures/scene01/dirt_aerial_03_nor_gl_2k.jpg`; `public/assets/textures/scene01/dirt_aerial_03_rough_2k.jpg` | Rob Tuytel / [Poly Haven — Dirt Aerial 03](https://polyhaven.com/a/dirt_aerial_03) | CC0 | 2026-12-03 | Unmodified 2K diffuse, OpenGL normal and roughness maps; source tile is 25 m wide | SC01 dry-ground PBR material | About 3.2 MB total | Generic artistic reconstruction; not evidence of Fayid or 1967 ground conditions |
| `public/assets/models/scene01/lawn-tufts-v1-lod2.glb` | tevy / [Lawn Grass Tufts](https://tevy.dev/models/lawn-tufts) | CC0 1.0 | 2026-12-03 | LOD2, 256 triangles; color-tinted for dry ground and instanced | SC01 ground cover | About 25 KB | Generic artistic reconstruction; not evidence of Fayid or 1967 vegetation |
| `public/assets/models/scene01/control-building-base.glb.glb` | Innerscene / [Substation control building (generic)](https://www.innerscene.com/tools/library/3d-parts/substation-control-building-generic-0162a48a) | CC0 1.0 | 2026-12-03 | 232 KB source GLB; hide the modern cabinets/fans mesh, recolor and add lower-wall weathering, concrete aprons, steps, vents, a lamp, and conduit; scaled as a generic exterior for operations and storage | SC01 building exteriors | About 232 KB | Generic artistic reconstruction; not evidence of Fayid or 1967 architecture |

## SC01 model requirements — remaining production assets

These are remaining production requirements, not approved historical reconstructions. Record an asset in the table above only after checking its source, licence, period fit and evidence class.

| Priority | Model / asset | Scope and evidence gate |
|---|---|---|
| Blocking | Fayid site terrain patch and ground materials | The SC01 view uses a local mesh sampled from the modern streamed DEM at about 56.8 m spacing, relative to the approximate Fayid locality point. A generic Poly Haven dry-soil PBR material is tiled at its published 25 m scale; it improves surface detail but does not verify the fictional 120 × 90 m camp's ground cover or 1967 conditions. The 1973 Landsat MSS image is regional context only. |
| Blocking | Period-correct jeep with visible cabin | Exterior, seats, dashboard, wheels and exit-side details required by the seated start. Verify the vehicle type and appearance for the scene date before selecting or modeling it. |
| Blocking | Period-correct operations building, equipment store and staff shelter | Operations and storage currently reuse the same generic CC0 exterior as a visual prototype; it is not period-verified. The open staff shelter remains a blockout, enlarged to about 12 × 8 m at the user's request while keeping its 3.2 m height, from the brief's approximate 6 × 4 m. Replace or refine all three only as references support; current dimensions and positions are not historical measurements. |
| Blocking | Main characters | Reusable rig with distinct Salah, Mahmoud, Fawzy and radio-operator variants. Verify uniform, headwear, equipment and scene-date appearance; do not substitute a generic 1973 look for the brief's 1967 setting. |
| Blocking | Water container and notice board | Replace the two P4 placeholders; match the brief and period references without inferring an unsupported container or board design. |
| Follow-up | Radio set and field accessories | Radio equipment for the operator; add only scene-supported items such as crates, papers, furniture or utility gear. |
| Follow-up | Background personnel and animation set | Reuse the character rig for any brief-required distant soldiers. Needed motions include seated-to-exit, idle, walk and simple conversation/working poses; avoid adding unsupported actions. |
| Follow-up | Terrain dressing and surface materials | Add evidence-supported vehicle tracks and modeled local plants only when finer dated references are available. The current surface texture is provisional; modern vegetation layers are not evidence of the scene-date ground cover. |
| Follow-up | Ambient audio | Wind and low-level camp/radio ambience matching the brief; keep dialogue and operational orders evidence-safe. |
