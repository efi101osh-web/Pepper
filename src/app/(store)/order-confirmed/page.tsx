import type { Metadata } from "next";
import { OrderConfirmation } from "@/components/store/order-confirmation";
import { getPublicSettings } from "@/lib/data/storefront";

export const metadata: Metadata = {
  title: "Order received",
  robots: { index: false },
};

export default async function OrderConfirmedPage() {
  const { phone, whatsapp, paymentInstructions, businessName } = await getPublicSettings();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <OrderConfirmation settings={{ phone, whatsapp, paymentInstructions, businessName }} />
    </div>
  );
}
