import localFont from "next/font/local";

import { preview } from "@/app/preview";
import { Ocean } from "@/components/ocean/Ocean";

const serif = localFont({
  src: [
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", style: "normal" },
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", style: "italic" },
  ],
  variable: "--ocean-serif",
});
const pen = localFont({
  src: "../../../node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--ocean-pen",
});

export const metadata = preview("ocean", "The Ocean of Things Unsaid · PATCHES",
  "Write what you’ve been carrying, fold it into a paper boat and let it go at sunrise.");

export default function Page() {
  return <div className={`${serif.variable} ${pen.variable}`}><Ocean /></div>;
}
