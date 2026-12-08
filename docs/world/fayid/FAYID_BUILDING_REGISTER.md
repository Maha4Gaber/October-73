# Fayid Air Base — Greybox Building and Facility Register

**Status:** Phase 2 layout preserved; ADMIN-01, COMMS-01, HANGAR-01, CONTROL-01, WORKSHOP-01, STORE-01, CLINIC-01, MESS-01, and BARRACK-01 exteriors implemented for review  
**Units:** Local metres; footprints are width × depth in local X/Z  
**Evidence:** These values are implementation anchors for a greybox, not historical survey measurements.

The authoritative data is in `src/world/fayid/FayidMasterplan.ts`. All 17 facility IDs are unique. The ten principal facilities are marked **Principal**; supporting airport, service, and security facilities are listed as **Support**. Collision is only used for local movement testing.

| ID | Facility | Class | Center (X, Z) m | Footprint (m) | Height (m) | Walk collision |
|---|---|---|---:|---:|---:|---|
| RUNWAY-01 | Runway representation | Support / airfield | (−250, −100) | 750 × 55 | 0.08 | No |
| TAXI-01 | Taxiway surface and connector | Support / airfield | (+45, −51) | 220 × 18* | 0.10 | No |
| APRON-01 | Aircraft apron | Support / airfield | (+225, −90) | 170 × 115 | 0.12 | No |
| HANGAR-01 | Main aircraft hangar | Principal / building | (+360, −80) | 55 × 28 | 11 | Yes |
| WORKSHOP-01 | Aircraft maintenance workshop | Principal / building | (+420, −35) | 22 × 12 | 4 | Yes |
| CONTROL-01 | Airfield control building | Principal / building | (+250, −5) | 12 × 9 | 5 | Yes |
| ADMIN-01 | Administration and command | Principal / building | (+30, +90) | 24 × 14 | 3.8 | Yes |
| COMMS-01 | Communications | Principal / building | (+80, +125) | 9 × 7 | 3.4 | Yes |
| VEHICLE-01 | Vehicle parking and staging | Support / service | (−5, +135) | 30 × 22 | 0.12 | No |
| STORE-01 | Supply warehouse | Principal / building | (+200, +110) | 16 × 10 | 4.5 | Yes |
| FUEL-01 | Fuel storage and service area | Principal / service | (+300, +160) | 45 × 35 | 1.2 | Yes |
| CLINIC-01 | Medical clinic | Principal / building | (−100, +180) | 12 × 8 | 3.5 | Yes |
| BARRACK-01 | Personnel accommodation | Principal / building | (−280, +200) | 35 × 18 | 3.5 | Yes |
| MESS-01 | Mess hall | Principal / building | (−220, +270) | 18 × 12 | 3.5 | Yes |
| WATER-01 | Water storage service zone | Support / service | (−330, +150) | 10 × 10 | 7 | Yes |
| GATE-01 | Main entrance | Support / security | (−400, +400) | 25 × 12 | 3 | No** |
| GUARD-01 | Guard post | Support / security | (−385, +375) | 5 × 4 | 2.8 | Yes |

* TAXI-01 is rendered from a sequence of centerline points as a curved strip; its listed center and footprint are reference metadata, not a rectangular collision or mesh footprint.  
** The gate opening is 25 m wide. Gate posts/arch are visual geometry and do not block the walk test.

## Required principal facilities

The approved ten principal IDs are: HANGAR-01, ADMIN-01, COMMS-01, WORKSHOP-01, STORE-01, BARRACK-01, MESS-01, CLINIC-01, CONTROL-01, and FUEL-01.

## Other labeled greybox elements

| ID | Element | Implementation |
|---|---|---|
| PERSONNEL-ZONE-01 | Personnel-area ground surface | Flat 180 × 170 m marker centered at (−270, +230) |
| ADMIN-PLAZA-01 | Administration gathering surface | Flat 100 × 55 m marker centered at (+30, +130) |
| ZONE-AVIATION-01 | Aviation zone boundary | Outline only |
| ZONE-ADMIN-01 | Command/administration zone boundary | Outline only |
| ZONE-SERVICE-01 | Logistics/service zone boundary | Outline only |
| ZONE-PERSONNEL-01 | Personnel zone boundary | Outline only |
| ROAD-ACCESS-01 | Main access road | 6 m strip; entrance to vehicle staging |
| ROAD-ADMIN-01 | Administration access path | 2 m strip |
| ROAD-LOGISTICS-01 | Logistics service road | 5 m strip |
| ROAD-FUEL-01 | Fuel service spur | 5 m strip |
| ROAD-AVIATION-01 | Hangar service road | 5 m strip |
| ROAD-WORKSHOP-01 | Workshop service spur | 4 m strip |
| ROAD-CLINIC-01 | Clinic access spur | 5 m strip |
| ROAD-PERSONNEL-01 | Accommodation access path | 2 m strip |
| ROAD-MESS-01 | Mess access path | 2 m strip |
| ROAD-WATER-01 | Water-service access | 4 m strip |
| PERIMETER-01 | Boundary and gate opening | Five wall segments; west extent X=−650 m |
| GROUND-PLANE-01 | Temporary local ground | Flat greybox plane; not terrain replacement |

TAXI-01 is separate from the ten entries in `FAYID_ROUTES`; its centerline is stored in `FAYID_TAXIWAY_POINTS` and rendered as an 18 m strip. Buildings without an exterior review section remain temporary axis-aligned blocks at rotation 0. Interiors, equipment clearances, and detailed access points remain unmodeled unless noted below.

## HANGAR-01 exterior — review build

- The greybox anchor remains center `(360, -80)`, footprint `55 × 28 m`, and registered height `11 m`; its walk-collision record is unchanged.
- The large industrial form uses thick muted metal-clad walls over a concrete foundation, a broad shallow-pitched gable roof, visible portal-frame columns, roof ribs, and restrained base weathering.
- Two closed, ribbed sliding leaves fill a wide west-facing hangar opening oriented toward the existing aircraft apron. A concrete connector apron bridges the gap to APRON-01 without changing the registered building footprint or collision.
- Sparse high-level windows are limited to the long side walls and rear gable. A separate human-scale personnel door and concrete access strip connect south to the existing airfield service-road endpoint.
- Generic painted metal and concrete materials are used; the construction is an artistic production design, not a claim about Fayid-specific architecture. No aircraft or unsupported local details have been added.
- The preview has no distance-based LOD system, so no separate distant representation was added. Interior fit-out and moving-door behavior remain deferred.

## ADMIN-01 exterior — review build

- The greybox anchor remains center `(30, 90)`, footprint `24 × 14 m`, and registered height `3.8 m`; its walk-collision record is unchanged.
- The exterior is a single-storey plastered masonry/concrete form with 0.32 m visible wall depth, a concrete foundation, a flat roof slab, and a low parapet.
- South-facing front and north-facing rear door openings use simple painted timber leaves and restrained dark metal frames. Rectangular windows use muted panes, metal frames, and simple horizontal/vertical divisions.
- The south entrance has two modest concrete steps. The steps are exterior approach detail; the approved main building footprint and collision footprint remain `24 × 14 m`.
- Weathering is limited to subtle plaster discoloration near roof edges. No signage, canopy, equipment, furnishings, or historically specific ornament has been added.
- Materials are generic period-compatible choices from the masterplan, not claims about Fayid-specific construction. No reference has been selected to establish the exact door material or façade detailing.
- The current preview has no distance-based LOD system, so no separate distant representation was added.
- Interior layout and walk-through door collision remain deferred to the interior phase; doors are visual, closed exterior panels in this build.

## COMMS-01 exterior — review build

- The greybox anchor remains center `(80, 125)`, footprint `9 × 7 m`, and registered height `3.4 m`; its walk-collision record is unchanged.
- The single-storey communications building uses thick plastered walls, a concrete foundation, a flat slab roof, and a low parapet. Small framed windows and a simple metal personnel door keep the openings modest and human-scaled.
- High-set louvered vents and surface-mounted cable conduits with a compact service box provide the communications-specific exterior character. The front entrance faces west toward the administration area.
- Materials are generic plaster, concrete, muted glass, and painted metal, with restrained base weathering; no local construction details are claimed.
- No antenna or aerial was added because the masterplan makes that conditional on period-reference review. The preview has no distance-based LOD system, so no separate distant representation was added.
- Interior radio equipment, cable interiors, and door-specific collision remain deferred; the registered facility collision footprint is unchanged.

## CONTROL-01 exterior — review build

- The greybox anchor remains center `(250, -5)`, footprint `12 × 9 m`, and registered height `5 m`; its walk-collision record is unchanged.
- The low-rise control building uses thick plastered walls, a flat roof slab with a low parapet, a concrete plinth, and a horizontal structural lintel.
- Four individually framed rectangular windows face north toward the airfield. Their moderate size and masonry divisions avoid a continuous glass curtain wall.
- A south-facing main entrance and a west-side service door use simple painted leaves and dark metal frames; one modest step reaches the raised threshold.
- No elevated viewing room, tower, antenna, digital equipment, or Fayid-specific ornament was inferred without a supporting reference.
- Materials are generic period-compatible plaster/concrete, painted wood, and metal; exact local construction details remain unverified.
- The current preview has no distance-based LOD system, so no separate distant representation was added. Interior layout and door-specific collision remain deferred.

## WORKSHOP-01 exterior — review build

- The greybox anchor remains center `(420, -35)`, footprint `22 × 12 m`, and registered height `4 m`; its walk-collision record is unchanged.
- The low-rise workshop has 0.28 m visible wall depth, a shallow pitched metal roof, gable ends, exposed corner framing, and a concrete foundation.
- The south-facing service facade points toward the existing `ROAD-WORKSHOP-01` approach. Its wide double-leaf service door and smaller personnel door use simple framed, painted panels.
- Two high-set rear windows and restrained side ventilation grilles provide the limited openings specified for a workshop. Faded wall staining is confined below the vents.
- A modest concrete working apron bridges the facade to the existing workshop-road endpoint. The apron is exterior ground detail; it does not change the building footprint or add collision.
- Materials are generic plaster/concrete and painted or muted metal choices. No Fayid-specific construction detail, modern equipment, or unsupported historical ornament was inferred.
- The preview has no distance-based LOD system, so no separate distant representation was added. Interior props and walk-through door collision remain deferred.

## STORE-01 exterior — review build

- The greybox anchor remains center `(200, 110)`, footprint `16 × 10 m`, and registered height `4.5 m`; its walk-collision record is unchanged.
- The supply warehouse uses a thick plastered masonry shell, a low pitched industrial roof with exposed eave beams and simple metal ribs, and a concrete foundation/floor slab.
- The south-facing service facade has framed, double-leaf metal doors and a separate personnel door. Small high-set rear windows and restrained side vents provide limited openings.
- A modest concrete loading pad joins the service door to the existing logistics-road endpoint; it remains exterior ground detail and does not change the building footprint or collision.
- Muted generic plaster, concrete, and painted-metal materials are used with a small amount of base weathering. No signage, labels, weapons, ammunition displays, modern equipment, or Fayid-specific construction detail was inferred.
- The preview has no distance-based LOD system, so no separate distant representation was added. The optional interior and door-specific collision remain deferred.

## CLINIC-01 exterior — review build

- The greybox anchor remains center `(-100, 180)`, footprint `12 × 8 m`, and registered height `3.5 m`; its walk-collision record is unchanged.
- The single-storey clinic uses a thick plastered masonry shell, a shallow pitched roof with solid gable ends, and a concrete foundation.
- The west-facing personnel entrance aligns with the clinic-access spur. A modest supported canopy and concrete landing add a distinct entry silhouette without changing the registered footprint or collision.
- Small individually framed windows are distributed around the exterior; their muted panes and simple divisions avoid modern curtain-wall glazing.
- Generic plaster, concrete, painted wood, and muted metal materials are used with restrained base weathering. No medical cross, signage, equipment, or Fayid-specific construction detail was inferred.
- The preview has no distance-based LOD system, so no separate distant representation was added. Interior layout and door-specific collision remain deferred.

## MESS-01 exterior — review build

- The greybox anchor remains center `(-220, 270)`, footprint `18 × 12 m`, and registered height `3.5 m`; its walk-collision record is unchanged.
- The single-storey dining hall uses a thick plastered masonry shell, shallow pitched roof with solid gable ends, broad eaves, and a concrete foundation.
- A west-facing, framed double-leaf main entrance sits beneath a modest supported canopy. Its concrete entry apron reaches the existing personnel access path without changing the registered footprint or collision.
- Divided windows are arranged around the long dining-hall walls; a smaller east-facing personnel door provides a simple secondary exit.
- Materials are generic plaster, concrete, painted wood, and muted metal. Weathering is limited to a small base stain; no signage, restaurant-style features, furnishings, or Fayid-specific construction detail was inferred.
- The preview has no distance-based LOD system, so no separate distant representation was added. The optional interior and door-specific collision remain deferred.

## BARRACK-01 exterior — review build

- The approved anchor remains center `(-280, 200)`, footprint `35 × 18 m`, and registered height `3.5 m`; its walk-collision record is unchanged.
- The single-storey personnel block uses thick plastered walls, a concrete foundation, a low-pitched gable roof, and restrained base weathering. Its long, evenly spaced window rhythm distinguishes it from the smaller MESS-01.
- A south-facing human-scale main door and secondary personnel door use simple framed panels. The main entry and shallow concrete connector align with `ROAD-PERSONNEL-01` without moving the building or changing its collision footprint.
- Generic plaster, concrete, muted glass, painted wood, and metal materials are used. No Fayid-specific construction detail, signage, furnishings, or interior fit-out was inferred.
- The preview has no distance-based LOD system, so no separate distant representation was added. Sleeping/storage furnishings and interior access remain deferred.
