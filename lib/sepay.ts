import { Prisma, PrismaClient } from "@prisma/client";

export type SePayPayload = {
  id: number | string;
  gateway: string;
  accountNumber: string;
  code?: string | null;
  content: string;
  transferType: "in" | "out";
  transferAmount: number;
  referenceCode?: string | null;
};

const ORDER_CODE_PATTERN = /WM[A-F0-9]{12}/gi;

export function extractOrderCode(payload: Pick<SePayPayload, "code" | "content">) {
  const found = new Set<string>();
  for (const value of [payload.code, payload.content]) {
    if (typeof value !== "string") continue;
    for (const match of value.toUpperCase().matchAll(ORDER_CODE_PATTERN)) found.add(match[0]);
  }
  return found.size === 1 ? [...found][0] : null;
}

export function isSePayPayload(value: unknown): value is SePayPayload {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  const validId = (typeof data.id === "number" && Number.isSafeInteger(data.id) && data.id > 0)
    || (typeof data.id === "string" && /^\d{1,30}$/.test(data.id));
  return validId
    && typeof data.gateway === "string"
    && typeof data.accountNumber === "string"
    && (data.code === undefined || data.code === null || typeof data.code === "string")
    && typeof data.content === "string"
    && (data.transferType === "in" || data.transferType === "out")
    && typeof data.transferAmount === "number"
    && Number.isSafeInteger(data.transferAmount)
    && data.transferAmount > 0
    && (data.referenceCode === undefined || data.referenceCode === null || typeof data.referenceCode === "string");
}

/** Confirm an unauthenticated webhook's transaction ID against SePay's transaction API. */
export async function verifySePayTransaction(payload: SePayPayload, apiToken: string): Promise<SePayPayload | null> {
  const response = await fetch(`https://my.sepay.vn/userapi/transactions/details/${encodeURIComponent(String(payload.id))}`, {
    headers: { Authorization: `Bearer ${apiToken}`, Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`SePay transaction lookup failed (${response.status})`);

  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("transaction" in result)) throw new Error("Invalid SePay transaction response");
  const transaction = (result as { transaction?: unknown }).transaction;
  if (!transaction || typeof transaction !== "object") throw new Error("Invalid SePay transaction response");
  const record = transaction as Record<string, unknown>;
  const id = String(record.id ?? "");
  const accountNumber = typeof record.account_number === "string" ? record.account_number : "";
  const amountIn = Number(record.amount_in);
  const amountOut = Number(record.amount_out);
  const code = typeof record.code === "string" ? record.code : null;
  const content = typeof record.transaction_content === "string" ? record.transaction_content : "";
  const referenceCode = typeof record.reference_number === "string" ? record.reference_number : null;
  if (id !== String(payload.id) || !/^\d{6,20}$/.test(accountNumber.replace(/\D/g, ""))
    || !Number.isSafeInteger(amountIn) || !Number.isSafeInteger(amountOut) || amountIn < 0 || amountOut < 0) {
    throw new Error("Invalid SePay transaction details");
  }

  return {
    id,
    gateway: typeof record.bank_brand_name === "string" ? record.bank_brand_name : "SePay",
    accountNumber,
    code,
    content,
    transferType: amountIn > 0 && amountOut === 0 ? "in" : "out",
    transferAmount: amountIn > 0 ? amountIn : amountOut,
    referenceCode,
  };
}

function digits(value: string) {
  return value.replace(/\D/g, "");
}

export async function processSePayPayment(prisma: PrismaClient, payload: SePayPayload, receiverAccount: string) {
  const transactionId = String(payload.id);
  const orderCode = extractOrderCode(payload);

  return prisma.$transaction(async (tx) => {
    const processed = await tx.sePayWebhookEvent.findUnique({ where: { transactionId } });
    if (processed) return { outcome: "duplicate" as const };

    await tx.sePayWebhookEvent.create({
      data: {
        transactionId,
        orderCode,
        gateway: payload.gateway.slice(0, 80),
        referenceCode: payload.referenceCode?.slice(0, 120) ?? null,
        transferType: payload.transferType,
        amountVnd: payload.transferAmount,
        outcome: "received",
      },
    });

    let outcome: string;
    const order = orderCode
      ? await tx.paymentOrder.findUnique({ where: { orderCode } })
      : null;

    if (digits(payload.accountNumber) !== digits(receiverAccount)) outcome = "wrong-account";
    else if (payload.transferType !== "in") outcome = "not-incoming";
    else if (!order) outcome = "order-not-found";
    else if ((order.tier !== "basic" && order.tier !== "pro") || order.amountVnd !== (order.tier === "basic" ? 10_000 : 20_000)) outcome = "invalid-order";
    else if (order.status !== "pending") outcome = "order-already-paid";
    else if (payload.transferAmount !== order.amountVnd) outcome = "amount-mismatch";
    else {
      const claimed = await tx.paymentOrder.updateMany({
        where: { id: order.id, status: "pending" },
        data: { status: "paid", sepayTransactionId: transactionId, paidAt: new Date() },
      });

      if (claimed.count !== 1) outcome = "order-already-paid";
      else {
        const entitlement = await tx.entitlement.findUnique({ where: { userId: order.userId } });
        const tier = order.tier === "basic" ? "50-uses" : "unlimited";
        if (order.tier === "basic") {
          if (entitlement) {
            await tx.entitlement.update({
              where: { userId: order.userId },
              data: { remainingUses: { increment: 50 }, plan: entitlement.unlimited ? entitlement.plan : "basic" },
            });
          } else {
            await tx.entitlement.create({ data: { userId: order.userId, plan: "basic", remainingUses: 60 } });
          }
        } else if (entitlement) {
          await tx.entitlement.update({ where: { userId: order.userId }, data: { plan: "pro", unlimited: true } });
        } else {
          await tx.entitlement.create({ data: { userId: order.userId, plan: "pro", remainingUses: 10, unlimited: true } });
        }

        await tx.purchaseGrant.create({
          data: {
            userId: order.userId,
            reference: `sepay:${transactionId}`,
            tier,
            amountVnd: order.amountVnd,
          },
        });
        outcome = "granted";
      }
    }

    await tx.sePayWebhookEvent.update({ where: { transactionId }, data: { outcome } });
    return { outcome };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
