"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useState } from "react";
import { addToCart } from "@/lib/cart/cart-store";
import { lineTotal } from "@/lib/domain/pricing";
import type { Availability } from "@/lib/domain/types";
import { formatNaira, formatQuantity } from "@/lib/format";
import { QuantityInput } from "./quantity-input";

export function AddToCart({
  productId,
  productName,
  unitPrice,
  unit,
  minQuantity,
  availability,
}: {
  productId: string;
  productName: string;
  unitPrice: number;
  unit: string;
  minQuantity: number;
  availability: Availability;
}) {
  const [quantity, setQuantity] = useState(minQuantity);
  const [added, setAdded] = useState<number | null>(null);
  const unavailable = availability === "UNAVAILABLE";

  if (unavailable) {
    return (
      <p className="rounded-md border border-line bg-cream px-4 py-3 text-stone">
        {productName} is not available to order right now.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <QuantityInput
          label="Quantity"
          unit={unit}
          min={minQuantity}
          value={quantity}
          onChange={(next) => {
            setQuantity(next);
            setAdded(null);
          }}
        />
        <p className="pb-2.5 text-stone">
          <span className="sr-only">Price for this quantity: </span>
          <span className="figures font-semibold text-ink">{formatNaira(lineTotal(unitPrice, quantity))}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={() => {
            addToCart(productId, quantity);
            setAdded(quantity);
          }}
          className="inline-flex h-12 items-center justify-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep"
        >
          Add to cart
        </button>
        <p role="status" aria-live="polite" className="min-h-6 text-[0.95rem]">
          {added !== null && (
            <span className="inline-flex items-center gap-1.5 text-ok">
              <Check aria-hidden className="size-4" />
              Added {formatQuantity(added, unit)}.{" "}
              <Link href="/cart" className="font-semibold text-ink underline underline-offset-4">
                View cart
              </Link>
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
