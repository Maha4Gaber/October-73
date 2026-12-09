# Fayid Atmosphere and Lighting Audit

**Scope:** Current Fayid sky, lighting, shadows, fog, dust, wind, ambient audio, vehicle audio hooks, and renderer color/tone mapping.
**Status:** Read-only findings. No source was changed; no new audio package or sound asset was added.

## Confirmed findings

### FAA-01 — Sky, fog, and lighting are fixed artistic parameters

- **Evidence:** `FayidDaylight` creates a project-authored vertex-color sky dome, sets the scene background and fog, adds a hemisphere light and a directional light. The directional light is at `[350,720,440]`, intensity 1.45, and casts shadows with a 2048×2048 map and broad camera bounds.
- **File path:** [`FayidAtmosphere.tsx`](../../../src/world/fayid/FayidAtmosphere.tsx:10), sky geometry; `src/world/fayid/FayidAtmosphere.tsx:122-162`, daylight; [`FAYID_ATMOSPHERE_QA.md`](./FAYID_ATMOSPHERE_QA.md:3).
- **Current behavior:** Sky gradient uses horizon/zenith colors, fog uses a fixed color and 1300–3600 range, and lights/shadow settings are hard-coded. The view is clear daylight.
- **Problem:** There is no evidence-backed or scene-configurable time/weather model. The project docs state that the story source identifies 5 June 1967 but does not specify hour or weather; the current sky is illustrative.
- **Recommended correction:** Preserve the existing setup as a baseline until a visual target and scene time are approved. Then tune sky, fog, and light in a visual review scene with stable exposure/camera settings; do not describe the current parameters as historical weather.
- **Dependencies:** Approved scene time/weather intent, target renderer settings, and reference images suitable for visual calibration.
- **Risk:** Changing light/sky globally can shift the appearance of buildings, surfaces, interiors, and shadows across scenes.
- **Required user approval:** Approve any atmosphere/lighting direction change before implementation.

### FAA-02 — Shadow quality is configured, not performance-validated

- **Evidence:** The directional sunlight casts a 2048×2048 shadow map. The atmosphere QA records browser rendering, but no controlled shadow-on/off comparison or target-device profile.
- **File path:** `src/world/fayid/FayidAtmosphere.tsx:145-159`; `docs/world/fayid/FAYID_ATMOSPHERE_QA.md:15-24`.
- **Current behavior:** One directional sun supplies real-time shadows over broad bounds.
- **Problem:** Shadow cost and quality under the full base/Scene 01 workload are unknown; broad map bounds can trade detail and performance.
- **Recommended correction:** Measure shadow-on/off and relevant map-size/bounds variants in a controlled integrated scene before changing quality settings. Preserve the approved appearance while measuring frame time and shadow artifacts.
- **Dependencies:** Fixed camera/view, target device, representative buildings/NPCs, and repeatable shadow settings.
- **Risk:** Lower shadow quality may flatten visual scale; larger quality settings may add GPU cost. Results from the standalone preview may not generalize to other views.
- **Required user approval:** Approve visual trade-offs after measurement.

### FAA-03 — Dust motes are fixed-cluster instanced approximations

- **Evidence:** `createDustMotes()` creates 48 deterministic motes in six fixed clusters. One `InstancedMesh` is updated every frame with small sinusoidal position changes; its material opacity is 0.095 and frustum culling is disabled.
- **File path:** `src/world/fayid/FayidAtmosphere.tsx:34-69,72-122`; `docs/world/fayid/FAYID_ATMOSPHERE_QA.md:5`.
- **Current behavior:** Sparse, low-opacity motes drift within small periodic ranges. There is no wind direction, gust control, density state, or scene-event API on the component.
- **Problem:** This is a subtle visual approximation, not volumetric dust, a simulated wind field, or a cause-specific environmental effect. It also incurs per-frame instance updates even when outside view.
- **Recommended correction:** Keep it as an ambient placeholder unless approved references and scene needs call for change. If approved, expose a small controlled wind/density parameter and test culling/update cost; do not add dust bursts that imply an unsupported event.
- **Dependencies:** Approved visual target and environmental state semantics; performance measurement.
- **Risk:** More particles, transparency, or update logic may increase rendering cost or create a misleading event cue.
- **Required user approval:** Approve changes to dust amount, direction, density, or event-specific effects.

### FAA-04 — Ambient audio is synthesized and user-activated

- **Evidence:** `FayidAmbientAudio` uses browser Web Audio with a generated noise buffer, low-/band-pass filters, oscillators, panners, and gain nodes. It exposes start/pause, listener updates, footsteps, and disposal. A recurring radio-noise burst is scheduled at random intervals. QA confirms an opt-in UI control and no audio package, recorded speech, or music.
- **File path:** [`FayidAmbientAudio.ts`](../../../src/world/fayid/FayidAmbientAudio.ts:1), lifecycle/API; `src/world/fayid/FayidAmbientAudio.ts:112-236`, synthesis and radio timer; [`FayidAudioListener.tsx`](../../../src/world/fayid/FayidAudioListener.tsx:7); `docs/world/fayid/FAYID_ATMOSPHERE_QA.md:7-8`.
- **Current behavior:** Wind is filtered noise with low-frequency gain modulation; a fixed-position low vehicle-like loop and localized building/radio textures are synthesized; footsteps are short filtered noise bursts. Listener position and orientation follow the camera. Playback requires user activation and unsupported browsers report an error.
- **Problem:** Sounds are placeholders, not recordings or period-authenticated sound design. Positions/mix are hard-coded; radio bursts are not explicitly scene-controlled. Audio QA exercised the toggle and movement hook but did not independently verify audible output through speaker/loopback.
- **Recommended correction:** Retain the current no-package procedural baseline. If further sound design is approved, define per-scene mix/state and test actual output, spatial behavior, pause/resume, repeated starts, and cleanup. License or create any new sound assets and record them first.
- **Dependencies:** Approved mix, scene states, user-gesture behavior, browser support, and audio review.
- **Risk:** Random radio pulses can contradict scene state; browser autoplay restrictions can make a scene silent until activation; hard-coded panner positions can mismatch a transformed site.
- **Required user approval:** Approve sound content/mix and any external recording before use.

### FAA-05 — Vehicle audio hooks do not play vehicle sounds

- **Evidence:** Scene 01 controller types four vehicle transition events; `Scene01TheWait` dispatches a `scene01:vehicle-sound` browser custom event. No receiver or actual playback implementation was found. The Fayid asset register explicitly labels these as hooks only.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController.tsx:10`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:787-792`; [`FAYID_ASSET_REGISTER.md`](./FAYID_ASSET_REGISTER.md), vehicle entry.
- **Current behavior:** Door/seat transition events are emitted; no sound is played from those events.
- **Problem:** The event interface can be mistaken for completed vehicle audio integration.
- **Recommended correction:** Keep report language explicit that playback is not implemented. If needed, add a reviewed scene audio subscriber using original or licensed sounds and test event-to-playback timing.
- **Dependencies:** Approved vehicle/audio asset and a chosen audio owner/lifecycle.
- **Risk:** Duplicate or leaked listeners, wrong sound timing, or unsupported vehicle identity claims.
- **Required user approval:** Approve the sound source and the visual/audio direction before adding playback.

### FAA-06 — Tone mapping and color management are mostly implicit

- **Evidence:** The inspected Scene 01 Canvas does not specify a `toneMapping` or output color-space override. The sky material explicitly disables tone mapping; Scene 01 ground diffuse textures are marked sRGB. The renderer otherwise relies on Three.js/React Three Fiber defaults.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:1040-1054`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundMaterial.tsx:47-59`; `src/world/fayid/FayidAtmosphere.tsx:127-134`.
- **Current behavior:** Renderer defaults determine the broader color/tone-mapping pipeline; specific texture/material color-space decisions exist in the ground material and sky.
- **Problem:** Appearance may depend on framework/Three.js defaults and version. A global change could shift every Fayid material and scene.
- **Recommended correction:** Record the current renderer defaults and use representative saved views for controlled comparisons before changing global settings. Avoid per-material fixes that conceal a global color-space mismatch.
- **Dependencies:** Renderer/version inventory, target display, reference images, and approved color direction.
- **Risk:** Global tone-mapping/color-space changes can alter material brightness, contrast, sky, and texture appearance in unrelated scenes.
- **Required user approval:** Approve renderer-wide color/tone-mapping changes.

## Measurement context

The atmosphere QA records local preview observations: wide view 1,176 draw calls / 88,550 triangles / about 42 ms; close view 203 draw calls / 62,438 triangles / about 27 ms; walk sample about 33 ms and a transient 202 ms transition. These are renderer-wide overlay values, not controlled target-hardware benchmarks, and do not isolate atmosphere cost. A separate NPC-plan record reports much slower frame intervals for similar draw-call counts; the discrepancy is unresolved. See [`FAYID_NPC_PERFORMANCE_AUDIT.md`](./FAYID_NPC_PERFORMANCE_AUDIT.md).

## Approval boundary

The recommended corrections above are diagnostic proposals only. Changes to sky, lighting, shadow quality, dust, audio content/mix, vehicle sounds, or renderer color/tone mapping require the relevant visual/audio direction approval and a measured regression check.
