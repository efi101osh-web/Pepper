import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, MapPin, MessageCircle, Phone } from "lucide-react";
import { FreshOnReturn } from "@/components/admin/fresh-on-return";
import { buttonClass, OrderStatusBadge, Panel, PaymentBadge } from "@/components/admin/ui";
import { getOrder } from "@/lib/admin/queries";
import { PAYMENT_METHOD_LABEL } from "@/lib/domain/order-status";
import { formatPhoneForDisplay, telLink, whatsappLink } from "@/lib/domain/phone";
import { formatDateTime, formatNaira, formatQuantity } from "@/lib/format";
import { DeliveryForm, PaymentControls, StatusControls } from "./order-controls";

export const metadata: Metadata = { title: "Order" };

async function OrderDetails({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const order = await getOrder((await params).id);
  if (!order) notFound();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.customer.location)}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="display figures text-[2.5rem] leading-none">{order.reference}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentBadge status={order.payment.status} />
          <span className="text-[0.9rem] text-stone">Placed {formatDateTime(order.createdAt)}</span>
        </div>
      </div>

      <Panel title="Customer">
        <p className="text-[1.15rem] font-semibold">{order.customer.name}</p>
        <p className="figures text-stone">{formatPhoneForDisplay(order.customer.phone)}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a href={telLink(order.customer.phone)} className={buttonClass("primary")}>
            <Phone aria-hidden className="size-5" /> Call
          </a>
          <a href={whatsappLink(order.customer.phone)} target="_blank" rel="noopener" className={buttonClass("quiet")}>
            <MessageCircle aria-hidden className="size-5" /> WhatsApp
          </a>
        </div>
        <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4">
          <p className="font-semibold">Location</p>
          <p className="whitespace-pre-line">{order.customer.location}</p>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 w-fit items-center gap-1.5 text-forest underline underline-offset-4">
            <MapPin aria-hidden className="size-4" /> Open in Google Maps
          </a>
        </div>
        {order.instructions && (
          <div className="mt-2 flex flex-col gap-1 border-t border-line pt-4">
            <p className="font-semibold">Customer instructions</p>
            <p className="whitespace-pre-line">{order.instructions}</p>
          </div>
        )}
      </Panel>

      <Panel title="Items">
        <ul className="divide-y divide-line">
          {order.lines.map((line) => (
            <li key={line.productId} className="flex items-baseline justify-between gap-4 py-3">
              <span>
                <span className="font-semibold">{line.name}</span>
                <br />
                <span className="figures text-[0.95rem] text-stone">
                  {formatQuantity(line.quantity, line.unit)} × {formatNaira(line.unitPrice)}
                </span>
              </span>
              <span className="figures font-semibold">{formatNaira(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 flex flex-col gap-1.5 border-t-2 border-ink pt-3">
          <div className="flex justify-between">
            <dt>Products subtotal</dt>
            <dd className="figures">{formatNaira(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery fee</dt>
            <dd className="figures">{order.delivery.fee === null ? "Not set" : formatNaira(order.delivery.fee)}</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="font-semibold">Total due</dt>
            <dd className="display figures text-[1.9rem]">{formatNaira(order.totalDue)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[0.9rem] text-stone">Prices are as they were when the customer ordered.</p>
      </Panel>

      <Panel title="Order status">
        <FreshOnReturn>
          <StatusControls orderId={order.id} status={order.status} />
        </FreshOnReturn>
      </Panel>

      <Panel title="Payment">
        <p className="mb-3">
          Customer chose: <span className="font-semibold">{PAYMENT_METHOD_LABEL[order.payment.method]}</span>
          {order.payment.paidAt && (
            <>
              <br />
              <span className="text-[0.95rem] text-stone">Marked paid {formatDateTime(order.payment.paidAt)}</span>
            </>
          )}
        </p>
        <FreshOnReturn>
          <PaymentControls orderId={order.id} status={order.payment.status} />
        </FreshOnReturn>
      </Panel>

      <Panel title="Delivery">
        <FreshOnReturn>
          <DeliveryForm orderId={order.id} arrangement={order.delivery.arrangement} fee={order.delivery.fee} />
        </FreshOnReturn>
      </Panel>

      <Panel title="History">
        <ol className="flex flex-col gap-3">
          {[...order.history].reverse().map((entry, index) => (
            <li key={`${entry.at}-${index}`} className="border-l-2 border-line pl-3">
              <p className="font-semibold">{entry.action}</p>
              {entry.note && <p className="whitespace-pre-line">{entry.note}</p>}
              <p className="text-[0.9rem] text-stone">
                {formatDateTime(entry.at)} by {entry.by === "customer" ? "the customer" : entry.by}
              </p>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex min-h-11 items-center gap-2 text-stone hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        All orders
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-cream" />}>
        <OrderDetails params={params} />
      </Suspense>
    </>
  );
}
