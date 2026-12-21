"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { emailSchema, otpSchema, sendLoginEmail, verifyLoginCode } from "@/lib/core/auth";
import { safeRedirectPath } from "@/lib/core/routes";

export type LoginState =
  | { step: "email"; error?: string; email?: string }
  | { step: "code"; email: string; error?: string };

async function getOrigin(): Promise<string> {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) return site;
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function requestLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const raw = String(formData.get("email") ?? "").trim();
  const email = emailSchema.safeParse(raw);
  if (!email.success) return { step: "email", email: raw, error: email.error.issues[0]?.message };

  const next = safeRedirectPath(String(formData.get("next") ?? ""));
  const result = await sendLoginEmail(email.data, await getOrigin(), next);
  if (!result.ok) return { step: "email", email: raw, error: result.error };
  return { step: "code", email: email.data };
}

export async function confirmCode(prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = emailSchema.safeParse(String(formData.get("email") ?? ""));
  if (!email.success) return { step: "email", error: "Bitte gib deine E-Mail-Adresse nochmal ein." };

  const code = otpSchema.safeParse(String(formData.get("code") ?? ""));
  if (!code.success) return { step: "code", email: email.data, error: code.error.issues[0]?.message };

  const result = await verifyLoginCode(email.data, code.data);
  if (!result.ok) return { step: "code", email: email.data, error: result.error };

  redirect(safeRedirectPath(String(formData.get("next") ?? "")));
  return prev;
}
