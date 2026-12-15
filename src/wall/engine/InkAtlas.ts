import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";

import { createRng, type Rng } from "@/domain/random";

/** Cells per side of the sheet; the shader picks one cell per note. */
export const INK_GRID = 8;
const CELL = 192;
const INK = "#0b0b0e";
const BLANK_SHARE = 0.36;
const LONGEST = 64;

/** What people actually write on sticky notes. */
const VOCABULARY = [
  "todo",
  "call back",
  "buy milk",
  "idea!",
  "ship it",
  "why not?",
  "9:30",
  "fix later",
  "yes",
  "no",
  "maybe",
  "don't forget",
  "less",
  "more",
  "draft 2",
  "send it",
  "water the plants",
  "back in 5",
  "do it",
  "ask Sam",
  "v2?",
  "!!",
  "ok",
  "wifi: ask",
  "keep",
  "bin this",
  "later",
  "read this",
  "thank you",
  "x",
  "\u2192",
  "\u2713",
  "\u2665",
  "?",
];

function fontSizeFor(length: number): number {
  if (length <= 4) return 64;
  if (length <= 9) return 46;
  if (length <= 20) return 34;
  if (length <= 36) return 27;
  return 22;
}

/** Greedy word wrap; a single word wider than the line is left to overflow into the margin. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const attempt = line ? `${line} ${word}` : word;
    if (line && context.measureText(attempt).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].replace(/.{0,2}$/, "")}\u2026`;
  return kept;
}

function underline(context: CanvasRenderingContext2D, rng: Rng, left: number, y: number, width: number): void {
  context.beginPath();
  context.moveTo(left, y);
  context.quadraticCurveTo(left + width / 2, y + (rng() - 0.5) * 14, left + width, y + (rng() - 0.5) * 6);
  context.stroke();
}

/**
 * A sheet of marker scribbles, one per cell, that the note shader prints onto
 * the paper. The visitor's own notes take the first cells, so what they stick
 * on the board turns up all over the wall.
 */
export class InkAtlas {
  readonly texture: CanvasTexture;
  private readonly context: CanvasRenderingContext2D;
  private revision = 0;

  constructor() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = INK_GRID * CELL;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D canvas is unavailable");
    this.context = context;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = NoColorSpace;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.anisotropy = 4;
  }

  async write(own: readonly string[], fontFamily: string): Promise<void> {
    const revision = ++this.revision;
    try {
      await document.fonts.load(`600 40px ${fontFamily}`, "abc");
    } catch {
      // Fall through to whatever face the stack resolves to.
    }
    // A newer call started while the font was loading; let that one draw.
    if (revision !== this.revision) return;

    const context = this.context;
    const rng = createRng(11);
    const margin = CELL * 0.12;
    const width = CELL - margin * 2;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.fillStyle = INK;
    context.strokeStyle = INK;
    context.lineWidth = 4;
    context.lineCap = "round";
    context.textBaseline = "top";

    for (let index = 0; index < INK_GRID * INK_GRID; index++) {
      const tilt = (rng() - 0.5) * 0.22;
      const blank = rng() < BLANK_SHARE;
      const stock = VOCABULARY[Math.floor(rng() * VOCABULARY.length)];
      const flourish = rng() < 0.3;
      const text = index < own.length ? own[index].slice(0, LONGEST) : blank ? "" : stock;
      if (!text) continue;

      const size = fontSizeFor(text.length);
      const leading = size * 1.12;
      context.font = `600 ${size}px ${fontFamily}`;
      const lines = wrap(context, text, width, Math.max(1, Math.floor(width / leading)));
      const block = lines.length * leading;
      const widest = Math.max(...lines.map((line) => context.measureText(line).width));
      // Short notes sit in the middle of the sheet; longer ones start under the sticky strip.
      const centred = lines.length === 1 && text.length <= 9;
      const left = centred ? -Math.min(widest, width) / 2 : -width / 2;
      const top = centred ? -block / 2 : -width / 2 + CELL * 0.06;

      context.save();
      context.translate((index % INK_GRID) * CELL + CELL / 2, Math.floor(index / INK_GRID) * CELL + CELL / 2);
      context.rotate(tilt);
      lines.forEach((line, row) => context.fillText(line, left, top + row * leading));
      if (flourish && centred) underline(context, rng, left, top + block + 4, Math.min(widest, width));
      context.restore();
    }
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.revision++;
    this.texture.dispose();
  }
}
