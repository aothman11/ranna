import type { Metadata, Viewport } from "next";
import { Tajawal } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { getLang } from "@/lib/lang";
import { dirOf } from "@/lib/i18n";

const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700", "800"], variable: "--font-tajawal" });
export const metadata: Metadata = { title: "رنّة", description: "تتبّع طلبك في المقهى", manifest: "/manifest.webmanifest", icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" } };
export const viewport: Viewport = { themeColor: "#6f4e37", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={dirOf(lang)} className={tajawal.variable}>
      <body><LangProvider lang={lang}>{children}</LangProvider></body>
    </html>
  );
}
