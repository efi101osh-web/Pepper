import Image from "next/image";
import Link from "next/link";
import { Flame, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PriceBoard } from "@/components/store/price-board";
import { ProductFeature } from "@/components/store/product-feature";
import { SiteLink } from "@/components/store/site-link";
import { getActiveProducts, getPublicSettings } from "@/lib/data/storefront";
import { normalizePhone, formatPhoneForDisplay, whatsappLink } from "@/lib/domain/phone";

const STEPS = [
  {
    title: "Choose your pepper",
    body: "Pick a product and how many kilograms you need, from 1 kg up to bulk quantities.",
  },
  {
    title: "Send your order",
    body: "Give your name, phone number and location. There is no account to create.",
  },
  {
    title: "We confirm with you",
    body: "We contact you to confirm the order, how it reaches you, and any delivery cost for your location.",
  },
  {
    title: "Pay as agreed",
    body: "Pay by bank transfer or in cash. Nothing is charged online.",
  },
] as const;

export default async function HomePage() {
  const [settings, products] = await Promise.all([getPublicSettings(), getActiveProducts()]);
  const phone = settings.phone ? normalizePhone(settings.phone) : null;
  const whatsapp = settings.whatsapp ? normalizePhone(settings.whatsapp) : null;

  return (
    <>
      <section className="bg-forest text-cream">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-14 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-end md:pt-20 md:pb-20">
          <div className="flex flex-col gap-6">
            <h1 className="text-[clamp(3.25rem,11vw,6.5rem)] leading-[0.9] tracking-[-0.01em]">
              {settings.tagline || settings.businessName}
            </h1>
            {settings.description && (
              <p className="max-w-xl text-[1.1rem] leading-relaxed text-cream/85">{settings.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-flex h-12 items-center rounded-md bg-pepper px-6 font-semibold text-white hover:bg-pepper-deep"
              >
                Shop now
              </Link>
              <SiteLink
                href="#how-to-order"
                className="inline-flex h-12 items-center rounded-md px-4 font-semibold text-cream underline decoration-cream/40 underline-offset-4 hover:decoration-cream"
              >
                How ordering works
              </SiteLink>
            </div>
          </div>
          <PriceBoard products={products} />
        </div>
      </section>

      {settings.heroImage && (
        <div className="relative aspect-[21/9] max-h-[32rem] w-full bg-forest-2">
          <Image src={settings.heroImage.url} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      )}

      <section aria-labelledby="products-title" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <h2 id="products-title" className="text-[2.75rem]">
          Order by the kilogram
        </h2>
        {products.length > 0 ? (
          <div>
            {products.map((product, index) => (
              <ProductFeature
                key={product.id}
                product={product}
                headingLevel="h3"
                priority={index === 0 && !settings.heroImage}
              />
            ))}
          </div>
        ) : (
          <p className="py-10 text-stone">There are no products on sale right now. Please check back soon.</p>
        )}
      </section>

      {settings.flavourNote && (
        <section aria-labelledby="flavour-title" className="bg-pepper text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-12 sm:px-6 md:flex-row md:items-start md:gap-12">
            <h2 id="flavour-title" className="flex shrink-0 items-center gap-3 text-[2.5rem] md:w-80">
              <Flame aria-hidden className="size-9" strokeWidth={1.75} />
              Heat and flavour
            </h2>
            <p className="max-w-2xl text-[1.15rem] leading-relaxed text-white/95">{settings.flavourNote}</p>
          </div>
        </section>
      )}

      <section id="how-to-order" aria-labelledby="how-title" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="how-title" className="text-[2.75rem]">
          How ordering works
        </h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-2 border-t-2 border-ink pt-4">
              <span aria-hidden className="display figures text-5xl text-pepper">
                {index + 1}
              </span>
              <h3 className="text-[1.6rem]">{step.title}</h3>
              <p className="text-ink/80">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 max-w-3xl text-[1.05rem] text-ink/85">
          We sell to individuals and households, restaurants, food vendors, retailers, wholesalers and bulk buyers.
        </p>
      </section>

      <section id="contact" aria-labelledby="contact-title" className="bg-forest text-cream">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 id="contact-title" className="text-[2.75rem]">
              Contact
            </h2>
            <p className="max-w-md text-cream/85">
              The quickest way to buy is to place an order on this site. We will get in touch to confirm it.
            </p>
          </div>
          <ul className="flex flex-col gap-4 text-[1.05rem]">
            <li className="flex items-start gap-3">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0" />
              <span>{settings.location}</span>
            </li>
            {phone && (
              <li className="flex items-start gap-3">
                <Phone aria-hidden className="mt-0.5 size-5 shrink-0" />
                <a href={`tel:${phone}`} className="underline underline-offset-4">
                  {formatPhoneForDisplay(phone)}
                </a>
              </li>
            )}
            {whatsapp && (
              <li className="flex items-start gap-3">
                <MessageCircle aria-hidden className="mt-0.5 size-5 shrink-0" />
                <a href={whatsappLink(whatsapp)} className="underline underline-offset-4" rel="noopener" target="_blank">
                  WhatsApp {formatPhoneForDisplay(whatsapp)}
                </a>
              </li>
            )}
            {settings.email && (
              <li className="flex items-start gap-3">
                <Mail aria-hidden className="mt-0.5 size-5 shrink-0" />
                <a href={`mailto:${settings.email}`} className="underline underline-offset-4">
                  {settings.email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </section>
    </>
  );
}
