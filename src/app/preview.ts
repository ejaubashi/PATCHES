import type { Metadata } from "next";

const site = "https://ejaubashi.github.io/PATCHES/";

// Social crawlers fetch the chapter path. Its artwork is always public and
// independent of any letter, saved memory or autograph in a URL fragment.
export function preview(page: "wall" | "city" | "ocean" | "letter" | "tickets" | "stamp", title: string, description: string): Metadata {
  const image = { url: site + "prints/" + page + ".jpg", width: 1200, height: 630, alt: title };
  return {
    title, description,
    openGraph: {
      type: "website", siteName: "PATCHES", title, description,
      url: site + (page === "wall" ? "" : page + "/"), images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
