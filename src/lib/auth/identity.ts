import "server-only";

/**
 * Firebase Authentication's REST API, called from the server. The owner's
 * password goes from the login form to this server to Firebase over HTTPS
 * and is never stored. No Firebase code ships to the browser.
 */

function endpoint(method: "signInWithPassword" | "sendOobCode"): string {
  const key = process.env.FIREBASE_WEB_API_KEY ?? (process.env.FIREBASE_AUTH_EMULATOR_HOST ? "emulator" : "");
  if (!key) throw new Error("FIREBASE_WEB_API_KEY is not set.");
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const base = emulator
    ? `http://${emulator}/identitytoolkit.googleapis.com`
    : "https://identitytoolkit.googleapis.com";
  return `${base}/v1/accounts:${method}?key=${encodeURIComponent(key)}`;
}

export type SignInResult =
  | { ok: true; idToken: string }
  | { ok: false; reason: "invalid" | "too-many-attempts" | "disabled" | "unavailable" };

export async function signInWithPassword(email: string, password: string): Promise<SignInResult> {
  let response: Response;
  try {
    response = await fetch(endpoint("signInWithPassword"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
      cache: "no-store",
    });
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  const body = (await response.json().catch(() => ({}))) as {
    idToken?: string;
    error?: { message?: string };
  };
  if (response.ok && body.idToken) return { ok: true, idToken: body.idToken };

  const message = body.error?.message ?? "";
  if (message.startsWith("TOO_MANY_ATTEMPTS")) return { ok: false, reason: "too-many-attempts" };
  if (message.startsWith("USER_DISABLED")) return { ok: false, reason: "disabled" };
  if (response.status >= 500) return { ok: false, reason: "unavailable" };
  return { ok: false, reason: "invalid" };
}

/** Asks Firebase to email a password-reset link. Silent about unknown emails. */
export async function sendPasswordReset(email: string): Promise<void> {
  try {
    await fetch(endpoint("sendOobCode"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType: "PASSWORD_RESET", email }),
      cache: "no-store",
    });
  } catch {
    // The reply to the user is the same either way; see the login page.
  }
}
