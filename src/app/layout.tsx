import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import "./globals.css";

/**
 * IBM Plex covers Azerbaijani (ə ğ ı ö ş ü ç) and Cyrillic in one metric family.
 * The audit table puts a supplier's Russian description beside the Azerbaijani
 * ERP name on the same row, so a face that drops either script would break the
 * core screen — this is a functional choice before it is an aesthetic one.
 */
const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "FakturaGuard AI | AzərSənaye İstehsalat MMC — Avtonom Satınalma və Faktura Auditi",
  description:
    "Sənaye müəssisələri üçün Multimodal AI, Semantik SKU xəritələməsi, Deterministik Riyazi Qalxan və 3-Tərəfli Üzləşdirmə (PO + Anbar + Faktura) platforması.",
};

export const viewport: Viewport = {
  themeColor: "#081A1F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `lang` is the SSR default; I18nProvider updates it once the viewer's
    // stored choice is known, so screen readers and `:lang()` rules follow the
    // language actually on screen.
    <html lang="az" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
