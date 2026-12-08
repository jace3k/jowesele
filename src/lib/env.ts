import { z } from "zod";

/**
 * Environment validation. Imported by the Next.js server, the worker and CLI
 * scripts, so it must not import "server-only" or anything Next-specific.
 * Fails fast with a readable message on invalid configuration.
 */

const bool = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DOMAIN: z.string().min(1),
  APP_URL: z.url().transform((u) => u.replace(/\/+$/, "")),
  TZ: z.string().default("Europe/Warsaw"),
  WEDDING_DATE: z.iso.date().optional(),

  DATABASE_URL: z.url(),

  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 chars"),
  GUEST_SESSION_SECRET: z
    .string()
    .min(32, "GUEST_SESSION_SECRET must be at least 32 chars"),

  UPLOADS_DIR: z.string().min(1).default("./uploads"),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().max(200).default(25),
  PHOTO_WORKER_CONCURRENCY: z.coerce
    .number()
    .int()
    .positive()
    .max(8)
    .default(2),
  PHOTO_UPLOAD_MAX_CONCURRENT: z.coerce
    .number()
    .int()
    .positive()
    .max(200)
    .default(16),
  PHOTO_MIN_FREE_DISK_MB: z.coerce.number().int().nonnegative().default(2048),

  EMAIL_DRIVER: z.enum(["resend", "console"]).default("console"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().min(3),

  SMS_DRIVER: z.enum(["smsapi", "console"]).default("console"),
  SMSAPI_TOKEN: z.string().optional(),
  SMS_SENDER_NAME: z.string().max(11).default("Wesele"),
  SMS_TEST_MODE: bool.default(true),
  SMS_STRIP_DIACRITICS: bool.default(true),
});

const refined = schema.superRefine((env, ctx) => {
  if (env.EMAIL_DRIVER === "resend" && !env.RESEND_API_KEY) {
    ctx.addIssue({
      code: "custom",
      path: ["RESEND_API_KEY"],
      message: "required when EMAIL_DRIVER=resend",
    });
  }
  if (env.SMS_DRIVER === "smsapi" && !env.SMSAPI_TOKEN) {
    ctx.addIssue({
      code: "custom",
      path: ["SMSAPI_TOKEN"],
      message: "required when SMS_DRIVER=smsapi",
    });
  }
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

function load(): Env {
  // `next build` evaluates server modules without runtime secrets.
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return refined.parse({ ...buildPlaceholders, ...stripEmpty(process.env) });
  }
  const result = refined.safeParse(stripEmpty(process.env));
  if (!result.success) {
    const lines = result.error.issues.map(
      (i) => `  - ${i.path.join(".")}: ${i.message}`,
    );
    throw new Error(
      `Invalid environment configuration:\n${lines.join("\n")}\nSee .env.example.`,
    );
  }
  return result.data;
}

/** Validated env, parsed lazily on first access. */
export const env: Env = new Proxy({} as Env, {
  get(_target, key: string) {
    cached ??= load();
    return cached[key as keyof Env];
  },
});

/** Treat empty strings as unset so optional vars in .env can be left blank. */
function stripEmpty(source: NodeJS.ProcessEnv): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter(
      (e): e is [string, string] => e[1] !== undefined && e[1] !== "",
    ),
  );
}

const buildPlaceholders: Record<string, string> = {
  DOMAIN: "build.invalid",
  APP_URL: "https://build.invalid",
  DATABASE_URL: "postgres://build:build@build.invalid:5432/build",
  BETTER_AUTH_SECRET: "x".repeat(32),
  GUEST_SESSION_SECRET: "x".repeat(32),
  EMAIL_FROM: "build@build.invalid",
};
