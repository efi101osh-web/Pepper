import "server-only";
import { createHash } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { headers } from "next/headers";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Fixed-window rate limit stored in Firestore, so it holds across every
 * serverless instance. Only a salted hash of the visitor's IP is stored.
 * Documents carry `expiresAt` for a Firestore TTL policy to clean them up.
 */
export async function allowRequest(scope: string, limit: number, windowMs: number): Promise<boolean> {
  const ip = await clientIp();
  const salt = process.env.RATE_LIMIT_SALT ?? "";
  const id = createHash("sha256").update(`${salt}:${scope}:${ip}`).digest("hex");
  const db = adminDb();
  const ref = db.collection("rateLimits").doc(id);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const now = Date.now();
    const data = snap.data();
    if (!data || typeof data.windowStart !== "number" || data.windowStart + windowMs <= now) {
      tx.set(ref, { scope, count: 1, windowStart: now, expiresAt: Timestamp.fromMillis(now + windowMs) });
      return true;
    }
    if (data.count >= limit) return false;
    tx.update(ref, { count: data.count + 1 });
    return true;
  });
}

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? "unknown";
}
