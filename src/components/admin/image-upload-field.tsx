"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import type { StoredImage } from "@/lib/domain/types";
import { buttonClass } from "./ui";

const MAX_BYTES = 10 * 1024 * 1024;

interface SignedUpload {
  cloudName: string;
  apiKey: string;
  allowed_formats: string;
  folder: string;
  timestamp: number;
  signature: string;
}

/**
 * Picks a photo (camera or gallery on a phone), uploads it straight to
 * Cloudinary with a one-time signature from our server, and keeps the result
 * in a hidden field that is saved with the rest of the form.
 */
export function ImageUploadField({
  name,
  label,
  initial,
  enabled,
  error,
  alt,
}: {
  name: string;
  label: string;
  initial: StoredImage | null;
  enabled: boolean;
  error?: string;
  alt: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<StoredImage | null>(initial);
  const [status, setStatus] = useState<"idle" | "uploading">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function upload(file: File) {
    setMessage(null);
    if (!file.type.startsWith("image/")) {
      setMessage("Choose a photo (JPG, PNG, WebP or HEIC).");
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage("That photo is over 10 MB. Choose a smaller one.");
      return;
    }
    setStatus("uploading");
    try {
      const signResponse = await fetch("/api/admin/uploads/signature", { method: "POST" });
      if (signResponse.status === 401) throw new Error("Your session has ended. Sign in again, then upload the photo.");
      if (!signResponse.ok) throw new Error("Photo uploads are not available right now.");
      const signed = (await signResponse.json()) as SignedUpload;

      const body = new FormData();
      body.append("file", file);
      body.append("api_key", signed.apiKey);
      body.append("timestamp", String(signed.timestamp));
      body.append("folder", signed.folder);
      body.append("allowed_formats", signed.allowed_formats);
      body.append("signature", signed.signature);
      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, {
        method: "POST",
        body,
      });
      const result = (await uploadResponse.json()) as {
        secure_url?: string;
        public_id?: string;
        width?: number;
        height?: number;
        error?: { message?: string };
      };
      if (!uploadResponse.ok || !result.secure_url || !result.public_id) {
        throw new Error(result.error?.message ? `Upload failed: ${result.error.message}` : "Upload failed. Try again.");
      }
      setImage({
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width ?? null,
        height: result.height ?? null,
      });
      setMessage("Photo uploaded. Save to publish it.");
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : "Upload failed. Check your connection and try again.");
    } finally {
      setStatus("idle");
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold" id={`${id}-label`}>
        {label}
      </span>
      <input type="hidden" name={name} value={image ? JSON.stringify(image) : ""} />
      {image ? (
        <div className="relative aspect-[4/3] w-full max-w-sm overflow-hidden rounded-md border border-line bg-cream">
          <Image src={image.url} alt={alt} fill sizes="384px" className="object-cover" />
        </div>
      ) : (
        <p className="text-[0.95rem] text-stone">Nothing uploaded yet. The website leaves this out until you add one.</p>
      )}
      {enabled ? (
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            id={id}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-labelledby={`${id}-label`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={status === "uploading"}
            className={buttonClass("quiet")}
          >
            {status === "uploading" ? (
              <LoaderCircle aria-hidden className="size-5 animate-spin" />
            ) : (
              <ImagePlus aria-hidden className="size-5" />
            )}
            {status === "uploading" ? "Uploading…" : image ? "Replace photo" : "Add photo"}
          </button>
          {image && status !== "uploading" && (
            <button
              type="button"
              onClick={() => {
                setImage(null);
                setMessage("Photo removed. Save to update the website.");
              }}
              className={buttonClass("quiet")}
            >
              <Trash2 aria-hidden className="size-5" />
              Remove photo
            </button>
          )}
        </div>
      ) : (
        <p className="rounded-md bg-cream px-4 py-3 text-[0.95rem] text-stone">
          Photo uploads are not set up yet. They start working once the Cloudinary account details are added to the
          site&apos;s settings on Netlify.
        </p>
      )}
      {message && (
        <p role="status" className="text-[0.95rem] text-ink">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[0.95rem] text-pepper">
          {error}
        </p>
      )}
    </div>
  );
}
