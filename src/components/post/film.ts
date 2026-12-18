import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, canEncodeVideo } from "mediabunny";

type Paint = (ctx: CanvasRenderingContext2D, t: number) => void;
type Progress = (fraction: number) => void;

const FPS = 24;
const SECONDS = 8;
const FRAMES = SECONDS * FPS;
const BITRATE = 5_000_000;
const quality = new Quality({ bitrate: BITRATE });

async function encode(c: CanvasRenderingContext2D, paint: Paint, progress: Progress, signal: AbortSignal) {
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const source = new CanvasSource(c.canvas, { codec: "avc", quality });
  output.addVideoTrack(source, { frameRate: FPS });
  const cancel = () => { void output.cancel(); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    await output.start();
    // Await each capture to bound encoder memory. The end of the loop is
    // also the first frame, so leave that duplicate out of the film.
    for (let frame = 0; frame < FRAMES; frame++) {
      signal.throwIfAborted();
      paint(c, frame / FRAMES);
      await source.add(frame / FPS, 1 / FPS);
      if (frame % 4 === 3) {
        signal.throwIfAborted();
        progress((frame + 1) / FRAMES);
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    await output.finalize();
    return new Blob([target.buffer!], { type: "video/mp4" });
  } finally {
    signal.removeEventListener("abort", cancel);
    if (output.state !== "finalized") await output.cancel();
  }
}

// Browsers without an H.264 WebCodecs encoder may still record a canvas
// stream. Play in real time so slower devices drop frames instead of drifting.
async function record(c: CanvasRenderingContext2D, paint: Paint, progress: Progress, signal: AbortSignal) {
  const types = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp8", "video/webm"];
  const mimeType = typeof MediaRecorder !== "undefined" && types.find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType || !c.canvas.captureStream) throw new Error("Film export is unavailable in this browser.");

  const stream = c.canvas.captureStream();
  let timer = 0;
  try {
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: BITRATE });
    const chunks: Blob[] = [];
    return await new Promise<Blob>((resolve, reject) => {
      const stop = () => {
        if (recorder.state === "recording") recorder.stop();
      };
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onerror = () => reject(new Error("Film recording failed."));
      recorder.onstop = () => {
        signal.removeEventListener("abort", stop);
        if (signal.aborted) return reject(signal.reason);
        if (!chunks.length) return reject(new Error("No frames were recorded."));
        resolve(new Blob(chunks, { type: (chunks[0].type || mimeType).split(";")[0] }));
      };
      recorder.start();
      signal.addEventListener("abort", stop, { once: true });
      const start = performance.now();
      const tick = () => {
        if (signal.aborted || recorder.state !== "recording") return;
        try {
          const elapsed = (performance.now() - start) / 1000;
          if (elapsed >= SECONDS) return stop();
          paint(c, elapsed / SECONDS);
          progress(elapsed / SECONDS);
          const next = (Math.floor(elapsed * FPS) + 1) / FPS;
          timer = window.setTimeout(tick, Math.ceil(start + next * 1000 - performance.now()));
        } catch (error) {
          stop();
          reject(error);
        }
      };
      tick();
    });
  } finally {
    clearTimeout(timer);
    stream.getTracks().forEach(track => track.stop());
  }
}

export async function makeFilm(paint: Paint, progress: Progress, signal: AbortSignal): Promise<Blob> {
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  const c = canvas.getContext("2d", { alpha: false });
  if (!c) throw new Error("Canvas unavailable.");
  try {
    const options = { width: canvas.width, height: canvas.height, frameRate: FPS, quality };
    if (await canEncodeVideo("avc", options).catch(() => false)) {
      signal.throwIfAborted();
      try {
        return await encode(c, paint, progress, signal);
      } catch {
        // A hardware encoder may be advertised but unavailable at run time.
        signal.throwIfAborted();
      }
    }
    signal.throwIfAborted();
    const file = await record(c, paint, progress, signal);
    progress(1);
    return file;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
