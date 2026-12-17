import { type BuildAppOptions, buildApp } from "#/app.ts"

export type TestApp = Awaited<ReturnType<typeof buildApp>>

export async function createTestApp(options: BuildAppOptions = {}): Promise<TestApp> {
  const app = await buildApp({ logger: false, ...options })
  await app.ready()
  return app
}
