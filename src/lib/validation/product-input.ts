import { z } from "zod";
import { AVAILABILITY } from "@/lib/domain/types";

/** Accepts "4000", "4,000" or "₦4,000" and returns whole naira. */
const naira = z
  .string()
  .trim()
  .transform((v) => v.replace(/[₦,\s]/g, ""))
  .refine((v) => /^\d+$/.test(v), { message: "Enter the price in whole naira, for example 4000." })
  .transform(Number)
  .refine((v) => v >= 1 && v <= 100_000_000, { message: "Enter a price between ₦1 and ₦100,000,000." });

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Enter the product name." })
    .max(80, { message: "Keep the name under 80 characters." }),
  description: z.string().trim().max(1000, { message: "Keep the description under 1,000 characters." }),
  unitPrice: naira,
  unit: z
    .string()
    .trim()
    .min(1, { message: "Enter the unit, for example kg." })
    .max(12, { message: "Keep the unit short, for example kg." }),
  minQuantity: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 1000, {
      message: "Enter a whole number from 1 to 1,000.",
    })
    .transform(Number),
  availability: z.enum(AVAILABILITY, { message: "Choose the availability." }),
  onSale: z.enum(["yes", "no"]).transform((v) => v === "yes"),
});

export type ProductInput = z.output<typeof productInputSchema>;

/** URL-safe ID from a product name: "Dried Ata Rodo (Big)" -> "dried-ata-rodo-big". */
export function slugify(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "product";
}
