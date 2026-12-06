import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard" },
  robots: { index: false, follow: false },
  manifest: "/admin/manifest.webmanifest",
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
