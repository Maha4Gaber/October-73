export async function sha256(buffer) {
  if (!globalThis.crypto || !globalThis.crypto.subtle) throw new Error('فحص البصمة غير متاح.')
  return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buffer)))
    .map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
