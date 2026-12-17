import { createRng } from "@/domain/random";
import { gradient } from "@/components/letter/art/tools";

// The source is the strip of houses between y=300 and the waterline at y=850.
// A different slice of the real scene is reflected in every ripple.
export function reflect(canvas: HTMLCanvasElement, source: HTMLCanvasElement, paper: boolean) {
  const c = canvas.getContext("2d");
  if (!c) return;
  canvas.width = 1800;
  canvas.height = 150;
  const scale = source.width / 1800;
  const shade = paper ? gradient(c, 0, 150, "#1a1a1a21", "#12121273", "#050505ec") :
    gradient(c, 0, 150, "#19173647", "#10163293", "#0a102dd6");
  const glint = paper ? "#ffffff7a" : "#ffcd8157";
  const trough = paper ? "#08080860" : "#090c294a";
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ripple = () => {
    const time = performance.now() / 1000;
    const random = createRng(79);
    c.fillStyle = paper ? "#171717" : "#141637";
    c.fillRect(0, 0, 1800, 150);
    for (let y = 0; y < 150; y += 2) {
      const shift = (Math.sin(y * .48 + time * 1.8) + .65 * Math.cos(y * 2.8 - time) + random() - .5) * (2 + y * .065);
      c.drawImage(source, 0, (544 - y * 2.72) * scale, source.width, 5 * scale, shift - 12, y, 1824, 2);
    }
    c.fillStyle = shade;
    c.fillRect(0, 0, 1800, 150);
    for (let i = 0; i < 540; i++) {
      const x = random() * 1800, y = random() * 142;
      c.fillStyle = i % 4 === 1 ? glint : trough;
      c.fillRect(x + Math.sin(i + time) * 4, y, 3 + random() * 42, .65 + random());
    }
  };
  ripple();
  if (motion.matches) return;
  const timer = window.setInterval(() => {
    if (!document.hidden) ripple();
  }, 100);
  return () => window.clearInterval(timer);
}
