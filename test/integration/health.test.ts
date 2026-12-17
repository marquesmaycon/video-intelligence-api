import assert from "node:assert/strict"
import { after, before, describe, it } from "node:test"

import { createTestApp, type TestApp } from "../helpers/app.ts"
import { closeDatabase } from "../helpers/database.ts"

describe("rotas de health check (integração)", () => {
  let app: TestApp

  before(async () => {
    app = await createTestApp()
  })

  after(async () => {
    await app.close()
    await closeDatabase()
  })

  it("GET /health/live responde 200 sem autenticação", async () => {
    const response = await app.inject({ method: "GET", url: "/health/live" })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.json(), { status: "ok" })
  })

  it("GET /health/ready responde 200 quando PostgreSQL e Redis estão disponíveis", async () => {
    const response = await app.inject({ method: "GET", url: "/health/ready" })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.json(), {
      status: "ok",
      checks: { database: "up", redis: "up" }
    })
  })

  it("GET /health/ready responde 503 quando o check do banco falha", async () => {
    const failingApp = await createTestApp({
      healthChecks: {
        database: async () => {
          throw new Error("database down")
        }
      }
    })

    try {
      const response = await failingApp.inject({ method: "GET", url: "/health/ready" })

      assert.equal(response.statusCode, 503)
      assert.deepEqual(response.json(), {
        status: "error",
        checks: { database: "down", redis: "up" }
      })
    } finally {
      await failingApp.close()
    }
  })

  it("GET /health/ready responde 503 quando o check do Redis falha", async () => {
    const failingApp = await createTestApp({
      healthChecks: {
        redis: async () => {
          throw new Error("redis down")
        }
      }
    })

    try {
      const response = await failingApp.inject({ method: "GET", url: "/health/ready" })

      assert.equal(response.statusCode, 503)
      assert.deepEqual(response.json(), {
        status: "error",
        checks: { database: "up", redis: "down" }
      })
    } finally {
      await failingApp.close()
    }
  })

  it("GET /health/ready responde 503 quando um check estoura o timeout", async () => {
    const slowApp = await createTestApp({
      healthCheckTimeoutMs: 20,
      healthChecks: {
        database: () => new Promise(() => {})
      }
    })

    try {
      const response = await slowApp.inject({ method: "GET", url: "/health/ready" })

      assert.equal(response.statusCode, 503)
      assert.deepEqual(response.json(), {
        status: "error",
        checks: { database: "down", redis: "up" }
      })
    } finally {
      await slowApp.close()
    }
  })
})
