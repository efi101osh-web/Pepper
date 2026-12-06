import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { OrderRow } from "@/components/admin/order-row";
import { buttonClass, inputClass, Panel } from "@/components/admin/ui";
import { findOrderIdByReference, listOrders } from "@/lib/admin/queries";
import { ORDER_STATUS_LABEL } from "@/lib/domain/order-status";
import { ORDER_STATUS, type OrderStatus } from "@/lib/domain/types";

export const metadata: Metadata = { title: "Orders" };

function one(value: string | string[] | undefined): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

async function OrdersContent({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const params = await searchParams;
  const statusParam = one(params.status);
  const status = ORDER_STATUS.includes(statusParam as OrderStatus) ? (statusParam as OrderStatus) : null;
  const before = one(params.before);
  const ref = one(params.ref);

  let notFoundRef: string | null = null;
  if (ref) {
    const id = await findOrderIdByReference(ref);
    if (id) redirect(`/admin/orders/${id}`);
    notFoundRef = ref;
  }

  const { orders, nextBefore } = await listOrders({ status, before });
  const filters: Array<{ label: string; value: OrderStatus | null }> = [
    { label: "All", value: null },
    ...ORDER_STATUS.map((s) => ({ label: ORDER_STATUS_LABEL[s], value: s })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <AutoRefresh seconds={60} />
      <form action="/admin/orders" className="flex gap-2" role="search">
        <label htmlFor="ref" className="sr-only">
          Find an order by reference
        </label>
        <input
          id="ref"
          name="ref"
          placeholder="Order reference, e.g. 261206-K7Q4"
          defaultValue={notFoundRef ?? ""}
          autoCapitalize="characters"
          className={inputClass}
        />
        <button type="submit" className={buttonClass("quiet", "px-4")} aria-label="Find order">
          <Search aria-hidden className="size-5" />
        </button>
      </form>
      {notFoundRef && (
        <p role="alert" className="rounded-md bg-[#f8e3e0] px-4 py-3 text-pepper">
          No order has the reference {notFoundRef}. Check it with the customer.
        </p>
      )}

      <nav aria-label="Filter orders by status" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <ul className="flex w-max gap-2">
          {filters.map((filter) => {
            const active = filter.value === status;
            return (
              <li key={filter.label}>
                <Link
                  href={filter.value ? `/admin/orders?status=${filter.value}` : "/admin/orders"}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[0.95rem] font-semibold ${
                    active ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink hover:border-forest"
                  }`}
                >
                  {filter.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Panel>
        {orders.length > 0 ? (
          <ul className="divide-y divide-line">
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-stone">
            {status ? `No orders are ${ORDER_STATUS_LABEL[status].toLowerCase()}.` : "No orders yet."}
          </p>
        )}
      </Panel>

      {nextBefore && (
        <Link
          href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), before: nextBefore })}`}
          className={buttonClass("quiet")}
        >
          Show older orders
        </Link>
      )}
      {before && (
        <Link href={status ? `/admin/orders?status=${status}` : "/admin/orders"} className="text-center text-forest underline underline-offset-4">
          Back to the newest orders
        </Link>
      )}
    </div>
  );
}

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <h1 className="mb-5 text-[2.5rem]">Orders</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-cream" />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
