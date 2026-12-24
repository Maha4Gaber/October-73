"""Deterministic numpy gradient noise used by every terrain generator."""

import numpy as np

_TWO_PI_OVER_U32 = np.float32(2.0 * np.pi / 4294967296.0)


def hash2(ix, iy, seed):
    h = ix.astype(np.int64).astype(np.uint32) * np.uint32(0x9E3779B1)
    h ^= iy.astype(np.int64).astype(np.uint32) * np.uint32(0x85EBCA77)
    h ^= np.uint32((int(seed) * 0xC2B2AE3D + 0x27D4EB2F) & 0xFFFFFFFF)
    h ^= h >> np.uint32(15)
    h *= np.uint32(0x2C1B3C6D)
    h ^= h >> np.uint32(12)
    h *= np.uint32(0x297A2D39)
    h ^= h >> np.uint32(15)
    return h


def hash01(ix, iy, seed):
    return hash2(ix, iy, seed).astype(np.float32) / np.float32(4294967296.0)


def perlin(x, y, seed=0):
    """2D gradient noise in roughly [-1, 1] for float arrays of equal shape."""
    x = np.asarray(x, dtype=np.float32)
    y = np.asarray(y, dtype=np.float32)
    xf = np.floor(x)
    yf = np.floor(y)
    fx = x - xf
    fy = y - yf
    ix = xf.astype(np.int64)
    iy = yf.astype(np.int64)
    u = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)
    v = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)

    def corner(cx, cy, dx, dy):
        angle = hash2(cx, cy, seed).astype(np.float32) * _TWO_PI_OVER_U32
        return np.cos(angle) * dx + np.sin(angle) * dy

    n00 = corner(ix, iy, fx, fy)
    n10 = corner(ix + 1, iy, fx - 1.0, fy)
    n01 = corner(ix, iy + 1, fx, fy - 1.0)
    n11 = corner(ix + 1, iy + 1, fx - 1.0, fy - 1.0)
    top = n00 + (n10 - n00) * u
    bottom = n01 + (n11 - n01) * u
    return ((top + (bottom - top) * v) * np.float32(1.41421356)).astype(np.float32)


def fbm(x, y, seed=0, octaves=5, lacunarity=2.0, gain=0.5):
    """Fractal sum in roughly [-1, 1]."""
    total = np.zeros(np.shape(x), dtype=np.float32)
    amplitude = 1.0
    norm = 0.0
    frequency = 1.0
    for octave in range(octaves):
        total += np.float32(amplitude) * perlin(x * frequency, y * frequency, seed + octave * 101)
        norm += amplitude
        amplitude *= gain
        frequency *= lacunarity
    return total / np.float32(norm)


def ridged(x, y, seed=0, octaves=5, lacunarity=2.0, gain=0.5, sharpness=2.0):
    """Ridged multifractal in [0, 1]; ridges are the high values."""
    total = np.zeros(np.shape(x), dtype=np.float32)
    amplitude = 1.0
    norm = 0.0
    frequency = 1.0
    weight = np.ones(np.shape(x), dtype=np.float32)
    for octave in range(octaves):
        signal = 1.0 - np.abs(perlin(x * frequency, y * frequency, seed + octave * 131))
        signal = np.clip(signal, 0.0, 1.0) ** np.float32(sharpness)
        total += np.float32(amplitude) * signal * weight
        weight = np.clip(signal * 1.6, 0.0, 1.0)
        norm += amplitude
        amplitude *= gain
        frequency *= lacunarity
    return total / np.float32(norm)


def billow(x, y, seed=0, octaves=4, lacunarity=2.0, gain=0.5):
    """Billowy noise in [0, 1]; rounded mounds with creased lows."""
    total = np.zeros(np.shape(x), dtype=np.float32)
    amplitude = 1.0
    norm = 0.0
    frequency = 1.0
    for octave in range(octaves):
        total += np.float32(amplitude) * np.abs(perlin(x * frequency, y * frequency, seed + octave * 157))
        norm += amplitude
        amplitude *= gain
        frequency *= lacunarity
    return total / np.float32(norm)


def warp(x, y, seed, scale, strength, octaves=3):
    """Domain-warp coordinates (metres) by a low-frequency vector field."""
    dx = fbm(x / scale, y / scale, seed + 7001, octaves)
    dy = fbm(x / scale + 31.7, y / scale - 17.3, seed + 7002, octaves)
    return x + dx * np.float32(strength), y + dy * np.float32(strength)


def cells(x, y, seed=0, jitter=1.0):
    """Worley noise: returns (F1, F2, cell id hash in [0,1))."""
    x = np.asarray(x, dtype=np.float32)
    y = np.asarray(y, dtype=np.float32)
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    f1 = np.full(x.shape, 9.0, dtype=np.float32)
    f2 = np.full(x.shape, 9.0, dtype=np.float32)
    ident = np.zeros(x.shape, dtype=np.float32)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cx = ix + ox
            cy = iy + oy
            px = cx + 0.5 + (hash01(cx, cy, seed) - 0.5) * jitter
            py = cy + 0.5 + (hash01(cx, cy, seed + 911) - 0.5) * jitter
            d = np.hypot(px - x, py - y).astype(np.float32)
            closer = d < f1
            f2 = np.where(closer, f1, np.minimum(f2, d))
            ident = np.where(closer, hash01(cx, cy, seed + 1777), ident)
            f1 = np.where(closer, d, f1)
    return f1, f2, ident
