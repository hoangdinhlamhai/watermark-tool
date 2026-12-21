import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeExport } from "@/lib/usage";
import { allowAccountRequest } from "@/lib/rate-limit";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: "Verified email required" }, { status: 403 });
  if (!await allowAccountRequest(session.user.id, "usage-read", 120)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const entitlement = await prisma.entitlement.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, plan: "free", remainingUses: 10 },
    update: {},
  });
  return NextResponse.json({ plan: entitlement.plan, remainingUses: entitlement.unlimited ? null : entitlement.remainingUses, unlimited: entitlement.unlimited });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: "Verified email required" }, { status: 403 });
  if (!await allowAccountRequest(session.user.id, "usage-consume", 60)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const body: unknown = await request.json().catch(() => null);
  const operationId = typeof body === "object" && body !== null && "operationId" in body ? body.operationId : null;
  if (typeof operationId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(operationId)) {
    return NextResponse.json({ error: "Valid operationId UUID required" }, { status: 400 });
  }
  try {
    const result = await consumeExport(session.user.id, operationId);
    if (!result.ok) return NextResponse.json({ error: "No exports remaining", reason: result.reason }, { status: 409 });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Usage could not be recorded. Retry with the same operationId." }, { status: 503 });
  }
}
