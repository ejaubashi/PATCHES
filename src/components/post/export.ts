import type { Artwork } from "@/domain/post";

export type Format = "film" | "poster";

async function painter(art: Artwork, paper: boolean) {
  if (art.kind === "train") {
    const { createTrain } = await import("@/components/tickets/art/train");
    return createTrain(art.from, art.to ?? art.from, paper);
  }
  const { createArtwork } = await import("./paint");
  return createArtwork(art.kind === "stamp" ? "stamp" : art.world, paper);
}

// Start from an empty sheet and a list of places. There is deliberately no
// screenshot, DOM text, URL, or user content in the export pipeline.
export async function makePrint(art: Artwork, paper: boolean, format: Format,
  progress: (fraction: number) => void, signal: AbortSignal) {
  const draw = await painter(art, paper);
  signal.throwIfAborted();
  let blob: Blob;
  if (format === "film") {
    const { makeFilm } = await import("./film");
    blob = await makeFilm(draw, progress, signal);
  } else {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) throw new Error("Canvas unavailable.");
    draw(c, art.kind === "stamp" ? .79 : .5);
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      data => data ? resolve(data) : reject(new Error("Could not print poster.")), "image/png"));
  }
  signal.throwIfAborted();
  const subject = art.kind === "letter" ? art.world : art.kind === "stamp" ? "No-87" :
    [art.from, art.to].filter(Boolean).join("-");
  return new File([blob], "PATCHES-" + subject + "." + blob.type.split("/")[1], { type: blob.type });
}
