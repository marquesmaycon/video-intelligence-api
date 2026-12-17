export type HealthStatus = "up" | "down"

export type HealthChecks = {
  database: () => Promise<void>
  redis: () => Promise<void>
}

export type HealthChecksResult = {
  ok: boolean
  checks: {
    database: HealthStatus
    redis: HealthStatus
  }
}

export const DEFAULT_HEALTH_CHECK_TIMEOUT_MS = 2000

async function runCheck(check: () => Promise<void>, timeoutMs: number): Promise<HealthStatus> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      check(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Health check timeout")), timeoutMs)
      })
    ])
    return "up"
  } catch {
    return "down"
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * Executa os checks de banco e Redis em paralelo com timeout curto.
 * Nunca propaga exceção: falhas ou timeouts retornam `"down"` para o endpoint responder `503`.
 */
export async function runHealthChecks(
  checks: HealthChecks,
  timeoutMs = DEFAULT_HEALTH_CHECK_TIMEOUT_MS
): Promise<HealthChecksResult> {
  const [database, redisStatus] = await Promise.all([
    runCheck(checks.database, timeoutMs),
    runCheck(checks.redis, timeoutMs)
  ])

  return {
    ok: database === "up" && redisStatus === "up",
    checks: {
      database,
      redis: redisStatus
    }
  }
}
