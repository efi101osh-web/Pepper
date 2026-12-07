"use client";

import { Fragment, useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageUploadField } from "@/components/admin/image-upload-field";
import { buttonClass, FieldError, FormMessage, inputClass } from "@/components/admin/ui";
import { AVAILABILITY_LABEL } from "@/lib/domain/order-status";
import { AVAILABILITY, type Product } from "@/lib/domain/types";
import { addProduct, editProduct, type ProductFormState } from "./actions";

const AVAILABILITY_HELP = {
  AVAILABLE: "Customers can order it.",
  LOW_STOCK: "Customers can still order it; the website shows low stock.",
  UNAVAILABLE: "Shown on the website but cannot be ordered.",
} as const;

export function ProductForm({ product, uploadsEnabled }: { product: Product | null; uploadsEnabled: boolean }) {
  const [state, action, pending] = useActionState<ProductFormState, FormData>(product ? editProduct : addProduct, {
    ok: false,
    message: "",
    fieldErrors: {},
  });
  const errors = state.fieldErrors;
  const archived = product?.status === "ARCHIVED";

  function describedBy(field: string) {
    return errors[field] ? `${field}-error` : undefined;
  }

  return (
    <ActionForm action={action} errors={errors} className="flex flex-col gap-5">
      {product && <input type="hidden" name="id" value={product.id} />}
      {/*
        Keyed so the fields always show what is saved. Next keeps this page in
        the background, so without it a product marked unavailable from the list
        would still say Available here, and saving would put it back on sale.
      */}
      <Fragment key={product?.updatedAt}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="font-semibold">
            Name
          </label>
          <input
            id="name"
            name="name"
            defaultValue={product?.name}
            required
            maxLength={80}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("name")}
            className={inputClass}
          />
          <FieldError id="name-error" message={errors.name} />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="unitPrice" className="font-semibold">
              Price (₦)
            </label>
            <input
              id="unitPrice"
              name="unitPrice"
              inputMode="numeric"
              defaultValue={product?.unitPrice}
              required
              aria-invalid={errors.unitPrice ? true : undefined}
              aria-describedby={describedBy("unitPrice")}
              className={`${inputClass} figures h-14 text-[1.2rem] font-semibold`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="unit" className="font-semibold">
              Per
            </label>
            <input
              id="unit"
              name="unit"
              defaultValue={product?.unit ?? "kg"}
              required
              maxLength={12}
              aria-invalid={errors.unit ? true : undefined}
              className={`${inputClass} h-14`}
            />
          </div>
        </div>
        <FieldError id="unitPrice-error" message={errors.unitPrice ?? errors.unit} />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">Availability</legend>
          {AVAILABILITY.map((value) => (
            <label
              key={value}
              className="flex min-h-14 cursor-pointer items-start gap-3 rounded-md border border-line bg-white px-4 py-3 has-[:checked]:border-forest has-[:checked]:ring-2 has-[:checked]:ring-forest/30"
            >
              <input
                type="radio"
                name="availability"
                value={value}
                defaultChecked={(product?.availability ?? "AVAILABLE") === value}
                className="mt-1 size-5 shrink-0 accent-forest"
              />
              <span className="flex flex-col">
                <span className="font-semibold">{AVAILABILITY_LABEL[value]}</span>
                <span className="text-[0.9rem] text-stone">{AVAILABILITY_HELP[value]}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="description" className="font-semibold">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={1000}
            defaultValue={product?.description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={describedBy("description")}
            className={inputClass}
          />
          <FieldError id="description-error" message={errors.description} />
        </div>

        <ImageUploadField
          name="image"
          label="Photo"
          initial={product?.image ?? null}
          enabled={uploadsEnabled}
          error={errors.image}
          alt={product?.name ?? "Product photo"}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="minQuantity" className="font-semibold">
            Minimum order quantity
          </label>
          <input
            id="minQuantity"
            name="minQuantity"
            inputMode="numeric"
            defaultValue={product?.minQuantity ?? 1}
            required
            aria-invalid={errors.minQuantity ? true : undefined}
            aria-describedby={describedBy("minQuantity")}
            className={`${inputClass} figures w-32`}
          />
          <FieldError id="minQuantity-error" message={errors.minQuantity} />
        </div>

        {archived ? (
          <p className="rounded-md bg-cream px-4 py-3 text-stone">
            This product is archived and hidden from the website. Restore it below to sell it again.
          </p>
        ) : (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">Show on the website</legend>
            {(
              [
                ["yes", "On sale", "Listed on the website."],
                ["no", "Not on sale", "Hidden from the website, kept here for later."],
              ] as const
            ).map(([value, title, help]) => (
              <label
                key={value}
                className="flex min-h-14 cursor-pointer items-start gap-3 rounded-md border border-line bg-white px-4 py-3 has-[:checked]:border-forest has-[:checked]:ring-2 has-[:checked]:ring-forest/30"
              >
                <input
                  type="radio"
                  name="onSale"
                  value={value}
                  defaultChecked={(product ? product.status === "ACTIVE" : true) === (value === "yes")}
                  className="mt-1 size-5 shrink-0 accent-forest"
                />
                <span className="flex flex-col">
                  <span className="font-semibold">{title}</span>
                  <span className="text-[0.9rem] text-stone">{help}</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {archived && <input type="hidden" name="onSale" value="no" />}
      </Fragment>

      <div className="sticky bottom-20 z-10 -mx-4 flex flex-col gap-2 border-t border-line bg-[#f6f2e8]/95 px-4 py-3 backdrop-blur md:bottom-0">
        <FormMessage state={state} pending={pending} />
        <button type="submit" disabled={pending} className={buttonClass("primary", "w-full")}>
          {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
          {product ? "Save changes" : "Add product"}
        </button>
      </div>
    </ActionForm>
  );
}
