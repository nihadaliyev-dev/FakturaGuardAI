import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FakturaGuard AI | AzərSənaye İstehsalat MMC — Avtonom Satınalma və Faktura Auditi",
  description:
    "Sənaye müəssisələri üçün Multimodal AI, Semantik SKU xəritələməsi, Deterministik Riyazi Qalxan və 3-Tərəfli Üzləşdirmə (PO + Anbar + Faktura) platforması.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="az">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
