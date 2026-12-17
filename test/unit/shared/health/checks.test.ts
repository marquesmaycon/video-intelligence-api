import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { runHealthChecks } from "#/shared/health/checks.ts"

describe("runHealthChecks", () => {
  it("retorna ok: true quando database e redis respondem", async () => {
    const result = await runHealthChecks({
      database: async () => {},
      redis: async () => {}
    })

    assert.deepEqual(result, {
      ok: true,
      checks: { database: "up", redis: "up" }
    })
  })

  it("retorna ok: false e marca apenas o check que falhou como down", async () => {
    const dbFail = await runHealthChecks({
      database: async () => {
        throw new Error("connection refused")
      },
      redis: async () => {}
    })

    assert.deepEqual(dbFail, {
      ok: false,
      checks: { database: "down", redis: "up" }
    })

    const redisFail = await runHealthChecks({
      database: async () => {},
      redis: async () => {
        throw new Error("redis unavailable")
      }
    })

    assert.deepEqual(redisFail, {
      ok: false,
      checks: { database: "up", redis: "down" }
    })
  })

  it("marca o check como down quando excede o timeout", async () => {
    const result = await runHealthChecks(
      {
        database: () => new Promise(() => {}),
        redis: async () => {}
      },
      20
    )

    assert.deepEqual(result, {
      ok: false,
      checks: { database: "down", redis: "up" }
    })
  })
})
