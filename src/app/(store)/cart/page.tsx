import type { Metadata } from "next";
import { CartView } from "@/components/store/cart-view";
import { getActiveProducts } from "@/lib/data/storefront";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false },
};

export default async function CartPage() {
  const products = await getActiveProducts();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="mb-8 text-[clamp(2.75rem,8vw,4.5rem)]">Your cart</h1>
      <CartView products={products} />
    </div>
  );
}
