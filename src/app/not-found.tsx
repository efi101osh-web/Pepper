import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-5 px-4 py-20 sm:px-6">
      <h1 className="text-[3.25rem] leading-[0.95]">Page not found</h1>
      <p className="text-[1.1rem] text-ink/85">The page you opened does not exist. It may have moved.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/products" className="inline-flex h-12 items-center rounded-md bg-forest px-6 font-semibold text-cream hover:bg-forest-2">
          See products and prices
        </Link>
        <Link href="/" className="inline-flex h-12 items-center rounded-md px-4 font-semibold underline underline-offset-4">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
