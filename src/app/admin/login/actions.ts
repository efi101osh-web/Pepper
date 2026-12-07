"use server";

import { redirect } from "next/navigation";
import { signInWithPassword, sendPasswordReset } from "@/lib/auth/identity";
import { endAdminSession, NotAnAdminError, startAdminSession } from "@/lib/auth/session";
import { allowRequest } from "@/lib/security/rate-limit";

export interface SignInState {
  error: string | null;
  email: string;
}

const SIGN_IN_ERRORS = {
  invalid: "The email or password is not correct.",
  "too-many-attempts": "Too many failed attempts. Wait a few minutes, or reset your password.",
  disabled: "This account has been disabled.",
  unavailable: "Sign-in is not available right now. Check your connection and try again.",
} as const;

export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  if (!(await allowRequest("login", 10, 15 * 60 * 1000))) {
    return { error: "Too many sign-in attempts from this connection. Wait 15 minutes and try again.", email };
  }

  const result = await signInWithPassword(email, password);
  if (!result.ok) return { error: SIGN_IN_ERRORS[result.reason], email };

  try {
    await startAdminSession(result.idToken);
  } catch (error) {
    if (error instanceof NotAnAdminError) {
      return { error: "This account does not have access to the dashboard.", email };
    }
    return { error: SIGN_IN_ERRORS.unavailable, email };
  }
  redirect("/admin");
}

export interface ResetState {
  sent: boolean;
  error: string | null;
  email: string;
}

export async function requestPasswordReset(_previous: ResetState, formData: FormData): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, error: "Enter the email address you sign in with.", email };
  if (!(await allowRequest("password-reset", 5, 60 * 60 * 1000))) {
    return { sent: false, error: "Too many reset requests. Try again in an hour.", email };
  }
  await sendPasswordReset(email);
  // Same reply whether or not the address has an account.
  return { sent: true, error: null, email };
}

export async function signOut(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}
