import Link from "next/link";
import type { Product } from "@/lib/domain/types";
import { formatNaira } from "@/lib/format";
import { AvailabilityBadge } from "./availability-badge";

const lagosDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Current prices, read like a market price board. */
export function PriceBoard({ products }: { products: Product[] }) {
  if (products.length === 0) return null;
  const lastChange = products.reduce((latest, p) => (p.updatedAt > latest ? p.updatedAt : latest), products[0]!.updatedAt);

  return (
    <section aria-labelledby="price-board-title" className="rounded-lg bg-paper p-5 text-ink shadow-[0_1px_0_var(--color-line)] sm:p-7">
      <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
        <h2 id="price-board-title" className="display text-3xl">
          Current prices
        </h2>
        <span className="text-[0.9rem] text-stone">per kilogram</span>
      </div>
      <ul className="divide-y divide-line">
        {products.map((product) => (
          <li key={product.id} className="py-4">
            <Link href={`/products/${product.id}`} className="group flex items-baseline gap-3">
              <span className="display text-[1.55rem] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                {product.name}
              </span>
              <span aria-hidden className="mb-1.5 min-w-4 flex-1 border-b-2 border-dotted border-stone/40" />
              <span className="display figures text-price">
                {formatNaira(product.unitPrice)}
                <span className="sr-only"> per {product.unit}</span>
              </span>
            </Link>
            <AvailabilityBadge availability={product.availability} className="mt-1.5" />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[0.85rem] text-stone">
        Prices change with the season. Last updated {lagosDay.format(new Date(lastChange))}.
      </p>
    </section>
  );
}
