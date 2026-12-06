"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CircleCheck } from "lucide-react";
import { lastReceiptSnapshot } from "@/lib/cart/checkout-session";
import { PAYMENT_METHOD_LABEL } from "@/lib/domain/order-status";
import { formatPhoneForDisplay, normalizePhone, whatsappLink } from "@/lib/domain/phone";
import type { PublicSettings } from "@/lib/domain/types";
import { formatNaira, formatQuantity } from "@/lib/format";

const noSubscription = () => () => {};

export function OrderConfirmation({ settings }: { settings: Pick<PublicSettings, "phone" | "whatsapp" | "paymentInstructions" | "businessName"> }) {
  const state = useSyncExternalStore(noSubscription, lastReceiptSnapshot, () => null);
  if (state === null) return <div aria-busy className="h-96 animate-pulse rounded-lg bg-cream" />;

  const receipt = state.receipt;
  if (!receipt) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-5xl">No recent order found</h1>
        <p className="max-w-xl text-ink/80">
          Order confirmations are only shown on the device and browser tab used to place the order.
        </p>
        <Link href="/products" className="inline-flex h-12 items-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep">
          Shop now
        </Link>
      </div>
    );
  }

  const phone = settings.phone ? normalizePhone(settings.phone) : null;
  const whatsapp = settings.whatsapp ? normalizePhone(settings.whatsapp) : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="flex flex-col gap-6">
        <p className="inline-flex items-center gap-2 font-semibold text-ok">
          <CircleCheck aria-hidden className="size-5" />
          Order received
        </p>
        <h1 className="text-[clamp(2.75rem,8vw,4.25rem)]">Thank you, {receipt.customerName.split(" ")[0]}.</h1>
        <div>
          <p className="text-stone">Your order reference</p>
          <p className="display figures text-[clamp(2.5rem,9vw,3.75rem)] tracking-wide text-pepper">{receipt.reference}</p>
        </div>
        <section aria-labelledby="next-title" className="flex flex-col gap-3 border-t-2 border-ink pt-5">
          <h2 id="next-title" className="text-3xl">
            What happens next
          </h2>
          <p className="max-w-prose text-[1.05rem]">
            Your order is not confirmed yet. We will contact you on{" "}
            <span className="figures font-semibold">{formatPhoneForDisplay(receipt.customerPhone)}</span> to confirm it,
            agree delivery to your location and any delivery cost, and give you the final total.
          </p>
          <p className="max-w-prose text-[1.05rem]">
            You chose to pay by <span className="font-semibold">{PAYMENT_METHOD_LABEL[receipt.paymentMethod].toLowerCase()}</span>.
            Please wait until we have confirmed the final total before paying.
          </p>
          {settings.paymentInstructions && (
            <div className="rounded-md bg-cream px-4 py-3">
              <p className="font-semibold">Payment details</p>
              <p className="whitespace-pre-line">{settings.paymentInstructions}</p>
            </div>
          )}
          {(phone || whatsapp) && (
            <p className="max-w-prose text-[1.05rem]">
              Questions about your order? Quote {receipt.reference} when you contact us
              {phone && (
                <>
                  {" "}on <a className="font-semibold underline underline-offset-4" href={`tel:${phone}`}>{formatPhoneForDisplay(phone)}</a>
                </>
              )}
              {whatsapp && (
                <>
                  {phone ? " or " : " on "}
                  <a className="font-semibold underline underline-offset-4" href={whatsappLink(whatsapp)} target="_blank" rel="noopener">
                    WhatsApp
                  </a>
                </>
              )}
              .
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="receipt-title" className="flex flex-col gap-4 rounded-lg bg-cream p-5 sm:p-6">
        <h2 id="receipt-title" className="text-3xl">
          Order summary
        </h2>
        <ul className="flex flex-col divide-y divide-line">
          {receipt.lines.map((line) => (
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
        <dl className="flex flex-col gap-2 border-t-2 border-ink pt-3">
          <div className="flex items-baseline justify-between">
            <dt>Products subtotal</dt>
            <dd className="display figures text-[1.9rem]">{formatNaira(receipt.subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between text-stone">
            <dt>Delivery</dt>
            <dd>To be agreed</dd>
          </div>
        </dl>
        <Link href="/products" className="text-center text-[0.95rem] underline underline-offset-4">
          Back to the shop
        </Link>
      </section>
    </div>
  );
}
