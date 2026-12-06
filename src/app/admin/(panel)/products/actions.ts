"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createProduct, setArchived, setAvailability, updateProduct } from "@/lib/admin/product-mutations";
import { requireAdmin } from "@/lib/auth/session";
import { parseUploadedImage } from "@/lib/cloudinary/config";
import { CATALOG_TAG } from "@/lib/data/cache-tags";
import { AVAILABILITY_LABEL } from "@/lib/domain/order-status";
import { AVAILABILITY } from "@/lib/domain/types";
import { adminDb } from "@/lib/firebase/admin";
import { productInputSchema } from "@/lib/validation/product-input";

/** Product server actions. Each checks the admin session and refreshes the public catalogue. */

export interface ProductFormState {
  ok: boolean;
  message: string;
  fieldErrors: Record<string, string>;
}

const productId = z.string().regex(/^[a-z0-9-]{1,100}$/);

function readForm(formData: FormData) {
  const parsed = productInputSchema.safeParse(Object.fromEntries(formData));
  const image = parseUploadedImage(formData.get("image"));
  return { parsed, image };
}

function failure(fieldErrors: Record<string, string>): ProductFormState {
  return { ok: false, message: "Check the highlighted fields.", fieldErrors };
}

export async function addProduct(_previous: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const { parsed, image } = readForm(formData);
  if (!parsed.success || image === "invalid") {
    const errors: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    if (image === "invalid") errors.image = "The photo could not be verified. Upload it again.";
    return failure(errors);
  }
  const id = await createProduct(adminDb(), parsed.data, image);
  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${id}?created=1`);
}

export async function editProduct(_previous: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const id = productId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "This product could not be found.", fieldErrors: {} };
  const { parsed, image } = readForm(formData);
  if (!parsed.success || image === "invalid") {
    const errors: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    if (image === "invalid") errors.image = "The photo could not be verified. Upload it again.";
    return failure(errors);
  }
  const found = await updateProduct(adminDb(), id.data, parsed.data, image);
  if (!found) return { ok: false, message: "This product could not be found.", fieldErrors: {} };
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Saved. The website now shows these details.", fieldErrors: {} };
}

export interface QuickActionState {
  ok: boolean;
  message: string;
}

const availabilityInput = z.object({ id: productId, availability: z.enum(AVAILABILITY) });

export async function changeAvailability(_previous: QuickActionState | null, formData: FormData): Promise<QuickActionState> {
  await requireAdmin();
  const parsed = availabilityInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "That change could not be made." };
  const found = await setAvailability(adminDb(), parsed.data.id, parsed.data.availability);
  if (!found) return { ok: false, message: "This product could not be found." };
  updateTag(CATALOG_TAG);
  return { ok: true, message: `Marked ${AVAILABILITY_LABEL[parsed.data.availability].toLowerCase()}.` };
}

const archiveInput = z.object({ id: productId, archived: z.enum(["yes", "no"]) });

export async function archiveProduct(_previous: QuickActionState | null, formData: FormData): Promise<QuickActionState> {
  await requireAdmin();
  const parsed = archiveInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "That change could not be made." };
  const archived = parsed.data.archived === "yes";
  const found = await setArchived(adminDb(), parsed.data.id, archived);
  if (!found) return { ok: false, message: "This product could not be found." };
  updateTag(CATALOG_TAG);
  return {
    ok: true,
    message: archived
      ? "Archived. It is hidden from the website; past orders keep their details."
      : "Restored as not on sale. Switch it on sale when you are ready.",
  };
}
