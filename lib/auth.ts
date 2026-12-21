import { createHmac } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";

const authSecret = process.env.BETTER_AUTH_SECRET;
if (!authSecret && process.env.NODE_ENV === "production") {
  throw new Error("BETTER_AUTH_SECRET must be configured before production auth can start.");
}

async function enforceRecipientThrottle(email: string) {
  const key = createHmac("sha256", authSecret || "development-only-email-throttle-key").update(email.trim().toLowerCase()).digest("hex");
  const now = new Date();
  const row = await prisma.otpThrottle.findUnique({ where: { key } });

  if (!row) {
    try {
      await prisma.otpThrottle.create({ data: { key, sentAt: now, windowStart: now, windowCount: 1 } });
      return;
    } catch {
      throw new Error("Vui lòng chờ trước khi yêu cầu mã mới.");
    }
  }

  if (now.getTime() - row.sentAt.getTime() < 60_000) {
    throw new Error("Vui lòng chờ 60 giây trước khi gửi mã mới.");
  }
  const windowExpired = now.getTime() - row.windowStart.getTime() >= 60 * 60_000;
  if (!windowExpired && row.windowCount >= 5) {
    throw new Error("Email này đã yêu cầu quá nhiều mã. Hãy thử lại sau một giờ.");
  }
  const updated = await prisma.otpThrottle.updateMany({
    where: { key, sentAt: row.sentAt, windowCount: row.windowCount },
    data: {
      sentAt: now,
      ...(windowExpired ? { windowStart: now, windowCount: 1 } : { windowCount: { increment: 1 } }),
    },
  });
  if (updated.count !== 1) throw new Error("Vui lòng chờ trước khi yêu cầu mã mới.");
}

export const auth = betterAuth({
  appName: "Senlyzer Watermark",
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  secret: authSecret || "development-only-secret-change-before-deploy-32-chars-minimum",
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  trustedOrigins: [process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"],
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
      "/sign-in/email-otp": { window: 60, max: 5 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          if (user.emailVerified) {
            await prisma.entitlement.upsert({
              where: { userId: user.id },
              create: { userId: user.id, plan: "free", remainingUses: 10 },
              update: {},
            });
          }
        },
      },
      update: {
        after: async (user) => {
          if (user.emailVerified) {
            await prisma.entitlement.upsert({
              where: { userId: user.id },
              create: { userId: user.id, plan: "free", remainingUses: 10 },
              update: {},
            });
          }
        },
      },
    },
  },
  plugins: [
    emailOTP({
      expiresIn: 300,
      allowedAttempts: 5,
      resendStrategy: "rotate",
      async sendVerificationOTP({ email, otp, type }) {
        await enforceRecipientThrottle(email);
        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.RESEND_FROM_EMAIL;
        if (!apiKey || !from) throw new Error("Email chưa được cấu hình trên máy chủ.");
        const resend = new Resend(apiKey);
        const { error } = await resend.emails.send({
          from,
          to: email,
          subject: "Mã đăng nhập Senlyzer Watermark",
          text: `Mã xác minh của bạn là ${otp}. Mã có hiệu lực trong 5 phút. Nếu bạn không yêu cầu mã này, hãy bỏ qua email.`,
          tags: [{ name: "flow", value: type }],
        });
        if (error) throw new Error("Không gửi được email xác minh.");
      },
    }),
  ],
});
