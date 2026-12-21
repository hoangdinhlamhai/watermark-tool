import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ConsumeResult = { ok: true; remainingUses: number | null; unlimited: boolean; alreadyConsumed?: true } | { ok: false; reason: "exhausted" };

export async function consumeExport(userId: string, operationId: string): Promise<ConsumeResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.usageOperation.findUnique({
        where: { userId_operationId: { userId, operationId } },
      });
      const entitlement = await tx.entitlement.findUnique({ where: { userId } });
      if (!entitlement) throw new Error("Verified account entitlement is missing");
      if (existing) {
        return { ok: true as const, remainingUses: entitlement.unlimited ? null : entitlement.remainingUses, unlimited: entitlement.unlimited, alreadyConsumed: true as const };
      }
      if (entitlement.unlimited) {
        await tx.usageOperation.create({ data: { userId, operationId } });
        return { ok: true as const, remainingUses: null, unlimited: true };
      }
      const updated = await tx.entitlement.updateMany({
        where: { userId, unlimited: false, remainingUses: { gt: 0 } },
        data: { remainingUses: { decrement: 1 } },
      });
      if (updated.count !== 1) return { ok: false as const, reason: "exhausted" as const };
      await tx.usageOperation.create({ data: { userId, operationId } });
      const latest = await tx.entitlement.findUniqueOrThrow({ where: { userId } });
      return { ok: true as const, remainingUses: latest.remainingUses, unlimited: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const [operation, entitlement] = await Promise.all([
        prisma.usageOperation.findUnique({ where: { userId_operationId: { userId, operationId } } }),
        prisma.entitlement.findUnique({ where: { userId } }),
      ]);
      if (operation && entitlement) return { ok: true, remainingUses: entitlement.unlimited ? null : entitlement.remainingUses, unlimited: entitlement.unlimited, alreadyConsumed: true };
    }
    throw error;
  }
}
