import { z } from "zod";

const HEX_32_BYTES = /^(?:[0-9a-fA-F]{2}){32}$/;
const WHOLE_SECONDS = /^\d+$/;

/**
 * Keys the API cannot boot without. Checking them up front reports every
 * missing value at once instead of failing on the first `getOrThrow` inside a
 * service constructor.
 */
const REQUIRED_KEYS = [
  "DATABASE_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "JWT_ACCESS_TTL",
  "JWT_REFRESH_TTL",
  "JWT_RESET_SECRET",
  "OTP_PEPPER",
  "KYC_ENCRYPTION_KEY",
  "KYC_INDEX_KEY",
  "GOOGLE_WEB_CLIENT_ID",
  "GOOGLE_IOS_CLIENT_ID",
  "GOOGLE_ANDROID_CLIENT_ID",
] as const;

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "staging", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_ACCESS_TTL: z.string().regex(WHOLE_SECONDS, "must be whole seconds"),
  JWT_REFRESH_TTL: z.string().regex(WHOLE_SECONDS, "must be whole seconds"),
  JWT_RESET_TTL: z
    .string()
    .regex(WHOLE_SECONDS, "must be whole seconds")
    .optional(),
  OTP_DEV_LOG: z.enum(["true", "false"]).optional(),
  KYC_ENCRYPTION_KEY: z
    .string()
    .regex(HEX_32_BYTES, "must be 32 bytes of hex (64 characters)"),
  KYC_INDEX_KEY: z.string().min(1),
});

export function validateEnv(
  env: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED_KEYS.filter((key) => {
    const value = env[key];
    return typeof value !== "string" || value.trim() === "";
  });
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing
        .map((key) => `  - ${key}`)
        .join("\n")}`,
    );
  }

  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration:\n${parsed.error.issues
        .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
        .join("\n")}`,
    );
  }

  const config: Record<string, unknown> = { ...env, ...parsed.data };

  if (parsed.data.NODE_ENV === "production") {
    if (parsed.data.OTP_DEV_LOG === "true") {
      throw new Error(
        "Refusing to boot: OTP_DEV_LOG=true is not allowed in production",
      );
    }
    const resendApiKey = config.RESEND_API_KEY;
    if (typeof resendApiKey !== "string" || resendApiKey.trim() === "") {
      throw new Error(
        "Refusing to boot: RESEND_API_KEY is required in production",
      );
    }
  }

  return config;
}
