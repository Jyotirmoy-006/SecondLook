import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Fraunces, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: { default: "SecondLook: check it before you click or pay", template: "%s · SecondLook" },
  description:
    "Paste a message, link, screenshot or QR code. SecondLook explains whether it is a scam, shows the exact tricks used, and tells you what to do next.",
  applicationName: "SecondLook",
  openGraph: {
    title: "SecondLook: scam second opinion",
    description: "See the tricks inside a scam message before you click or pay.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#121a2e",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render per request so Next.js can stamp the CSP nonce on its scripts (see src/proxy.ts).
  await connection();
  return (
    <html lang="en" className={`${fraunces.variable} ${instrument.variable} ${jetbrains.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
