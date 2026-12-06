import { CircleCheck, CircleSlash, TriangleAlert } from "lucide-react";
import { AVAILABILITY_LABEL } from "@/lib/domain/order-status";
import type { Availability } from "@/lib/domain/types";

const STYLE: Record<Availability, { className: string; Icon: typeof CircleCheck }> = {
  AVAILABLE: { className: "text-ok", Icon: CircleCheck },
  LOW_STOCK: { className: "text-low", Icon: TriangleAlert },
  UNAVAILABLE: { className: "text-off", Icon: CircleSlash },
};

/** Availability in words and an icon, never colour alone. */
export function AvailabilityBadge({ availability, className = "" }: { availability: Availability; className?: string }) {
  const { className: tone, Icon } = STYLE[availability];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[0.9rem] font-medium ${tone} ${className}`}>
      <Icon aria-hidden className="size-4" strokeWidth={2} />
      {AVAILABILITY_LABEL[availability]}
    </span>
  );
}
