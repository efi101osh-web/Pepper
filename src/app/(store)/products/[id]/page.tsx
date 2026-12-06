import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { AddToCart } from "@/components/store/add-to-cart";
import { AvailabilityBadge } from "@/components/store/availability-badge";
import { ProductImage } from "@/components/store/product-image";
import { getActiveProduct, getActiveProducts } from "@/lib/data/storefront";
import { lineTotal } from "@/lib/domain/pricing";
import { formatNaira, formatQuantity } from "@/lib/format";

export async function generateStaticParams() {
  const products = await getActiveProducts();
  return products.map((product) => ({ id: product.id }));
}

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await getActiveProduct((await params).id);
  return product ? { title: product.name, description: product.description } : { title: "Product not found" };
}

/** Example bulk total shown under the price, worked out from today's price. */
const EXAMPLE_BULK_QUANTITY = 10;

async function ProductDetails({ params }: { params: PageProps<"/products/[id]">["params"] }) {
  const product = await getActiveProduct((await params).id);
  if (!product) notFound();

  return (
    <article className={product.image ? "grid gap-8 md:grid-cols-2 md:gap-12" : "max-w-2xl"}>
      {product.image && (
        <ProductImage
          image={product.image}
          alt={product.name}
          sizes="(min-width: 768px) 50vw, 100vw"
          priority
          className="aspect-square rounded-lg"
        />
      )}
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <h1 className="text-[clamp(2.75rem,8vw,4.25rem)]">{product.name}</h1>
          <AvailabilityBadge availability={product.availability} />
        </div>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="display figures text-[3rem] leading-none">{formatNaira(product.unitPrice)}</span>
          <span className="text-stone">per {product.unit}</span>
        </p>
        {product.minQuantity <= EXAMPLE_BULK_QUANTITY && (
          <p className="-mt-3 text-stone">
            {formatQuantity(EXAMPLE_BULK_QUANTITY, product.unit)} costs{" "}
            <span className="figures font-semibold text-ink">
              {formatNaira(lineTotal(product.unitPrice, EXAMPLE_BULK_QUANTITY))}
            </span>{" "}
            at today&apos;s price.
          </p>
        )}
        <p className="max-w-prose text-[1.1rem] leading-relaxed text-ink/85">{product.description}</p>
        <AddToCart
          productId={product.id}
          productName={product.name}
          unitPrice={product.unitPrice}
          unit={product.unit}
          minQuantity={product.minQuantity}
          availability={product.availability}
        />
        <p className="border-t border-line pt-4 text-[0.95rem] text-stone">
          Minimum order {formatQuantity(product.minQuantity, product.unit)}. Delivery and its cost are agreed with you
          after you order, based on your location.
        </p>
      </div>
    </article>
  );
}

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <Link href="/products" className="mb-6 inline-flex h-11 items-center gap-2 text-stone hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        All products
      </Link>
      <Suspense fallback={<div className="h-96 max-w-2xl animate-pulse rounded-lg bg-cream" />}>
        <ProductDetails params={params} />
      </Suspense>
    </div>
  );
}
