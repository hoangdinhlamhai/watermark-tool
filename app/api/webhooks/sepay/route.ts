import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allowAccountRequest } from "@/lib/rate-limit";
import { isSePayPayload, processSePayPayment, verifySePayTransaction } from "@/lib/sepay";

export const runtime = "nodejs";

const MAX_WEBHOOK_BYTES = 32 * 1024;

export async function POST(request: Request) {
  const apiToken = process.env.SEPAY_API_TOKEN;
  const receiverAccount = process.env.SEPAY_ACCOUNT_NUMBER;
  const normalizedReceiver = receiverAccount?.replace(/\D/g, "") ?? "";
  if (!apiToken || !receiverAccount || !/^\d{6,20}$/.test(normalizedReceiver)) {
    return NextResponse.json({ success: false, error: "Webhook is not configured" }, { status: 503 });
  }

  const sourceIp = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!sourceIp || !await allowAccountRequest(sourceIp, "sepay-webhook", 30)) {
    return NextResponse.json({ success: false }, { status: sourceIp ? 429 : 503 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_WEBHOOK_BYTES) return NextResponse.json({ success: false }, { status: 413 });
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ success: false }, { status: 415 });
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_WEBHOOK_BYTES) return NextResponse.json({ success: false }, { status: 413 });
  let payload: unknown;
  try { payload = JSON.parse(rawBody); } catch { return NextResponse.json({ success: false }, { status: 400 }); }
  if (!isSePayPayload(payload)) return NextResponse.json({ success: false }, { status: 400 });

  try {
    const confirmedTransaction = await verifySePayTransaction(payload, apiToken);
    if (confirmedTransaction) await processSePayPayment(prisma, confirmedTransaction, receiverAccount);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
