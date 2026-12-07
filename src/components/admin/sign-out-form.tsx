"use client";

import type { ReactNode } from "react";
import { signOut } from "@/app/admin/login/actions";
import { stopAlertsBeforeSignOut } from "./phone-alerts";

export function SignOutForm({ children }: { children: ReactNode }) {
  return (
    <form
      action={async () => {
        await stopAlertsBeforeSignOut();
        await signOut();
      }}
    >
      {children}
    </form>
  );
}
