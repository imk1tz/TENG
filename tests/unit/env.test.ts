import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicEnv } from "@/lib/env";

describe("getPublicEnv", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("returns validated values", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "key");
    expect(getPublicEnv()).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "key",
    });
  });

  it("throws a clear error when values are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(() => getPublicEnv()).toThrow(/Supabase ist nicht konfiguriert/);
  });
});
