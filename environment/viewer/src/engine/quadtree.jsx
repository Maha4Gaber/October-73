/**
 * Quadtree level-of-detail selection for streamed terrain.
 *
 * A node at level j covers `nodeCells * spacing * 2^j` metres with a fixed
 * grid of `nodeCells` quads, so every node costs the same triangles while
 * its ground resolution halves per level.  The root level covers the world.
 */

export const NODE_CELLS = 32

export function rootLevel(manifest) {
  return Math.round(Math.log2(manifest.extentMeters / (manifest.spacingMeters * NODE_CELLS)))
}

export function nodeSize(manifest, level) {
  return manifest.spacingMeters * NODE_CELLS * (1 << level)
}

export function nodeKey(level, ix, iz) {
  return `${level}:${ix}:${iz}`
}

/**
 * @param manifest dataset manifest
 * @param eye {x, y, z, ground} camera position and ground height below it
 * @param options splitFactor (>= 1), maxNodes, minLevel
 * @returns nodes [{level, ix, iz, x, z, size, distance}]
 */
export function selectNodes(manifest, eye, { splitFactor = 1.6, maxNodes = 260, minLevel = 0 } = {}) {
  const half = manifest.extentMeters / 2
  const top = rootLevel(manifest)
  const altitude = Math.max(0, eye.y - (Number.isFinite(eye.ground) ? eye.ground : eye.y))
  const selected = []
  const stack = [[top, 0, 0]]
  while (stack.length) {
    const [level, ix, iz] = stack.pop()
    const size = nodeSize(manifest, level)
    const x = -half + ix * size
    const z = -half + iz * size
    const dx = Math.max(x - eye.x, 0, eye.x - (x + size))
    const dz = Math.max(z - eye.z, 0, eye.z - (z + size))
    const distance = Math.hypot(dx, dz, altitude)
    const budgetLeft = maxNodes - selected.length - stack.length
    if (level > minLevel && distance < size * splitFactor && budgetLeft > 4) {
      for (let child = 0; child < 4; child += 1) {
        stack.push([level - 1, ix * 2 + (child & 1), iz * 2 + (child >> 1)])
      }
    } else {
      selected.push({ level, ix, iz, x, z, size, distance })
    }
  }
  return selected
}

/** Height tile (pyramid level and index) that supplies a node's samples. */
export function nodeTile(manifest, node) {
  const dataLevel = Math.min(node.level, manifest.levels - 1)
  const stride = 1 << (node.level - dataLevel)
  const nodesPerTile = manifest.tileCells / (NODE_CELLS * stride)
  return {
    level: dataLevel,
    stride,
    tx: Math.floor(node.ix / nodesPerTile),
    tz: Math.floor(node.iz / nodesPerTile),
    cx: node.ix * NODE_CELLS * stride,
    cz: node.iz * NODE_CELLS * stride,
  }
}
