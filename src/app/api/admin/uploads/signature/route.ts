import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/session";
import { ALLOWED_FORMATS, cloudinaryConfig } from "@/lib/cloudinary/config";
import { signUploadParams } from "@/lib/cloudinary/signature";

/**
 * Gives a signed-in admin a short-lived permission to upload one image
 * straight from their phone to Cloudinary. The API secret stays on the server.
 */
export async function POST() {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const config = cloudinaryConfig();
  if (!config) {
    return NextResponse.json(
      { error: "not-configured", message: "Photo uploads are not set up yet." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder: config.folder,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return NextResponse.json(
    {
      cloudName: config.cloudName,
      apiKey: config.apiKey,
      ...params,
      signature: signUploadParams(params, config.apiSecret),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
