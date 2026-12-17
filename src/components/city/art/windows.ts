import { WINDOWS } from "@/domain/city";
import type { Memory } from "@/domain/memory";
import type { NoteColorId } from "@/domain/palette";
import { createRng } from "@/domain/random";
import { gradient } from "@/components/letter/art/tools";

// Lamp light through six colours of paper, warm highlights and deep shadows.
export const LIGHTS: Record<NoteColorId, string> = {
  yellow: "#ffd566", green: "#8df5b7", cyan: "#83ddff", violet: "#c5a5ff", orange: "#ff914c", pink: "#ff8aa4",
};
const silhouettes = [
  // Plant pot, cat, reading lamp, books, curtains and hanging lights.
  "M-14 17H-3L-5 24H-12ZM-9 19Q-20 1-10 13Q-12-5-8 9Q2-3-7 13Q8 3-9 19",
  "M-3 24Q-4 18 2 14L0 8L4 10Q6 9 8 10L11 7L10 15Q14 20 12 24ZM0 24C-13 25-15 17-11 13Q-12 21 1 21Z",
  "M4 23H14V21H10V9H16L12 0H5L1 9H8V21H4ZM-16 20H-5V23H-16Z",
  "M-16 23V13H-13V23ZM-12 23V10H-9V23ZM-8 23L-6 14L-3 15L-5 23ZM6 23V20H15V23ZM3 19V17H14V19Z",
  "M-18-25H-4Q-4-7-13 6Q-8 9-5 23H-18ZM18-25H7Q7-6 14 3Q9 14 8 24H18Z",
  "M-1-24H1V-12Q7-10 8-5H-8Q-7-10-1-12ZM-15 21H1V24H-15Z",
];

export function drawWindows(c: CanvasRenderingContext2D, memories: ReadonlyMap<number, Memory>, paper: boolean) {
  const random = createRng(6);
  const ink = paper ? "#101010" : "#13132e";
  WINDOWS.forEach(({ x, y, house }, slot) => {
    c.save();
    c.translate(x, y);
    const memory = memories.get(slot);
    const tint = memory && (paper ? "#ffffff" : LIGHTS[memory.color]);
    const trim = paper ? "#e4e4e4" : house % 2 ? "#c98576" : "#dfa676";
    const type = Math.floor(random() * silhouettes.length);
    const curtain = random() > .55;
    if (paper) {
      // Weight of the folded lintel and the tiny ledge below the aperture.
      c.fillStyle = "#06060664";
      c.fill(new Path2D("M-22 29L-13 37H30V-20L22-28V29Z"));
    }
    c.fillStyle = paper ? "#070707ad" : "#100e239e";
    c.fillRect(-18, -24, 40, 54);
    c.fillStyle = trim;
    c.fillRect(-20, -27, 38, 53);
    c.fillStyle = ink;
    c.fillRect(-19, -26, 38, 52);
    if (paper) {
      // The inner return of the cut catches light on the lower and right edges.
      c.fillStyle = tint ? "#eeeeee" : "#949494";
      c.fill(new Path2D("M-19 26L-16 23H16V-23L19-26V26Z"));
      c.fillStyle = tint ? gradient(c, -23, 23, "#bbbbbb", "#ffffff", "#fafafa") :
        gradient(c, -23, 23, "#111111", "#353535", "#171717");
    } else {
      c.fillStyle = tint ? gradient(c, -24, 23, tint, "#fff5c3", tint) :
        gradient(c, -24, 23, "#10102a", "#30294c", "#16172f");
    }
    c.fillRect(-16, -23, 32, 46);
    if (tint) {
      // Lit rooms spill light onto the stone and their neighbours.
      const bloom = c.createRadialGradient(0, 0, 9, 0, 0, 62);
      bloom.addColorStop(0, tint + "80");
      bloom.addColorStop(.4, tint + "39");
      bloom.addColorStop(1, tint + "00");
      c.fillStyle = bloom;
      c.fillRect(-62, -62, 124, 124);
    }
    c.save();
    c.beginPath();
    c.rect(-16, -23, 32, 46);
    c.clip();
    c.fillStyle = paper ? "#0a0a0a92" : tint ? "#5c263598" : "#0d1026aa";
    if (curtain) c.fill(new Path2D(silhouettes[4]));
    c.fillStyle = paper ? "#090909ed" : tint ? "#3d1a32ca" : "#0d1026aa";
    c.fill(new Path2D(silhouettes[type]));
    if (!tint) {
      c.fillStyle = paper ? "#eeeeee2a" : "#8895d32a";
      c.fill(new Path2D("M-18 17L11-25H20L-12 24H-18ZM-7 24L19-15V-10L-4 24Z"));
    }
    c.fillStyle = tint && !paper ? "#492038ce" : ink;
    c.fillRect(-16, -11, 32, 2.7);
    if (house % 3 !== 2) c.fillRect(-1.3, -23, 2.6, 46);
    if (house % 3 === 1) c.fillRect(-16, 5, 32, 1.8);
    c.restore();
    c.fillStyle = tint && !paper ? "#fff0bc" : trim;
    c.fillRect(-21, 25, 42, 2);
    c.fillStyle = ink;
    c.fillRect(-22, 27, 44, 2.2);
    c.restore();
  });
}
