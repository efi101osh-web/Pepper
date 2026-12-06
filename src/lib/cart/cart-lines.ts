import { isOrderable } from "@/lib/domain/order-status";
import { lineTotal, orderSubtotal } from "@/lib/domain/pricing";
import type { Product } from "@/lib/domain/types";

export type CartProblem = "missing" | "unavailable" | "below-minimum";

export interface CartLine {
  productId: string;
  quantity: number;
  product: Product | null;
  problem: CartProblem | null;
  /** Null when the line cannot be ordered. */
  lineTotal: number | null;
}

export interface CartSummary {
  lines: CartLine[];
  /** Sum of the lines that can be ordered. */
  subtotal: number;
  /** True when any line must be fixed before checkout. */
  blocked: boolean;
}

/** Joins the stored cart with the current catalogue. Prices always come from the catalogue. */
export function summarizeCart(
  items: ReadonlyArray<{ productId: string; quantity: number }>,
  products: readonly Product[],
): CartSummary {
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines: CartLine[] = items.map(({ productId, quantity }) => {
    const product = byId.get(productId) ?? null;
    let problem: CartProblem | null = null;
    if (!product || product.status !== "ACTIVE") problem = "missing";
    else if (!isOrderable(product.availability)) problem = "unavailable";
    else if (quantity < product.minQuantity) problem = "below-minimum";
    return {
      productId,
      quantity,
      product,
      problem,
      lineTotal: product && problem === null ? lineTotal(product.unitPrice, quantity) : null,
    };
  });
  const orderable = lines.filter((line) => line.lineTotal !== null) as Array<CartLine & { lineTotal: number }>;
  return {
    lines,
    subtotal: orderSubtotal(orderable),
    blocked: lines.length === 0 || lines.some((line) => line.problem !== null),
  };
}
