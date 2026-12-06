export interface FirebaseConnection {
  projectId: string;
  /** Null when using the local emulator, which needs no key. */
  serviceAccount: { clientEmail: string; privateKey: string } | null;
}

/** Works out from the environment which Firebase project to use, and how. */
export function firebaseConnection(env: Record<string, string | undefined>): FirebaseConnection {
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID is not set.");

  if (env.FIRESTORE_EMULATOR_HOST || env.FIREBASE_AUTH_EMULATOR_HOST) {
    // With the sign-in emulator on, Firebase accepts unsigned sign-in tokens, so
    // a stray setting must never apply to a real project. Firebase reserves the
    // "demo-" prefix for projects that exist only in the emulator.
    if (!projectId.startsWith("demo-")) {
      throw new Error("The Firebase emulator settings must not be used with a real project. Remove them.");
    }
    return { projectId, serviceAccount: null };
  }

  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = env.FIREBASE_PRIVATE_KEY && readPrivateKey(env.FIREBASE_PRIVATE_KEY);
  if (!clientEmail || !privateKey) {
    throw new Error("FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set.");
  }
  return { projectId, serviceAccount: { clientEmail, privateKey } };
}

/** Hosting dashboards keep the quotes and written-out line breaks of a pasted key. */
function readPrivateKey(value: string): string {
  return value
    .trim()
    .replace(/^"|"$/g, "")
    .replace(/\\n/g, "\n");
}
