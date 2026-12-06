"use client";

import { useSyncExternalStore } from "react";

/**
 * The cart lives in the customer's browser and holds only product IDs and
 * quantities. Names, prices and availability are always read fresh from the
 * server, so a cart can never carry a stale price into an order.
 */
export interface CartItem {
  productId: string;
  quantity: number;
}

const STORAGE_KEY = "cart:v1";
const CHANGE_EVENT = "cart:change";
const EMPTY: readonly CartItem[] = Object.freeze([]);

let cachedRaw: string | null = null;
let cachedItems: readonly CartItem[] = EMPTY;

function sanitize(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const items: CartItem[] = [];
  for (const entry of value) {
    if (
      entry &&
      typeof entry.productId === "string" &&
      Number.isSafeInteger(entry.quantity) &&
      entry.quantity >= 1
    ) {
      items.push({ productId: entry.productId, quantity: entry.quantity });
    }
  }
  return items;
}

function read(): readonly CartItem[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY; // storage blocked (private mode, settings)
  }
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  try {
    cachedItems = raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    cachedItems = EMPTY;
  }
  return cachedItems;
}

function write(items: CartItem[]): void {
  try {
    if (items.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // If storage is unavailable the cart cannot persist; the UI still updates below.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** The cart, or null while rendering on the server / before the browser cart is read. */
export function useCart(): readonly CartItem[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** Number of different products in the cart. */
export function useCartCount(): number {
  return useCart()?.length ?? 0;
}

export function addToCart(productId: string, quantity: number): void {
  const items = [...read()];
  const existing = items.find((item) => item.productId === productId);
  if (existing) {
    items[items.indexOf(existing)] = { productId, quantity: existing.quantity + quantity };
  } else {
    items.push({ productId, quantity });
  }
  write(items);
}

export function setCartQuantity(productId: string, quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return;
  write(read().map((item) => (item.productId === productId ? { productId, quantity } : item)));
}

export function removeFromCart(productId: string): void {
  write(read().filter((item) => item.productId !== productId));
}

export function clearCart(): void {
  write([]);
}
