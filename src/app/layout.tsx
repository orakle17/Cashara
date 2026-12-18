import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ServiceWorker } from "@/components/ServiceWorker";
import { HTML_LANG } from "@/i18n";
import { getLocale } from "@/server/i18n";
import "./globals.css";

// Self-hosted, three weights only. Each file includes the naira sign (see scripts/build-fonts.py).
const jakarta = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/plus-jakarta-sans-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-jakarta",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  title: { default: "Cashara", template: "%s · Cashara" },
  description: "Understand your credit report in plain words and get tips to improve it.",
  applicationName: "Cashara",
  appleWebApp: { capable: true, title: "Cashara", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3f2ee",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={HTML_LANG[locale]} className={jakarta.variable}>
      <body className="min-h-dvh font-sans antialiased">
        <div className="mx-auto min-h-dvh w-full max-w-[480px]">{children}</div>
        <ServiceWorker />
      </body>
    </html>
  );
}
