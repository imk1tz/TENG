/** Paths reachable without a session. API routes authenticate themselves (tokens). */
const PUBLIC_PREFIXES = ["/login", "/auth/", "/api/ingest/", "/api/cron/"] as const;

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((prefix) =>
    prefix.endsWith("/") ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export const DEFAULT_AFTER_LOGIN = "/inbox";

/**
 * Only allows same-origin relative paths as a post-login target,
 * so a crafted link cannot redirect to another site.
 */
export function safeRedirectPath(next: string | null | undefined): string {
  if (!next) return DEFAULT_AFTER_LOGIN;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return DEFAULT_AFTER_LOGIN;
  if (/[\u0000-\u001f]/.test(next)) return DEFAULT_AFTER_LOGIN;
  if (next === "/login" || next.startsWith("/login?") || next.startsWith("/auth/")) return DEFAULT_AFTER_LOGIN;
  return next;
}
