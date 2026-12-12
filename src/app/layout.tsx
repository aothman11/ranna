import type { Metadata, Viewport } from "next";
import { Reem_Kufi, Readex_Pro } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { getLang } from "@/lib/lang";
import { dirOf } from "@/lib/i18n";

const display = Reem_Kufi({ subsets: ["arabic", "latin"], weight: ["500", "600", "700"], variable: "--font-display" });
const body = Readex_Pro({ subsets: ["arabic", "latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-body" });
export const metadata: Metadata = { title: "رنّة", description: "تتبّع طلبك في المقهى", manifest: "/manifest.webmanifest", icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" } };
export const viewport: Viewport = { themeColor: "#12112f", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={dirOf(lang)} className={`${display.variable} ${body.variable}`}>
      <body>
        <div hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "<!-- DIRECTION CONTRACT (seed 83e7dc8d) THESIS: Sadu loom. The order is a hand-woven strip that grows band by band; geometry from Bedouin Sadu weaving, never a copy of a traditional pattern. COLOR: Drenched indigo field; madder red + saffron + ivory bands; Saudi green floods the Ready state. TYPE: Reem Kufi display for numbers and headings, Readex Pro for UI. MOTION: one authored moment, the shuttle weaving the active band; Ready ripples. FORBIDDEN: cream and terracotta, serif display, pattern behind content, red text on indigo. -->" }} />
        <LangProvider lang={lang}>{children}</LangProvider></body>
    </html>
  );
}
