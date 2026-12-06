"use client";

/**
 * next/image loader for Cloudinary. Cloudinary resizes and picks the best
 * format and quality per device, so phones on slow connections download
 * small images. Non-Cloudinary sources are returned untouched.
 */
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  const marker = "/image/upload/";
  const at = src.indexOf(marker);
  if (!src.startsWith("https://res.cloudinary.com/") || at === -1) return src;
  const transform = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;
  return `${src.slice(0, at + marker.length)}${transform}/${src.slice(at + marker.length)}`;
}
