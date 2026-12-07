import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/domain/order-status";
import type { OrderStatus, PaymentStatus } from "@/lib/domain/types";

/** Small, shared building blocks for the dashboard. Sized for thumbs: 48px targets. */

export function PageHeader({ title, action, children }: { title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[2.5rem]">{title}</h1>
        {action}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-white p-4 sm:p-5 ${className}`}>
      {title && <h2 className="mb-3 text-[1.6rem]">{title}</h2>}
      {children}
    </section>
  );
}

const BUTTON_BASE =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-60";
const BUTTON_TONE = {
  primary: "bg-forest text-cream hover:bg-forest-2",
  danger: "border border-pepper/50 bg-white text-pepper hover:bg-pepper hover:text-white",
  quiet: "border border-line bg-white text-ink hover:bg-cream",
} as const;

export function buttonClass(tone: keyof typeof BUTTON_TONE = "primary", extra = ""): string {
  return `${BUTTON_BASE} ${BUTTON_TONE[tone]} ${extra}`;
}

export function ButtonLink({ tone = "primary", className = "", ...props }: ComponentProps<typeof Link> & { tone?: keyof typeof BUTTON_TONE }) {
  return <Link {...props} className={buttonClass(tone, className)} />;
}

const ORDER_TONE: Record<OrderStatus, string> = {
  NEW: "bg-pepper text-white",
  AWAITING_CONFIRMATION: "bg-[#f3e2b8] text-[#5c3d00]",
  CONFIRMED: "bg-[#d8e8dc] text-forest",
  PROCESSING: "bg-[#d8e8dc] text-forest",
  COMPLETED: "bg-forest text-cream",
  CANCELLED: "bg-[#e7e5df] text-[#4a4a44]",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-[0.85rem] font-semibold ${ORDER_TONE[status]}`}>
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

const PAYMENT_TONE: Record<PaymentStatus, string> = {
  UNPAID: "border-[#c9c3b3] text-[#4a4a44]",
  PAYMENT_PENDING: "border-[#c79a3a] text-[#5c3d00]",
  PAID: "border-ok text-ok",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[0.85rem] font-semibold ${PAYMENT_TONE[status]}`}>
      {PAYMENT_STATUS_LABEL[status]}
    </span>
  );
}

/** The result of the last save. Replaced while saving, so a second save is as visible as the first. */
export function FormMessage({ state, pending }: { state: { ok: boolean; message: string } | null; pending: boolean }) {
  if (pending) {
    return (
      <p role="status" className="rounded-md bg-cream px-4 py-3 text-[0.95rem] text-stone">
        Saving…
      </p>
    );
  }
  if (!state?.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-md px-4 py-3 text-[0.95rem] ${state.ok ? "bg-[#e3efe6] text-ok" : "bg-[#f8e3e0] text-pepper"}`}
    >
      {state.message}
    </p>
  );
}

export const inputClass =
  "w-full rounded-md border border-line bg-white px-3.5 py-3 text-ink aria-[invalid]:border-pepper aria-[invalid]:ring-1 aria-[invalid]:ring-pepper disabled:bg-cream";

export function FieldLabel({ htmlFor, children, hint }: { htmlFor: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <label htmlFor={htmlFor} className="font-semibold">
        {children}
      </label>
      {hint && <p className="text-[0.9rem] text-stone">{hint}</p>}
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-[0.9rem] text-pepper">
      {message}
    </p>
  );
}
