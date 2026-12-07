import Image from "next/image";
import { getPublicSettings } from "@/lib/data/storefront";
import { CartLink } from "./cart-link";
import { SiteLink } from "./site-link";

export async function SiteHeader() {
  const { businessName, logo } = await getPublicSettings();
  return (
    <header className="sticky top-0 z-30 bg-forest text-cream">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:rounded-md focus:bg-cream focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <SiteLink href="/" className="display flex min-w-0 items-center gap-2.5 text-[1.4rem] leading-none min-[360px]:text-[1.65rem] tracking-tight">
          {logo && (
            <Image src={logo.url} alt="" width={36} height={36} className="size-9 shrink-0 rounded-sm bg-cream object-contain" />
          )}
          <span className="truncate">{businessName}</span>
        </SiteLink>
        <nav aria-label="Main" className="flex items-center gap-1 text-[0.95rem]">
          <SiteLink href="/products" className="inline-flex h-11 items-center rounded-md px-2 hover:bg-forest-2 sm:px-3">
            Products
          </SiteLink>
          <SiteLink href="/#how-to-order" className="hidden h-11 items-center rounded-md px-3 hover:bg-forest-2 md:inline-flex">
            How ordering works
          </SiteLink>
          <SiteLink href="/#contact" className="hidden h-11 items-center rounded-md px-3 hover:bg-forest-2 md:inline-flex">
            Contact
          </SiteLink>
          <CartLink />
        </nav>
      </div>
    </header>
  );
}
