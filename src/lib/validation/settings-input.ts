import { z } from "zod";
import { normalizePhone } from "@/lib/domain/phone";

/** Settings forms. Empty optional fields are stored as "" so the website simply leaves them out. */

const text = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { message: `Keep the ${label} under ${max.toLocaleString("en-NG")} characters.` });

/** Optional phone: "" stays "", anything else must be a valid number and is stored as +234… */
const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === "" || normalizePhone(v) !== null, {
    message: "Enter a valid phone number, for example 0803 123 4567, or leave it empty.",
  })
  .transform((v) => (v === "" ? "" : normalizePhone(v)!));

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .refine((v) => v === "" || z.email().safeParse(v).success, { message: "Enter a valid email address, or leave it empty." });

export const businessSettingsSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, { message: "Enter the business name." })
    .max(60, { message: "Keep the business name under 60 characters." }),
  tagline: text(120, "tagline"),
  description: text(600, "description"),
  flavourNote: text(400, "note"),
  location: text(200, "location"),
  phone: optionalPhone,
  whatsapp: optionalPhone,
  email: optionalEmail,
  paymentInstructions: text(1000, "payment instructions"),
});

export type BusinessSettingsInput = z.output<typeof businessSettingsSchema>;

export const notificationSettingsSchema = z.object({
  notificationPhone: optionalPhone,
  notificationEmail: optionalEmail,
});

export type NotificationSettingsInput = z.output<typeof notificationSettingsSchema>;

/** First message per field, keyed by field name. */
export function settingsFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}
