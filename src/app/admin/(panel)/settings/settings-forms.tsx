"use client";

import { Fragment, useActionState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageUploadField } from "@/components/admin/image-upload-field";
import { buttonClass, FieldError, FormMessage, inputClass } from "@/components/admin/ui";
import { formatPhoneForDisplay } from "@/lib/domain/phone";
import type { PrivateSettings, PublicSettings } from "@/lib/domain/types";
import { updateBusinessSettings, updateNotificationSettings, type SettingsFormState } from "./actions";

const EMPTY: SettingsFormState = { ok: false, message: "", fieldErrors: {} };

function Field({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${name}-hint`} className="-mt-1 text-[0.9rem] text-stone">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={`${name}-error`} message={error} />
    </div>
  );
}

function fieldProps(name: string, errors: Record<string, string>, hint = false) {
  const describedBy = [hint ? `${name}-hint` : null, errors[name] ? `${name}-error` : null].filter(Boolean).join(" ");
  return {
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": describedBy || undefined,
    className: inputClass,
  } as const;
}

function SaveButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "w-full sm:w-auto")}>
      {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
      {children}
    </button>
  );
}

function phoneValue(stored: string): string {
  return stored ? formatPhoneForDisplay(stored) : "";
}

export function BusinessSettingsForm({ settings, uploadsEnabled }: { settings: PublicSettings; uploadsEnabled: boolean }) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(updateBusinessSettings, EMPTY);
  const errors = state.fieldErrors;

  return (
    <ActionForm action={action} errors={errors} className="flex flex-col gap-5">
      {/* Keyed so the fields always show what is saved, even on a page Next kept in the background. */}
      <Fragment key={JSON.stringify(settings)}>
        <Field name="businessName" label="Business name" error={errors.businessName}>
          <input {...fieldProps("businessName", errors)} defaultValue={settings.businessName} required maxLength={60} />
        </Field>
        <Field name="tagline" label="Tagline" hint="The large headline at the top of the home page." error={errors.tagline}>
          <input {...fieldProps("tagline", errors, true)} defaultValue={settings.tagline} maxLength={120} />
        </Field>
        <Field name="description" label="About the business" hint="Shown on the home page and in search results." error={errors.description}>
          <textarea {...fieldProps("description", errors, true)} defaultValue={settings.description} rows={4} maxLength={600} />
        </Field>
        <Field
          name="flavourNote"
          label="Note about heat and flavour"
          hint="Shown on the home page. Leave empty to hide it."
          error={errors.flavourNote}
        >
          <textarea {...fieldProps("flavourNote", errors, true)} defaultValue={settings.flavourNote} rows={3} maxLength={400} />
        </Field>
        <Field name="location" label="Location" hint="The area you sell from and deliver around." error={errors.location}>
          <input {...fieldProps("location", errors, true)} defaultValue={settings.location} maxLength={200} />
        </Field>

        <fieldset className="flex flex-col gap-4 rounded-lg border border-line p-4">
          <legend className="px-1 font-semibold">Contact details customers see</legend>
          <p className="-mt-1 text-[0.9rem] text-stone">
            Only fill in what you want public. Empty fields are left off the website. Your order-alert number below is
            never shown.
          </p>
          <Field name="phone" label="Phone for calls" error={errors.phone}>
            <input {...fieldProps("phone", errors)} defaultValue={phoneValue(settings.phone)} type="tel" inputMode="tel" autoComplete="off" />
          </Field>
          <Field name="whatsapp" label="WhatsApp number" error={errors.whatsapp}>
            <input
              {...fieldProps("whatsapp", errors)}
              defaultValue={phoneValue(settings.whatsapp)}
              type="tel"
              inputMode="tel"
              autoComplete="off"
            />
          </Field>
          <Field name="email" label="Email" error={errors.email}>
            <input {...fieldProps("email", errors)} defaultValue={settings.email} type="email" autoComplete="off" />
          </Field>
        </fieldset>

        <Field
          name="paymentInstructions"
          label="Payment instructions"
          hint="Shown to customers after they place an order, for example your bank name, account name and account number. Leave empty if you prefer to send them yourself."
          error={errors.paymentInstructions}
        >
          <textarea
            {...fieldProps("paymentInstructions", errors, true)}
            defaultValue={settings.paymentInstructions}
            rows={5}
            maxLength={1000}
          />
        </Field>

        <ImageUploadField
          name="logo"
          label="Logo"
          initial={settings.logo}
          enabled={uploadsEnabled}
          error={errors.logo}
          alt={`${settings.businessName} logo`}
        />
        <ImageUploadField
          name="heroImage"
          label="Home page photo"
          initial={settings.heroImage}
          enabled={uploadsEnabled}
          error={errors.heroImage}
          alt="Home page photo"
        />
      </Fragment>

      <FormMessage state={state} pending={pending} />
      <SaveButton pending={pending}>Save business details</SaveButton>
    </ActionForm>
  );
}

export function NotificationSettingsForm({ settings }: { settings: PrivateSettings }) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(updateNotificationSettings, EMPTY);
  const errors = state.fieldErrors;

  return (
    <ActionForm action={action} errors={errors} className="flex flex-col gap-5">
      <Fragment key={JSON.stringify(settings)}>
        <Field
          name="notificationPhone"
          label="Phone for order alerts"
          hint="Private. Used for SMS or WhatsApp alerts once one of those is connected."
          error={errors.notificationPhone}
        >
          <input
            {...fieldProps("notificationPhone", errors, true)}
            defaultValue={phoneValue(settings.notificationPhone)}
            type="tel"
            inputMode="tel"
            autoComplete="off"
          />
        </Field>
        <Field
          name="notificationEmail"
          label="Email for order alerts"
          hint="Private. Used for email alerts once email is connected."
          error={errors.notificationEmail}
        >
          <input {...fieldProps("notificationEmail", errors, true)} defaultValue={settings.notificationEmail} type="email" autoComplete="off" />
        </Field>
      </Fragment>
      <FormMessage state={state} pending={pending} />
      <SaveButton pending={pending}>Save alert details</SaveButton>
    </ActionForm>
  );
}
