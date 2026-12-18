import "./globals.css";

import type { Viewport } from "next";
import localFont from "next/font/local";

import { preview } from "@/app/preview";

const anton = localFont({
  src: "../../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
  variable: "--font-anton",
  weight: "400",
});
const geist = localFont({
  src: "../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});
const shantell = localFont({
  src: "../../node_modules/@fontsource-variable/shantell-sans/files/shantell-sans-latin-full-normal.woff2",
  variable: "--font-shantell",
  weight: "300 800",
});

export const metadata = preview("wall", "Patches: a website made of sticky notes",
  "An interactive wall of fluorescent sticky notes. They spell, flutter, become a screen, form a tunnel, and leave room for yours.");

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
