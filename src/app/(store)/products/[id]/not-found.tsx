import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-4 px-4 py-20 sm:px-6">
      <h1 className="text-5xl">This product is not on sale</h1>
      <p className="text-ink/80">It may have been removed or renamed. Current products and prices are on the products page.</p>
      <Link href="/products" className="inline-flex h-12 items-center rounded-md bg-forest px-6 font-semibold text-cream hover:bg-forest-2">
        See products and prices
      </Link>
    </div>
  );
}
