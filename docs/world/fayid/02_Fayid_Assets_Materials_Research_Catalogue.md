Fayid Air Base — Assets and Materials Research Catalogue

Historical Target: 1967

Project: October 73
Environment: Fayid Air Base
Engine: Three.js / React Three Fiber
Asset Policy: Research first. No download, installation, or integration without explicit user approval.

---

1. Asset Acquisition Principles

The objective is to improve the existing environment using a combination of:

1. Existing project assets.
2. High-quality public-domain or permissively licensed materials.
3. Carefully selected external 3D models.
4. Custom models for historically important objects.
5. Procedural geometry for simple or repeated architectural elements.

Do not acquire assets simply because they look attractive.

Every asset must be evaluated for:

- Historical suitability for 1967.
- Visual realism.
- Technical quality.
- License compatibility.
- File format.
- Polygon count.
- Texture resolution.
- Scale and dimensions.
- Material quality.
- Animation or rigging requirements.
- Integration cost.
- Performance impact.

Do not download assets until the user approves the selected asset and source.

2. Existing Project Assets — Inspect Before Searching

The first asset source is the repository itself.

Inspect:

- Existing ground textures.
- Existing terrain textures.
- Procedural building components.
- Existing facility geometry.
- Existing GLB/GLTF assets.
- Existing environment props.
- Existing vegetation.
- Existing audio.
- Existing texture-loading code.
- Existing model-loading components.

Do not create duplicates of assets already present.

Do not remove existing assets because a newer external alternative is available.

3. Ground and Terrain Materials

Required material categories

Category| Intended use| Priority
Dry desert sand| Surrounding terrain| High
Compacted sandy soil| Base roads and open areas| High
Dusty dirt| Secondary routes| High
Gravel| Service areas and selected ground patches| Medium
Concrete| Airfield infrastructure| High
Aged concrete| Older service and utility areas| Medium
Asphalt| Only where supported by the selected historical reconstruction| High
Painted markings| Runway and apron markings, subject to historical verification| Medium
Weathered metal| Exterior equipment and structures| Medium
Interior concrete| Hangars and workshops| High

Material requirements

Each material should ideally include:

- Base color.
- Normal map.
- Roughness map.
- Ambient occlusion map, where useful.
- Displacement or height map, only where justified.

Requirements:

- Use physically plausible roughness.
- Avoid excessive bump intensity.
- Keep texture scale consistent with real-world dimensions.
- Avoid visible texture repetition.
- Use blending between sand, dirt, and concrete.
- Avoid using a single generic sand texture for the entire environment.

Recommended sources

Poly Haven

Website: https://polyhaven.com/

License: https://polyhaven.com/license

Use for:

- Ground materials.
- Concrete.
- Gravel.
- Metal.
- General environment materials.

Poly Haven assets are CC0. Verify the license page before using any downloaded content.

ambientCG

Website: https://ambientcg.com/

License: https://docs.ambientcg.com/license/

Use for:

- Sand.
- Dirt.
- Concrete.
- Gravel.
- Metal.
- Weathered surfaces.

ambientCG provides CC0 assets. Check each asset's available maps and resolution before selection.

Download checklist

For each selected material:

1. Open the source page.
2. Verify the license.
3. Select an appropriate resolution.
4. Download only the required maps.
5. Keep the original downloaded archive.
6. Record the source URL.
7. Record the license.
8. Record the chosen texture scale.
9. Do not replace an existing material until the candidate has been reviewed.

4. Airfield Infrastructure Assets

4.1 Runway

Required visual elements:

- Main runway surface.
- Surface wear.
- Concrete/asphalt variation where historically appropriate.
- Edge transitions.
- Surface joints where appropriate.
- Ground contact and drainage details.
- Historically supported markings only.

Do not invent runway dimensions, markings, or layout details.

The existing runway geometry must be audited before any replacement or extension.

4.2 Taxiway

Required:

- Connected taxiway surfaces.
- Smooth transitions.
- Surface variation.
- Appropriate edge treatment.
- Aircraft clearance.
- Ground contact.

Do not invent taxiway signs, markings, or dimensions.

4.3 Apron

Required:

- Large paved surface.
- Surface wear.
- Subtle color variation.
- Aircraft parking areas only when their layout is supported.
- Service access areas.

Do not place aircraft or equipment based on unsupported assumptions.

Asset approach

Prefer existing procedural geometry for the main runway, taxiway, and apron.

Use texture assets for surface realism.

Do not replace large-scale infrastructure with downloaded models.

5. Buildings and Architecture

The current 17 facility records must remain the project's building inventory.

External assets should improve detail rather than replace the existing facility system.

5.1 Architectural asset categories

Asset category| Potential use| Acquisition approach
Hangar doors| Hangar exterior| Custom or carefully selected model
Industrial doors| Workshop and service buildings| Existing geometry or custom
Metal roof components| Hangars and workshops| Procedural/custom
Concrete walls| Utility buildings| Procedural/custom
Windows| Administrative buildings| Custom or reusable components
Exterior lamps| Selected buildings| Custom
Ventilation units| Industrial buildings| Custom or selected asset
Pipes| Utility areas| Procedural
Water tanks| Water facility| Custom or selected asset
Fences| Perimeter and restricted areas| Procedural
Gates| Main entrance| Custom
Guard structures| Gate and security area| Custom
Interior furniture| Approved interiors| Selected models
Industrial equipment| Workshop and hangar| Selected models

5.2 Architectural design rules

Do not make every facility look identical.

Use a coherent architectural language while allowing functional differences.

Avoid unsupported modern details.

Do not automatically apply modern airfield architecture to a 1967 reconstruction.

If a specific architectural feature cannot be historically verified, classify it as reconstructed or fictional.

5.3 Custom modeling candidates

Prefer custom modeling for:

- Important building silhouettes.
- Main gate.
- Hangar doors.
- Building-specific structural features.
- Unique utility structures.
- Objects that strongly affect historical recognition.

These objects should be built to fit the existing facility dimensions and coordinates.

6. Military and Airfield Equipment

This category requires the strictest historical review.

Potential categories for research:

- Ground support equipment.
- Maintenance equipment.
- Workshop tools.
- Storage containers.
- Period-appropriate service vehicles.
- Aircraft support equipment.
- Communication equipment.
- Outdoor utility equipment.

Do not select an aircraft, vehicle, uniform, insignia, or military object based only on visual similarity.

For every historically meaningful asset, record:

- Exact asset name.
- Manufacturer or creator.
- Historical period.
- Evidence supporting the selection.
- Country/operator context, if verified.
- License.
- Model format.
- Dimensions.
- Texture quality.
- Rigging or animation status.
- Confidence level.

If the historical identity is unknown, do not label the object as a specific real-world model.

Use a neutral reconstructed asset or leave the area without that object until evidence is available.

7. Vegetation

Potential categories:

- Sparse dry vegetation.
- Low desert shrubs.
- Small isolated plants.
- Ground-cover variation.
- Trees only where supported by local environmental evidence.

Avoid lush tropical vegetation.

Do not fill the environment with random trees simply to make it look detailed.

Use:

- Instancing.
- LOD.
- Billboard or impostor techniques where appropriate.
- Controlled density.
- Terrain-aware placement.

Do not place vegetation on runways, taxiways, or operational paved surfaces.

8. Environmental Props

Potential categories:

- Barrels.
- Wooden crates.
- Metal storage boxes.
- Workbenches.
- Tool cabinets.
- Utility poles.
- Cables.
- Exterior lights.
- Signs.
- Fences.
- Pipes.
- Small maintenance objects.

Every prop must have a clear environmental purpose.

Avoid decorative clutter that obstructs navigation or creates unsupported historical claims.

Signs and labels must not contain invented historical unit names or real military designations.

9. Interior Assets

Approved interior candidates:

- "ADMIN-01"
- "COMMS-01"
- "HANGAR-01"
- "WORKSHOP-01"

Potential assets:

Interior| Candidate assets
ADMIN-01| Desks, chairs, cabinets, paper files, lamps
COMMS-01| Communication desks, cabinets, cables, equipment consoles
HANGAR-01| Maintenance platforms, tools, storage, workshop equipment
WORKSHOP-01| Workbenches, tool storage, industrial equipment

These are candidate categories, not claims about the exact historical contents of the buildings.

Do not add sensitive-looking military communication equipment or specific historical devices without verification.

Every interior asset must respect:

- Existing room dimensions.
- Door clearance.
- Player navigation.
- Collision.
- Lighting.
- Performance.
- Historical uncertainty labels.

10. Sky, Lighting, and Atmosphere

Prefer procedural lighting and atmosphere over large downloaded scene assets.

Required visual goals:

- Believable daylight.
- Natural shadow softness.
- Controlled fog.
- Atmospheric depth.
- Dust variation.
- Consistent exposure.
- No excessive color grading.

Potential additional assets:

- Sky textures.
- Cloud textures.
- Dust particle textures.
- Subtle environmental effects.

Do not use a dramatic cinematic sky that conflicts with the intended scene conditions.

The existing atmosphere system should be audited before replacement.

11. Audio Asset Research

Potential audio categories:

- Wind.
- Distant environmental ambience.
- Footsteps.
- Door movement.
- Interior room tone.
- Metal movement.
- Workshop ambience.
- Vehicle ambience.
- Aircraft ambience, only when the selected aircraft context is verified.

Recommended sources

Sonniss GDC Audio Bundles

Website: https://gdc.sonniss.com/

License information: https://sonniss.com/gdc-bundle-license/

Use for:

- Environmental sound effects.
- Mechanical ambience.
- General sound design.

Verify the license and the individual asset terms before integration.

Do not use copyrighted film, game, or archival audio without the appropriate rights.

12. 3D Model Sources

Fab

Website: https://www.fab.com/

EULA: https://www.fab.com/eula

Potential uses:

- Generic industrial props.
- Furniture.
- Environment objects.
- Selected architecture.

Before downloading:

- Verify the exact license.
- Check whether the asset can be used in the intended commercial project.
- Check whether the asset can be modified.
- Check file format.
- Check texture and polygon quality.

Sketchfab

Website: https://sketchfab.com/

License information: https://sketchfab.com/licenses

Download API guidelines: https://sketchfab.com/developers/download-api/guidelines

Potential uses:

- Specific environment props.
- Historical reference models.
- Industrial objects.
- Selected architecture.

Important:

- Not every Sketchfab model is downloadable.
- Not every downloadable model allows commercial use.
- Attribution may be required.
- Some licenses prohibit modifications or impose other conditions.
- Inspect the license of each individual model.

Kenney

Website: https://kenney.nl/

License information: https://kenney.nl/support

Potential uses:

- Generic prototypes.
- Placeholder assets.
- Simple props.
- Development-only references.

Kenney assets are useful for prototyping, but the selected content must still be checked for visual suitability.

BlenderKit

Website: https://www.blendkit.com/

License documentation: https://www.blendkit.com/docs/licenses/

Potential uses:

- Blender-ready assets.
- Furniture.
- Props.
- Materials.
- Environment elements.

Check the exact asset license and compatibility before use.

13. Image and Reference Sources

Use image references for research and modeling guidance, not as automatically licensed game textures.

Potential reference categories:

- Historical airfield photographs.
- Period architecture.
- Concrete and runway surfaces.
- Military service buildings.
- Hangars.
- Industrial interiors.
- Period-appropriate furniture and equipment.

For every reference, record:

- Source URL.
- Publication or archive.
- Date, if known.
- Location, if verified.
- What the image actually proves.
- What remains uncertain.

Do not treat a photograph of another airbase as proof of Fayid's exact layout.

Do not use a photograph as a texture in the game unless its usage rights are verified.

14. Asset Evaluation Template

Use this record for every proposed external asset:

Field| Required information
Asset name| Exact name
Category| Material, building, prop, vehicle, audio, etc.
Source| Website or creator
Direct page| Exact asset page
License| Exact license
Historical relevance| Verified / reconstructed / fictional / unknown
Format| GLB, GLTF, FBX, OBJ, PNG, etc.
Dimensions| Real dimensions or unknown
Polygon count| Known value or unknown
Texture resolution| Known value or unknown
Rigging| Yes / no / unknown
Animation| Yes / no / unknown
Performance risk| Low / medium / high
Existing duplicate| Yes / no / unknown
Intended facility| Facility ID
Recommendation| Accept / reject / investigate
User approval| Pending / approved / rejected

15. Asset Folder Organization Proposal

Do not create or reorganize folders until the existing asset structure has been inspected and the proposed structure has been approved.

Suggested logical categories:

- "environment/materials/ground"
- "environment/materials/concrete"
- "environment/materials/metal"
- "environment/buildings"
- "environment/props"
- "environment/vegetation"
- "environment/airfield"
- "environment/interiors"
- "environment/decals"
- "audio/ambience"
- "audio/foley"
- "references/historical"
- "references/materials"

This is a proposed organization only.

Preserve the repository's existing conventions if they already provide an equivalent structure.

16. Asset Selection Priorities

Priority 1 — Essential

- Ground materials.
- Concrete and asphalt materials.
- Sand/dirt blending.
- Building material improvements.
- Airfield surface detailing.
- Basic interior furniture and props for approved interiors.

Priority 2 — High value

- Hangar details.
- Workshop equipment.
- Fences and gate components.
- Utility props.
- Exterior lighting.
- Environmental sound effects.

Priority 3 — Optional

- Additional vegetation.
- Decorative environmental props.
- Advanced dust effects.
- Extra architectural details.
- Non-essential background objects.

Priority 4 — Historically sensitive

- Aircraft.
- Military vehicles.
- Specific military equipment.
- Uniforms.
- Unit insignia.
- Historically identifiable signs.

These require evidence and explicit approval.

17. Download and Integration Approval Gate

No external asset may be downloaded or integrated until the user approves:

1. The asset.
2. Its source.
3. Its license.
4. Its intended use.
5. Its destination folder.
6. Its expected performance cost.

If a source is unavailable, blocked, or requires payment, do not silently substitute another asset.

Present alternatives and wait for approval.

18. Final Asset Register

Maintain a project asset register containing:

- Asset ID.
- Name.
- Category.
- Source.
- License.
- Download date.
- Original filename.
- Project filename.
- Target facility.
- Historical classification.
- Technical specifications.
- Integration status.
- Approval status.

Every external asset must be traceable to its source and license.

Final rule: No asset is worth compromising historical credibility, project stability, or licensing compliance.
