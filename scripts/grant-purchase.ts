import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [emailArg, tier, reference] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  const purchaseReference = reference?.trim();
  if (!email || !["50", "unlimited"].includes(tier ?? "") || !purchaseReference) {
    throw new Error("Usage: npm run grant:purchase -- <verified-email> <50|unlimited> <unique-payment-reference>");
  }
  const amountVnd = tier === "50" ? 10_000 : 20_000;
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.purchaseGrant.findUnique({ where: { reference: purchaseReference } });
    if (existing) {
      const existingUser = await tx.user.findUnique({ where: { id: existing.userId }, select: { email: true } });
      const expectedTier = tier === "50" ? "50-uses" : "unlimited";
      if (existingUser?.email.toLowerCase() !== email || existing.tier !== expectedTier) {
        throw new Error("This payment reference has already been used for a different account or tier.");
      }
      return { status: "already-granted", tier: existing.tier };
    }
    const user = await tx.user.findUnique({ where: { email } });
    if (!user?.emailVerified) throw new Error("No verified account exists for this email.");
    const grantTier = tier === "50" ? "50-uses" : "unlimited";
    const entitlement = await tx.entitlement.upsert({
      where: { userId: user.id },
      create: { userId: user.id, plan: grantTier, remainingUses: tier === "50" ? 60 : 10, unlimited: tier === "unlimited" },
      update: tier === "50"
        ? { plan: "50-uses", remainingUses: { increment: 50 } }
        : { plan: "unlimited", unlimited: true },
    });
    await tx.purchaseGrant.create({ data: { userId: user.id, reference: purchaseReference, tier: grantTier, amountVnd } });
    return { status: "granted", plan: entitlement.plan, remainingUses: entitlement.unlimited ? null : entitlement.remainingUses };
  });
  console.log(JSON.stringify(result));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Grant failed");
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
