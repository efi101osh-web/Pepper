import { after, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { dispatchOrderNotifications } from "@/lib/notifications/dispatch";
import { createOrder } from "@/lib/orders/create-order";
import { allowRequest } from "@/lib/security/rate-limit";
import { orderInputSchema, toFieldErrors, type OrderInput } from "@/lib/validation/order-input";
import { withTimeout } from "@/lib/with-timeout";

/**
 * At most 10 order attempts per connection every 10 minutes. Mobile networks
 * put many customers behind one address, and retries count, so not lower.
 */
const ORDER_LIMIT = 10;
const ORDER_WINDOW_MS = 10 * 60 * 1000;
/** Answer before the checkout page stops waiting (20 seconds). */
const DATABASE_LIMIT_MS = 12 * 1000;

function json(status: number, body: unknown) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const UNAVAILABLE = {
  error: "unavailable",
  message:
    "We couldn't confirm your order. Wait a moment and press Place order again. If the first attempt went through, you will not get a duplicate order.",
};

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json(415, { error: "unsupported", message: "Send the order as JSON." });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "invalid", message: "The order could not be read. Refresh the page and try again." });
  }

  const parsed = orderInputSchema.safeParse(body);
  if (!parsed.success) {
    return json(422, {
      error: "validation",
      message: "Check the highlighted details.",
      fieldErrors: toFieldErrors(parsed.error),
    });
  }

  try {
    // A late result is harmless: the order id comes from the customer's browser,
    // so trying again returns the same order instead of creating another.
    const result = await withTimeout(placeOrder(parsed.data), DATABASE_LIMIT_MS);
    if (result === "rate-limited") {
      return json(429, {
        error: "rate-limited",
        message: "Too many orders were sent from this connection. Wait a few minutes and try again.",
      });
    }

    if (!result.ok) {
      return json(409, {
        error: "items-changed",
        message: "Some items in your order changed. Review them and place your order again.",
        problems: result.problems,
      });
    }

    // Outside alerts run after the response; a failure there never affects the
    // saved order. Each channel sends once per order, so a retry is safe.
    after(() => dispatchOrderNotifications(result.orderId));
    return json(result.duplicate ? 200 : 201, { order: result.receipt });
  } catch (error) {
    console.error("Order could not be placed:", error instanceof Error ? error.message : "unknown error");
    return json(503, UNAVAILABLE);
  }
}

async function placeOrder(input: OrderInput) {
  if (!(await allowRequest("order", ORDER_LIMIT, ORDER_WINDOW_MS))) return "rate-limited" as const;
  return createOrder(adminDb(), input);
}
