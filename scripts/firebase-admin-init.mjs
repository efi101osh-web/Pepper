// Firebase Admin setup for the command-line scripts (seed, create-admin).
// Uses the same environment variables as the website itself.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export function initAdmin() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) fail("FIREBASE_PROJECT_ID is not set. Copy .env.example to .env.local and fill it in.");

  const usingEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  if (!getApps().length) {
    if (usingEmulator) {
      initializeApp({ projectId });
    } else {
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
      if (!clientEmail || !privateKey) fail("FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set.");
      initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
    }
  }
  console.log(`Project: ${projectId}${usingEmulator ? " (local emulator)" : ""}`);
  return { db: getFirestore(), auth: getAuth(), usingEmulator };
}

export function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}
