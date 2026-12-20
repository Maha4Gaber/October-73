# OCTOBER 73 Character Models

This directory contains two user-provided original models created using Meshy AI:

- `egyptian_soldier.glb` — planned soldier visual category.
- `egyptian_officer.glb` — planned officer visual category.

The source files are preserved as supplied. The active Chapter 01 Scene 01 and Scene 02 NPCs and shared Fayid NPC population now render them through the centralized character system. Runtime normalization is applied in a wrapper; the GLBs themselves are unchanged.

## Runtime inspection summary

| Model | GLB size | Skin | Animation clips | Textures |
|---|---:|---:|---:|---|
| `egyptian_soldier.glb` | 11,461,612 bytes | 46 joints | 10; no named `Idle` clip | 3 embedded images |
| `egyptian_officer.glb` | 6,360,968 bytes | 65 joints | 10, including `Idle` | 1 embedded image |

Both assets loaded through the game's R3F `useLoader(GLTFLoader)` path. Runtime inspection found one skinned mesh and one material per asset; all 10 clips on each asset had track targets resolving against that model's hierarchy. The soldier is normalized from 1.90 m to 1.75 m; the officer remains at 1.75 m. Runtime bounds place both at ground level, and the browser preview showed their textures and animated deformation.

The soldier has no named `Idle` or general turn clip, so idle uses its bind pose and turn has no mapped animation. The officer's `Rifle_Aim_Turn_Right` remains unmapped as a generic turn because it is weapon-specific. Every clip reports a `mixamorigHips.position` track; root-motion and foot-sliding quality have not been measured independently.

## Licence and historical status

The user reports that these are original Meshy AI creations. The applicable Meshy generation plan and its commercial-use, modification, redistribution, and attribution terms have not been documented. Treat production distribution as **BLOCKED** until those terms are verified and added to `docs/ASSET_REGISTER.md`.

The models are visual artwork, not historical evidence. The separate character production plan targets 1973, while the active Chapter 01 story is set in 1967. The scene integration is provisional and does not establish period accuracy; review appearance and equipment against each scene date before production approval. An officer model does not identify or authenticate a named historical person.

See [`CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md`](../../../../CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md), [`CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md`](../../../../CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md), and [`docs/ASSET_REGISTER.md`](../../../../docs/ASSET_REGISTER.md) for architecture, results, and provenance.
