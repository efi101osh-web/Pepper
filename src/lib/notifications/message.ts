import { PAYMENT_METHOD_LABEL } from "@/lib/domain/order-status";
import { formatPhoneForDisplay } from "@/lib/domain/phone";
import type { Order } from "@/lib/domain/types";
import { formatDateTime, formatNaira, formatQuantity } from "@/lib/format";
import type { DeviceAlert } from "@/lib/push/send";

export interface OrderAlert {
  subject: string;
  /** Plain text, suitable for SMS, WhatsApp or an email body. */
  text: string;
  /** The short version that appears on a phone's screen. */
  device: DeviceAlert;
}

const MAX_DEVICE_BODY = 300;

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

  const items = order.lines.map((line) => `${formatQuantity(line.quantity, line.unit)} ${line.name}`).join(", ");
  const device: DeviceAlert = {
    title: `New order: ${formatNaira(order.subtotal)}`,
    // No phone number or address: this can be read on a locked phone.
    body: `${order.customer.name}\n${items}`.slice(0, MAX_DEVICE_BODY),
    path: `/admin/orders/${order.id}`,
    tag: order.id,
  };

  return { subject: `New order ${order.reference} – ${formatNaira(order.subtotal)}`, text, device };
}
