"use client";

import { Fragment, useActionState, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { buttonClass, FormMessage, inputClass } from "@/components/admin/ui";
import { nextStatuses, ORDER_STATUS_ACTION, PAYMENT_STATUS_LABEL } from "@/lib/domain/order-status";
import { PAYMENT_STATUS, type OrderStatus, type PaymentStatus } from "@/lib/domain/types";
import { saveDelivery, setOrderStatus, setPaymentStatus, type ActionState } from "../actions";

export function StatusControls({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(setOrderStatus, null);
  const options = nextStatuses(status);
  const forward = options.filter((s) => s !== "CANCELLED");
  const canCancel = options.includes("CANCELLED");

  return (
    <div className="flex flex-col gap-3">
      <FormMessage state={state} pending={pending} />
      {forward.map((to, index) => (
        <ActionForm key={to} action={action}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value={to} />
          <button type="submit" disabled={pending} className={buttonClass(index === 0 ? "primary" : "quiet", "w-full")}>
            {status === "COMPLETED" || status === "CANCELLED" ? "Reopen order" : ORDER_STATUS_ACTION[to]}
          </button>
        </ActionForm>
      ))}
      {/* Keyed so the confirmation closes whenever the order moves to another status. */}
      {canCancel && <CancelControls key={status} orderId={orderId} status={status} action={action} pending={pending} />}
    </div>
  );
}

function CancelControls({
  orderId,
  status,
  action,
  pending,
}: {
  orderId: string;
  status: OrderStatus;
  action: (formData: FormData) => void;
  pending: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} disabled={pending} className={buttonClass("danger", "w-full")}>
        {status === "NEW" || status === "AWAITING_CONFIRMATION" ? "Decline order" : "Cancel order"}
      </button>
    );
  }

  return (
    <ActionForm action={action} className="flex flex-col gap-3 rounded-md border border-pepper/40 bg-[#fdf3f1] p-3">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="to" value="CANCELLED" />
      <label htmlFor="cancel-note" className="font-semibold">
        Reason for cancelling (optional)
      </label>
      <input id="cancel-note" name="note" maxLength={500} className={inputClass} />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirming(false)} className={buttonClass("quiet")}>
          Keep order
        </button>
        <button type="submit" disabled={pending} className={buttonClass("danger")}>
          Cancel order
        </button>
      </div>
    </ActionForm>
  );
}

export function PaymentControls({ orderId, status }: { orderId: string; status: PaymentStatus }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(setPaymentStatus, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">Payment status</legend>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_STATUS.map((option) => (
            <button
              key={option}
              type="submit"
              name="status"
              value={option}
              disabled={pending}
              aria-pressed={status === option}
              className={`min-h-12 rounded-md border px-2 text-[0.9rem] font-semibold ${
                status === option ? "border-forest bg-forest text-cream" : "border-line bg-white text-ink hover:border-forest"
              }`}
            >
              {PAYMENT_STATUS_LABEL[option]}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="text-[0.9rem] text-stone">Only mark an order paid after you have checked the money has arrived.</p>
      <FormMessage state={state} pending={pending} />
    </ActionForm>
  );
}

export function DeliveryForm({ orderId, arrangement, fee }: { orderId: string; arrangement: string; fee: number | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveDelivery, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="orderId" value={orderId} />
      {/* Keyed so the fields always show what is saved, even on a page Next kept in the background. */}
      <Fragment key={`${fee}:${arrangement}`}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="arrangement" className="font-semibold">
            Delivery arrangement
          </label>
          <textarea
            id="arrangement"
            name="arrangement"
            rows={3}
            maxLength={1000}
            defaultValue={arrangement}
            placeholder="For example: rider delivers Tuesday afternoon, customer pays rider"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="fee" className="font-semibold">
            Delivery fee the customer pays you (₦)
          </label>
          <p className="text-[0.9rem] text-stone">Leave empty if there is no fee, or if the customer pays the rider directly.</p>
          <input
            id="fee"
            name="fee"
            inputMode="numeric"
            defaultValue={fee ?? ""}
            autoComplete="off"
            className={`${inputClass} figures`}
          />
        </div>
      </Fragment>
      <FormMessage state={state} pending={pending} />
      <button type="submit" disabled={pending} className={buttonClass("primary")}>
        {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
        Save delivery details
      </button>
    </ActionForm>
  );
}
