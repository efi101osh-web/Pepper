import { PAYMENT_METHOD_LABEL } from "@/lib/domain/order-status";
import { formatPhoneForDisplay } from "@/lib/domain/phone";
import type { Order } from "@/lib/domain/types";
import { formatDateTime, formatNaira, formatQuantity } from "@/lib/format";

export interface OrderAlert {
  subject: string;
  /** Plain text, suitable for SMS, WhatsApp or an email body. */
  text: string;
}

/** The new-order alert sent to the owner on every configured channel. */
export function newOrderAlert(order: Order): OrderAlert {
  const lines = order.lines.map(
    (line) =>
      `${line.name}: ${formatQuantity(line.quantity, line.unit)} x ${formatNaira(line.unitPrice)} = ${formatNaira(line.lineTotal)}`,
  );
  const text = [
    `New order ${order.reference}`,
    `${order.customer.name}, ${formatPhoneForDisplay(order.customer.phone)}`,
    ...lines,
    `Subtotal: ${formatNaira(order.subtotal)} (delivery to be agreed)`,
    `Location: ${order.customer.location}`,
    `Payment: ${PAYMENT_METHOD_LABEL[order.payment.method]}`,
    `Placed: ${formatDateTime(order.createdAt)}`,
    ...(order.instructions ? [`Instructions: ${order.instructions}`] : []),
  ].join("\n");
  return { subject: `New order ${order.reference} – ${formatNaira(order.subtotal)}`, text };
}
