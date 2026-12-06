import Image from "next/image";
import type { StoredImage } from "@/lib/domain/types";

/** The owner's own photograph. No stock photography stands in for the business's produce. */
export function ProductImage({
  image,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  image: StoredImage;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-cream ${className}`}>
      <Image src={image.url} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
