import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { FreshOnReturn } from "@/components/admin/fresh-on-return";
import { Panel } from "@/components/admin/ui";
import { getProductForEdit } from "@/lib/admin/queries";
import { cloudinaryConfig } from "@/lib/cloudinary/config";
import { ProductForm } from "../product-form";
import { ArchiveButton } from "../product-quick-controls";

export const metadata: Metadata = { title: "Edit product" };

async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const product = await getProductForEdit(id);
  if (!product) notFound();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[2.5rem]">{product.name}</h1>
        {product.status === "ACTIVE" && (
          <Link href={`/products/${product.id}`} target="_blank" className="inline-flex min-h-11 w-fit items-center gap-1.5 text-forest underline underline-offset-4">
            See it on the website <ExternalLink aria-hidden className="size-4" />
          </Link>
        )}
      </div>
      {query.created === "1" && (
        <p role="status" className="rounded-md bg-[#e3efe6] px-4 py-3 text-ok">
          Product added.
        </p>
      )}
      <FreshOnReturn>
        <ProductForm product={product} uploadsEnabled={cloudinaryConfig() !== null} />
      </FreshOnReturn>
      <Panel title={product.status === "ARCHIVED" ? "Restore" : "Archive"}>
        <p className="mb-3 text-stone">
          {product.status === "ARCHIVED"
            ? "Bring this product back. It returns as not on sale so you can check it first."
            : "Archiving hides the product from the website and this list. Past orders keep their details."}
        </p>
        <FreshOnReturn>
          <ArchiveButton id={product.id} archived={product.status === "ARCHIVED"} />
        </FreshOnReturn>
      </Panel>
    </div>
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex min-h-11 items-center gap-2 text-stone hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        All products
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-cream" />}>
        <EditProduct {...props} />
      </Suspense>
    </>
  );
}
