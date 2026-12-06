import "server-only";
import type { StoredImage } from "@/lib/domain/types";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

/** Null when photo uploads are not set up; the dashboard then says so instead of showing a dead button. */
export function cloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  const folder = (process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || "store").replace(/[^a-zA-Z0-9_-]/g, "");
  return { cloudName, apiKey, apiSecret, folder: folder || "store" };
}

/** Formats accepted for upload; Cloudinary rejects anything else. */
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,heic,heif";

/**
 * Accepts an image reference from the dashboard only if it points at this
 * shop's own Cloudinary account and upload folder.
 */
export function parseUploadedImage(raw: unknown): StoredImage | null | "invalid" {
  if (raw === "" || raw === null || raw === undefined) return null;
  if (typeof raw !== "string") return "invalid";
  const config = cloudinaryConfig();
  if (!config) return "invalid";
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return "invalid";
  }
  if (!value || typeof value !== "object") return "invalid";
  const v = value as Record<string, unknown>;
  const prefix = `https://res.cloudinary.com/${config.cloudName}/image/upload/`;
  if (
    typeof v.url !== "string" ||
    typeof v.publicId !== "string" ||
    !v.url.startsWith(prefix) ||
    !v.publicId.startsWith(`${config.folder}/`) ||
    !/^[a-zA-Z0-9_/-]{1,200}$/.test(v.publicId)
  ) {
    return "invalid";
  }
  const dimension = (n: unknown) => (typeof n === "number" && Number.isInteger(n) && n > 0 && n < 100_000 ? n : null);
  return { url: v.url, publicId: v.publicId, width: dimension(v.width), height: dimension(v.height) };
}
