import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowAccountRequest } from "@/lib/rate-limit";

const tiers = {
  basic: { amountVnd: 10_000 },
  pro: { amountVnd: 20_000 },
} as const;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: "Verified email required" }, { status: 403 });

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (!await allowAccountRequest(session.user.id, "sepay-create-order", 10, 24 * 60 * 60)) {
    return NextResponse.json({ error: "Bạn đã tạo quá nhiều đơn thanh toán hôm nay." }, { status: 429 });
  }

  const body: unknown = await request.json().catch(() => null);
  const tier = typeof body === "object" && body !== null && "tier" in body ? body.tier : null;
  if (tier !== "basic" && tier !== "pro") return NextResponse.json({ error: "Gói không hợp lệ." }, { status: 400 });

  const orderCode = `WM${randomBytes(6).toString("hex").toUpperCase()}`;
  const order = await prisma.paymentOrder.create({
    data: { userId: session.user.id, orderCode, tier, amountVnd: tiers[tier].amountVnd },
    select: { orderCode: true, tier: true, amountVnd: true, status: true, createdAt: true },
  });

  return NextResponse.json(order, { status: 201 });
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: "Verified email required" }, { status: 403 });
  if (!await allowAccountRequest(session.user.id, "sepay-order-status", 120)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const orderCode = new URL(request.url).searchParams.get("code")?.toUpperCase();
  if (!orderCode || !/^WM[A-F0-9]{12}$/.test(orderCode)) return NextResponse.json({ error: "Mã đơn không hợp lệ." }, { status: 400 });
  const order = await prisma.paymentOrder.findFirst({
    where: { orderCode, userId: session.user.id },
    select: { orderCode: true, tier: true, amountVnd: true, status: true, createdAt: true, paidAt: true },
  });
  if (!order) return NextResponse.json({ error: "Không tìm thấy đơn thanh toán." }, { status: 404 });
  return NextResponse.json(order);
}
