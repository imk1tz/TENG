"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmCode, requestLogin, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  // Remounting via key resets both action states when the user starts over.
  const [attempt, setAttempt] = useState(0);
  return <LoginFlow key={attempt} next={next} onRestart={() => setAttempt((n) => n + 1)} />;
}

function LoginFlow({ next, onRestart }: { next: string; onRestart: () => void }) {
  const [emailState, sendAction, sending] = useActionState<LoginState, FormData>(requestLogin, { step: "email" });
  const [codeState, codeAction, verifying] = useActionState<LoginState, FormData>(confirmCode, { step: "email" });

  const sentTo = emailState.step === "code" ? emailState.email : null;

  if (!sentTo) {
    return (
      <form action={sendAction} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            defaultValue={emailState.step === "email" ? emailState.email : ""}
            placeholder="you@example.com"
            className="h-12 text-base"
            aria-invalid={Boolean(emailState.error)}
          />
        </div>
        {emailState.error && <p role="alert" className="text-sm text-destructive">{emailState.error}</p>}
        <Button type="submit" size="lg" className="h-12 text-base" disabled={sending}>
          {sending ? "Sending…" : "Send login link"}
        </Button>
      </form>
    );
  }

  const codeError = codeState.error;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        We sent an email to <span className="font-medium text-foreground">{sentTo}</span>.
        Tap the link, or enter the code from the email here.
      </p>
      <form action={codeAction} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={sentTo} />
        <input type="hidden" name="next" value={next} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="code">Code</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            required
            placeholder="123456"
            className="h-12 text-center text-2xl tracking-[0.3em]"
            aria-invalid={Boolean(codeError)}
          />
        </div>
        {codeError && <p role="alert" className="text-sm text-destructive">{codeError}</p>}
        <Button type="submit" size="lg" className="h-12 text-base" disabled={verifying}>
          {verifying ? "Checking…" : "Log in"}
        </Button>
      </form>
      <Button variant="ghost" className="h-11" onClick={onRestart}>
        Use a different email
      </Button>
    </div>
  );
}
