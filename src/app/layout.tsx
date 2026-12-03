import type { Metadata, Viewport } from "next";
import { alexandria, montserrat } from "./fonts";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "جوار · Jiwar — الشراء الجماعي للحي",
    template: "%s | جوار · Jiwar",
  },
  description:
    "سوا بالحي.. السعر أرخص — منصة شراء جماعي للأحياء: يفتح ساكن حملة لسلعة من مورّد موثّق قانونياً، وكلما انضم جار نزل السعر للجميع.",
};

export const viewport: Viewport = {
  themeColor: "#1B4D3E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${alexandria.variable} ${montserrat.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-canvas text-ink antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
