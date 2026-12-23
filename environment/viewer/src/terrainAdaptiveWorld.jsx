import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainGrid, selectTerrainGridLevels } from './terrainLod.jsx'
import { createTerrainGridTransition } from './terrainTransition.jsx'

export function createTerrainAdaptiveWorld(data) {
  const rows = 3
  const columns = 3
  const heightAt = createLandformHeight(data)
  const material = new THREE.MeshStandardMaterial({ color: '#b79a71', roughness: 0.85 })
  const wireMaterial = new THREE.MeshBasicMaterial({ color: '#253932', wireframe: true, depthTest: false })
  const group = new THREE.Group()
  let terrainVisible = true
  let wireVisible = false
  let levels = Array(rows * columns).fill('coarse')
  const makeGrid = (selected) => createStitchedTerrainGrid({
    size: data.size,
    resolutions: Array.from({ length: rows }, (_, row) =>
      Array.from({ length: columns }, (_, column) => selected[row * columns + column] === 'fine' ? 32 : 8)),
    heightAt,
  })
  const makeView = (chunks) => {
    const view = { group: new THREE.Group(), meshes: [], wires: [] }
    chunks.forEach((chunk) => {
      const mesh = new THREE.Mesh(chunk.geometry, material)
      const wire = new THREE.Mesh(chunk.geometry, wireMaterial)
      mesh.position.set(chunk.centerX, 0, chunk.centerZ)
      wire.position.copy(mesh.position)
      mesh.visible = terrainVisible
      wire.visible = wireVisible
      view.meshes.push(mesh)
      view.wires.push(wire)
      view.group.add(mesh, wire)
    })
    return view
  }
  let grid
  try {
    grid = makeGrid(levels)
  } catch (error) {
    material.dispose()
    wireMaterial.dispose()
    throw error
  }
  let view = makeView(grid.chunks)
  group.add(view.group)
  let transition = null
  let nextGrid = null
  let nextLevels = null
  let transitionView = null
  let startTime = 0
  let progress = 0
  const ray = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const down = new THREE.Vector3(0, -1, 0)
  const currentView = () => transitionView || view
  const updateVisibility = () => {
    currentView().meshes.forEach((mesh) => { mesh.visible = terrainVisible })
    currentView().wires.forEach((wire) => { wire.visible = wireVisible })
  }
  return {
    group,
    water: null,
    animatedTerrain: true,
    supportsElevation: false,
    get lodLevel() {
      const fine = levels.filter((level) => level === 'fine').length
      return `fine ${fine}/${levels.length}${transition ? ` · morph ${Math.round(progress * 100)}%` : ''}`
    },
    sampleHeight(x, z) {
      if (Math.abs(x) > data.size * 1.5 || Math.abs(z) > data.size * 1.5) return null
      group.updateMatrixWorld(true)
      ray.set(origin.set(x, 100, z), down)
      const hit = ray.intersectObjects(currentView().meshes, false)[0]
      return hit ? hit.point.y : null
    },
    setTerrainVisible(visible) { terrainVisible = visible; updateVisibility() },
    setWireVisible(visible) { wireVisible = visible; updateVisibility() },
    setVegetationVisible() {},
    setWaterVisible() {},
    setRoadVisible() {},
    setAppearance(roughness, wet) {
      material.roughness = wet ? roughness * 0.4 : roughness
      material.color.set('#b79a71')
      if (wet) material.color.multiplyScalar(0.65)
    },
    update(time, camera) {
      if (!Number.isFinite(time) || !camera || ![camera.x, camera.y, camera.z].every(Number.isFinite)) {
        throw new Error('Invalid adaptive terrain viewer state')
      }
      if (transition) {
        progress = THREE.MathUtils.clamp((time - startTime) / 0.75, 0, 1)
        transition.setProgress(progress * progress * (3 - 2 * progress))
        if (progress === 1) {
          group.remove(transitionView.group)
          transition.dispose()
          transition = null
          transitionView = null
          grid.dispose()
          grid = nextGrid
          levels = nextLevels
          nextGrid = null
          nextLevels = null
          view = makeView(grid.chunks)
          group.add(view.group)
        }
      }
      if (transition) return
      const selected = selectTerrainGridLevels(grid, levels, camera, data.size * 0.5, data.size)
      if (selected.every((level, index) => level === levels[index])) return
      nextGrid = makeGrid(selected)
      try {
        transition = createTerrainGridTransition(grid, nextGrid)
        transitionView = makeView(transition.chunks)
      } catch (error) {
        nextGrid.dispose()
        nextGrid = null
        if (transition) transition.dispose()
        transition = null
        throw error
      }
      nextLevels = selected
      startTime = time
      progress = 0
      group.remove(view.group)
      group.add(transitionView.group)
    },
    dispose() {
      if (transition) transition.dispose()
      if (nextGrid) nextGrid.dispose()
      grid.dispose()
      material.dispose()
      wireMaterial.dispose()
    },
  }
}
