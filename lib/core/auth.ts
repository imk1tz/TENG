import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const emailSchema = z.email({ error: "Bitte gib eine gültige E-Mail-Adresse ein." });
/** Supabase email OTPs are 6 digits by default (configurable up to 10). */
export const otpSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6,10}$/, { error: "Der Code besteht aus 6 bis 10 Ziffern." }));

export type AuthResult = { ok: true } | { ok: false; error: string };

/**
 * Sends a login email containing a magic link and a one-time code.
 * The code matters on iPhone: a home-screen app does not share cookies with
 * Safari, so a link opened from Mail would sign in Safari, not the app.
 * New sign-ups are disabled in Supabase; only the existing user can log in.
 */
export async function sendLoginEmail(email: string, origin: string, next: string): Promise<AuthResult> {
  const supabase = await createClient();
  const redirectTo = new URL("/auth/callback", origin);
  redirectTo.searchParams.set("next", next);

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo.toString(), shouldCreateUser: true },
  });
  if (error) {
    // Logs never contain personal data; only the error code.
    console.error("auth.sendLoginEmail failed", { code: error.code, status: error.status });
    if (error.status === 429) return { ok: false, error: "Zu viele Versuche. Warte kurz und probier es dann nochmal." };
    return { ok: false, error: "Die E-Mail konnte nicht gesendet werden. Probier es gleich nochmal." };
  }
  return { ok: true };
}

export async function verifyLoginCode(email: string, token: string): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    console.error("auth.verifyLoginCode failed", { code: error.code, status: error.status });
    return { ok: false, error: "Der Code ist falsch oder abgelaufen." };
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export interface CurrentUser {
  id: string;
  email: string | null;
}

/** Returns the verified current user or redirects to /login. */
export async function requireUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/login");
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}
