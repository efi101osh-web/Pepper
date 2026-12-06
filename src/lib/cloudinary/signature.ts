import { createHash } from "node:crypto";

const EXCLUDED = new Set(["file", "cloud_name", "resource_type", "api_key"]);

/**
 * Cloudinary signed-upload signature: the parameters sorted by name and
 * joined as key=value pairs with "&", the API secret appended, then SHA-1.
 * Runs on the server only; the secret never reaches the browser.
 */
export function signUploadParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .filter((key) => !EXCLUDED.has(key) && params[key] !== "" && params[key] !== undefined)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}
