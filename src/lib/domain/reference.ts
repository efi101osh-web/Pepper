/** No 0/O or 1/I, so references can be read out over the phone. */
export const REFERENCE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

const lagosDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Order reference like "261206-K7Q4": the order date in Lagos plus a random
 * code. `randomIndex(n)` must return an integer in [0, n). Uniqueness is
 * enforced by the caller when the order is stored.
 */
export function generateOrderReference(date: Date, randomIndex: (n: number) => number): string {
  const parts = Object.fromEntries(lagosDate.formatToParts(date).map((p) => [p.type, p.value]));
  let code = "";
  for (let i = 0; i < 4; i++) code += REFERENCE_ALPHABET[randomIndex(REFERENCE_ALPHABET.length)];
  return `${parts.year}${parts.month}${parts.day}-${code}`;
}
