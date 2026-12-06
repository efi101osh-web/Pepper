/**
 * Deterministic number formatting: the same output on the server and in
 * every browser, so prices never flicker during hydration.
 */
function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatNaira(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}₦${groupThousands(Math.abs(Math.round(amount)))}`;
}

export function formatQuantity(quantity: number, unit: string): string {
  return `${groupThousands(quantity)} ${unit}`;
}

const lagosDateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** e.g. "6 Dec 2026, 14:05" in Lagos time. */
export function formatDateTime(iso: string): string {
  return lagosDateTime.format(new Date(iso));
}
