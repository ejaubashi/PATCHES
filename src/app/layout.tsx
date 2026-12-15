import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Anton, Geist, Geist_Mono, Shantell_Sans } from "next/font/google";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const shantell = Shantell_Sans({
  subsets: ["latin"],
  variable: "--font-shantell",
  display: "swap",
  axes: ["BNCE", "INFM", "SPAC"],
});

export const metadata: Metadata = {
  title: "Patches: a website made of sticky notes",
  description:
    "An interactive wall of fluorescent sticky notes. They spell, flutter, become a screen, form a tunnel, and leave room for yours.",
};

export const viewport: Viewport = {
  themeColor: "#050507",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${geist.variable} ${geistMono.variable} ${shantell.variable}`}>
      <body>{children}</body>
    </html>
  );
}
