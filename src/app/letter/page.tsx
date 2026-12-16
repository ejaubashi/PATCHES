import type { Metadata } from "next";
import localFont from "next/font/local";

import { LetterStudio } from "@/components/letter/LetterStudio";

const serif = localFont({
  src: [
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", style: "normal" },
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", style: "italic" },
  ],
  variable: "--letter-serif",
});
const pen = localFont({
  src: "../../../node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--letter-pen",
});

export const metadata: Metadata = {
  title: "The Note Underneath · PATCHES",
  description: "A letter hidden in the light. Write a few words, choose a paper world and send it to someone.",
  robots: { index: false },
};

export default function Page() {
  return (
    <div className={`${serif.variable} ${pen.variable}`}>
      <LetterStudio />
    </div>
  );
}
