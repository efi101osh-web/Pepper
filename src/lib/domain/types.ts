/**
 * Core business types shared by the storefront, the admin dashboard and the
 * server. Money is always whole naira (integers) and dates crossing the
 * server/client boundary are ISO 8601 strings.
 */

export const AVAILABILITY = ["AVAILABLE", "LOW_STOCK", "UNAVAILABLE"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const PRODUCT_STATUS = ["ACTIVE", "INACTIVE", "ARCHIVED"] as const;
export type ProductStatus = (typeof PRODUCT_STATUS)[number];

export const ORDER_STATUS = [
  "NEW",
  "AWAITING_CONFIRMATION",
  "CONFIRMED",
  "PROCESSING",
  "COMPLETED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const PAYMENT_STATUS = ["UNPAID", "PAYMENT_PENDING", "PAID"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];

export const PAYMENT_METHOD = ["BANK_TRANSFER", "CASH"] as const;
export type PaymentMethod = (typeof PAYMENT_METHOD)[number];

/** Which money total an order counts towards on the dashboard. */
export type SalesBucket = "PAID" | "PENDING" | "NONE";

export interface StoredImage {
  url: string;
  publicId: string;
  width: number | null;
  height: number | null;
}

export interface Product {
  /** Document ID, also used as the URL slug. Fixed when the product is created. */
  id: string;
  name: string;
  description: string;
  /** Whole naira per unit. */
  unitPrice: number;
  /** Measurement unit label, e.g. "kg". */
  unit: string;
  /** Smallest quantity a customer can order, in whole units. */
  minQuantity: number;
  availability: Availability;
  status: ProductStatus;
  image: StoredImage | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderLine {
  productId: string;
  /** Snapshots taken when the order was placed. Later product edits never change them. */
  name: string;
  description: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderHistoryEntry {
  at: string;
  /** "customer" for the original submission, otherwise the admin's email. */
  by: string;
  action: string;
  note: string | null;
}

export interface Order {
  id: string;
  reference: string;
  status: OrderStatus;
  customer: {
    name: string;
    /** E.164, e.g. +2348012345678 */
    phone: string;
    location: string;
  };
  instructions: string;
  lines: OrderLine[];
  subtotal: number;
  delivery: {
    arrangement: string;
    /** Amount the customer pays the business for delivery. Null until agreed. */
    fee: number | null;
  };
  /** subtotal + agreed delivery fee */
  totalDue: number;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    paidAt: string | null;
  };
  salesBucket: SalesBucket;
  createdAt: string;
  updatedAt: string;
  history: OrderHistoryEntry[];
}

/** Business information anyone may see. */
export interface PublicSettings {
  businessName: string;
  /** Home page headline. */
  tagline: string;
  description: string;
  /** Home page note on flavour and heat. */
  flavourNote: string;
  /** Shown after ordering, e.g. bank details. Empty means "we'll tell you when we confirm". */
  paymentInstructions: string;
  location: string;
  /** Public contact details. Empty string means "not shown". */
  phone: string;
  whatsapp: string;
  email: string;
  logo: StoredImage | null;
  heroImage: StoredImage | null;
  updatedAt: string;
}

/** Owner-only configuration. Never sent to the storefront. */
export interface PrivateSettings {
  notificationPhone: string;
  notificationEmail: string;
  updatedAt: string;
}
