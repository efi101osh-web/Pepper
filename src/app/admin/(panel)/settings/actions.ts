"use server";

import { refresh, updateTag } from "next/cache";
import { saveBusinessSettings, saveNotificationSettings } from "@/lib/admin/settings-mutations";
import { requireAdmin } from "@/lib/auth/session";
import { parseUploadedImage } from "@/lib/cloudinary/config";
import { SETTINGS_TAG } from "@/lib/data/cache-tags";
import { adminDb } from "@/lib/firebase/admin";
import {
  businessSettingsSchema,
  notificationSettingsSchema,
  settingsFieldErrors,
} from "@/lib/validation/settings-input";

export interface SettingsFormState {
  ok: boolean;
  message: string;
  fieldErrors: Record<string, string>;
}

const CHECK_FIELDS = "Check the highlighted fields.";

export async function updateBusinessSettings(_previous: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await requireAdmin();
  const parsed = businessSettingsSchema.safeParse(Object.fromEntries(formData));
  const logo = parseUploadedImage(formData.get("logo"));
  const heroImage = parseUploadedImage(formData.get("heroImage"));

  const errors = parsed.success ? {} : settingsFieldErrors(parsed.error);
  if (logo === "invalid") errors.logo = "The logo could not be verified. Upload it again.";
  if (heroImage === "invalid") errors.heroImage = "The photo could not be verified. Upload it again.";
  if (!parsed.success || logo === "invalid" || heroImage === "invalid") {
    return { ok: false, message: CHECK_FIELDS, fieldErrors: errors };
  }

  await saveBusinessSettings(adminDb(), parsed.data, { logo, heroImage });
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Saved. The website now shows these details.", fieldErrors: {} };
}

export async function updateNotificationSettings(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  await requireAdmin();
  const parsed = notificationSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: CHECK_FIELDS, fieldErrors: settingsFieldErrors(parsed.error) };
  await saveNotificationSettings(adminDb(), parsed.data);
  refresh();
  return { ok: true, message: "Saved.", fieldErrors: {} };
}
