import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { countNewOrders } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/session";
import { getPublicSettings } from "@/lib/data/storefront";

async function AdminChrome({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [{ businessName }, newOrders] = await Promise.all([getPublicSettings(), countNewOrders()]);
  return (
    <>
      <header className="bg-forest text-cream">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/admin" className="display text-[1.5rem] leading-tight">
            {businessName}
          </Link>
          <Link href="/" target="_blank" className="inline-flex min-h-11 items-center gap-1.5 text-[0.9rem] text-cream/85 hover:text-cream">
            View website
            <ExternalLink aria-hidden className="size-4" />
          </Link>
          <div className="hidden w-full md:block">
            <AdminNav newOrders={newOrders} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-28 md:pb-12">{children}</main>
      <div className="md:hidden">
        <AdminNav newOrders={newOrders} />
      </div>
    </>
  );
}

function ChromeFallback() {
  return (
    <>
      <div className="h-16 bg-forest" />
      <div className="mx-auto w-full max-w-3xl px-4 pt-6">
        <div className="h-10 w-48 animate-pulse rounded bg-cream" />
        <div className="mt-6 h-64 animate-pulse rounded-lg bg-cream" />
      </div>
    </>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f2e8]">
      <Suspense fallback={<ChromeFallback />}>
        <AdminChrome>{children}</AdminChrome>
      </Suspense>
    </div>
  );
}
