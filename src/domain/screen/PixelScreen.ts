import { clamp, damp } from "../math/scalar.ts";
import { rainSignal, renderClock, waveSignal, type SignalId } from "./signals.ts";

export interface ScreenClock {
  /** Seconds, monotonic. */
  time: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const ATTACK = 14;
const RELEASE = 4.5;
const INK_DECAY = 0.3;

/** The wall's frame buffer: one brightness value per note in the grid formation. */
export class PixelScreen {
  readonly cols: number;
  readonly rows: number;
  /** 0-255 per pixel, row 0 at the top. Uploaded as a texture. */
  readonly bytes: Uint8Array;
  /** Brightness 0-1 per pixel supplied from outside; what the mirror signal shows. */
  readonly feed: Float32Array;
  private readonly values: Float32Array;
  private readonly ink: Float32Array;
  private clockKey = "";
  private clockBitmap: Uint8Array;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.bytes = new Uint8Array(cols * rows);
    this.feed = new Float32Array(cols * rows);
    this.values = new Float32Array(cols * rows);
    this.ink = new Float32Array(cols * rows);
    this.clockBitmap = new Uint8Array(cols * rows);
  }

  /** Paints a soft dot of light for the draw signal. */
  stamp(col: number, row: number, radius: number, strength = 1): void {
    const reach = Math.ceil(radius);
    for (let r = Math.floor(row) - reach; r <= Math.floor(row) + reach; r++) {
      if (r < 0 || r >= this.rows) continue;
      for (let c = Math.floor(col) - reach; c <= Math.floor(col) + reach; c++) {
        if (c < 0 || c >= this.cols) continue;
        const distance = Math.hypot(c + 0.5 - col, r + 0.5 - row);
        if (distance >= radius) continue;
        const index = r * this.cols + c;
        this.ink[index] = Math.max(this.ink[index], strength * (1 - distance / radius));
      }
    }
  }

  step(dt: number, signal: SignalId, clock: ScreenClock): void {
    const { cols, rows, values, ink, bytes } = this;
    if (signal === "clock") {
      const colon = clock.seconds % 2 === 0;
      const key = `${clock.hours}:${clock.minutes}:${colon}`;
      if (key !== this.clockKey) {
        this.clockKey = key;
        this.clockBitmap = renderClock(cols, rows, clock.hours, clock.minutes, colon);
      }
    }
    const attack = damp(ATTACK, dt);
    const release = damp(RELEASE, dt);
    const fade = Math.exp(-INK_DECAY * dt);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const index = row * cols + col;
        ink[index] *= fade;
        let target: number;
        switch (signal) {
          case "wave":
            target = waveSignal(col, row, clock.time);
            break;
          case "rain":
            target = rainSignal(col, row, rows, clock.time);
            break;
          case "clock":
            target = this.clockBitmap[index];
            break;
          case "draw":
            target = ink[index];
            break;
          case "mirror":
            target = this.feed[index];
            break;
        }
        const value = values[index];
        const next = value + (target - value) * (target > value ? attack : release);
        values[index] = next;
        bytes[index] = Math.round(clamp(next, 0, 1) * 255);
      }
    }
  }
}
