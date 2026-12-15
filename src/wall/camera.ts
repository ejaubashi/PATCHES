let stream: MediaStream | null = null;
let video: HTMLVideoElement | null = null;
let context: CanvasRenderingContext2D | null = null;
let opening: Promise<void> | null = null;
let wanted = false;

function release(media: MediaStream | null): void {
  media?.getTracks().forEach((track) => track.stop());
}

/**
 * Turns the front camera on. Frames are only ever read into a tiny canvas in
 * this page; nothing is recorded or sent anywhere. Rejects when there is no
 * camera or the visitor declines.
 */
export function startCamera(): Promise<void> {
  wanted = true;
  if (stream) return Promise.resolve();
  if (opening) return opening;
  opening = (async () => {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("No camera API in this browser");
    const media = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } },
    });
    // The visitor may have moved on while the permission prompt was open.
    if (!wanted) {
      release(media);
      return;
    }
    const element = document.createElement("video");
    element.muted = true;
    element.playsInline = true;
    element.srcObject = media;
    await element.play();
    stream = media;
    video = element;
  })().finally(() => {
    opening = null;
  });
  return opening;
}

/** Turns the camera off and lets go of the device, so its indicator light goes out. */
export function stopCamera(): void {
  wanted = false;
  release(stream);
  stream = null;
  if (video) video.srcObject = null;
  video = null;
}

/** The current frame scaled and centre-cropped to `cols` x `rows`, as RGBA, or null if there is none yet. */
export function readCamera(cols: number, rows: number): Uint8ClampedArray | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0) return null;
  context ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  const canvas = context.canvas;
  if (canvas.width !== cols || canvas.height !== rows) {
    canvas.width = cols;
    canvas.height = rows;
  }
  const target = cols / rows;
  let width = video.videoWidth;
  let height = video.videoHeight;
  if (width / height > target) width = height * target;
  else height = width / target;
  context.drawImage(video, (video.videoWidth - width) / 2, (video.videoHeight - height) / 2, width, height, 0, 0, cols, rows);
  return context.getImageData(0, 0, cols, rows).data;
}
