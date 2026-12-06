// Writes the starting business settings and product catalogue.
// Safe to run more than once: anything that already exists is left alone,
// so it never overwrites changes the owner has made in the dashboard.
//
//   npm run seed
//
// The private notification number comes from SEED_NOTIFICATION_PHONE in
// .env.local so it is never committed to the repository.
import { FieldValue } from "firebase-admin/firestore";
import { DEFAULT_PUBLIC_SETTINGS, INITIAL_PRODUCTS } from "../src/lib/config/defaults.ts";
import { normalizePhone } from "../src/lib/domain/phone.ts";
import { fail, initAdmin } from "./firebase-admin-init.mjs";

const { db } = initAdmin();

async function createIfMissing(ref, data, label) {
  try {
    await ref.create(data);
    console.log(`  created  ${label}`);
  } catch (error) {
    if (error.code === 6 /* ALREADY_EXISTS */) console.log(`  kept     ${label} (already exists)`);
    else throw error;
  }
}

const rawPhone = process.env.SEED_NOTIFICATION_PHONE ?? "";
const notificationPhone = rawPhone ? normalizePhone(rawPhone) : "";
if (rawPhone && !notificationPhone) fail(`SEED_NOTIFICATION_PHONE "${rawPhone}" is not a valid phone number.`);
if (!rawPhone) console.warn("Warning: SEED_NOTIFICATION_PHONE is empty; set the notification number in the dashboard.");

const now = FieldValue.serverTimestamp();

console.log("Settings:");
await createIfMissing(
  db.collection("settings").doc("public"),
  { ...DEFAULT_PUBLIC_SETTINGS, updatedAt: now },
  "settings/public",
);
await createIfMissing(
  db.collection("settings").doc("private"),
  { notificationPhone, notificationEmail: "", updatedAt: now },
  "settings/private",
);

console.log("Products:");
for (const { id, ...product } of INITIAL_PRODUCTS) {
  await createIfMissing(
    db.collection("products").doc(id),
    { ...product, image: null, createdAt: now, updatedAt: now },
    `products/${id}`,
  );
}

console.log("Done.");
