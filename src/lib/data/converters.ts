import "server-only";
import { Timestamp, type DocumentData, type DocumentSnapshot } from "firebase-admin/firestore";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/config/defaults";
import {
  AVAILABILITY,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PRODUCT_STATUS,
  type Order,
  type OrderHistoryEntry,
  type OrderLine,
  type PrivateSettings,
  type Product,
  type PublicSettings,
  type StoredImage,
} from "@/lib/domain/types";

/**
 * Firestore documents become plain, serialisable objects here. Unexpected or
 * missing values fall back to safe defaults rather than crashing a page.
 */

export function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return new Date(0).toISOString();
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function int(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isSafeInteger(value) ? value : fallback;
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function image(value: unknown): StoredImage | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.url !== "string" || typeof v.publicId !== "string") return null;
  return {
    url: v.url,
    publicId: v.publicId,
    width: typeof v.width === "number" ? v.width : null,
    height: typeof v.height === "number" ? v.height : null,
  };
}

export function productFromDoc(doc: DocumentSnapshot): Product {
  const d = doc.data() ?? {};
  return {
    id: doc.id,
    name: str(d.name, doc.id),
    description: str(d.description),
    unitPrice: int(d.unitPrice),
    unit: str(d.unit, "kg"),
    minQuantity: Math.max(1, int(d.minQuantity, 1)),
    availability: oneOf(AVAILABILITY, d.availability, "UNAVAILABLE"),
    status: oneOf(PRODUCT_STATUS, d.status, "INACTIVE"),
    image: image(d.image),
    sortOrder: int(d.sortOrder),
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  };
}

function lineFromData(d: DocumentData): OrderLine {
  return {
    productId: str(d.productId),
    name: str(d.name),
    description: str(d.description),
    unit: str(d.unit, "kg"),
    unitPrice: int(d.unitPrice),
    quantity: int(d.quantity),
    lineTotal: int(d.lineTotal),
  };
}

function historyFromData(d: DocumentData): OrderHistoryEntry {
  return { at: toIso(d.at), by: str(d.by), action: str(d.action), note: typeof d.note === "string" ? d.note : null };
}

export function orderFromDoc(doc: DocumentSnapshot): Order {
  const d = doc.data() ?? {};
  const customer = d.customer ?? {};
  const delivery = d.delivery ?? {};
  const payment = d.payment ?? {};
  return {
    id: doc.id,
    reference: str(d.reference),
    status: oneOf(ORDER_STATUS, d.status, "NEW"),
    customer: { name: str(customer.name), phone: str(customer.phone), location: str(customer.location) },
    instructions: str(d.instructions),
    lines: Array.isArray(d.lines) ? d.lines.map(lineFromData) : [],
    subtotal: int(d.subtotal),
    delivery: {
      arrangement: str(delivery.arrangement),
      fee: typeof delivery.fee === "number" ? delivery.fee : null,
    },
    totalDue: int(d.totalDue),
    payment: {
      method: oneOf(PAYMENT_METHOD, payment.method, "CASH"),
      status: oneOf(PAYMENT_STATUS, payment.status, "UNPAID"),
      paidAt: payment.paidAt ? toIso(payment.paidAt) : null,
    },
    salesBucket: oneOf(["PAID", "PENDING", "NONE"] as const, d.salesBucket, "PENDING"),
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
    history: Array.isArray(d.history) ? d.history.map(historyFromData) : [],
  };
}

export function publicSettingsFromData(d: DocumentData | undefined): PublicSettings {
  const s = d ?? {};
  return {
    businessName: str(s.businessName, DEFAULT_PUBLIC_SETTINGS.businessName) || DEFAULT_PUBLIC_SETTINGS.businessName,
    tagline: str(s.tagline, DEFAULT_PUBLIC_SETTINGS.tagline),
    description: str(s.description, DEFAULT_PUBLIC_SETTINGS.description),
    flavourNote: str(s.flavourNote, DEFAULT_PUBLIC_SETTINGS.flavourNote),
    paymentInstructions: str(s.paymentInstructions),
    location: str(s.location, DEFAULT_PUBLIC_SETTINGS.location),
    phone: str(s.phone),
    whatsapp: str(s.whatsapp),
    email: str(s.email),
    logo: image(s.logo),
    heroImage: image(s.heroImage),
    updatedAt: toIso(s.updatedAt),
  };
}

export function privateSettingsFromData(d: DocumentData | undefined): PrivateSettings {
  const s = d ?? {};
  return {
    notificationPhone: str(s.notificationPhone),
    notificationEmail: str(s.notificationEmail),
    updatedAt: toIso(s.updatedAt),
  };
}
