# Fayid Air Base Asset Register

This register records visual assets used in the Fayid Air Base region. Surface
colors and wear are production artwork, not historical ground-condition evidence.

| Asset / source file | Creator / source | License / provenance | Target use | Performance notes | Evidence type |
|---|---|---|---|---|---|
| `src/world/fayid/FayidSurfaceMaterials.ts` | Original procedural material and geometry implementation for this project | Project-authored code; no third-party textures or models | Runway, taxiway, apron, vehicle roads, compacted earth, loose sand, gravel, building foundations, courtyards, and maintenance pads | Deterministic multi-scale vertex colors; geometry is generated once per stable surface and disposed on unmount. Concrete joints and limited wear are low-detail line meshes. | Artistic reconstruction; not evidence of Fayid's historical materials or 1967 ground condition |

The Fayid surfaces use restrained palette and roughness differences, local
coordinate-anchored value noise, road-wheel wear, irregular apron joints, and
small amounts of concrete wear. No vegetation or repeated texture maps are used.
The existing Poly Haven `Dirt Aerial 03` texture is CC0 and documented in the
[project asset register](../../ASSET_REGISTER.md), but is not used for this
region: its 25 m tile scale risks visible repetition across the 1.08 km² layout.

All layout dimensions and procedural material choices remain production
decisions, not surveyed or historically verified measurements.
