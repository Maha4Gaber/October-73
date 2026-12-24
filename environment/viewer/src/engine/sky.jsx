import * as THREE from 'three'

export const WEATHER_PRESETS = {
  clear: { label: 'صحو', zenith: '#3f78c4', horizon: '#c9d9e6', fog: 0.000045, sun: 3.2, ambient: 1.0, dust: 0.0,
    rain: 0.0, wetness: 0.0, cloud: 0.08, wind: 4.0 },
  haze: { label: 'ضباب حراري خفيف', zenith: '#6f93bd', horizon: '#d9d6c6', fog: 0.00016, sun: 2.7, ambient: 1.1,
    dust: 0.12, rain: 0.0, wetness: 0.0, cloud: 0.12, wind: 5.0 },
  dust_storm: { label: 'عاصفة ترابية', zenith: '#b79a6c', horizon: '#c9a973', fog: 0.0022, sun: 1.1, ambient: 1.35,
    dust: 1.0, rain: 0.0, wetness: 0.0, cloud: 0.0, wind: 17.0 },
  overcast: { label: 'غائم', zenith: '#8c97a3', horizon: '#b9c0c6', fog: 0.00022, sun: 0.9, ambient: 1.5, dust: 0.0,
    rain: 0.0, wetness: 0.15, cloud: 0.92, wind: 6.0 },
  rain: { label: 'مطر', zenith: '#6b7480', horizon: '#98a1a8', fog: 0.0007, sun: 0.5, ambient: 1.35, dust: 0.0,
    rain: 1.0, wetness: 0.85, cloud: 1.0, wind: 9.0 },
  sea_mist: { label: 'ضباب بحري', zenith: '#8eaac4', horizon: '#d5dde0', fog: 0.0011, sun: 1.6, ambient: 1.35,
    dust: 0.0, rain: 0.0, wetness: 0.25, cloud: 0.5, wind: 3.0 },
}

const SKY_VERTEX = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}
`

const SKY_FRAGMENT = /* glsl */`
varying vec3 vDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec4 uParams; // cloud cover, time, wind x, wind z
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.42));
  col = mix(col, uGround, smoothstep(0.0, -0.22, d.y));
  float s = max(dot(d, uSunDir), 0.0);
  float cover = uParams.x;
  if (d.y > 0.01) {
    vec2 p = d.xz / (d.y + 0.12) * 1.6 + uParams.zw * uParams.y * 0.004;
    float c = smoothstep(1.0 - cover * 0.95, 1.25 - cover * 0.6, fbm(p) + cover * 0.35);
    vec3 cloud = mix(uHorizon * 1.08, uZenith * 0.55 + vec3(0.35), 0.35) * (0.72 + 0.28 * (1.0 - cover));
    col = mix(col, cloud, c * smoothstep(0.01, 0.2, d.y));
    s *= 1.0 - c;
  }
  col += uSunColor * (pow(s, 1400.0) * 8.0 + pow(s, 14.0) * 0.22);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function makeParticles(count, box, color, size) {
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * box.x
    positions[i * 3 + 1] = Math.random() * box.y
    positions[i * 3 + 2] = (Math.random() - 0.5) * box.z
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0, depthWrite: false,
    sizeAttenuation: true, fog: true })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.visible = false
  return points
}

/** Sky dome, sun and ambient light, fog, wind, dust and rain. */
export class Atmosphere {
  constructor(scene) {
    this.scene = scene
    this.group = new THREE.Group()
    this.group.name = 'ENV_atmosphere'
    this.uniforms = {
      uZenith: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uGround: { value: new THREE.Color('#6d6253') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      uSunColor: { value: new THREE.Color('#fff2d6') },
      uParams: { value: new THREE.Vector4(0, 0, 1, 0) },
    }
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    }))
    this.dome.renderOrder = -10
    this.dome.frustumCulled = false
    this.sun = new THREE.DirectionalLight('#fff2d6', 3)
    this.hemi = new THREE.HemisphereLight('#dfe9f2', '#6d5c46', 1)
    this.fog = new THREE.FogExp2('#c9d9e6', 0.00005)
    this.box = new THREE.Vector3(140, 36, 140)
    this.dust = makeParticles(1800, this.box, '#d9b98a', 0.5)
    this.rain = makeParticles(2600, this.box, '#c8d6e2', 0.14)
    this.group.add(this.dome, this.sun, this.sun.target, this.hemi, this.dust, this.rain)
    scene.add(this.group)
    scene.fog = this.fog
    this.wind = { speed: 4, direction: 300 }
    this.hours = 13.5
    this.fogScale = 1
    this.dustScale = 1
    this.visible = true
    this.preset = null
    this.wetness = 0
    this.time = 0
    this.underwater = null
    this.setPreset('clear')
  }

  setPreset(id) {
    const preset = WEATHER_PRESETS[id]
    if (!preset) throw new Error('حالة الطقس غير معروفة.')
    this.presetId = id
    this.preset = preset
    this.wind.speed = preset.wind
    this.apply()
  }

  setTimeOfDay(hours) { this.hours = hours; this.apply() }

  setWind(speed, direction) {
    if (speed !== undefined) this.wind.speed = speed
    if (direction !== undefined) this.wind.direction = direction
  }

  windVector(target = new THREE.Vector3()) {
    const angle = THREE.MathUtils.degToRad(this.wind.direction)
    return target.set(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(this.wind.speed)
  }

  apply() {
    const preset = this.preset
    const angle = (this.hours - 6) / 12 * Math.PI
    const elevation = Math.sin(angle)
    const day = THREE.MathUtils.smoothstep(elevation, -0.08, 0.25)
    const golden = 1 - THREE.MathUtils.smoothstep(elevation, 0.0, 0.45)
    const sunDir = new THREE.Vector3(Math.cos(angle) * 0.78, Math.max(elevation, -0.2), -0.42).normalize()
    this.uniforms.uSunDir.value.copy(sunDir)
    const zenith = new THREE.Color(preset.zenith).multiplyScalar(0.06 + 0.94 * day)
    const horizon = new THREE.Color(preset.horizon).lerp(new THREE.Color('#e9a56a'), golden * 0.55 * (1 - preset.cloud))
      .multiplyScalar(0.05 + 0.95 * day)
    this.uniforms.uZenith.value.copy(zenith)
    this.uniforms.uHorizon.value.copy(horizon)
    const sunColor = new THREE.Color('#fff2d6').lerp(new THREE.Color('#ff9a52'), golden * 0.8)
    this.uniforms.uSunColor.value.copy(sunColor).multiplyScalar(day)
    this.uniforms.uParams.value.x = preset.cloud
    this.sun.color.copy(sunColor)
    this.sun.intensity = preset.sun * day * (0.35 + 0.65 * Math.max(elevation, 0))
    this.sunDirection = sunDir
    this.hemi.intensity = preset.ambient * (0.08 + 0.92 * day)
    this.hemi.color.copy(zenith).lerp(horizon, 0.6)
    this.hemi.groundColor.set('#6d5c46').multiplyScalar(0.25 + 0.75 * day)
    this.fogColor = horizon.clone()
    this.horizonColor = horizon
    this.zenithColor = zenith
    this.sunColor = sunColor.clone().multiplyScalar(day * preset.sun / 3)
    this.wetness = preset.wetness
    this.day = day
  }

  setVisible(visible) {
    this.visible = visible
    this.dome.visible = visible
    this.scene.fog = visible ? this.fog : null
  }

  update(dt, camera, underwater) {
    this.time += dt
    this.uniforms.uParams.value.y = this.time
    const wind = this.windVector()
    this.uniforms.uParams.value.z = wind.x
    this.uniforms.uParams.value.w = wind.z
    this.dome.position.copy(camera.position)
    this.dome.scale.setScalar(camera.far * 0.9)
    this.sun.position.copy(camera.position).addScaledVector(this.sunDirection, 2000)
    this.sun.target.position.copy(camera.position)
    this.sun.target.updateMatrixWorld()
    this.underwater = underwater
    if (underwater) {
      this.fog.color.copy(underwater.color)
      this.fog.density = underwater.density
    } else {
      this.fog.color.copy(this.fogColor)
      this.fog.density = this.preset.fog * this.fogScale
    }
    this.scene.background = this.visible ? null : this.fog.color
    const dustAmount = underwater ? 0 : this.preset.dust * this.dustScale + Math.max(0, this.wind.speed - 9) * 0.03
    this.animate(this.dust, dustAmount, wind.x * 0.9, -0.15, wind.z * 0.9, dt, camera, 0.55)
    this.animate(this.rain, underwater ? 0 : this.preset.rain, wind.x * 0.5, -17, wind.z * 0.5, dt, camera, 0.75)
  }

  animate(points, amount, vx, vy, vz, dt, camera, opacity) {
    points.visible = this.visible && amount > 0.01
    if (!points.visible) return
    points.material.opacity = Math.min(1, amount) * opacity
    const array = points.geometry.getAttribute('position').array
    const box = this.box
    const cx = camera.position.x
    const cy = camera.position.y - box.y * 0.35
    const cz = camera.position.z
    for (let i = 0; i < array.length; i += 3) {
      let x = array[i] + vx * dt
      let y = array[i + 1] + vy * dt
      let z = array[i + 2] + vz * dt
      x = ((x - cx + box.x * 1.5) % box.x) - box.x * 0.5 + cx
      y = ((y - cy + box.y * 2) % box.y) + cy
      z = ((z - cz + box.z * 1.5) % box.z) - box.z * 0.5 + cz
      array[i] = x
      array[i + 1] = y
      array[i + 2] = z
    }
    points.geometry.getAttribute('position').needsUpdate = true
  }

  dispose() {
    this.scene.remove(this.group)
    if (this.scene.fog === this.fog) this.scene.fog = null
    this.dome.geometry.dispose()
    this.dome.material.dispose()
    for (const points of [this.dust, this.rain]) {
      points.geometry.dispose()
      points.material.dispose()
    }
  }
}
