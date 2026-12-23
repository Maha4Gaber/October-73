import { expect, test } from 'vitest'
import { resolve } from 'node:path'
import { createServer } from 'vite'

test('serves the fixture without exposing the game package', async () => {
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    base: '/environment-lab/',
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  })

  try {
    await server.listen()
    const address = server.httpServer.address()
    if (!address || typeof address === 'string') {
      throw new Error('Fixture server did not expose a TCP address')
    }

    const base = `http://127.0.0.1:${address.port}/environment-lab/`
    const page = await fetch(base)
    expect(page.status).toBe(200)
    expect(await page.text()).toContain('Environment isolation fixture')

    const gamePackage = resolve(process.cwd(), '..', '..', '..', '..', 'package.json')
      .replaceAll('\\', '/')
    const protectedResponse = await fetch(`${base}@fs/${gamePackage}`)
    expect(protectedResponse.status).toBe(403)
  } finally {
    await server.close()
  }
})
