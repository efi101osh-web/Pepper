import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { FreshOnReturn } from "@/components/admin/fresh-on-return";
import { OrderRow } from "@/components/admin/order-row";
import { PhoneAlertsReminder } from "@/components/admin/phone-alerts";
import { Panel } from "@/components/admin/ui";
import { getAlertSetup, getDashboardStats } from "@/lib/admin/queries";
import { formatNaira } from "@/lib/format";

function Stat({ label, value, href, emphasis = false }: { label: string; value: string | number; href?: string; emphasis?: boolean }) {
  const body = (
    <>
      <span className="text-[0.95rem] text-stone">{label}</span>
      <span className={`display figures text-[2.25rem] leading-none ${emphasis ? "text-pepper" : ""}`}>{value}</span>
    </>
  );
  const className = "flex min-h-24 flex-col justify-between gap-2 rounded-lg border border-line bg-white p-4";
  return href ? (
    <Link href={href} className={`${className} hover:border-forest`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

async function Overview() {
  const [stats, alertSetup] = await Promise.all([getDashboardStats(), getAlertSetup()]);
  const s = stats.ordersByStatus;
  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh seconds={60} />
      <FreshOnReturn>
        <PhoneAlertsReminder {...alertSetup} />
      </FreshOnReturn>

      <section aria-labelledby="orders-heading" className="flex flex-col gap-3">
        <h2 id="orders-heading" className="text-[1.6rem]">
          Orders
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="New" value={s.NEW} href="/admin/orders?status=NEW" emphasis={s.NEW > 0} />
          <Stat label="Awaiting confirmation" value={s.AWAITING_CONFIRMATION} href="/admin/orders?status=AWAITING_CONFIRMATION" />
          <Stat label="Confirmed, awaiting processing" value={s.CONFIRMED} href="/admin/orders?status=CONFIRMED" />
          <Stat label="Processing" value={s.PROCESSING} href="/admin/orders?status=PROCESSING" />
          <Stat label="Completed" value={s.COMPLETED} href="/admin/orders?status=COMPLETED" />
          <Stat label="Cancelled" value={s.CANCELLED} href="/admin/orders?status=CANCELLED" />
          <Stat label="All orders" value={stats.totalOrders} href="/admin/orders" />
        </div>
      </section>

      <section aria-labelledby="money-heading" className="flex flex-col gap-3">
        <h2 id="money-heading" className="text-[1.6rem]">
          Money
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Paid sales (payments you marked as received)" value={formatNaira(stats.paidSales)} />
          <Stat
            label={`Not yet paid (${stats.pendingPayments.orders} open ${stats.pendingPayments.orders === 1 ? "order" : "orders"})`}
            value={formatNaira(stats.pendingPayments.amount)}
          />
        </div>
        <p className="text-[0.9rem] text-stone">
          Unpaid orders are never counted as sales. Cancelled orders are left out of both totals.
        </p>
      </section>

      <section aria-labelledby="products-heading" className="flex flex-col gap-3">
        <h2 id="products-heading" className="text-[1.6rem]">
          Products
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="On sale" value={stats.activeProducts} href="/admin/products" />
          <Stat label="Low stock" value={stats.lowStockProducts} href="/admin/products" emphasis={stats.lowStockProducts > 0} />
        </div>
      </section>

      <Panel title="Recent orders">
        {stats.recentOrders.length > 0 ? (
          <ul className="divide-y divide-line">
            {stats.recentOrders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <p className="text-stone">No orders yet. New orders appear here as soon as customers place them.</p>
        )}
      </Panel>
    </div>
  );
}

export default function OverviewPage() {
  return (
    <>
      <h1 className="mb-6 text-[2.5rem]">Overview</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-cream" />}>
        <Overview />
      </Suspense>
    </>
  );
}
