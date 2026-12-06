import type { Metadata } from "next";
import { ProductFeature } from "@/components/store/product-feature";
import { getActiveProducts } from "@/lib/data/storefront";

export const metadata: Metadata = {
  title: "Products and prices",
};

export default async function ProductsPage() {
  const products = await getActiveProducts();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 pb-6 sm:px-6">
      <h1 className="text-[clamp(2.75rem,8vw,4.5rem)]">Products and prices</h1>
      <p className="mt-3 max-w-2xl text-[1.05rem] text-ink/80">
        Prices are per kilogram and change with the season. The minimum order is 1 kg. Delivery is arranged with you
        after you order, based on your location.
      </p>
      <div className="mt-4">
        {products.length > 0 ? (
          products.map((product, index) => (
            <ProductFeature key={product.id} product={product} headingLevel="h2" priority={index === 0} />
          ))
        ) : (
          <p className="py-10 text-stone">There are no products on sale right now. Please check back soon.</p>
        )}
      </div>
    </div>
  );
}
