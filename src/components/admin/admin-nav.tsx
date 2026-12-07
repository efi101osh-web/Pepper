"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ReceiptText, Settings } from "lucide-react";
import { repeatTarget } from "@/lib/repeat-target";

const ITEMS = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", Icon: ReceiptText, exact: false },
  { href: "/admin/products", label: "Products", Icon: Package, exact: false },
  { href: "/admin/settings", label: "Settings", Icon: Settings, exact: false },
] as const;

/** Bottom tab bar on phones, a plain row of tabs on wider screens. */
export function AdminNav({ newOrders }: { newOrders: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Dashboard"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:bg-transparent md:pb-0"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4 md:flex md:gap-1">
        {ITEMS.map(({ href, label, Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  // Tapping the current tab reloads its data; also go back to the top.
                  if (repeatTarget(event.currentTarget.href, window.location.href) === "") window.scrollTo(0, 0);
                }}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.8rem] font-semibold md:min-h-11 md:flex-row md:gap-2 md:rounded-md md:px-4 md:text-[0.95rem] ${
                  active ? "text-forest md:bg-forest md:text-cream" : "text-stone hover:text-ink md:text-cream/80 md:hover:bg-forest-2 md:hover:text-cream"
                }`}
              >
                <Icon aria-hidden className="size-6 md:size-5" strokeWidth={active ? 2.25 : 1.75} />
                {label}
                {href === "/admin/orders" && newOrders > 0 && (
                  <span className="absolute top-2 left-1/2 ml-2 grid min-w-5 place-items-center rounded-full bg-pepper px-1 text-[0.75rem] leading-5 text-white md:static md:ml-0">
                    {newOrders}
                    <span className="sr-only"> new</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
