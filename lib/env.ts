import { z } from "zod";

const publicEnvSchema = z.object({
  // Only the project's origin counts: a pasted API URL such as
  // https://abc.supabase.co/rest/v1/ is cut back to https://abc.supabase.co
  NEXT_PUBLIC_SUPABASE_URL: z.url().transform((value) => new URL(value).origin),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Reads and validates the public Supabase settings. NEXT_PUBLIC_* variables
 * must be referenced literally so Next.js can inline them in the browser bundle.
 */
export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    throw new Error(
      "Supabase is not configured: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing or invalid (see .env.example).",
    );
  }
  return parsed.data;
}

/** True when the public Supabase settings are present and valid. */
export function hasPublicEnv(): boolean {
  return publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }).success;
}
