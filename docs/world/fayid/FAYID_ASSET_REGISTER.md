# Fayid Air Base Asset Register

This register records visual assets used in the Fayid Air Base region. Surface
colors and wear are production artwork, not historical ground-condition evidence.

| Asset / source file | Creator / source | License / provenance | Target use | Performance notes | Evidence type |
|---|---|---|---|---|---|
| `public/assets/hdri/scene01/qwantani_sunset_puresky_2k.hdr` | Rob Tuytel / [Poly Haven — Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset) | CC0; [Poly Haven asset license](https://polyhaven.com/license). User-provided original file retained. | SC01 sky background and environment lighting; not a ground material. | 2K HDR environment loaded with `RGBELoader`; shared as scene background/environment. Fog and directional sunlight remain active. | Artistic reconstruction; not evidence of Fayid's historical weather, sky, or time of day |
| `public/assets/textures/scene01/sand_01_diff_2k.jpg`; `sand_01_nor_gl_2k.exr`; `sand_01_rough_2k.jpg` | Rob Tuytel / [Poly Haven — Sand 01](https://polyhaven.com/a/sand_01) | CC0; [Poly Haven asset license](https://polyhaven.com/license). User-provided original files retained. | Fine normal/roughness detail on SC01 loose sand at the 1.5 m source scale. Its diffuse map is retained but is not the active broad-color map, avoiding a repeated color pattern. Runway, apron, and roads remain separate materials. | 2K JPEG diffuse/roughness and OpenEXR normal map; EXR normal uses Three.js `EXRLoader`. | Artistic reconstruction; not evidence of Fayid's historical ground or material |
| `public/assets/textures/scene01/plaster_brick_01_diff_2k.jpg`; `plaster_brick_01_nor_gl_2k.exr`; `plaster_brick_01_rough_2k.jpg` | Rob Tuytel / [Poly Haven — Plaster Brick 01](https://polyhaven.com/a/plaster_brick_01) | CC0; [Poly Haven asset license](https://polyhaven.com/license). User-provided original files retained. | PBR surface on tagged SC01 exterior plaster/masonry walls only; trim and other materials remain unchanged. | 2K diffuse/roughness JPEG and OpenEXR normal map; shared maps applied to existing wall materials. | Artistic reconstruction; damp/moss details in the source texture are not historical evidence |
| `src/world/fayid/FayidAtmosphere.tsx` | Original project-authored gradient sky dome, lighting configuration, and deterministic wind-drift mote layout | No external particle asset or new package; atmosphere geometry and code are project-authored. | Warm haze, sunlight/shadows, and 48 subtle wind-driven dust motes in clear perimeter areas. The active SC01 sky uses the registered HDRI above; the project-authored sky remains for other atmosphere previews. | Dust motes share one instanced draw call and do not cast shadows; sunlight uses a 2048 × 2048 shadow map. | Artistic reconstruction; exact hour and historical weather are not specified by the source material |
| `src/world/fayid/FayidAmbientAudio.ts` | Original procedural sound synthesis authored for this project with the browser Web Audio API | No recordings, third-party sound files, or new audio package; procedural sounds are project-authored code. | User-activated wind, distant vehicle ambience, localized building tone, intermittent radio static, and movement-triggered footfalls | One generated noise buffer is reused by low-cost filters and 3D panners; audio is opt-in and fades when paused. | Sound design only; not an authentic recording or evidence of specific historical sounds |
| `public/assets/textures/scene01/dirt_aerial_03_diff_2k.jpg`; `dirt_aerial_03_nor_gl_2k.jpg`; `dirt_aerial_03_rough_2k.jpg` | Rob Tuytel / [Poly Haven — Dirt Aerial 03](https://polyhaven.com/a/dirt_aerial_03) | CC0; [Poly Haven asset license](https://polyhaven.com/license). Original files retained; approved for Fayid reuse on 2026-12-10. | Single broad color image mapped once across SC01 loose-sand terrain; it is not blended with a repeating Sand 01 diffuse map. Runway, apron, and road surfaces remain separate. | Diffuse map is 2,048 × 2,048 JPEG. The original 25 m tiling scale is not used for this single-pass mapping; normal/roughness files are retained but unused. | Reconstructed surface appearance only; not evidence of Fayid's historical ground or 1967 conditions |
| `public/assets/models/scene01/lawn-tufts-v1-lod2.glb` | tevy / [Lawn Grass Tufts](https://tevy.dev/models/lawn-tufts) | CC0 1.0; license documented on the source page. Original file retained; approved for sparse Fayid perimeter reuse on 2026-12-10. | Sparse, non-operational perimeter margins; dry-tinted by the existing Scene 01 grass loader. | GLB 2.0, 25,664 bytes, 256 triangles, one masked material; instanced without shadow casting. Embedded KTX2 base-color map 128 × 64 and normal map 64 × 32. Source page lists 1.03 × 0.12 × 1.02 m tiles; the decoded file's node-scaled vertex bounds are approximately 1.006 × 0.119 × 0.874 m. | Artistic reconstruction; source describes short mown-lawn grass and is not evidence that this vegetation existed at Fayid |
| `public/assets/models/fayid-alternative/date-palm-tree.glb` | Mint / [Date Palm Tree](https://mint.gg/free-3d-models/date-palm-tree) | CC0 1.0, source checked 2026-12-13; commercial use, modification and redistribution allowed, attribution not required. User-provided original retained in `research/assets/fayid-alternative/raw/`. | Five palms in the fictional alternative only. | 3,662,212 bytes; 19,602 triangles; embedded textures. Scene copies share geometry and materials. | Generated visual asset; not evidence of historical vegetation |
| `public/assets/models/fayid-alternative/rock-07/rock_07_2k.gltf` and accompanying BIN/textures | Jenelle van Heerden / [Poly Haven Rock 07](https://polyhaven.com/a/rock_07) | [CC0](https://polyhaven.com/license), checked 2026-12-13; commercial use, modification and redistribution allowed, attribution not required. User-provided ZIP retained in `research/assets/fayid-alternative/raw/`. | Scattered rocks in the fictional alternative only. | 14,844 triangles per copy; 2K textures; copies share geometry and materials. | Artistic reconstruction; not evidence of historical ground conditions |
| `public/assets/models/fayid-alternative/island-tree-02-preview.glb` | Rob Tuytel and Rico Cilliers / [Poly Haven Island Tree 02](https://polyhaven.com/a/island_tree_02) | [CC0](https://polyhaven.com/license), checked 2026-12-13; commercial use, modification and redistribution allowed, attribution not required. User-provided ZIP and extracted source retained in `research/assets/fayid-alternative/raw/`. | Two trees in the fictional alternative only; reduced using `scripts/export_fayid_alternative_tree.py`. | 14,037,936 bytes; 128,665 triangles versus 1,072,212 in source. Blender 5.3 independently re-imported the GLB with three material slots. Copies share geometry and materials; close visual review of reduced leaves and performance remain necessary. | Coastal source used illustratively; not evidence of Fayid's vegetation |

| `src/world/fayid/FayidSurfaceMaterials.ts` | Original project-authored material styles and geometry implementation | Project-authored code; the loose-sand style now uses the approved Dirt Aerial 03 maps above | Runway, taxiway, apron, vehicle roads, compacted earth, gravel, foundations, courtyards, and maintenance pads; loose sand uses the registered PBR maps | Deterministic multi-scale vertex colors; geometry is generated once per stable surface and disposed on unmount. Concrete joints and limited wear are low-detail line meshes. | Artistic reconstruction; not evidence of Fayid's historical materials or 1967 ground condition |
| `public/assets/models/vehicles/jeep.glb`; `Scene01VehicleModel.tsx`; `Scene01TheWait.tsx` | madtrollstudio / [Poly Pizza — Humvee](https://poly.pizza/m/Ebryot9iKM); source confirmed by the user. | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); attribution to creator, source, and license is linked in the scene details. Listing dated 2024-03-12. | Used as the exterior and in the seated first-person view around the player. | Single low-poly mesh; cabin detail is limited and doors do not animate. Scene scale/orientation are adjusted; source geometry is unchanged. | Artistic reconstruction; not verified as a 1967 Fayid vehicle |

Original user-provided files in `research/assets/fayid-alternative/raw/`:

| File | SHA-256 |
|---|---|
| `date-palm-tree.glb` | `ec0afed5e6d6ca5857fc5e8f4db1b5413b42a05f1f11a1da1a2a0119d8f6c7c0` |
| `rock_07_2k.gltf.zip` | `511646310bc8ad35d6a074f547bd2eb8036d1b5aa81bf1a5e9e091ef06b1899e` |
| `island_tree_02_1k.gltf.zip` | `7fa370de08289569fd03034e7457c42883b7d86398d707dd4f2cff603ca6c701` |

The original multi-threaded Blender decimation crashed, and the single-threaded
export run timed out during its original verification. An independent Blender
re-import succeeded. Browser requests for all three models and the rock
textures returned HTTP 200; close visual review, particularly of the dark
reduced tree foliage, remains open. The raw directory is ignored by Git and
must be retained separately.

The Fayid surfaces use restrained palette and roughness differences, local
coordinate-anchored value noise, road-wheel wear, irregular apron joints, and
small amounts of concrete wear. Sand 01 normal/roughness maps supply fine PBR
detail at the documented 1.5 m tile scale. The Dirt Aerial 03 diffuse image is
mapped once across the SC01 terrain; its original 25 m tile scale is not used
for this broad mapping. Manual review is still needed for close-up detail and
the stretched single image. The approved grass model is dry-tinted and placed
sparsely only in clear non-operational perimeter margins.

All layout dimensions and procedural material choices remain production
decisions, not surveyed or historically verified measurements.

The atmosphere uses project-authored procedural dust and Web Audio synthesis.
SC01's Qwantani Sunset Pure Sky HDRI and lighting are illustrative rather than a
reconstruction of a verified hour or weather condition; the story source
identifies 5 June 1967 but does not specify a precise scene time. The HDRI
replaces authored cloud puffs in active SC01; fog and directional sunlight
remain active.

The player vehicle is a fictional, unbranded utility-vehicle reconstruction. Its
simple body, open cockpit, and equipment are not evidence of a particular
manufacturer, model, operator, or historical presence. The Scene 01 controller
emits `scene01:vehicle-sound` events for door-open, seat-enter, seat-exit, and
door-close timing; Scene 01 does not yet play those vehicle events. Connect
reviewed, licensed recordings through its scene audio path before adding vehicle
interaction playback.
