import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/lib/db/types";
import { getPublicEnv } from "@/lib/env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Acts as the signed-in user, so Row Level Security applies.
 * Create a new client per request; never share it between requests.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // Supabase compares token expiry with the current time. With Cache Components,
  // io() keeps that work out of prerendering so it runs per request.
  await io();
  // Read the keys only at request time, so the app builds before Supabase is connected.
  const env = getPublicEnv();

  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { fetch: unmemoizedFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session, so this can be ignored.
        }
      },
    },
  });
}

/**
 * Next.js memoizes identical GET fetches during a server render, so reading a
 * table again after writing to it would return the old answer. A signal of
 * our own opts database requests out of that memoization.
 */
const unmemoizedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? new AbortController().signal });
