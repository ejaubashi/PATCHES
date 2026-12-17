import { createRng, fbm } from "@/domain/random";

// One paper tile shared by the illustrated scenes.
// The fibres have a lit side and an embossed shadow in the surface.
let stock: CanvasPattern | null = null;

export function pulp(c: CanvasRenderingContext2D) {
  if (stock) return stock;
  const rand = createRng(2809);
  const tile = document.createElement("canvas");
  const size = tile.width = tile.height = 256;
  const brush = tile.getContext("2d");
  if (!brush) return "transparent";
  const grain = brush.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size);
    const pulp = fbm(x / 8, y / 6, 12) - .5;
    const value = (rand() - .5) * 55 + pulp * 62;
    if (value > 0) grain.data.fill(255, i * 4, i * 4 + 3);
    grain.data[i * 4 + 3] = Math.abs(value);
  }
  brush.putImageData(grain, 0, 0);
  for (let i = 0; i < 1350; i++) {
    const x = rand() * size, y = rand() * size;
    const dx = (rand() - .5) * 15, dy = (rand() - .5) * 9;
    brush.beginPath();
    brush.moveTo(x, y);
    brush.quadraticCurveTo(x + dx * .5 + rand() * 2, y + dy * .5 - 1, x + dx, y + dy);
    brush.lineWidth = rand() * .8 + .2;
    brush.strokeStyle = "#00000024";
    brush.stroke();
    brush.translate(0, -.7);
    brush.strokeStyle = "#ffffff38";
    brush.stroke();
    brush.translate(0, .7);
  }
  stock = c.createPattern(tile, "repeat");
  return stock ?? "transparent";
}
