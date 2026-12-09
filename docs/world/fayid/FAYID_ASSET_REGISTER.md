# Fayid Air Base Asset Register

This register records visual assets used in the Fayid Air Base region. Surface
colors and wear are production artwork, not historical ground-condition evidence.

| Asset / source file | Creator / source | License / provenance | Target use | Performance notes | Evidence type |
|---|---|---|---|---|---|
| `src/world/fayid/FayidAtmosphere.tsx` | Original project-authored gradient sky dome, lighting configuration, and deterministic wind-drift mote layout | No external sky texture, particle asset, or new package; all atmosphere geometry and code are project-authored. | Clear daylight sky, restrained distance haze, sunlight/shadows, and 48 subtle wind-driven dust motes | Sky uses one low-detail mesh; dust motes share one instanced draw call and do not cast shadows; sunlight uses a 2048 × 2048 shadow map. | Artistic reconstruction; exact hour and historical weather are not specified by the source material |
| `src/world/fayid/FayidAmbientAudio.ts` | Original procedural sound synthesis authored for this project with the browser Web Audio API | No recordings, third-party sound files, or new audio package; procedural sounds are project-authored code. | User-activated wind, distant vehicle ambience, localized building tone, intermittent radio static, and movement-triggered footfalls | One generated noise buffer is reused by low-cost filters and 3D panners; audio is opt-in and fades when paused. | Sound design only; not an authentic recording or evidence of specific historical sounds |
| `src/world/fayid/FayidSurfaceMaterials.ts` | Original procedural material and geometry implementation for this project | Project-authored code; no third-party textures or models | Runway, taxiway, apron, vehicle roads, compacted earth, loose sand, gravel, building foundations, courtyards, and maintenance pads | Deterministic multi-scale vertex colors; geometry is generated once per stable surface and disposed on unmount. Concrete joints and limited wear are low-detail line meshes. | Artistic reconstruction; not evidence of Fayid's historical materials or 1967 ground condition |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01UtilityVehicle.tsx` | Original procedural model authored in this project; replaces the Scene 01 jeep blockout | No external model, image, texture, or audio asset used; no third-party asset license applies. The vehicle is deliberately unmarked and has no claimed make/model. | Player utility vehicle exterior, cockpit, seats, controls, wheels, and animated driver door; approximately 4.2 × 2.8 m overall collision envelope | Primitive low-poly geometry and shared materials; simple scene-specific AABB collision; no physics dependency. Door/seat sound events are hooks only; no recordings or audio playback are included. | Artistic reconstruction. A broad period-compatible intent is provisional; silhouette and details are not verified for Fayid or a specific 1967 vehicle |

The Fayid surfaces use restrained palette and roughness differences, local
coordinate-anchored value noise, road-wheel wear, irregular apron joints, and
small amounts of concrete wear. No vegetation or repeated texture maps are used.
The existing Poly Haven `Dirt Aerial 03` texture is CC0 and documented in the
[project asset register](../../ASSET_REGISTER.md), but is not used for this
region: its 25 m tile scale risks visible repetition across the 1.08 km² layout.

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
