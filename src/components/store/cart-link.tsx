"use client";

import { ShoppingBag } from "lucide-react";
import { useCartCount } from "@/lib/cart/cart-store";
import { SiteLink } from "./site-link";

export function CartLink() {
  const count = useCartCount();
  const label = count === 0 ? "Cart, empty" : `Cart, ${count} ${count === 1 ? "product" : "products"}`;
  return (
    <SiteLink
      href="/cart"
      aria-label={label}
      className="relative inline-flex h-11 items-center gap-2 rounded-md px-3 text-cream hover:bg-forest-2"
    >
      <ShoppingBag aria-hidden className="size-5" strokeWidth={1.75} />
      <span className="hidden sm:inline">Cart</span>
      {count > 0 && (
        <span className="figures grid min-w-6 place-items-center rounded-full bg-pepper px-1.5 text-sm font-semibold leading-6 text-white">
          {count}
        </span>
      )}
    </SiteLink>
  );
}
