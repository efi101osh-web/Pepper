"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";

/**
 * Whole-number quantity with large +/− buttons for thumbs. Typing is allowed;
 * the value is only committed once it is a whole number at or above the minimum.
 */
export function QuantityInput({
  value,
  onChange,
  min = 1,
  unit,
  label,
  disabled = false,
  hideLabel = false,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  unit: string;
  label: string;
  disabled?: boolean;
  hideLabel?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? String(value);
  const parsed = Number(text);
  const invalid = draft !== null && (!Number.isInteger(parsed) || parsed < min);

  function commit(raw: string) {
    const next = Number(raw);
    if (Number.isInteger(next) && next >= min && next <= 100_000) {
      onChange(next);
      setDraft(null);
    }
  }

  function step(next: number) {
    // iPhones keep the box focused when a button is tapped, so drop any
    // half-typed number or it would hide the new quantity.
    setDraft(null);
    onChange(next);
  }

  const button =
    "grid size-11 shrink-0 place-items-center rounded-md border border-line bg-paper text-ink hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-[0.9rem] font-medium"}>
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={button}
          onClick={() => step(Math.max(min, value - 1))}
          disabled={disabled || value <= min}
          aria-label={`Decrease ${label.toLowerCase()}`}
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <div className="relative">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={text}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            onChange={(event) => {
              const raw = event.target.value.replace(/[^0-9]/g, "");
              setDraft(raw);
              commit(raw);
            }}
            onBlur={() => setDraft(null)}
            className="figures h-11 w-24 rounded-md border border-line bg-white pr-9 pl-3 text-right font-semibold text-ink aria-[invalid]:border-pepper disabled:bg-cream"
          />
          <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-stone">
            {unit}
          </span>
        </div>
        <button
          type="button"
          className={button}
          onClick={() => step(value + 1)}
          disabled={disabled}
          aria-label={`Increase ${label.toLowerCase()}`}
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
      {invalid && (
        <p id={`${id}-error`} className="text-[0.9rem] text-pepper">
          Enter a whole number of at least {min}.
        </p>
      )}
    </div>
  );
}
