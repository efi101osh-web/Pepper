import "server-only";
import { AggregateField, Timestamp } from "firebase-admin/firestore";
import { requireAdmin } from "@/lib/auth/session";
import {
  orderFromDoc,
  privateSettingsFromData,
  productFromDoc,
  publicSettingsFromData,
} from "@/lib/data/converters";
import { ORDER_STATUS, type Order, type OrderStatus, type PrivateSettings, type Product, type PublicSettings } from "@/lib/domain/types";
import { adminDb } from "@/lib/firebase/admin";
import type { AlertSetup } from "@/lib/push/browser";
import { listDeviceIds } from "@/lib/push/devices";
import { pushKeys } from "@/lib/push/keys";

/**
 * Data for the dashboard. Every function checks the admin session itself,
 * so private data cannot be read by calling one of these from the wrong place.
 */

export interface DashboardStats {
  ordersByStatus: Record<OrderStatus, number>;
  totalOrders: number;
  paidSales: number;
  pendingPayments: { amount: number; orders: number };
  activeProducts: number;
  lowStockProducts: number;
  recentOrders: Order[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await requireAdmin();
  const db = adminDb();
  const orders = db.collection("orders");

  const [statusCounts, paid, pending, productsSnap, recentSnap] = await Promise.all([
    Promise.all(ORDER_STATUS.map((status) => orders.where("status", "==", status).count().get())),
    orders.where("salesBucket", "==", "PAID").aggregate({ total: AggregateField.sum("totalDue") }).get(),
    orders
      .where("salesBucket", "==", "PENDING")
      .aggregate({ total: AggregateField.sum("totalDue"), count: AggregateField.count() })
      .get(),
    db.collection("products").get(),
    orders.orderBy("createdAt", "desc").limit(5).get(),
  ]);

  const ordersByStatus = Object.fromEntries(
    ORDER_STATUS.map((status, i) => [status, statusCounts[i]!.data().count]),
  ) as Record<OrderStatus, number>;
  const products = productsSnap.docs.map(productFromDoc);

  return {
    ordersByStatus,
    totalOrders: Object.values(ordersByStatus).reduce((a, b) => a + b, 0),
    paidSales: paid.data().total ?? 0,
    pendingPayments: { amount: pending.data().total ?? 0, orders: pending.data().count },
    activeProducts: products.filter((p) => p.status === "ACTIVE").length,
    lowStockProducts: products.filter((p) => p.status === "ACTIVE" && p.availability === "LOW_STOCK").length,
    recentOrders: recentSnap.docs.map(orderFromDoc),
  };
}

export async function countNewOrders(): Promise<number> {
  await requireAdmin();
  const snap = await adminDb().collection("orders").where("status", "==", "NEW").count().get();
  return snap.data().count;
}

export const ORDERS_PAGE_SIZE = 25;

export async function listOrders(options: { status: OrderStatus | null; before: string | null }): Promise<{
  orders: Order[];
  nextBefore: string | null;
}> {
  await requireAdmin();
  let query = adminDb().collection("orders").orderBy("createdAt", "desc");
  if (options.status) query = adminDb().collection("orders").where("status", "==", options.status).orderBy("createdAt", "desc");
  if (options.before) {
    const date = new Date(options.before);
    if (!Number.isNaN(date.getTime())) query = query.startAfter(Timestamp.fromDate(date));
  }
  const snap = await query.limit(ORDERS_PAGE_SIZE + 1).get();
  const orders = snap.docs.slice(0, ORDERS_PAGE_SIZE).map(orderFromDoc);
  const hasMore = snap.docs.length > ORDERS_PAGE_SIZE;
  return { orders, nextBefore: hasMore ? orders[orders.length - 1]!.createdAt : null };
}

export async function getOrder(id: string): Promise<Order | null> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const doc = await adminDb().collection("orders").doc(id).get();
  return doc.exists ? orderFromDoc(doc) : null;
}

/** Finds an order by the reference a customer quotes, e.g. "261206-K7Q4". */
export async function findOrderIdByReference(reference: string): Promise<string | null> {
  await requireAdmin();
  const normalized = reference.trim().toUpperCase();
  if (!/^\d{6}-[2-9A-Z]{4}$/.test(normalized)) return null;
  const doc = await adminDb().collection("orderRefs").doc(normalized).get();
  return doc.exists ? String(doc.data()?.orderId ?? "") || null : null;
}

export async function listAllProducts(): Promise<Product[]> {
  await requireAdmin();
  const snap = await adminDb().collection("products").get();
  const rank = { ACTIVE: 0, INACTIVE: 1, ARCHIVED: 2 } as const;
  return snap.docs
    .map(productFromDoc)
    .sort((a, b) => rank[a.status] - rank[b.status] || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export async function getProductForEdit(id: string): Promise<Product | null> {
  await requireAdmin();
  if (!/^[a-z0-9-]{1,100}$/.test(id)) return null;
  const doc = await adminDb().collection("products").doc(id).get();
  return doc.exists ? productFromDoc(doc) : null;
}

export async function getSettingsForEdit(): Promise<{ public: PublicSettings; private: PrivateSettings }> {
  await requireAdmin();
  const [pub, priv] = await adminDb().getAll(
    adminDb().collection("settings").doc("public"),
    adminDb().collection("settings").doc("private"),
  );
  return { public: publicSettingsFromData(pub!.data()), private: privateSettingsFromData(priv!.data()) };
}

/** What the browser needs to show whether order alerts are on, and to turn them on. */
export async function getAlertSetup(): Promise<AlertSetup> {
  const admin = await requireAdmin();
  const [{ publicKey }, deviceIds] = await Promise.all([pushKeys(adminDb()), listDeviceIds(adminDb(), admin.uid)]);
  return { publicKey, deviceIds };
}
