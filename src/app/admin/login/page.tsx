import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAdmin } from "@/lib/auth/session";
import { getPublicSettings } from "@/lib/data/storefront";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

async function RedirectIfSignedIn() {
  if (await getAdmin()) redirect("/admin");
  return null;
}

export default async function LoginPage() {
  const { businessName } = await getPublicSettings();
  return (
    <div className="flex min-h-dvh flex-col bg-forest px-4 py-10">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6">
        <p className="display text-center text-[2rem] text-cream">{businessName}</p>
        <div className="rounded-lg bg-paper p-6">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
