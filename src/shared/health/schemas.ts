import type { FastifySchema } from "fastify"
import { z } from "zod"

const healthStatusSchema = z.enum(["up", "down"])

export const livenessResponseSchema = z
  .object({
    status: z.literal("ok")
  })
  .meta({ id: "LivenessResponse", description: "Resposta do probe de liveness." })

export const readinessOkResponseSchema = z
  .object({
    status: z.literal("ok"),
    checks: z.object({
      database: z.literal("up"),
      redis: z.literal("up")
    })
  })
  .meta({ id: "ReadinessOkResponse", description: "Aplicação pronta para receber tráfego." })

export const readinessErrorResponseSchema = z
  .object({
    status: z.literal("error"),
    checks: z.object({
      database: healthStatusSchema,
      redis: healthStatusSchema
    })
  })
  .meta({ id: "ReadinessErrorResponse", description: "Uma ou mais dependências estão indisponíveis." })

export const livenessSchema = {
  hide: false,
  tags: ["Health"],
  operationId: "healthLive",
  summary: "Verifica se a API está viva",
  description: "Probe de liveness: responde 200 sem consultar dependências externas.",
  response: {
    200: livenessResponseSchema
  }
} satisfies FastifySchema

export const readinessSchema = {
  hide: false,
  tags: ["Health"],
  operationId: "healthReady",
  summary: "Verifica se a API está pronta",
  description: "Probe de readiness: testa a conectividade com o PostgreSQL e o Redis.",
  response: {
    200: readinessOkResponseSchema,
    503: readinessErrorResponseSchema
  }
} satisfies FastifySchema
