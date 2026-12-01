import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { TopBar } from "@/components/TopBar";
import { BottomNav } from "@/components/BottomNav";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["500", "700", "800"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MittiMitra — AI Soil Nutrient Management",
  description:
    "Farmer-first AI soil NPK monitoring, fertilizer advisor, weather alerts, and voice assistant (VGU TDP 2026).",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi" className={`${plusJakarta.variable} ${notoDevanagari.variable}`}>
      <body className="min-h-screen antialiased pb-28">
        <AppProvider>
          <TopBar />
          <main className="mx-auto max-w-4xl px-3 py-4 sm:px-4">{children}</main>
          <BottomNav />
        </AppProvider>
      </body>
    </html>
  );
}
