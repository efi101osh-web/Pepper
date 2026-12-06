import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { firebaseConnection } from "./connection";

/**
 * The only way this app reaches Firebase. Runs on the server with a service
 * account (or against the local emulator in development), so it bypasses the
 * Firestore rules; every caller is responsible for checking permissions first.
 */
function firebaseApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const { projectId, serviceAccount } = firebaseConnection(process.env);
  if (!serviceAccount) return initializeApp({ projectId });
  return initializeApp({ credential: cert({ projectId, ...serviceAccount }) });
}

export function adminDb(): Firestore {
  return getFirestore(firebaseApp());
}

export function adminAuth(): Auth {
  return getAuth(firebaseApp());
}
