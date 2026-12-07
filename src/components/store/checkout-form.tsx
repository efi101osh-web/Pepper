"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { summarizeCart } from "@/lib/cart/cart-lines";
import { clearCart, useCart } from "@/lib/cart/cart-store";
import { checkoutKey, finishCheckout } from "@/lib/cart/checkout-session";
import { AVAILABILITY_LABEL } from "@/lib/domain/order-status";
import { normalizePhone } from "@/lib/domain/phone";
import type { PaymentMethod, Product } from "@/lib/domain/types";
import { formatNaira, formatQuantity } from "@/lib/format";
import type { ItemProblem, OrderReceipt } from "@/lib/orders/create-order";

type FieldErrors = Record<string, string>;

const REQUEST_TIMEOUT_MS = 20_000;

function describeProblem(problem: ItemProblem): string {
  switch (problem.kind) {
    case "missing":
      return "A product in your cart is no longer sold. Remove it from your cart.";
    case "unavailable":
      return `${problem.name} is now ${AVAILABILITY_LABEL[problem.availability].toLowerCase()}. Remove it from your cart to continue.`;
    case "price-changed":
      return `${problem.name} is now ${formatNaira(problem.currentUnitPrice)} per ${problem.unit} (was ${formatNaira(problem.previousUnitPrice)}). The summary below shows the new total.`;
    case "below-minimum":
      return `The minimum order for ${problem.name} is ${formatQuantity(problem.minQuantity, problem.unit)}.`;
  }
}

export function CheckoutForm({ products }: { products: Product[] }) {
  const router = useRouter();
  const items = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [formError, setFormError] = useState<ReactNode>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  // Fetched early so the confirmation opens at once, even on slow mobile data.
  useEffect(() => router.prefetch("/order-confirmed"), [router]);

  if (items === null) return <div aria-busy className="h-96 animate-pulse rounded-lg bg-cream" />;

  if (items.length === 0 && placed) {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <p className="text-[1.1rem]">We have received your order.</p>
        <Link href="/order-confirmed" className="inline-flex h-12 items-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep">
          See your order
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-[1.1rem]">Your cart is empty, so there is nothing to check out.</p>
        <Link href="/products" className="inline-flex h-12 items-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep">
          Shop now
        </Link>
      </div>
    );
  }

  const summary = summarizeCart(items, products);

  function showError(message: ReactNode) {
    flushSync(() => setFormError(message));
    errorRef.current?.focus({ preventScroll: true });
    // Focusing alone does not scroll when the message already has focus, as on
    // a second try from an iPhone, where tapping a button leaves focus alone.
    errorRef.current?.scrollIntoView({ block: "center" });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const location = String(form.get("location") ?? "").trim();
    const instructions = String(form.get("instructions") ?? "").trim();

    const errors: FieldErrors = {};
    if (name.length < 2) errors["customer.name"] = "Enter your full name.";
    if (!normalizePhone(phone)) errors["customer.phone"] = "Enter a valid phone number, for example 0803 123 4567.";
    if (location.length < 3) errors["customer.location"] = "Enter your location or delivery address.";
    if (!paymentMethod) errors.paymentMethod = "Choose bank transfer or cash.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      showError("Check the highlighted details.");
      return;
    }
    if (summary.blocked) {
      showError(
        <>
          Some items in your cart need attention. <Link href="/cart" className="underline">Review your cart</Link>.
        </>,
      );
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      showError("You appear to be offline. Your order has not been sent. Reconnect and try again.");
      return;
    }

    setSubmitting(true);
    setPlaced(false);
    setFormError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          idempotencyKey: checkoutKey(),
          customer: { name, phone, location },
          instructions,
          paymentMethod,
          items: summary.lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            expectedUnitPrice: line.product?.unitPrice ?? 0,
          })),
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        order?: OrderReceipt;
        message?: string;
        fieldErrors?: FieldErrors;
        problems?: ItemProblem[];
      } | null;

      if ((response.status === 201 || response.status === 200) && body?.order) {
        setPlaced(true);
        finishCheckout({ ...body.order, customerName: name, customerPhone: normalizePhone(phone) ?? phone });
        clearCart();
        router.push("/order-confirmed");
        return;
      }
      if (response.status === 409 && body?.problems) {
        router.refresh();
        showError(
          <>
            <p>{body.message}</p>
            <ul className="mt-2 list-disc pl-5">
              {body.problems.map((problem) => (
                <li key={problem.productId}>{describeProblem(problem)}</li>
              ))}
            </ul>
          </>,
        );
      } else if (response.status === 422 && body?.fieldErrors) {
        setFieldErrors(body.fieldErrors);
        showError(body.message ?? "Check the highlighted details.");
      } else {
        showError(body?.message ?? "We couldn't confirm your order. Press Place order again; you will not get a duplicate order.");
      }
    } catch {
      showError(
        "We couldn't reach the shop to confirm your order. Check your connection and press Place order again. If the first attempt went through, you will not get a duplicate order.",
      );
    } finally {
      clearTimeout(timer);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="flex flex-col gap-6">
        {formError && (
          <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-md border border-pepper/50 bg-cream px-4 py-3 text-pepper outline-none">
            {formError}
          </div>
        )}

        <fieldset className="flex flex-col gap-5">
          <legend className="display mb-4 text-3xl">Your details</legend>
          <Field name="name" label="Full name" autoComplete="name" error={fieldErrors["customer.name"]} />
          <Field
            name="phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            hint="We use this to confirm your order."
            error={fieldErrors["customer.phone"]}
          />
          <Field
            name="location"
            label="Location or delivery address"
            multiline
            autoComplete="street-address"
            hint="Area, street and a landmark help us agree delivery with you."
            error={fieldErrors["customer.location"]}
          />
        </fieldset>

        <fieldset className="flex flex-col gap-3" aria-describedby={fieldErrors.paymentMethod ? "payment-error" : undefined}>
          <legend className="display mb-3 text-3xl">Payment</legend>
          <p className="-mt-1 text-[0.95rem] text-stone">Choose how you would like to pay. Nothing is charged online.</p>
          {(
            [
              ["BANK_TRANSFER", "Bank transfer", "We confirm your order and total first, then you transfer."],
              ["CASH", "Cash", "Pay in cash, as agreed when we confirm your order."],
            ] as const
          ).map(([value, title, detail]) => (
            <label
              key={value}
              className="flex min-h-14 cursor-pointer items-start gap-3 rounded-md border border-line bg-white px-4 py-3 has-[:checked]:border-forest has-[:checked]:ring-2 has-[:checked]:ring-forest/30"
            >
              <input
                type="radio"
                name="paymentMethod"
                value={value}
                checked={paymentMethod === value}
                onChange={() => setPaymentMethod(value)}
                className="mt-1 size-5 shrink-0 accent-forest"
              />
              <span className="flex flex-col">
                <span className="font-semibold">{title}</span>
                <span className="text-[0.95rem] text-stone">{detail}</span>
              </span>
            </label>
          ))}
          {fieldErrors.paymentMethod && (
            <p id="payment-error" className="text-[0.95rem] text-pepper">
              {fieldErrors.paymentMethod}
            </p>
          )}
        </fieldset>

        <Field
          name="instructions"
          label="Additional instructions (optional)"
          multiline
          required={false}
          error={fieldErrors.instructions}
        />
      </div>

      <section aria-labelledby="checkout-summary" className="flex flex-col gap-4 rounded-lg bg-cream p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 id="checkout-summary" className="text-3xl">
          Your order
        </h2>
        <ul className="flex flex-col divide-y divide-line">
          {summary.lines.map((line) => (
            <li key={line.productId} className="flex items-baseline justify-between gap-4 py-3">
              <span>
                <span className="font-semibold">{line.product?.name ?? "Unavailable product"}</span>
                <br />
                <span className="figures text-[0.95rem] text-stone">
                  {line.product
                    ? `${formatQuantity(line.quantity, line.product.unit)} × ${formatNaira(line.product.unitPrice)}`
                    : "No longer sold"}
                </span>
              </span>
              <span className="figures font-semibold">{line.lineTotal !== null ? formatNaira(line.lineTotal) : "–"}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2 border-t-2 border-ink pt-3">
          <div className="flex items-baseline justify-between">
            <dt>Products subtotal</dt>
            <dd className="display figures text-[1.9rem]">{formatNaira(summary.subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between text-stone">
            <dt>Delivery</dt>
            <dd>Agreed with you</dd>
          </div>
        </dl>
        <p className="text-[0.95rem] text-stone">
          Delivery arrangements and any delivery cost are agreed with you based on your location. We confirm the
          final total before you pay.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-13 items-center justify-center gap-2 rounded-md bg-pepper px-6 text-[1.05rem] font-semibold text-white hover:bg-pepper-deep disabled:cursor-wait disabled:opacity-80"
        >
          {submitting && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
          {submitting ? "Placing order…" : "Place order"}
        </button>
        <Link href="/cart" className="text-center text-[0.95rem] underline underline-offset-4">
          Edit cart
        </Link>
      </section>
    </form>
  );
}

function Field({
  name,
  label,
  hint,
  error,
  multiline = false,
  required = true,
  type = "text",
  autoComplete,
  inputMode,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  inputMode?: "tel" | "text";
}) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  const shared = {
    id,
    name,
    required,
    autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className:
      "w-full rounded-md border border-line bg-white px-3.5 py-3 text-ink aria-[invalid]:border-pepper aria-[invalid]:ring-1 aria-[invalid]:ring-pepper",
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-1 text-[0.95rem] text-stone">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea {...shared} rows={3} maxLength={name === "instructions" ? 1000 : 300} />
      ) : (
        <input {...shared} type={type} inputMode={inputMode} maxLength={80} />
      )}
      {error && (
        <p id={`${id}-error`} className="text-[0.95rem] text-pepper">
          {error}
        </p>
      )}
    </div>
  );
}
