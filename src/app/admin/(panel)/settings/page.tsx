import type { Metadata } from "next";
import { Suspense } from "react";
import { CircleCheck, CircleDashed, LogOut } from "lucide-react";
import { FreshOnReturn } from "@/components/admin/fresh-on-return";
import { PhoneAlerts } from "@/components/admin/phone-alerts";
import { SignOutForm } from "@/components/admin/sign-out-form";
import { Panel, buttonClass } from "@/components/admin/ui";
import { getAlertSetup, getSettingsForEdit } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary/config";
import { CHANNEL_LABEL, PROVIDERS, type NotificationChannel } from "@/lib/notifications/providers";
import { BusinessSettingsForm, NotificationSettingsForm } from "./settings-forms";

export const metadata: Metadata = { title: "Settings" };

const CHANNELS: NotificationChannel[] = ["WHATSAPP", "SMS", "EMAIL"];

function ChannelStatus() {
  const configured = new Set(PROVIDERS.filter((p) => p.isConfigured()).map((p) => p.channel));
  return (
    <ul className="flex flex-col divide-y divide-line">
      <li className="flex min-h-12 items-center gap-3 py-2">
        <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />
        <span className="flex-1">
          <span className="font-semibold">Dashboard</span>
          <span className="block text-[0.9rem] text-stone">New orders appear under Orders with a count on the tab.</span>
        </span>
        <span className="text-[0.9rem] font-semibold text-ok">On</span>
      </li>
      {CHANNELS.map((channel) => {
        const on = configured.has(channel);
        return (
          <li key={channel} className="flex min-h-12 items-center gap-3 py-2">
            {on ? (
              <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />
            ) : (
              <CircleDashed aria-hidden className="size-5 shrink-0 text-stone" />
            )}
            <span className="flex-1 font-semibold">{CHANNEL_LABEL[channel]}</span>
            <span className={`text-[0.9rem] font-semibold ${on ? "text-ok" : "text-stone"}`}>
              {on ? "Connected" : "Not set up"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

async function SettingsContent() {
  const [admin, settings, alertSetup] = await Promise.all([requireAdmin(), getSettingsForEdit(), getAlertSetup()]);
  const uploadsEnabled = cloudinaryConfig() !== null;

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Business details">
        <FreshOnReturn>
          <BusinessSettingsForm settings={settings.public} uploadsEnabled={uploadsEnabled} />
        </FreshOnReturn>
      </Panel>

      <Panel title="Order alerts">
        <FreshOnReturn>
          <PhoneAlerts {...alertSetup} />
        </FreshOnReturn>
        <h3 className="mt-6 mb-1 text-[1.25rem]">Other ways to hear about orders</h3>
        <p className="mb-2 text-[0.95rem] text-stone">
          WhatsApp, SMS and email need an account with a messaging company, and most charge for each message.
        </p>
        <ChannelStatus />
        <div className="mt-5 border-t border-line pt-5">
          <FreshOnReturn>
            <NotificationSettingsForm settings={settings.private} />
          </FreshOnReturn>
        </div>
      </Panel>

      <Panel title="Your account">
        <p className="mb-1 font-semibold">{admin.name || admin.email}</p>
        {admin.name && <p className="mb-4 text-stone">{admin.email}</p>}
        <p className="mb-4 text-[0.95rem] text-stone">
          To change your password, sign out and choose &ldquo;Forgot your password?&rdquo; on the sign-in page.
          Signing out also turns off order alerts on this device.
        </p>
        <SignOutForm>
          <button type="submit" className={buttonClass("quiet", "w-full sm:w-auto")}>
            <LogOut aria-hidden className="size-5" />
            Sign out
          </button>
        </SignOutForm>
      </Panel>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <h1 className="mb-6 text-[2.5rem]">Settings</h1>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-lg bg-cream" />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}
