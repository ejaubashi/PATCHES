import type { Metadata } from "next";
import localFont from "next/font/local";

import { City } from "@/components/city/City";

const serif = localFont({
  src: [
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", style: "normal" },
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", style: "italic" },
  ],
  variable: "--city-serif",
});

export const metadata: Metadata = {
  title: "The City That Never Forgets · PATCHES",
  description: "Every glowing window holds a memory. Walk the waterfront, read a story and light a window of your own.",
};

export default function Page() {
  return <div className={serif.variable}><City /></div>;
}
