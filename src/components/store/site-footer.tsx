import { getPublicSettings } from "@/lib/data/storefront";
import { SiteLink } from "./site-link";

export async function SiteFooter() {
  const settings = await getPublicSettings();
  return (
    <footer className="border-t border-line bg-cream text-ink">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="display text-2xl">{settings.businessName}</p>
          <p className="mt-2 max-w-sm text-stone">{settings.location}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2">
          <SiteLink href="/products" className="w-fit underline-offset-4 hover:underline">
            Products and prices
          </SiteLink>
          <SiteLink href="/#how-to-order" className="w-fit underline-offset-4 hover:underline">
            How ordering works
          </SiteLink>
          <SiteLink href="/cart" className="w-fit underline-offset-4 hover:underline">
            Your cart
          </SiteLink>
        </nav>
        <div className="flex flex-col gap-2 text-stone">
          <SiteLink href="/#contact" className="w-fit text-ink underline-offset-4 hover:underline">
            Contact
          </SiteLink>
          <p>We confirm every order with you before delivery or payment.</p>
        </div>
      </div>
    </footer>
  );
}
