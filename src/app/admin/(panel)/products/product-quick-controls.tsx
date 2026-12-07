"use client";

import { useActionState } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { buttonClass } from "@/components/admin/ui";
import { AVAILABILITY_LABEL } from "@/lib/domain/order-status";
import { AVAILABILITY, type Availability } from "@/lib/domain/types";
import { archiveProduct, changeAvailability, type QuickActionState } from "./actions";

function QuickMessage({ state, pending }: { state: QuickActionState | null; pending: boolean }) {
  if (pending) return <p role="status" className="text-[0.9rem] text-stone">Saving…</p>;
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`text-[0.9rem] ${state.ok ? "text-ok" : "text-pepper"}`}>
      {state.message}
    </p>
  );
}

/** One tap to change what customers see: available, low stock or unavailable. */
export function AvailabilitySwitch({ id, name, availability }: { id: string; name: string; availability: Availability }) {
  const [state, action, pending] = useActionState<QuickActionState | null, FormData>(changeAvailability, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend className="sr-only">Availability of {name}</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {AVAILABILITY.map((option) => (
            <button
              key={option}
              type="submit"
              name="availability"
              value={option}
              disabled={pending}
              aria-pressed={availability === option}
              className={`min-h-12 rounded-md border px-1 text-[0.85rem] leading-tight font-semibold ${
                availability === option
                  ? option === "UNAVAILABLE"
                    ? "border-off bg-off text-white"
                    : option === "LOW_STOCK"
                      ? "border-low bg-low text-white"
                      : "border-ok bg-ok text-white"
                  : "border-line bg-white text-ink hover:border-forest"
              }`}
            >
              {AVAILABILITY_LABEL[option]}
            </button>
          ))}
        </div>
      </fieldset>
      <QuickMessage state={state} pending={pending} />
    </ActionForm>
  );
}

export function ArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [state, action, pending] = useActionState<QuickActionState | null, FormData>(archiveProduct, null);
  return (
    <ActionForm
      action={action}
      confirmMessage={archived ? undefined : "Archive this product? It will be hidden from the website. You can restore it later."}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="archived" value={archived ? "no" : "yes"} />
      <button type="submit" disabled={pending} className={buttonClass(archived ? "quiet" : "danger", "w-full")}>
        {archived ? "Restore product" : "Archive product"}
      </button>
      <QuickMessage state={state} pending={pending} />
    </ActionForm>
  );
}
