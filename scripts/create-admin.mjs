// Gives someone access to the dashboard. There is no public sign-up page.
//
//   npm run admin:create -- --email owner@example.com --name "Owner name"
//
// On a real Firebase project the account is created with no password and a
// one-time "set your password" link is printed for the owner to open. No
// default password ever exists. `--password` is accepted only against the
// local emulator, for testing.
import { parseArgs } from "node:util";
import { FieldValue } from "firebase-admin/firestore";
import { fail, initAdmin } from "./firebase-admin-init.mjs";

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
  },
});

const email = values.email?.trim().toLowerCase();
const name = values.name?.trim() ?? "";
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Pass a valid --email.");

const { db, auth, usingEmulator } = initAdmin();
if (values.password && !usingEmulator) fail("--password is only allowed with the local emulator.");

let user;
try {
  user = await auth.getUserByEmail(email);
  console.log(`Existing account found for ${email}.`);
} catch (error) {
  if (error.code !== "auth/user-not-found") throw error;
  user = await auth.createUser({ email, displayName: name || undefined });
  console.log(`Created account for ${email}.`);
}

if (values.password) {
  await auth.updateUser(user.uid, { password: values.password });
  console.log("Password set (emulator only).");
}

await db
  .collection("admins")
  .doc(user.uid)
  .set({ email, name, role: "owner", createdAt: FieldValue.serverTimestamp() }, { merge: true });
console.log(`Dashboard access granted (admins/${user.uid}).`);

if (!values.password) {
  const link = await auth.generatePasswordResetLink(email);
  console.log("\nSend this one-time link to the owner so they can set their own password:\n");
  console.log(link);
}
