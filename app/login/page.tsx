import type { Metadata } from "next";
import { Suspense } from "react";
import { safeRedirectPath } from "@/lib/core/routes";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

const ERRORS: Record<string, string> = {
  link: "That link is invalid or has expired. Just request a new one.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-6 pt-safe pb-safe">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Hi there</h1>
        <p className="text-muted-foreground">Log in with your email. You&rsquo;ll get a link and a code.</p>
      </div>
      <Suspense fallback={<LoginFormSkeleton />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeRedirectPath(typeof params.next === "string" ? params.next : null);
  const errorKey = typeof params.error === "string" ? params.error : null;
  const error = errorKey ? (ERRORS[errorKey] ?? ERRORS.link) : null;

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <LoginForm next={next} />
    </div>
  );
}

function LoginFormSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <div className="h-4 w-14 rounded bg-muted" />
      <div className="h-12 rounded-md bg-muted" />
      <div className="h-12 rounded-md bg-muted" />
    </div>
  );
}
