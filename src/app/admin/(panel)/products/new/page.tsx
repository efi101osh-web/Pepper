import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { FreshOnReturn } from "@/components/admin/fresh-on-return";
import { requireAdmin } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary/config";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Add product" };

async function NewProduct() {
  await requireAdmin();
  return (
    <FreshOnReturn>
      <ProductForm product={null} uploadsEnabled={cloudinaryConfig() !== null} />
    </FreshOnReturn>
  );
}

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex min-h-11 items-center gap-2 text-stone hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        All products
      </Link>
      <h1 className="mb-6 text-[2.5rem]">Add product</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-cream" />}>
        <NewProduct />
      </Suspense>
    </>
  );
}
