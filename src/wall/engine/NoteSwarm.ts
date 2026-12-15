import {
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  NearestFilter,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  type PerspectiveCamera,
} from "three";

import { CAMERA, FORMATION, TUNNEL, type FormationSet } from "@/domain/formations";
import { blendFormations, createAnchors, STILL, type Anchors, type FormationMotion } from "@/domain/formations/blend";
import { clamp, damp, smoothstep } from "@/domain/math/scalar";
import { PaperSim } from "@/domain/physics/PaperSim";
import { mirrorFrame } from "@/domain/screen/mirror";
import { PixelScreen } from "@/domain/screen/PixelScreen";

import { readCamera } from "../camera";
import { RIPPLE_COUNT, stage, stageTime } from "../stage";
import { InkAtlas } from "./InkAtlas";
import { TRAIL_COUNT, noteFragmentShader, noteVertexShader } from "./shaders";

const LAST = FORMATION.pile;
const INTRO = { delay: 0.1, duration: 2.6, compact: 1.25 } as const;
const TRAIL_WEIGHTS = [1, 0.7, 0.45, 0.28];
const TUNNEL_SCENE = 2;

/** word, screen, tunnel, pile */
const KINDS: readonly [number, number, number, number][] = [
  [0, 0, 0, 0],
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];

/** How firmly notes hold in each formation; higher takes a faster sweep to peel. */
const ADHESION: Record<number, number> = {
  [FORMATION.wordmark]: 1,
  [FORMATION.grid]: 1.2,
  [FORMATION.tunnel]: 0.9,
};

function instanced(array: Float32Array, itemSize: number, dynamic = false): InstancedBufferAttribute {
  const attribute = new InstancedBufferAttribute(array, itemSize);
  if (dynamic) attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

/**
 * Every note on the wall as one instanced draw call. Each frame this blends
 * the two formations in view into anchors, lets the paper simulation decide
 * where each note really is, and uploads the result.
 */
export class NoteSwarm {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  readonly count: number;
  /** The scribbles printed on the notes. */
  readonly ink = new InkAtlas();

  private readonly anchors: Anchors;
  private readonly released: Uint8Array;
  private readonly seeds: Float32Array;
  private readonly sim: PaperSim;
  private readonly live: InstancedBufferAttribute[];
  private readonly fixed: { color: InstancedBufferAttribute; seed: InstancedBufferAttribute; cell: InstancedBufferAttribute };
  private readonly viewProjection = new Matrix4();
  private set: FormationSet | null = null;
  private screen: PixelScreen | null = null;
  private screenTexture: DataTexture;
  private pair: [number, number] = [-1, -1];
  private progress: number = FORMATION.wordmark;
  private lastFrame = 0;
  private introStart = -1;
  private readonly introDuration: number;
  private introBase: number = FORMATION.wordmark;
  private introDone = false;
  private readonly trail = Array.from({ length: TRAIL_COUNT }, () => new Vector3());
  private torch = 0;
  private pointerSpeed = 0;
  /** Pointer velocity in NDC per second, smoothed; this is the wind. */
  private readonly wind = { x: 0, y: 0, lastX: 0, lastY: 0, tracking: false };

  constructor(count: number, compact: boolean) {
    this.count = count;
    this.introDuration = compact ? INTRO.compact : INTRO.duration;
    this.anchors = createAnchors(count);
    this.released = new Uint8Array(count);
    this.seeds = new Float32Array(count * 4);
    this.sim = new PaperSim(count, this.seeds);

    // The tiny notes on a phone still curl smoothly with a quarter of the triangles.
    const segments = compact ? 5 : 10;
    const plane = new PlaneGeometry(1, 1, segments, segments);
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(plane.getIndex());
    geometry.setAttribute("position", plane.getAttribute("position"));
    geometry.setAttribute("uv", plane.getAttribute("uv"));
    geometry.instanceCount = count;

    // The simulation's own buffers are the vertex attributes: no copy per frame.
    const pos = instanced(this.sim.position, 3, true);
    const quat = instanced(this.sim.rotation, 4, true);
    const shape = instanced(this.anchors.shape, 4, true);
    const body = instanced(this.sim.body, 4, true);
    this.live = [pos, quat, shape, body];
    this.fixed = {
      color: instanced(new Float32Array(count * 3), 3),
      seed: instanced(this.seeds, 4),
      cell: instanced(new Float32Array(count * 2), 2),
    };
    geometry.setAttribute("aPos", pos);
    geometry.setAttribute("aQuat", quat);
    geometry.setAttribute("aShape", shape);
    geometry.setAttribute("aBody", body);
    geometry.setAttribute("aColor", this.fixed.color);
    geometry.setAttribute("aSeed", this.fixed.seed);
    geometry.setAttribute("aCell", this.fixed.cell);

    this.screenTexture = new DataTexture(new Uint8Array(1), 1, 1, RedFormat, UnsignedByteType);
    this.screenTexture.needsUpdate = true;

    const material = new ShaderMaterial({
      vertexShader: noteVertexShader,
      fragmentShader: noteFragmentShader,
      side: DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: 1 },
        uAspect: { value: 1 },
        uPointerSpeed: { value: 0 },
        uKindA: { value: new Vector4() },
        uKindB: { value: new Vector4() },
        uTrail: { value: this.trail },
        uRipples: { value: Array.from({ length: RIPPLE_COUNT }, () => new Vector4(0, 0, -1e9, 1)) },
        uScreen: { value: this.screenTexture },
        uInk: { value: this.ink.texture },
        uFog: { value: new Vector2(13, 46) },
      },
    });

    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /**
   * Swaps in a freshly built set of formations, e.g. after a resize. With
   * `burst` the notes are thrown off the wall first and fly to their new
   * places, which is how the wall respells itself.
   */
  setFormations(set: FormationSet, burst = false): void {
    if (set.count !== this.count) throw new Error("Formation set does not match the swarm size");
    this.set = set;
    this.seeds.set(set.seeds);
    (this.fixed.color.array as Float32Array).set(set.colors);
    (this.fixed.cell.array as Float32Array).set(set.cells);
    this.fixed.color.needsUpdate = true;
    this.fixed.seed.needsUpdate = true;
    this.fixed.cell.needsUpdate = true;

    const pile = set.formations[FORMATION.pile];
    this.sim.configure({ ...set.view, cameraDistance: CAMERA.distance }, pile.position, pile.rotation);
    if (burst) this.sim.burst();

    this.screen = new PixelScreen(set.grid.cols, set.grid.rows);
    this.screenTexture.dispose();
    this.screenTexture = new DataTexture(this.screen.bytes, set.grid.cols, set.grid.rows, RedFormat, UnsignedByteType);
    this.screenTexture.magFilter = NearestFilter;
    this.screenTexture.minFilter = NearestFilter;
    this.screenTexture.unpackAlignment = 1;
    this.screenTexture.needsUpdate = true;
    this.mesh.material.uniforms.uScreen.value = this.screenTexture;

    this.pair = [-1, -1];
    this.mesh.visible = true;
  }

  update(camera: PerspectiveCamera, aspect: number, dt: number): void {
    const set = this.set;
    if (!set) return;
    const time = stageTime();
    const uniforms = this.mesh.material.uniforms;
    const reduced = stage.reducedMotion;
    const target = clamp(stage.progress + FORMATION.wordmark, FORMATION.wordmark, LAST);

    // Which two formations are on screen, and how far between them.
    let mix: number;
    if (!this.introDone) {
      if (this.introStart < 0) {
        this.introStart = time;
        this.introBase = Math.round(target);
        this.progress = this.introBase;
      }
      const elapsed = (time - this.introStart - INTRO.delay) / (reduced ? 0.8 : this.introDuration);
      mix = clamp(elapsed, 0, 1);
      this.setPair(FORMATION.scatter, this.introBase);
      this.introDone = elapsed >= 1;
    } else {
      this.progress += (target - this.progress) * damp(7, dt);
      const from = Math.min(Math.floor(this.progress), LAST - 1);
      this.setPair(from, from + 1);
      mix = this.progress - from;
    }
    const [from, to] = this.pair;
    const involves = (formation: number) => from === formation || to === formation;

    // Anchors: where each note belongs on the wall this frame.
    const tunnelScene = stage.scenes[TUNNEL_SCENE] ?? 0;
    const tunnelMotion: FormationMotion = {
      spin: (reduced ? 0 : time * 0.04) + tunnelScene * 1.6,
      travel: tunnelScene * TUNNEL.travel,
    };
    blendFormations(
      {
        from: set.formations[from],
        to: set.formations[to],
        mix,
        stagger: this.introDone ? 0.8 : 1.4,
        seeds: this.seeds,
        fromMotion: from === FORMATION.tunnel ? tunnelMotion : STILL,
        toMotion: to === FORMATION.tunnel ? tunnelMotion : STILL,
        tumble: !reduced,
      },
      this.anchors,
    );
    // Heading for the pile means being let go: those notes fall instead of being placed.
    const dropping = to === FORMATION.pile;
    for (let i = 0; i < this.count; i++) {
      this.released[i] = dropping && this.anchors.shape[i * 4 + 2] > 0.001 ? 1 : 0;
    }

    const shown = from + (to - from) * mix;
    const tunnelWeight = smoothstep(0, 1, 1 - Math.abs(shown - FORMATION.tunnel));

    // The pointer as a torch, with a ghost that wanders when nobody is steering.
    const pointer = stage.pointer;
    const live = pointer.present && time - pointer.lastMove < 3.5;
    const head = this.trail[0];
    const previous = { x: head.x, y: head.y };
    const follow = damp(live ? 14 : 2.5, dt);
    head.x += ((live ? pointer.x : Math.sin(time * 0.31) * 0.62) - head.x) * follow;
    head.y += ((live ? pointer.y : Math.sin(time * 0.47 + 1.3) * 0.4) - head.y) * follow;
    this.torch += ((live ? 1 : 0.7) - this.torch) * damp(4, dt);
    head.z = this.torch;
    for (let i = 1; i < TRAIL_COUNT; i++) {
      const link = this.trail[i];
      const lead = this.trail[i - 1];
      const ease = damp(9 - i * 1.5, dt);
      link.x += (lead.x - link.x) * ease;
      link.y += (lead.y - link.y) * ease;
      link.z = this.torch * TRAIL_WEIGHTS[i];
    }
    const speed = dt > 0 ? Math.hypot((head.x - previous.x) * aspect, head.y - previous.y) / dt : 0;
    this.pointerSpeed += (Math.min(speed / 2.4, 1) - this.pointerSpeed) * damp(6, dt);

    // Wind is the real pointer's own velocity; the ghost never tears notes off.
    const wind = this.wind;
    if (pointer.jumped) {
      wind.tracking = false;
      pointer.jumped = false;
    }
    const moving = live && wind.tracking && dt > 0;
    const strokeFrom = moving ? { x: wind.lastX, y: wind.lastY } : pointer;
    const windEase = damp(10, dt);
    wind.x += ((moving ? (pointer.x - wind.lastX) / dt : 0) - wind.x) * windEase;
    wind.y += ((moving ? (pointer.y - wind.lastY) / dt : 0) - wind.y) * windEase;
    wind.lastX = pointer.x;
    wind.lastY = pointer.y;
    wind.tracking = live;

    const ripples = uniforms.uRipples.value as Vector4[];
    stage.ripples.forEach((ripple, i) => ripples[i].set(ripple.x, ripple.y, ripple.time, 1));

    const painting = stage.signal === "draw" && involves(FORMATION.grid);
    if (this.screen && involves(FORMATION.grid)) {
      // Paint the real stroke, including taps that start and end between frames.
      if (painting && (live || pointer.lastMove > this.lastFrame)) this.drawInk(strokeFrom, pointer, set);
      if (stage.signal === "mirror") {
        const picture = readCamera(set.grid.cols, set.grid.rows);
        if (picture) mirrorFrame(picture, set.grid.cols, set.grid.rows, this.screen.feed);
      }
      const now = new Date();
      this.screen.step(dt, stage.signal, {
        time,
        hours: now.getHours(),
        minutes: now.getMinutes(),
        seconds: now.getSeconds(),
      });
      this.screenTexture.needsUpdate = true;
    }
    this.lastFrame = time;

    // Camera: a little parallax from the pointer, a wider lens inside the tunnel.
    const sway = reduced ? 0 : 1;
    const settle = damp(3, dt);
    camera.position.x += (head.x * 0.5 * sway - camera.position.x) * settle;
    camera.position.y += (head.y * 0.32 * sway - camera.position.y) * settle;
    camera.position.z = CAMERA.distance;
    camera.lookAt(0, 0, -30 * tunnelWeight);
    const fov = CAMERA.fov + 17 * tunnelWeight;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

    // Paper: peel, fall, pile up, fly home.
    const inTunnel = involves(FORMATION.tunnel);
    const toPile = involves(FORMATION.pile);
    const nearest = mix < 0.5 ? from : to;
    this.sim.step({
      dt,
      anchors: this.anchors,
      released: this.released,
      viewProjection: this.viewProjection.elements,
      tanHalfFov: Math.tan((camera.fov * Math.PI) / 360),
      aspect,
      pointer: {
        fromX: strokeFrom.x,
        fromY: strokeFrom.y,
        x: pointer.x,
        y: pointer.y,
        vx: live ? wind.x : 0,
        vy: live ? wind.y : 0,
      },
      blasts: stage.blasts,
      floor: toPile || !inTunnel,
      wall: !toPile && !inTunnel,
      // Painting needs fast strokes, so the screen holds on to its pixels while drawing.
      adhesion: painting ? 1e6 : (ADHESION[nearest] ?? 1),
      calm: reduced,
    });
    stage.blasts.length = 0;
    for (const attribute of this.live) attribute.needsUpdate = true;

    uniforms.uTime.value = time;
    uniforms.uMotion.value = reduced ? 0.25 : 1;
    uniforms.uAspect.value = aspect;
    uniforms.uPointerSpeed.value = this.pointerSpeed;
    (uniforms.uFog.value as Vector2).set(13, 46 + 42 * tunnelWeight);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.screenTexture.dispose();
    this.ink.dispose();
  }

  private setPair(from: number, to: number): void {
    if (this.pair[0] === from && this.pair[1] === to) return;
    const uniforms = this.mesh.material.uniforms;
    (uniforms.uKindA.value as Vector4).fromArray(KINDS[from]);
    (uniforms.uKindB.value as Vector4).fromArray(KINDS[to]);
    this.pair = [from, to];
  }

  /** Paints the pointer's path onto the pixel screen. */
  private drawInk(from: { x: number; y: number }, to: { x: number; y: number }, set: FormationSet): void {
    if (!this.screen) return;
    const { cols, rows, cellSize } = set.grid;
    const toCell = (point: { x: number; y: number }) => ({
      col: (point.x * set.view.width) / 2 / cellSize + cols / 2,
      row: rows / 2 - (point.y * set.view.height) / 2 / cellSize,
    });
    const start = toCell(from);
    const end = toCell(to);
    const steps = Math.max(1, Math.ceil(Math.hypot(end.col - start.col, end.row - start.row) / 0.6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.screen.stamp(start.col + (end.col - start.col) * t, start.row + (end.row - start.row) * t, 1.9);
    }
  }
}
