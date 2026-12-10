# Fayid Air Base Asset Register

This register records visual assets used in the Fayid Air Base region. Surface
colors and wear are production artwork, not historical ground-condition evidence.

| Asset / source file | Creator / source | License / provenance | Target use | Performance notes | Evidence type |
|---|---|---|---|---|---|
| `src/world/fayid/FayidAtmosphere.tsx` | Original project-authored gradient sky dome, lighting configuration, and deterministic wind-drift mote layout | No external sky texture, particle asset, or new package; all atmosphere geometry and code are project-authored. | Clear daylight sky, restrained distance haze, sunlight/shadows, and 48 subtle wind-driven dust motes in clear perimeter areas | Sky uses one low-detail mesh; dust motes share one instanced draw call and do not cast shadows; sunlight uses a 2048 × 2048 shadow map. | Artistic reconstruction; exact hour and historical weather are not specified by the source material |
| `src/world/fayid/FayidAmbientAudio.ts` | Original procedural sound synthesis authored for this project with the browser Web Audio API | No recordings, third-party sound files, or new audio package; procedural sounds are project-authored code. | User-activated wind, distant vehicle ambience, localized building tone, intermittent radio static, and movement-triggered footfalls | One generated noise buffer is reused by low-cost filters and 3D panners; audio is opt-in and fades when paused. | Sound design only; not an authentic recording or evidence of specific historical sounds |
| `public/assets/textures/scene01/dirt_aerial_03_diff_2k.jpg`; `dirt_aerial_03_nor_gl_2k.jpg`; `dirt_aerial_03_rough_2k.jpg` | Rob Tuytel / [Poly Haven — Dirt Aerial 03](https://polyhaven.com/a/dirt_aerial_03) | CC0; [Poly Haven asset license](https://polyhaven.com/license). Original files retained; approved for Fayid reuse on 2026-12-10. | Broad loose-sand terrain surface in `FayidAirBase.tsx`; the three maps use the source's 25 m tile scale across the existing 1,250 × 920 m ground mesh. | Three 2,048 × 2,048 JPEG maps; 3,244,121 bytes total. Existing ground material loader and one shared material; 50 × 36.8 UV repeats. Broad tiling may be visible and requires visual review. | Reconstructed surface appearance only; not evidence of Fayid's historical ground or 1967 conditions |
| `public/assets/models/scene01/lawn-tufts-v1-lod2.glb` | tevy / [Lawn Grass Tufts](https://tevy.dev/models/lawn-tufts) | CC0 1.0; license documented on the source page. Original file retained; approved for sparse Fayid perimeter reuse on 2026-12-10. | Sparse, non-operational perimeter margins; dry-tinted by the existing Scene 01 grass loader. | GLB 2.0, 25,664 bytes, 256 triangles, one masked material; instanced without shadow casting. Embedded KTX2 base-color map 128 × 64 and normal map 64 × 32. Source page lists 1.03 × 0.12 × 1.02 m tiles; the decoded file's node-scaled vertex bounds are approximately 1.006 × 0.119 × 0.874 m. | Artistic reconstruction; source describes short mown-lawn grass and is not evidence that this vegetation existed at Fayid |
| `src/world/fayid/FayidSurfaceMaterials.ts` | Original project-authored material styles and geometry implementation | Project-authored code; the loose-sand style now uses the approved Dirt Aerial 03 maps above | Runway, taxiway, apron, vehicle roads, compacted earth, gravel, foundations, courtyards, and maintenance pads; loose sand uses the registered PBR maps | Deterministic multi-scale vertex colors; geometry is generated once per stable surface and disposed on unmount. Concrete joints and limited wear are low-detail line meshes. | Artistic reconstruction; not evidence of Fayid's historical materials or 1967 ground condition |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01UtilityVehicle.tsx` | Original procedural model authored in this project; replaces the Scene 01 jeep blockout | No external model, image, texture, or audio asset used; no third-party asset license applies. The vehicle is deliberately unmarked and has no claimed make/model. | Player utility vehicle exterior, cockpit, seats, controls, wheels, and animated driver door; approximately 4.2 × 2.8 m overall collision envelope | Primitive low-poly geometry and shared materials; simple scene-specific AABB collision; no physics dependency. Door/seat sound events are hooks only; no recordings or audio playback are included. | Artistic reconstruction. A broad period-compatible intent is provisional; silhouette and details are not verified for Fayid or a specific 1967 vehicle |

The Fayid surfaces use restrained palette and roughness differences, local
coordinate-anchored value noise, road-wheel wear, irregular apron joints, and
small amounts of concrete wear. The approved Dirt Aerial 03 maps are tiled at
their documented 25 m scale across the loose-sand base. A warm linear material
gain and coordinate-anchored vertex-color variation lighten the rendered sand
and break up regular repeats without modifying the source maps or their scale;
some repetition may remain visible in wide views. The approved grass model is
dry-tinted and placed sparsely only in clear non-operational perimeter margins.

All layout dimensions and procedural material choices remain production
decisions, not surveyed or historically verified measurements.

The atmosphere uses project-authored procedural dust and Web Audio synthesis.
Its sky and lighting are illustrative rather than a reconstruction of a verified
hour or weather condition; the story source identifies 5 June 1967 but does not
specify a precise scene time.

The player vehicle is a fictional, unbranded utility-vehicle reconstruction. Its
simple body, open cockpit, and equipment are not evidence of a particular
manufacturer, model, operator, or historical presence. The Scene 01 controller
emits `scene01:vehicle-sound` events for door-open, seat-enter, seat-exit, and
door-close timing; Scene 01 does not yet play those vehicle events. Connect
reviewed, licensed recordings through its scene audio path before adding vehicle
interaction playback.
