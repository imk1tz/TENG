import { describe, expect, it } from "vitest";
import { DEFAULT_AFTER_LOGIN, isPublicPath, safeRedirectPath } from "@/lib/core/routes";

describe("isPublicPath", () => {
  it.each(["/login", "/auth/callback", "/auth/confirm", "/api/ingest/shortcut", "/api/cron/monthly-review"])(
    "%s is public",
    (path) => expect(isPublicPath(path)).toBe(true),
  );

  it.each(["/", "/inbox", "/finance", "/settings", "/loginx", "/api/other", "/authx"])("%s is protected", (path) =>
    expect(isPublicPath(path)).toBe(false),
  );
});

describe("safeRedirectPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(safeRedirectPath("/finance")).toBe("/finance");
    expect(safeRedirectPath("/inbox?item=1")).toBe("/inbox?item=1");
  });

  it.each([
    null,
    undefined,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "finance",
    "/login",
    "/login?next=/x",
    "/auth/callback",
    "/inbox\n",
  ])("falls back to the default for %j", (value) => {
    expect(safeRedirectPath(value)).toBe(DEFAULT_AFTER_LOGIN);
  });
});
