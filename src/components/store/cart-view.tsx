"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { removeFromCart, setCartQuantity, useCart } from "@/lib/cart/cart-store";
import { summarizeCart, type CartLine } from "@/lib/cart/cart-lines";
import type { Product } from "@/lib/domain/types";
import { formatNaira, formatQuantity } from "@/lib/format";
import { QuantityInput } from "./quantity-input";

const PROBLEM_TEXT = {
  missing: "This product is no longer sold. Remove it to continue.",
  unavailable: "Not available right now. Remove it to continue.",
  "below-minimum": "Below the minimum order quantity.",
} as const;

export function CartView({ products }: { products: Product[] }) {
  const items = useCart();

  if (items === null) {
    return <div aria-busy className="h-48 animate-pulse rounded-lg bg-cream" />;
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 py-6">
        <p className="text-[1.1rem]">Your cart is empty.</p>
        <Link
          href="/products"
          className="inline-flex h-12 items-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep"
        >
          Shop now
        </Link>
      </div>
    );
  }

  const summary = summarizeCart(items, products);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <ul className="divide-y divide-line border-y border-line" aria-label="Items in your cart">
        {summary.lines.map((line) => (
          <CartRow key={line.productId} line={line} />
        ))}
      </ul>

      <section aria-labelledby="summary-title" className="flex flex-col gap-4 rounded-lg bg-cream p-5 sm:p-6">
        <h2 id="summary-title" className="text-3xl">
          Order summary
        </h2>
        <dl className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <dt>Products subtotal</dt>
            <dd className="display figures text-[1.9rem]">{formatNaira(summary.subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 text-stone">
            <dt>Delivery</dt>
            <dd>Agreed after you order</dd>
          </div>
        </dl>
        <p className="text-[0.95rem] text-stone">
          Delivery and its cost depend on your location. We confirm the final total with you before you pay.
        </p>
        {summary.blocked ? (
          <p className="rounded-md border border-pepper/40 bg-paper px-4 py-3 text-[0.95rem] text-pepper" role="alert">
            Fix the highlighted items before checking out.
          </p>
        ) : (
          <Link
            href="/checkout"
            className="inline-flex h-12 items-center justify-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep"
          >
            Go to checkout
          </Link>
        )}
        <Link href="/products" className="text-center text-[0.95rem] underline underline-offset-4">
          Continue shopping
        </Link>
      </section>
    </div>
  );
}

function CartRow({ line }: { line: CartLine }) {
  const { product, problem } = line;
  const name = product?.name ?? "Product no longer available";
  return (
    <li className="flex flex-col gap-3 py-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {product && problem !== "missing" ? (
            <Link href={`/products/${product.id}`} className="display text-[1.6rem] hover:underline">
              {name}
            </Link>
          ) : (
            <span className="display text-[1.6rem] text-stone">{name}</span>
          )}
          {product && problem !== "missing" && (
            <span className="figures text-stone">
              {formatNaira(product.unitPrice)} per {product.unit}
            </span>
          )}
          {problem && (
            <span className="text-[0.95rem] font-medium text-pepper">
              {problem === "below-minimum" && product
                ? `The minimum order is ${formatQuantity(product.minQuantity, product.unit)}.`
                : PROBLEM_TEXT[problem]}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => removeFromCart(line.productId)}
          className="-mr-2 grid size-11 shrink-0 place-items-center rounded-md text-stone hover:bg-cream hover:text-pepper"
          aria-label={`Remove ${name} from cart`}
        >
          <Trash2 aria-hidden className="size-5" />
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {product && problem !== "missing" && problem !== "unavailable" ? (
          <QuantityInput
            label={`Quantity of ${name}`}
            hideLabel
            unit={product.unit}
            min={1}
            value={line.quantity}
            onChange={(next) => setCartQuantity(line.productId, next)}
          />
        ) : (
          <span className="text-stone">{product ? formatQuantity(line.quantity, product.unit) : null}</span>
        )}
        <span className="display figures text-[1.5rem]">
          <span className="sr-only">Line total: </span>
          {line.lineTotal !== null ? formatNaira(line.lineTotal) : "–"}
        </span>
      </div>
    </li>
  );
}
