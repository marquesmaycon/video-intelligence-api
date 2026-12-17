import { sql } from "drizzle-orm"

import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"
import type { HealthChecks } from "#/shared/health/checks.ts"

export function createDefaultHealthChecks(): HealthChecks {
  return {
    database: async () => {
      await db.execute(sql`SELECT 1`)
    },
    redis: async () => {
      await redis.ping()
    }
  }
}
