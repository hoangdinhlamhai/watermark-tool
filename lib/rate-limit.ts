import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

/** Persistent per-account limit suitable for serverless instances. Returns false once the window is exhausted. */
export async function allowAccountRequest(userId: string, scope: string, max = 60, windowSeconds = 60) {
  const key = createHash("sha256").update(`${scope}:${userId}`).digest("hex");
  const now = BigInt(Date.now());
  const windowMs = BigInt(windowSeconds * 1000);
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "rateLimit"."lastRequest" <= EXCLUDED."lastRequest" - ${windowMs} THEN 1
        ELSE "rateLimit"."count" + 1
      END,
      "lastRequest" = EXCLUDED."lastRequest"
    RETURNING "count"
  `;
  return (rows[0]?.count ?? max + 1) <= max;
}
