/**
 * Collision and surface support (no rendering dependency).
 *
 * Ground is the streamed heightfield plus road and bridge decks; obstacles
 * are the collision primitives of placed instances.  The same queries drive
 * the walking cameras, the vehicle road test and the automated tests.
 */

export const WALKABLE_SLOPE_DEG = 46
const WALKABLE_TAN = Math.tan(WALKABLE_SLOPE_DEG * Math.PI / 180)
const SUB_CELL = 16

export class CollisionWorld {
  constructor({ store, roadIndex = null, manifest, instanceData = null, assetSizes = null, splat = null,
    soils = [], water = null }) {
    this.store = store
    this.roadIndex = roadIndex
    this.manifest = manifest
    this.instanceData = instanceData
    this.assetSizes = assetSizes
    this.splat = splat
    this.soils = soils
    this.water = water
    this.enabledObstacles = true
    this.cellCache = new Map()
    this.half = manifest.extentMeters / 2
  }

  inside(x, z, margin = 0) {
    return Math.abs(x) <= this.half - margin && Math.abs(z) <= this.half - margin
  }

  /** Walkable surface height: road or bridge deck when on one, else terrain. */
  ground(x, z) {
    const terrain = this.store.sample(x, z)
    if (terrain === null) return null
    const road = this.roadIndex ? this.roadIndex.query(x, z) : null
    if (road && (road.bridge || road.height > terrain - 0.5)) {
      return { height: Math.max(road.height, road.bridge ? road.height : terrain), terrain, road, kind: road.bridge ? 'bridge' : 'road' }
    }
    return { height: terrain, terrain, road: null, kind: 'terrain' }
  }

  /** Dominant terrain layer index and soil record at (x, z). */
  layerAt(x, z) {
    if (!this.splat) return null
    const size = this.manifest.rasters.size
    const u = Math.max(0, Math.min(size - 1, Math.round((x + this.half) / this.manifest.extentMeters * (size - 1))))
    const v = Math.max(0, Math.min(size - 1, Math.round((z + this.half) / this.manifest.extentMeters * (size - 1))))
    const offset = (v * size + u) * 4
    let best = 0
    let weight = -1
    const weights = []
    for (let i = 0; i < 8; i += 1) {
      const value = (i < 4 ? this.splat.a[offset + i] : this.splat.b[offset + i - 4]) / 255
      weights.push(value)
      if (value > weight) { weight = value; best = i }
    }
    return { layer: best, weight, weights, material: this.manifest.layers[best]?.material ?? null,
      soil: this.soils.find((soil) => soil.layer === best) ?? null }
  }

  /** Vehicle and foot support at a point: friction, rolling resistance, sinkage. */
  surface(x, z) {
    const ground = this.ground(x, z)
    if (!ground) return null
    if (ground.road && ground.road.onCarriageway) {
      return { kind: ground.kind, height: ground.height, surface: ground.road.surface,
        friction: ground.road.friction, rollingResistance: ground.road.rollingResistance, sinkageCm: 0,
        road: ground.road.road.id }
    }
    const layer = this.layerAt(x, z)
    const soil = layer?.soil
    const depth = this.water ? this.water.depthAt(x, z) : 0
    return {
      kind: depth > 0.05 ? 'water' : 'terrain', height: ground.height, surface: layer?.material ?? 'unknown',
      friction: soil?.traction ?? 0.5,
      rollingResistance: soil ? 0.02 + soil.sinkageCm * 0.012 : 0.05,
      sinkageCm: soil?.sinkageCm ?? 0, layer: layer?.layer ?? null, waterDepth: depth,
    }
  }

  obstaclesInCell(cellIndex) {
    if (this.cellCache.has(cellIndex)) return this.cellCache.get(cellIndex)
    const buckets = new Map()
    const info = this.manifest.instances
    const [offset, count] = info.cells[cellIndex]
    const data = this.instanceData
    for (let i = offset; i < offset + count; i += 1) {
      const type = info.types[data[i * 6 + 5]]
      if (!type || !type.collide) continue
      const size = this.assetSizes?.get(type.asset)
      if (!size) continue
      const scale = data[i * 6 + 4]
      const x = data[i * 6]
      const z = data[i * 6 + 2]
      const obstacle = type.collide === 'box'
        ? { kind: 'box', x, z, hx: size[0] / 2 * scale, hz: size[1] / 2 * scale, rotation: data[i * 6 + 3],
          top: data[i * 6 + 1] + size[2] * scale, asset: type.asset }
        : { kind: 'cylinder', x, z, radius: Math.max(size[0], size[1]) * 0.4 * scale,
          top: data[i * 6 + 1] + size[2] * scale, asset: type.asset }
      const reach = obstacle.kind === 'box' ? Math.hypot(obstacle.hx, obstacle.hz) : obstacle.radius
      for (let cz = Math.floor((z - reach) / SUB_CELL); cz <= Math.floor((z + reach) / SUB_CELL); cz += 1) {
        for (let cx = Math.floor((x - reach) / SUB_CELL); cx <= Math.floor((x + reach) / SUB_CELL); cx += 1) {
          const key = `${cx},${cz}`
          let list = buckets.get(key)
          if (!list) { list = []; buckets.set(key, list) }
          list.push(obstacle)
        }
      }
    }
    this.cellCache.set(cellIndex, buckets)
    if (this.cellCache.size > 24) this.cellCache.delete(this.cellCache.keys().next().value)
    return buckets
  }

  /** Collision primitives whose footprint may touch a circle. */
  obstaclesNear(x, z, radius) {
    if (!this.instanceData || !this.enabledObstacles) return []
    const info = this.manifest.instances
    const side = info.cellsPerSide
    const result = new Set()
    const reach = radius + 60
    const minCx = Math.max(0, Math.floor((x - reach + this.half) / info.cellMeters))
    const maxCx = Math.min(side - 1, Math.floor((x + reach + this.half) / info.cellMeters))
    const minCz = Math.max(0, Math.floor((z - reach + this.half) / info.cellMeters))
    const maxCz = Math.min(side - 1, Math.floor((z + reach + this.half) / info.cellMeters))
    for (let cz = minCz; cz <= maxCz; cz += 1) {
      for (let cx = minCx; cx <= maxCx; cx += 1) {
        const buckets = this.obstaclesInCell(cz * side + cx)
        for (let sz = Math.floor((z - radius) / SUB_CELL); sz <= Math.floor((z + radius) / SUB_CELL); sz += 1) {
          for (let sx = Math.floor((x - radius) / SUB_CELL); sx <= Math.floor((x + radius) / SUB_CELL); sx += 1) {
            const list = buckets.get(`${sx},${sz}`)
            if (list) list.forEach((item) => result.add(item))
          }
        }
      }
    }
    return [...result]
  }

  /** Push a circle out of an obstacle; returns true if it was touching. */
  static resolve(position, radius, obstacle) {
    if (obstacle.kind === 'cylinder') {
      const dx = position.x - obstacle.x
      const dz = position.z - obstacle.z
      const distance = Math.hypot(dx, dz)
      const minimum = radius + obstacle.radius
      if (distance >= minimum) return false
      const scale = distance > 1e-6 ? minimum / distance : 0
      position.x = obstacle.x + (distance > 1e-6 ? dx * scale : minimum)
      position.z = obstacle.z + dz * scale
      return true
    }
    const c = Math.cos(obstacle.rotation)
    const s = Math.sin(obstacle.rotation)
    const dx = position.x - obstacle.x
    const dz = position.z - obstacle.z
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    const nx = Math.max(-obstacle.hx, Math.min(obstacle.hx, lx))
    const nz = Math.max(-obstacle.hz, Math.min(obstacle.hz, lz))
    let ox = lx - nx
    let oz = lz - nz
    let distance = Math.hypot(ox, oz)
    let px = lx
    let pz = lz
    if (distance >= radius) return false
    if (distance > 1e-6) {
      px = nx + ox / distance * radius
      pz = nz + oz / distance * radius
    } else {
      const gapX = obstacle.hx - Math.abs(lx)
      const gapZ = obstacle.hz - Math.abs(lz)
      if (gapX < gapZ) px = Math.sign(lx || 1) * (obstacle.hx + radius)
      else pz = Math.sign(lz || 1) * (obstacle.hz + radius)
    }
    position.x = obstacle.x + px * c + pz * s
    position.z = obstacle.z - px * s + pz * c
    return true
  }

  /**
   * Move a walker by (dx, dz): stops at the world edge, refuses slopes
   * steeper than the walkable limit and slides around obstacles.
   */
  move(position, dx, dz, radius = 0.4, { swim = true } = {}) {
    const distance = Math.hypot(dx, dz)
    const result = { x: position.x, z: position.z, blocked: null, hits: 0 }
    if (distance < 1e-6) return result
    const steps = Math.max(1, Math.ceil(distance / 0.5))
    let here = this.ground(result.x, result.z)
    for (let i = 0; i < steps; i += 1) {
      const next = { x: result.x + dx / steps, z: result.z + dz / steps }
      if (!this.inside(next.x, next.z, radius)) { result.blocked = 'edge'; break }
      for (const obstacle of this.obstaclesNear(next.x, next.z, radius)) {
        const ground = here ? here.height : 0
        if (obstacle.top > ground + 0.35 && CollisionWorld.resolve(next, radius, obstacle)) result.hits += 1
      }
      const ground = this.ground(next.x, next.z)
      if (!ground) { result.blocked = 'edge'; break }
      const run = Math.hypot(next.x - result.x, next.z - result.z)
      const submerged = swim && this.water && this.water.depthAt(next.x, next.z) > 1.2
      if (here && run > 1e-4 && !submerged && !ground.road && (ground.height - here.height) / run > WALKABLE_TAN) {
        result.blocked = 'slope'
        break
      }
      result.x = next.x
      result.z = next.z
      here = ground
    }
    return result
  }

  /** Four-wheel contact probe for a vehicle footprint. */
  vehiclePose(x, z, heading, wheelbase = 2.6, track = 1.6) {
    const sin = Math.sin(heading)
    const cos = Math.cos(heading)
    const wheels = []
    for (const [forward, side] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) {
      const wx = x + sin * forward * wheelbase / 2 + cos * side * track / 2
      const wz = z + cos * forward * wheelbase / 2 - sin * side * track / 2
      const ground = this.ground(wx, wz)
      if (!ground) return null
      wheels.push({ x: wx, z: wz, height: ground.height, kind: ground.kind })
    }
    const front = (wheels[0].height + wheels[1].height) / 2
    const rear = (wheels[2].height + wheels[3].height) / 2
    const left = (wheels[0].height + wheels[2].height) / 2
    const right = (wheels[1].height + wheels[3].height) / 2
    return {
      wheels,
      height: (front + rear) / 2,
      pitch: Math.atan2(front - rear, wheelbase),
      roll: Math.atan2(right - left, track),
      twist: Math.abs((wheels[0].height - wheels[1].height) - (wheels[2].height - wheels[3].height)),
    }
  }

  /**
   * Drive a road end to end and report grades, cross slope, wheel contact and
   * whether terrain ever rises above the carriageway (a carving defect).
   */
  driveRoad(roadIndex, { step = 4, wheelbase = 2.6, track = 1.6 } = {}) {
    const road = this.roadIndex.roads[roadIndex]
    const total = this.roadIndex.pointAt(roadIndex, Infinity).total
    const report = {
      road: road.id, lengthMeters: total, samples: 0, maxGrade: 0, maxPitchDeg: 0, maxRollDeg: 0,
      maxTwist: 0, maxTerrainAboveDeck: -Infinity, minFriction: Infinity, offRoadWheels: 0, missing: 0,
      maxStepHeight: 0,
    }
    let previous = null
    for (let station = wheelbase; station <= total - wheelbase; station += step) {
      const point = this.roadIndex.pointAt(roadIndex, station)
      if (!this.inside(point.x, point.z, wheelbase + track)) continue
      const pose = this.vehiclePose(point.x, point.z, point.heading, wheelbase, track)
      if (!pose) { report.missing += 1; continue }
      report.samples += 1
      report.maxGrade = Math.max(report.maxGrade, Math.abs(point.grade))
      report.maxPitchDeg = Math.max(report.maxPitchDeg, Math.abs(pose.pitch) * 180 / Math.PI)
      report.maxRollDeg = Math.max(report.maxRollDeg, Math.abs(pose.roll) * 180 / Math.PI)
      report.maxTwist = Math.max(report.maxTwist, pose.twist)
      report.offRoadWheels += pose.wheels.filter((wheel) => wheel.kind === 'terrain').length
      if (previous !== null) report.maxStepHeight = Math.max(report.maxStepHeight, Math.abs(pose.height - previous) )
      previous = pose.height
      const hit = this.roadIndex.query(point.x, point.z)
      if (hit) report.minFriction = Math.min(report.minFriction, hit.friction)
      if (hit && !hit.bridge) {
        const half = road.width / 2
        const sin = Math.sin(point.heading)
        const cos = Math.cos(point.heading)
        for (const lateral of [-half * 0.9, -half * 0.45, 0, half * 0.45, half * 0.9]) {
          const tx = point.x + cos * lateral
          const tz = point.z - sin * lateral
          const terrain = this.store.sample(tx, tz)
          const deck = this.roadIndex.query(tx, tz)
          if (terrain !== null && deck) {
            report.maxTerrainAboveDeck = Math.max(report.maxTerrainAboveDeck, terrain - deck.height)
          }
        }
      }
    }
    report.ok = report.samples > 0 && report.missing === 0 && report.maxTerrainAboveDeck <= 0.02
    return report
  }
}
