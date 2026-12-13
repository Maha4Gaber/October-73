# Sprint 09 Report — Historical structures and fortification research

## Status
Approved by the user on 2026-12-13 to proceed with Sprint 10 despite disclosed outstanding work. The reference inventory and overview-map review have started, and a generic Blender blockout kit is available for inspection. No historically specific structure, dimensions or precise position has been approved. Actual hours were not recorded.

## Initial reference review
- The locally held SRC-001 campaign map `research/historical-maps/ArabIsraeli12a-01.jpg` was inspected on 2026-11-30. It is an operational overview, not a detailed view or survey of individual structures. Its artwork requires permission for reprinting; do not copy it into the game.
- SRC-003 and SRC-005 are official Egyptian archive listings, but individual documents have not been examined. Their listings alone cannot establish a structure's form, dimensions or placement.
- SRC-008 is a USGS catalog entry for an August 1973 image. The actual image has not been downloaded, georeferenced or assessed; neither the catalog's approximate footprint nor its camera specification establishes a particular structure.
- The available Landsat 1973 scenes give broad landscape context; their approximately 80 m nominal ground resolution does not establish small structure details. The terrain and water datasets are modern references, not 1973 evidence.
- Candidate for follow-up: Imperial War Museums catalog item [HU 47811](https://www.iwm.org.uk/collections/item/object/205179815), identified through search results as a photograph associated with the Suez Canal. Direct retrieval returned HTTP 403, and search results indicate the image is not currently available online. Its image, date, location and reuse rights remain unverified; it is not yet a source for an asset.
- SRC-009, printed page 17, was inspected: a publication caption dates a photograph of Egyptian forces at the canal to 7 October 1973. Neither precise location nor dimensions are established. Image provenance and reuse rights remain unverified; no image was incorporated.
- SRC-010 was visually inspected: it depicts a crossing and a distant bank; its uploader dates it to 18 October 1973 and describes the west bank. The attribution, date and site have not been independently checked. Its Commons page states CC BY-SA 4.0, but the uploader's rights claim has not been independently verified. It is linked only, not incorporated.
- A [Commons fortification image](https://commons.wikimedia.org/wiki/File:Bar_Lev_line_fort.jpg) was also inspected. The page attributes the reproduced image to a book by Gammal Hammad and describes a trench and bunker, but supplies no photographer, capture date, exact site or page number. SRC-011 confirms an illustrated 2002 edition exists, not that it contains the image or establishes its provenance. The photograph is a research candidate only, not verified evidence of an individual 1973 structure. Its public-domain label has not been independently established; the image was not retained or incorporated.

## Reference board and placement decisions

| Category | Reference and observation | Dimensions / placement | Decision |
|---|---|---|---|
| Canal crossing environment | SRC-009 and SRC-010 show crossings; their descriptions give dates and broad locations, not independently verified precise sites. | No exact sites or dimensions in the inspected descriptions. | Study references only; no historically located model. |
| Fortifications and earthworks | SRC-001 is an operational overview; HU 47811 remains inaccessible. A separate Commons image shows a trench-like structure, but its date, provenance and site are unresolved. | Historical attribution, measurements and exact sites not verified. | No historically specific asset or placement approved. |
| Roads and approaches | SRC-001 and modern references provide broad context only. | Historical route alignment and structure details not independently verified. | No historical route or location inferred from modern data. |
| Generic illustrative placeholders | SRC-009 and SRC-010 provide general crossing context only, not the shape or measurements of an earth bank. | No source-backed dimensions or coordinates. | A generic fictional bank blockout kit is available separately from the map; it is not a historical reconstruction. |

## Blockouts and validation
- Blender 5.3.0 was found and executed on 2026-11-30.
- [`illustrative-earth-bank.blend`](../../research/blockouts/illustrative-earth-bank.blend) contains one straight fictional earth-bank module and a linked example copy, with an illustrative sand material and ground-level start pivot. Its 4 × 4 × 0.8 metre dimensions are arbitrary, not measurements or inferred historical geometry. The object and scene metadata label it illustrative; SRC-009 is context only, not a geometry source. No external photograph is included.
- [First Blender preview render](SPRINT-09-blockout.png): two adjacent copies in an isolated scene, not a placement on the project map.
- Background Blender creation and render exited successfully. A separate Blender process reopened the saved file and confirmed the two objects share a mesh, the example copy is offset by 4 units, the mesh has a material and manifold edges, and the historical-confidence metadata is present. The render was visually inspected. Blender logged warnings about paths to its default brush materials while saving; no external photograph was imported.
- A separate [`illustrative-earth-bank-kit.blend`](../../research/blockouts/illustrative-earth-bank-kit.blend) adds straight, corner and end modules in an isolated example arrangement. [Kit preview render](SPRINT-09-kit.png) was visually inspected. The source photographs provide context, not a template for its shape; all shapes and dimensions are fictional.
- On 2026-11-30 the user reviewed and approved the illustrative kit preview. This is visual approval only, not verification of historical form, dimensions, placement or runtime readiness.
- Reopening the kit in Blender 5.3.0 confirmed each example mesh has manifold edges, nonzero faces, positive signed volume and a material. The three adjacent example joins have matching boundary vertex positions, including the rotated join; the repeated straight object shares its mesh. This checks the pictured arrangement only, not arbitrary orientations, in-game rendering or terrain fitting. Joined modules remain separate closed meshes with coincident end faces, which may cause rendering artifacts; UVs, textures, optimization and runtime export are not done. Save emitted the same default-brush path warnings noted above.
- No historical placement map was produced. A location must not be added without adequate evidence; these previews are not placement maps.
- `HV-003` in `docs/HISTORICAL_VALIDATION_LOG.md` records exactly what was verified and what remains uncertain. No external image was retained or distributed.

## Provisional blockout asset registry

| Asset / object | Author and source | Confidence and placement | Material / status |
|---|---|---|---|
| `ILLUSTRATIVE_Straight` | Project-created; SRC-009 and SRC-010 are general context only. | Fictional shape and dimensions; no site. | `IllustrativeSand`; Blender blockout only. |
| `ILLUSTRATIVE_Corner` | Project-created; no historical geometry source. | Fictional shape and dimensions; no site. | `IllustrativeSand`; Blender blockout only. |
| `ILLUSTRATIVE_End` | Project-created; no historical geometry source. | Fictional shape and dimensions; no site. | `IllustrativeSand`; Blender blockout only. |

The straight example copy shares the straight mesh; object origins are at each module's ground-level input end. All examples are demonstration coordinates local to Blender, not map locations. The project-created blockouts contain no copied source photographs; an explicit project asset licence has not yet been assigned.

## User-requested SC01 scope addendum

The user asked to add visual and control improvements to Sprint 09 while preserving its historical-structure research scope:
- Improve SC01 exterior walls with a natural-looking masonry texture; record source and license.
- Use a natural PBR texture for loose sand while keeping runway, apron, and roads distinct.
- Raise normal walking speed slightly and sprint while holding `Shift`.
- Use a natural sky with clouds; following the user's later clarification, use a sky-only HDRI rather than authored cloud geometry.
- Replace click-drag camera look with click-to-capture mouse-look; `Escape` releases the mouse.

The user-provided [Poly Haven Sand 01](https://polyhaven.com/a/sand_01) maps are loaded as fine PBR detail at their 1.5 m source scale. The already registered CC0 Dirt Aerial 03 diffuse map supplies broad color variation. [Poly Haven Plaster Brick 01](https://polyhaven.com/a/plaster_brick_01) maps are applied only to tagged exterior plaster/masonry materials. The [Poly Haven Qwantani Sunset Pure Sky HDRI](https://polyhaven.com/a/qwantani_sunset) is loaded for SC01 background and environment lighting; warm haze and directional sunlight remain, and the authored cloud-puff layer is no longer rendered in SC01. These are artistic choices, not historical evidence. All three sources are CC0 under the [Poly Haven license](https://polyhaven.com/license), and the asset register records the user-provided local files.

The player has a slightly faster normal walk, `Shift` sprint, and click-to-capture mouse-look with `Escape` release. Focused movement, ground-surface, atmosphere, and wall-material tests are present. Validation results and any visual review are recorded in [`../reports/SPRINT_09_REPORT.md`](../reports/SPRINT_09_REPORT.md). Sprint 09's historical research remains open; this addendum does not close or approve it.

### Follow-up visual feedback

The user asked for a single non-repeating ground image, roofs inside accessible buildings, an `E` prompt to open/close doors, no added scene-wide color filter, and a real vehicle interior. The ground now uses one Dirt Aerial 03 diffuse pass over SC01 while Sand 01 normal/roughness maps retain fine surface detail. The added sand tint was removed; HDRI/daylight/atmosphere remain. Accessible interior roofs stay visible, and configured building doors have open/closed state, an Arabic `E` prompt, and closed-door collision.

The user confirmed that `public/assets/models/vehicles/jeep.glb` is Poly Pizza's [Humvee by madtrollstudio](https://poly.pizza/m/Ebryot9iKM), listed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Required attribution is present in the scene details and asset registers. SC01 now uses the linked model around the seated player as well as for the on-foot exterior; the single low-poly mesh has limited cabin detail and no animated door, and is not historically verified. The initial dark loading background was changed to match the warm scene fallback; the intentional end-of-story fade remains. Browser QA still needs review; report details are in [`../reports/SPRINT_09_REPORT.md`](../reports/SPRINT_09_REPORT.md).

The fortification research and its unresolved historical questions above remain open. The user subsequently approved Sprint 09 on 2026-12-13 while those questions remained open.

### MP4 recording follow-up

The user asked for game recordings to be saved as MP4. SC01 did not previously contain a recording feature, so add a browser screen-capture control that lets the user choose the game tab/window. It must save the browser-produced MP4 only, never relabel WebM data, and clearly report if capture or MP4 encoding is unavailable. Shared audio is requested where supported and depends on the user's browser sharing choice. This implementation remains part of Sprint 09 and does not change the open historical-research scope.

## Next steps
- Inspect further dated archival photographs or specific documents with sufficient provenance and reuse terms.
- Consult a legitimately accessible copy of the book cataloged as SRC-011, then trace the candidate fortification image to its page and an original photograph or archive record, establishing date and location before relying on it for a historical model.
- Prepare and validate historically specific blockouts and an evidence-supported placement map only after suitable references are established. Do not invent historical coordinates or present modern orientation markers as 1973 sites.
- Resolve coincident faces and complete the game asset pipeline separately before any runtime use.
- Carry forward Sprint 08's unresolved terrain-detail placement and intermittent performance issues; see `SPRINT-08.md`.
