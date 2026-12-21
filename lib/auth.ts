import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

const authSecret = process.env.BETTER_AUTH_SECRET;
if (!authSecret && process.env.NODE_ENV === "production") {
  throw new Error("BETTER_AUTH_SECRET must be configured before production auth can start.");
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
      "/sign-in/social": { window: 60, max: 10 },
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
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      prompt: "select_account",
    },
  },
});
