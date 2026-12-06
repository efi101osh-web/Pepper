"use client";

import type { OrderReceipt } from "@/lib/orders/create-order";

/**
 * Per-tab checkout state kept in sessionStorage:
 * - the idempotency key for the current checkout attempt, so a resend after
 *   a timeout or a refresh can never create a second order;
 * - the last placed order, so the confirmation survives a page refresh.
 */
const KEY_STORAGE = "checkout:key";
const RECEIPT_STORAGE = "order:last";

export interface StoredReceipt extends OrderReceipt {
  customerName: string;
  customerPhone: string;
}

export function checkoutKey(): string {
  try {
    const existing = sessionStorage.getItem(KEY_STORAGE);
    if (existing) return existing;
    const key = crypto.randomUUID();
    sessionStorage.setItem(KEY_STORAGE, key);
    return key;
  } catch {
    return crypto.randomUUID();
  }
}

export function finishCheckout(receipt: StoredReceipt): void {
  try {
    sessionStorage.removeItem(KEY_STORAGE);
    sessionStorage.setItem(RECEIPT_STORAGE, JSON.stringify(receipt));
  } catch {
    // The confirmation page explains if it cannot find the receipt.
  }
}

let snapshotRaw: string | null | undefined = undefined;
let snapshot: { receipt: StoredReceipt | null } = { receipt: null };

/**
 * The last placed order, as a stable object for useSyncExternalStore: the
 * same object is returned until the stored receipt actually changes.
 */
export function lastReceiptSnapshot(): { receipt: StoredReceipt | null } {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(RECEIPT_STORAGE);
  } catch {
    raw = null;
  }
  if (raw !== snapshotRaw) {
    snapshotRaw = raw;
    try {
      snapshot = { receipt: raw ? (JSON.parse(raw) as StoredReceipt) : null };
    } catch {
      snapshot = { receipt: null };
    }
  }
  return snapshot;
}
