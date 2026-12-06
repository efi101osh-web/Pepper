import Link from "next/link";
import type { Product } from "@/lib/domain/types";
import { formatNaira } from "@/lib/format";
import { AddToCart } from "./add-to-cart";
import { AvailabilityBadge } from "./availability-badge";
import { ProductImage } from "./product-image";

/**
 * A product with everything needed to order it, used on the home and products
 * pages. Without a photo, the description and the order controls sit side by
 * side instead of leaving an empty picture frame.
 */
export function ProductFeature({
  product,
  headingLevel: Heading,
  priority = false,
}: {
  product: Product;
  headingLevel: "h2" | "h3";
  priority?: boolean;
}) {
  const href = `/products/${product.id}`;

  const about = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Heading id={`product-${product.id}`} className="display text-[2.4rem]">
          <Link href={href} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {product.name}
          </Link>
        </Heading>
        <AvailabilityBadge availability={product.availability} />
      </div>
      <p className="max-w-prose text-[1.05rem] text-ink/85">{product.description}</p>
    </div>
  );

  const order = (
    <div className="flex flex-col gap-4">
      <p className="flex items-baseline gap-2">
        <span className="display figures text-price">{formatNaira(product.unitPrice)}</span>
        <span className="text-stone">per {product.unit}</span>
      </p>
      <AddToCart
        productId={product.id}
        productName={product.name}
        unitPrice={product.unitPrice}
        unit={product.unit}
        minQuantity={product.minQuantity}
        availability={product.availability}
      />
    </div>
  );

  return (
    <article
      aria-labelledby={`product-${product.id}`}
      className={`grid border-t border-line py-10 first:border-t-0 ${
        product.image ? "gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10" : "gap-4 md:grid-cols-2 md:gap-16"
      }`}
    >
      {product.image ? (
        <>
          <Link href={href} tabIndex={-1} aria-hidden className="block">
            <ProductImage
              image={product.image}
              alt={product.name}
              sizes="(min-width: 768px) 45vw, 100vw"
              priority={priority}
              className="aspect-[4/3] rounded-lg"
            />
          </Link>
          <div className="flex flex-col gap-4">
            {about}
            {order}
          </div>
        </>
      ) : (
        <>
          {about}
          {order}
        </>
      )}
    </article>
  );
}
