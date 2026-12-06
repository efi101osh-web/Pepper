import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * The only way this app reaches Firebase. Runs on the server with a service
 * account (or against the local emulator in development), so it bypasses the
 * Firestore rules; every caller is responsible for checking permissions first.
 */
function firebaseApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID is not set.");

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    if (process.env.VERCEL_ENV === "production") {
      throw new Error("FIRESTORE_EMULATOR_HOST must not be set in production.");
    }
    return initializeApp({ projectId });
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!clientEmail || !privateKey) {
    throw new Error("FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set.");
  }
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}

export function adminDb(): Firestore {
  return getFirestore(firebaseApp());
}

export function adminAuth(): Auth {
  return getAuth(firebaseApp());
}
