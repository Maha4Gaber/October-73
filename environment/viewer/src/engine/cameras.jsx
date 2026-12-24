import * as THREE from 'three'

const UP = new THREE.Vector3(0, 1, 0)
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'Space'])

export const CAMERA_MODES = {
  orbit: 'اسحبي للدوران حول النقطة، والعجلة للتقريب. WASD تحرّك نقطة التركيز، والنقر المزدوج ينقلها.',
  first: 'اسحبي للنظر، وWASD للمشي على السطح الفعلي. Shift للجري السريع، وQ/E للغوص والصعود داخل الماء.',
  third: 'اسحبي للنظر، وWASD للحركة. الكاميرا تتبع علامة قياس بارتفاع 1.8 متر، لا شخصية.',
  top: 'اسحبي لتحريك الخريطة، والعجلة لتغيير الارتفاع. الشمال إلى أعلى.',
}

/**
 * Camera rig with four inspection modes.  Walking modes use the collision
 * world, so slopes, obstacles, roads, bridges and water behave as they will
 * for a character or vehicle.
 */
export class CameraRig {
  constructor(camera, dom) {
    this.camera = camera
    this.dom = dom
    this.mode = 'orbit'
    this.focus = new THREE.Vector3()
    this.yaw = 0.6
    this.pitch = -0.45
    this.distance = 600
    this.topHeight = 1500
    this.swimDepth = 0
    this.world = null
    this.pressed = new Set()
    this.drag = null
    this.listeners = []
    this.marker = this.createMarker()
    this.speed = 0
    this.lastGround = 0
    this.blocked = null
    this.autoDrive = null
    const listen = (target, type, handler, options) => {
      target.addEventListener(type, handler, options)
      this.listeners.push(() => target.removeEventListener(type, handler, options))
    }
    listen(dom, 'pointerdown', (event) => {
      this.drag = { x: event.clientX, y: event.clientY, button: event.button }
      dom.setPointerCapture(event.pointerId)
    })
    listen(dom, 'pointermove', (event) => {
      if (!this.drag) return
      const dx = event.clientX - this.drag.x
      const dy = event.clientY - this.drag.y
      this.drag.x = event.clientX
      this.drag.y = event.clientY
      this.onDrag(dx, dy, this.drag.button)
    })
    const release = (event) => {
      this.drag = null
      if (dom.hasPointerCapture(event.pointerId)) dom.releasePointerCapture(event.pointerId)
    }
    listen(dom, 'pointerup', release)
    listen(dom, 'pointercancel', release)
    listen(dom, 'contextmenu', (event) => event.preventDefault())
    listen(dom, 'wheel', (event) => {
      event.preventDefault()
      const factor = Math.exp(event.deltaY * 0.0012)
      if (this.mode === 'top') this.topHeight = THREE.MathUtils.clamp(this.topHeight * factor, 30, 40000)
      else if (this.mode === 'orbit') this.distance = THREE.MathUtils.clamp(this.distance * factor, 3, 40000)
      else if (this.mode === 'third') this.distance = THREE.MathUtils.clamp(this.distance * factor, 3, 60)
    }, { passive: false })
    listen(dom, 'dblclick', (event) => {
      if (this.mode !== 'orbit' && this.mode !== 'top') return
      const hit = this.pick(event.clientX, event.clientY)
      if (hit) this.focus.copy(hit)
    })
    listen(window, 'keydown', (event) => {
      const tag = event.target && event.target.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (MOVE_KEYS.has(event.code)) {
        this.pressed.add(event.code)
        if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault()
      }
    })
    listen(window, 'keyup', (event) => this.pressed.delete(event.code))
    listen(window, 'blur', () => this.pressed.clear())
  }

  createMarker() {
    const group = new THREE.Group()
    group.name = 'ENV_scale_marker_1_8m'
    const material = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.7 })
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.8, 10), material)
    post.position.y = 0.9
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8),
      new THREE.MeshStandardMaterial({ color: '#2d5d4a', roughness: 0.7 }))
    arrow.rotation.x = Math.PI / 2
    arrow.position.set(0, 1.45, 0.38)
    group.add(post, arrow)
    group.visible = false
    return group
  }

  attach(world) {
    this.world = world
    this.blocked = null
    this.autoDrive = null
  }

  setMode(mode) {
    if (!CAMERA_MODES[mode]) throw new Error('وضع الكاميرا غير معروف.')
    if (mode === 'orbit' && this.mode !== 'orbit') this.distance = Math.max(this.distance, 40)
    if ((mode === 'first' || mode === 'third') && this.mode === 'top') this.pitch = -0.1
    if (mode === 'third') this.distance = THREE.MathUtils.clamp(this.distance, 4, 12)
    this.mode = mode
    this.pressed.clear()
    this.marker.visible = mode === 'third'
    this.swimDepth = 0
  }

  teleport(x, z, { distance, yaw, pitch } = {}) {
    const ground = this.world ? this.world.groundHeight(x, z) : 0
    this.focus.set(x, ground ?? 0, z)
    if (distance !== undefined) { this.distance = distance; this.topHeight = Math.max(distance, 60) }
    if (yaw !== undefined) this.yaw = yaw
    if (pitch !== undefined) this.pitch = pitch
    this.swimDepth = 0
  }

  onDrag(dx, dy, button) {
    if (this.mode === 'top' || (this.mode === 'orbit' && button === 2)) {
      const scale = (this.mode === 'top' ? this.topHeight : this.distance) * 0.0016
      const sin = this.mode === 'top' ? 0 : Math.sin(this.yaw)
      const cos = this.mode === 'top' ? 1 : Math.cos(this.yaw)
      this.panFocus((-dx * cos - dy * sin) * scale, (dx * sin - dy * cos) * scale)
      return
    }
    this.yaw -= dx * 0.0045
    const limit = this.mode === 'orbit' ? [-1.5, -0.02] : [-1.45, 1.45]
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0045, limit[0], limit[1])
  }

  panFocus(dx, dz) {
    if (!this.world) return
    const half = this.world.manifest.extentMeters / 2
    this.focus.x = THREE.MathUtils.clamp(this.focus.x + dx, -half, half)
    this.focus.z = THREE.MathUtils.clamp(this.focus.z + dz, -half, half)
  }

  /** Ray-march the heightfield under a screen point. */
  pick(clientX, clientY) {
    if (!this.world) return null
    const rect = this.dom.getBoundingClientRect()
    const ndc = new THREE.Vector3((clientX - rect.left) / rect.width * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1, 0.5)
    const origin = this.camera.position.clone()
    const direction = ndc.unproject(this.camera).sub(origin).normalize()
    const point = origin.clone()
    let step = 2
    for (let travelled = 0; travelled < 60000; travelled += step) {
      point.addScaledVector(direction, step)
      const ground = this.world.groundHeight(point.x, point.z)
      if (ground === null) { if (travelled > 2000) return null; continue }
      if (point.y <= ground) return point.setY(ground)
      step = Math.max(2, (point.y - ground) * 0.35)
    }
    return null
  }

  startDrive(roadIndex, speed = 14) {
    this.autoDrive = { roadIndex, station: 4, speed, direction: 1 }
    this.setMode('third')
    this.distance = 11
    this.pitch = -0.22
  }

  stopDrive() { this.autoDrive = null }

  update(dt) {
    const world = this.world
    if (!world) return
    const fast = this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight')
    const slow = this.pressed.has('ControlLeft')
    let forward = 0
    let strafe = 0
    if (this.pressed.has('KeyW') || this.pressed.has('ArrowUp')) forward += 1
    if (this.pressed.has('KeyS') || this.pressed.has('ArrowDown')) forward -= 1
    if (this.pressed.has('KeyD') || this.pressed.has('ArrowRight')) strafe += 1
    if (this.pressed.has('KeyA') || this.pressed.has('ArrowLeft')) strafe -= 1
    const sin = Math.sin(this.yaw)
    const cos = Math.cos(this.yaw)
    const walking = this.mode === 'first' || this.mode === 'third'

    if (this.autoDrive && world.roadIndex) {
      const drive = this.autoDrive
      drive.station += drive.speed * dt * drive.direction
      const point = world.roadIndex.pointAt(drive.roadIndex, drive.station)
      if (drive.station >= point.total - 4 || drive.station <= 4) drive.direction *= -1
      this.focus.set(point.x, point.y, point.z)
      const heading = point.heading + (drive.direction < 0 ? Math.PI : 0)
      const turn = THREE.MathUtils.euclideanModulo(heading + Math.PI - this.yaw + Math.PI, Math.PI * 2) - Math.PI
      this.yaw += THREE.MathUtils.clamp(turn, -dt * 1.5, dt * 1.5)
      this.speed = drive.speed
      this.marker.rotation.y = heading
    } else if (walking) {
      const pace = slow ? 1.6 : fast ? 32 : 6
      const length = Math.hypot(forward, strafe)
      if (length > 0) {
        const dx = (-sin * forward + cos * strafe) / length * pace * dt
        const dz = (-cos * forward - sin * strafe) / length * pace * dt
        const moved = world.collision.move({ x: this.focus.x, z: this.focus.z }, dx, dz, 0.4)
        this.focus.x = moved.x
        this.focus.z = moved.z
        this.blocked = moved.blocked
        this.speed = Math.hypot(dx, dz) / Math.max(dt, 1e-4)
      } else {
        this.speed = 0
        this.blocked = null
      }
      this.marker.rotation.y = this.yaw + Math.PI
    } else {
      const reach = this.mode === 'top' ? this.topHeight : this.distance
      const pace = reach * (fast ? 2.4 : 0.9) * dt
      if (forward || strafe) {
        const s = this.mode === 'top' ? 0 : sin
        const c = this.mode === 'top' ? 1 : cos
        this.panFocus((-s * forward + c * strafe) * pace, (-c * forward - s * strafe) * pace)
      }
    }

    const ground = world.groundHeight(this.focus.x, this.focus.z) ?? this.lastGround
    this.lastGround = ground
    const water = world.waterSurface(this.focus.x, this.focus.z)
    const depth = water === null ? 0 : water - ground
    let feet = ground
    if (walking && !this.autoDrive && depth > 1.3) {
      if (this.pressed.has('KeyQ')) this.swimDepth += dt * (fast ? 6 : 2.2)
      if (this.pressed.has('KeyE') || this.pressed.has('Space')) this.swimDepth -= dt * (fast ? 6 : 2.2)
      this.swimDepth = THREE.MathUtils.clamp(this.swimDepth, 0, Math.max(0, depth - 1.75))
      feet = water - 1.45 - this.swimDepth
    } else if (!this.autoDrive) {
      this.swimDepth = 0
    }
    if (this.autoDrive) feet = this.focus.y
    this.focus.y = feet
    this.marker.position.copy(this.focus)

    const camera = this.camera
    if (this.mode === 'first') {
      camera.position.set(this.focus.x, feet + 1.7, this.focus.z)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(this.pitch, this.yaw, 0)
    } else if (this.mode === 'top') {
      camera.position.set(this.focus.x, ground + this.topHeight, this.focus.z)
      camera.up.set(0, 0, -1)
      camera.lookAt(this.focus.x, ground, this.focus.z)
      camera.up.copy(UP)
    } else {
      const reach = this.distance
      const pitch = this.mode === 'third' ? THREE.MathUtils.clamp(this.pitch, -1.2, 0.6) : this.pitch
      const horizontal = Math.cos(pitch) * reach
      const eyeTarget = this.mode === 'third' ? 1.5 : 0
      camera.position.set(this.focus.x + sin * horizontal, feet + eyeTarget - Math.sin(pitch) * reach,
        this.focus.z + cos * horizontal)
      const below = world.groundHeight(camera.position.x, camera.position.z)
      if (below !== null && camera.position.y < below + 0.6) camera.position.y = below + 0.6
      camera.lookAt(this.focus.x, feet + eyeTarget, this.focus.z)
    }
    const altitude = Math.max(0.5, camera.position.y - (world.groundHeight(camera.position.x, camera.position.z) ?? ground))
    const near = THREE.MathUtils.clamp(altitude * 0.04, 0.15, 12)
    if (Math.abs(camera.near - near) / near > 0.2) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    this.altitude = altitude
  }

  dispose() {
    this.listeners.forEach((remove) => remove())
    this.listeners = []
    this.marker.traverse((object) => {
      if (object.isMesh) {
        object.geometry.dispose()
        object.material.dispose()
      }
    })
  }
}
