import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/core/auth";
import { logout } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            <Suspense fallback={<span className="inline-block h-4 w-40 animate-pulse rounded bg-muted" />}>
              <AccountEmail />
            </Suspense>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={logout}>
            <Button type="submit" variant="outline" size="lg" className="h-12 w-full text-base">
              Log out
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}

async function AccountEmail() {
  const user = await requireUser();
  return <>Signed in as {user.email ?? "unknown"}</>;
}
