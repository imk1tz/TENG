import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/core/routes";
import { createClient } from "@/lib/supabase/server";

/** Magic-link target for the PKCE flow (default Supabase email template). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
    console.error("auth.callback failed", { code: error.code, status: error.status });
  }
  return NextResponse.redirect(new URL("/login?error=link", origin));
}
