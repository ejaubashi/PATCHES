import { encodeTickets, type Station } from "./tickets.ts";

// A public print only has scenery. Personal fields never enter its renderer
// or the URL sent to an external post composer.
export type Artwork = { kind: "train"; from: Station; to?: Station } | { kind: "stamp" } |
  { kind: "letter"; world: Station };

export function publicScene(art: Artwork, current: string) {
  const url = new URL("../", current);
  switch (art.kind) {
    case "stamp": return new URL("stamp/", url).href;
    case "letter": return new URL("letter/?scene=" + art.world, url).href;
    case "train": {
      const route = encodeTickets({
        departure: { station: art.from, signature: "" },
        arrival: art.to ? { station: art.to, signature: "" } : undefined,
      });
      return new URL("tickets/" + route, url).href;
    }
  }
}

export function postOnX(art: Artwork, current: string) {
  const url = new URL("https://x.com/intent/post");
  const text = art.kind === "train" ? (art.to ? "Two tickets, one journey." : "Where should this train go?") :
    art.kind === "stamp" ? "An ocean for you." : "A little paper world.";
  url.searchParams.set("text", text + " · PATCHES");
  url.searchParams.set("url", publicScene(art, current));
  return url.href;
}
