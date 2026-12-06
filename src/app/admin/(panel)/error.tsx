"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/admin/ui";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[2.5rem]">Could not load this page</h1>
      <p className="text-stone">
        The dashboard could not reach the database. Check your internet connection and try again. No order has been
        changed.
      </p>
      <button type="button" onClick={reset} className={buttonClass("primary", "w-full sm:w-auto")}>
        Try again
      </button>
    </div>
  );
}
