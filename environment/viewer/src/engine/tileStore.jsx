/**
 * Height tile pyramid cache and sampler.
 *
 * Level L tiles hold 257x257 uint16 nodes with spacing `spacing * 2^L`.  The
 * top level is a single tile covering the world and is always resident, so a
 * height is available everywhere immediately; finer tiles stream on demand.
 * This module has no rendering dependency and is used by terrain meshes,
 * collision, scatter, roads and the extraction tools.
 */

const NODES = 257

export class TileStore {
  constructor(manifest, loadTile, { maxTiles = 120, concurrency = 4 } = {}) {
    this.extent = manifest.extentMeters
    this.half = this.extent / 2
    this.spacing = manifest.spacingMeters
    this.tileCells = manifest.tileCells
    this.levels = manifest.levels
    this.minHeight = manifest.height.min
    this.maxHeight = manifest.height.max
    this.unit = (manifest.height.max - manifest.height.min) / 65535
    this.loadTile = loadTile
    this.maxTiles = maxTiles
    this.concurrency = concurrency
    this.tiles = new Map()
    this.pending = new Map()
    this.queue = []
    this.active = 0
    this.tick = 0
    this.listeners = new Set()
    this.failed = new Map()
    this.stats = { loaded: 0, evicted: 0, requested: 0, failed: 0 }
    this.disposed = false
  }

  key(level, tx, tz) { return (level << 24) | (tz << 12) | tx }

  tilesPerSide(level) { return (this.extent / this.spacing / this.tileCells) >> level }

  levelSpacing(level) { return this.spacing * (1 << level) }

  has(level, tx, tz) { return this.tiles.has(this.key(level, tx, tz)) }

  get(level, tx, tz) {
    const entry = this.tiles.get(this.key(level, tx, tz))
    if (!entry) return null
    entry.used = ++this.tick
    return entry.data
  }

  onTile(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Load the single top-level tile; must resolve before any sampling. */
  async init() {
    await this.request(this.levels - 1, 0, 0, -1)
    return this
  }

  request(level, tx, tz, priority = 0) {
    const side = this.tilesPerSide(level)
    if (level < 0 || level >= this.levels || tx < 0 || tz < 0 || tx >= side || tz >= side) {
      return Promise.reject(new RangeError('بلاطة خارج حدود البيئة.'))
    }
    const key = this.key(level, tx, tz)
    if (this.tiles.has(key)) return Promise.resolve(this.get(level, tx, tz))
    const existing = this.pending.get(key)
    if (existing) {
      existing.priority = Math.min(existing.priority, priority)
      return existing.promise
    }
    const job = { key, level, tx, tz, priority, started: false }
    job.promise = new Promise((resolve, reject) => { job.resolve = resolve; job.reject = reject })
    job.promise.catch(() => {})
    this.pending.set(key, job)
    this.queue.push(job)
    this.stats.requested += 1
    this.pump()
    return job.promise
  }

  pump() {
    while (!this.disposed && this.active < this.concurrency && this.queue.length) {
      let best = 0
      for (let i = 1; i < this.queue.length; i += 1) {
        if (this.queue[i].priority < this.queue[best].priority) best = i
      }
      const job = this.queue.splice(best, 1)[0]
      job.started = true
      this.active += 1
      Promise.resolve()
        .then(() => this.loadTile(job.level, job.tx, job.tz))
        .then((buffer) => {
          const data = buffer instanceof Uint16Array ? buffer : new Uint16Array(buffer)
          if (data.length !== NODES * NODES) throw new Error('حجم بلاطة الارتفاع غير صحيح.')
          if (this.disposed) return
          this.tiles.set(job.key, { data, level: job.level, tx: job.tx, tz: job.tz, used: ++this.tick })
          this.stats.loaded += 1
          this.evict()
          job.resolve(data)
          for (const listener of this.listeners) listener(job.level, job.tx, job.tz)
        })
        .catch((error) => {
          this.stats.failed += 1
          this.failed.set(job.key, error)
          job.reject(error)
        })
        .finally(() => {
          this.pending.delete(job.key)
          this.active -= 1
          this.pump()
        })
    }
  }

  /** Drop queued (not yet started) requests that are no longer wanted. */
  prune(isWanted) {
    this.queue = this.queue.filter((job) => {
      if (isWanted(job.level, job.tx, job.tz)) return true
      this.pending.delete(job.key)
      job.reject(new Error('أُلغي طلب البلاطة.'))
      return false
    })
  }

  evict() {
    if (this.tiles.size <= this.maxTiles) return
    const candidates = [...this.tiles.entries()]
      .filter(([, entry]) => entry.level < this.levels - 1)
      .sort((a, b) => a[1].used - b[1].used)
    while (this.tiles.size > this.maxTiles && candidates.length) {
      this.tiles.delete(candidates.shift()[0])
      this.stats.evicted += 1
    }
  }

  /** Raw node height (metres) at integer node coordinates of a level, or NaN. */
  nodeHeight(level, cx, cz) {
    const cells = this.tileCells
    const side = this.tilesPerSide(level)
    const max = side * cells
    if (cx < 0 || cz < 0 || cx > max || cz > max) return NaN
    let tx = Math.min(side - 1, Math.floor(cx / cells))
    let tz = Math.min(side - 1, Math.floor(cz / cells))
    const data = this.get(level, tx, tz)
    if (!data) return NaN
    return this.minHeight + data[(cz - tz * cells) * NODES + (cx - tx * cells)] * this.unit
  }

  /** Triangle-accurate height on one level; null if outside or not loaded. */
  sampleLevel(level, x, z) {
    const step = this.levelSpacing(level)
    const gx = (x + this.half) / step
    const gz = (z + this.half) / step
    const max = this.extent / step
    if (!(gx >= 0 && gz >= 0 && gx <= max && gz <= max)) return null
    const cx = Math.min(Math.floor(gx), max - 1)
    const cz = Math.min(Math.floor(gz), max - 1)
    const cells = this.tileCells
    const tx = Math.floor(cx / cells)
    const tz = Math.floor(cz / cells)
    const data = this.get(level, tx, tz)
    if (!data) return null
    const lx = cx - tx * cells
    const lz = cz - tz * cells
    const u = gx - cx
    const v = gz - cz
    const row = lz * NODES + lx
    const a = data[row]
    const d = data[row + 1]
    const b = data[row + NODES]
    const c = data[row + NODES + 1]
    const value = u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c)
    return this.minHeight + value * this.unit
  }

  /** Height from the finest resident level at (x, z); null outside the world. */
  sample(x, z, minLevel = 0) {
    for (let level = minLevel; level < this.levels; level += 1) {
      const height = this.sampleLevel(level, x, z)
      if (height !== null) return height
    }
    return null
  }

  /** Finest level currently resident at (x, z), or -1. */
  residentLevel(x, z) {
    for (let level = 0; level < this.levels; level += 1) {
      const size = this.tileCells * this.levelSpacing(level)
      const tx = Math.floor((x + this.half) / size)
      const tz = Math.floor((z + this.half) / size)
      if (this.has(level, tx, tz)) return level
    }
    return -1
  }

  /** Surface normal (unit, Y up) and slope in radians from central differences. */
  surface(x, z, step = this.spacing) {
    const height = this.sample(x, z)
    if (height === null) return null
    const hx0 = this.sample(Math.max(-this.half, x - step), z) ?? height
    const hx1 = this.sample(Math.min(this.half, x + step), z) ?? height
    const hz0 = this.sample(x, Math.max(-this.half, z - step)) ?? height
    const hz1 = this.sample(x, Math.min(this.half, z + step)) ?? height
    const dx = (hx1 - hx0) / (2 * step)
    const dz = (hz1 - hz0) / (2 * step)
    const length = Math.hypot(dx, dz, 1)
    return {
      height,
      normal: { x: -dx / length, y: 1 / length, z: -dz / length },
      slopeRadians: Math.atan(Math.hypot(dx, dz)),
    }
  }

  /** Tiles of a level overlapping a world rectangle. */
  tilesInBounds(level, minX, minZ, maxX, maxZ) {
    const size = this.tileCells * this.levelSpacing(level)
    const side = this.tilesPerSide(level)
    const clamp = (value) => Math.max(0, Math.min(side - 1, value))
    const result = []
    for (let tz = clamp(Math.floor((minZ + this.half) / size)); tz <= clamp(Math.floor((maxZ + this.half) / size)); tz += 1) {
      for (let tx = clamp(Math.floor((minX + this.half) / size)); tx <= clamp(Math.floor((maxX + this.half) / size)); tx += 1) {
        result.push([tx, tz])
      }
    }
    return result
  }

  /** Make sure a level is resident over a rectangle (used by collision and extraction). */
  ensureArea(level, minX, minZ, maxX, maxZ, priority = -0.5) {
    return Promise.all(this.tilesInBounds(level, minX, minZ, maxX, maxZ)
      .map(([tx, tz]) => this.request(level, tx, tz, priority)))
  }

  dispose() {
    this.disposed = true
    for (const job of this.queue) job.reject(new Error('أُغلق مخزن البلاطات.'))
    this.queue = []
    this.tiles.clear()
    this.listeners.clear()
  }
}
