import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout-form";
import { getActiveProducts } from "@/lib/data/storefront";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const products = await getActiveProducts();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-[clamp(2.75rem,8vw,4.5rem)]">Checkout</h1>
      <p className="mt-2 mb-8 max-w-2xl text-ink/80">No account needed. We contact you to confirm your order before anything is paid.</p>
      <CheckoutForm products={products} />
    </div>
  );
}
