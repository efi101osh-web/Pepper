import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminAuth, adminDb } from "@/lib/firebase/admin";

/**
 * Admin sessions use Firebase session cookies: httpOnly, signed by Firebase,
 * checked for revocation on every request, and paired with an `admins/{uid}`
 * record. Hiding buttons is never the protection; every admin page, server
 * action and API route calls `requireAdmin()` or `getAdmin()`.
 */

const COOKIE_NAME = "__session";
const SESSION_DAYS = 14;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
/** Only mint a session from a sign-in that happened in the last 5 minutes. */
const MAX_SIGN_IN_AGE_S = 5 * 60;

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
}

export class NotAnAdminError extends Error {}

async function adminRecord(uid: string): Promise<AdminUser | null> {
  const doc = await adminDb().collection("admins").doc(uid).get();
  if (!doc.exists) return null;
  const d = doc.data() ?? {};
  return { uid, email: String(d.email ?? ""), name: String(d.name ?? "") };
}

export async function startAdminSession(idToken: string): Promise<void> {
  const decoded = await adminAuth().verifyIdToken(idToken, true);
  if (Date.now() / 1000 - decoded.auth_time > MAX_SIGN_IN_AGE_S) {
    throw new Error("Sign-in is too old to start a session.");
  }
  if (!(await adminRecord(decoded.uid))) throw new NotAnAdminError();

  const sessionCookie = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_MS });
  (await cookies()).set(COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

/** The signed-in admin for this request, or null. Cached per request. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return null;
  // Session checks read the clock, so they must never run during a prerender.
  await io();
  try {
    const decoded = await adminAuth().verifySessionCookie(value, true);
    return await adminRecord(decoded.uid);
  } catch {
    return null;
  }
});

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function endAdminSession(): Promise<void> {
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  store.delete(COOKIE_NAME);
  if (!value) return;
  try {
    const decoded = await adminAuth().verifySessionCookie(value);
    await adminAuth().revokeRefreshTokens(decoded.sub);
  } catch {
    // Already invalid; deleting the cookie is enough.
  }
}
