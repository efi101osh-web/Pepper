import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { siteUrl } from "@/lib/config/site-url";
import { getPublicSettings } from "@/lib/data/storefront";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    metadataBase: siteUrl(),
    title: { default: settings.businessName, template: `%s | ${settings.businessName}` },
    description: settings.description,
    applicationName: settings.businessName,
    appleWebApp: { title: settings.businessName, capable: true, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: { type: "website", siteName: settings.businessName, title: settings.businessName, description: settings.description, locale: "en_NG" },
  };
}

export const viewport: Viewport = {
  themeColor: "#12372a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={archivo.variable}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
