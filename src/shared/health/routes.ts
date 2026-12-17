import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { type HealthChecks, runHealthChecks } from "#/shared/health/checks.ts"
import { livenessSchema, readinessSchema } from "#/shared/health/schemas.ts"

export type HealthRoutesOptions = {
  checks: HealthChecks
  timeoutMs?: number
}

/**
 * Rotas públicas de health check (fora de `/api/v2` e sem autenticação):
 * usadas por containers e balanceadores para liveness e readiness.
 */
export const healthRoutes: FastifyPluginAsyncZod<HealthRoutesOptions> = async (app, { checks, timeoutMs }) => {
  app.get("/health/live", { schema: livenessSchema }, async () => {
    return { status: "ok" as const }
  })

  app.get("/health/ready", { schema: readinessSchema }, async (_request, reply) => {
    const { ok, checks: result } = await runHealthChecks(checks, timeoutMs)
    if (ok) {
      return reply.code(200).send({
        status: "ok" as const,
        checks: { database: "up" as const, redis: "up" as const }
      })
    }

    return reply.code(503).send({
      status: "error" as const,
      checks: result
    })
  })
}
