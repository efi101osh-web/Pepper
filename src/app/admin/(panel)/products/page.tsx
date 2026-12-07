import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { FreshOnReturn } from "@/components/admin/fresh-on-return";
import { ButtonLink, Panel } from "@/components/admin/ui";
import { listAllProducts } from "@/lib/admin/queries";
import { formatNaira } from "@/lib/format";
import { AvailabilitySwitch } from "./product-quick-controls";

export const metadata: Metadata = { title: "Products" };

async function ProductList() {
  const products = await listAllProducts();
  const visible = products.filter((p) => p.status !== "ARCHIVED");
  const archived = products.filter((p) => p.status === "ARCHIVED");

  return (
    <div className="flex flex-col gap-4">
      {visible.length === 0 && <p className="text-stone">No products yet. Add your first product to start selling.</p>}
      {visible.map((product) => (
        <Panel key={product.id}>
          <Link href={`/admin/products/${product.id}`} className="-m-1 mb-3 flex items-center gap-3 rounded-md p-1 hover:bg-cream/60">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="display text-[1.6rem] leading-tight">{product.name}</span>
              <span className="figures text-[1.05rem]">
                {formatNaira(product.unitPrice)} <span className="text-stone">per {product.unit}</span>
              </span>
              {product.status === "INACTIVE" && <span className="text-[0.9rem] font-semibold text-stone">Not on sale</span>}
            </div>
            <span className="inline-flex items-center gap-1 text-[0.9rem] font-semibold text-forest">
              Edit
              <ChevronRight aria-hidden className="size-4" />
            </span>
          </Link>
          <FreshOnReturn>
            <AvailabilitySwitch id={product.id} name={product.name} availability={product.availability} />
          </FreshOnReturn>
        </Panel>
      ))}

      {archived.length > 0 && (
        <details className="rounded-lg border border-line bg-white p-4">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">Archived ({archived.length})</summary>
          <ul className="mt-2 divide-y divide-line">
            {archived.map((product) => (
              <li key={product.id}>
                <Link href={`/admin/products/${product.id}`} className="flex min-h-12 items-center justify-between gap-3 hover:underline">
                  {product.name}
                  <ChevronRight aria-hidden className="size-4 text-stone" />
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-[2.5rem]">Products</h1>
        <ButtonLink href="/admin/products/new">
          <Plus aria-hidden className="size-5" />
          Add
        </ButtonLink>
      </div>
      <p className="-mt-3 mb-5 text-stone">Tap an availability to change it on the website straight away.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-cream" />}>
        <ProductList />
      </Suspense>
    </>
  );
}
