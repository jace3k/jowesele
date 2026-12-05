import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import {
  adminAccounts,
  adminSessions,
  adminUsers,
  adminVerifications,
} from "@/db/schema";
import { env } from "@/lib/env";
import { hashPassword, verifyPassword } from "./password";

/**
 * Better Auth for the couple's admin accounts only (guests never log in; they
 * use invitation-token sessions, see src/lib/guest-session.ts).
 */
export const auth = betterAuth({
  appName: "Wesele – panel",
  baseURL: env.APP_URL,
  basePath: "/api/auth",
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.APP_URL],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: adminUsers,
      session: adminSessions,
      account: adminAccounts,
      verification: adminVerifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    password: {
      hash: hashPassword,
      verify: ({ hash, password }) => verifyPassword(hash, password),
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: {
    enabled: true,
    // Single app instance: in-memory storage is sufficient.
    storage: "memory",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 15 * 60, max: 10 },
    },
  },
  advanced: {
    useSecureCookies: env.APP_URL.startsWith("https://"),
    cookiePrefix: "wesele-admin",
    database: { generateId: "uuid" },
  },
  // Must be last: lets Server Actions set auth cookies.
  plugins: [nextCookies()],
});

export type AdminSession = typeof auth.$Infer.Session;
