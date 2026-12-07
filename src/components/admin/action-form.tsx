"use client";

import { startTransition, useEffect, useRef, type ComponentProps, type FormEvent } from "react";

/**
 * Runs a server action from a form without React's automatic form reset, so
 * what the owner typed stays in place when the server rejects a value.
 * Includes the pressed button's name and value, can ask for confirmation, and
 * moves focus to the first field the server rejected.
 */
export function ActionForm({
  action,
  confirmMessage,
  errors,
  ...props
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (formData: FormData) => void;
  confirmMessage?: string;
  errors?: Record<string, string>;
}) {
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (errors && Object.keys(errors).length > 0) {
      const field = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      field?.focus({ preventScroll: true });
      // Focusing alone does not scroll to a field that already has focus.
      field?.scrollIntoView({ block: "center" });
    }
  }, [errors]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => action(formData));
  }
  return <form {...props} ref={form} onSubmit={onSubmit} />;
}
