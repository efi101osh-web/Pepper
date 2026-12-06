"use client";

import { useEffect } from "react";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-20 sm:px-6">
      <h1 className="text-[3rem] leading-[0.95]">This page did not load</h1>
      <p className="text-[1.1rem] text-ink/85">
        Something went wrong on our side. Your cart is saved on this device, so nothing you added is lost.
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex h-12 w-fit items-center rounded-md bg-forest px-6 font-semibold text-cream hover:bg-forest-2"
      >
        Try again
      </button>
    </section>
  );
}
