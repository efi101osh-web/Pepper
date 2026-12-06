import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Order } from "@/lib/domain/types";
import { formatDateTime, formatNaira } from "@/lib/format";
import { OrderStatusBadge, PaymentBadge } from "./ui";

/** One order in a list: who, how much, where it stands. The whole row opens the order. */
export function OrderRow({ order }: { order: Order }) {
  return (
    <li>
      <Link
        href={`/admin/orders/${order.id}`}
        className="flex items-center gap-3 px-1 py-4 hover:bg-cream/60 focus-visible:bg-cream/60"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="truncate font-semibold">{order.customer.name}</span>
            <span className="figures font-semibold">{formatNaira(order.totalDue)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[0.9rem] text-stone">
            <span className="figures">{order.reference}</span>
            <span aria-hidden>|</span>
            <time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time>
          </div>
          <div className="flex flex-wrap gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentBadge status={order.payment.status} />
          </div>
        </div>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-stone" />
      </Link>
    </li>
  );
}
