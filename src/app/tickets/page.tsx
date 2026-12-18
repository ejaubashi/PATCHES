import localFont from "next/font/local";

import { TicketStudio } from "@/components/tickets/TicketStudio";
import { preview } from "@/app/preview";

const serif = localFont({
  src: [
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", style: "normal" },
    { path: "../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", style: "italic" },
  ],
  variable: "--ticket-serif",
});

export const metadata = preview("tickets", "Two Tickets · PATCHES",
  "One person chooses the departure. A friend chooses the destination. Make a tiny paper railway together.");

export default function Page() {
  return <div className={serif.variable}><TicketStudio /></div>;
}
