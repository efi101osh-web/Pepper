"use client";

import { useActionState, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { buttonClass, inputClass } from "@/components/admin/ui";
import { requestPasswordReset, signIn, type ResetState, type SignInState } from "./actions";

export function LoginForm() {
  const [mode, setMode] = useState<"sign-in" | "reset">("sign-in");
  const [signInState, signInAction, signingIn] = useActionState<SignInState, FormData>(signIn, { error: null, email: "" });
  const [resetState, resetAction, resetting] = useActionState<ResetState, FormData>(requestPasswordReset, {
    sent: false,
    error: null,
  });

  if (mode === "reset") {
    return (
      <form action={resetAction} className="flex flex-col gap-4">
        <h1 className="text-[2.25rem]">Reset your password</h1>
        {resetState.sent ? (
          <p role="status" className="rounded-md bg-[#e3efe6] px-4 py-3 text-ok">
            If that email has dashboard access, a reset link is on its way. Check your inbox and spam folder.
          </p>
        ) : (
          <>
            <p className="text-stone">We will email you a link to choose a new password.</p>
            {resetState.error && (
              <p role="alert" className="rounded-md bg-[#f8e3e0] px-4 py-3 text-pepper">
                {resetState.error}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-email" className="font-semibold">
                Email
              </label>
              <input id="reset-email" name="email" type="email" autoComplete="email" required className={inputClass} />
            </div>
            <button type="submit" disabled={resetting} className={buttonClass("primary")}>
              {resetting && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
              Send reset link
            </button>
          </>
        )}
        <button type="button" onClick={() => setMode("sign-in")} className="min-h-12 text-forest underline underline-offset-4">
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form action={signInAction} className="flex flex-col gap-4">
      <h1 className="text-[2.25rem]">Sign in</h1>
      {signInState.error && (
        <p role="alert" className="rounded-md bg-[#f8e3e0] px-4 py-3 text-pepper">
          {signInState.error}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={signInState.email}
          required
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="font-semibold">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <button type="submit" disabled={signingIn} className={buttonClass("primary")}>
        {signingIn && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
        {signingIn ? "Signing in…" : "Sign in"}
      </button>
      <button type="button" onClick={() => setMode("reset")} className="min-h-12 text-forest underline underline-offset-4">
        Forgot your password?
      </button>
    </form>
  );
}
