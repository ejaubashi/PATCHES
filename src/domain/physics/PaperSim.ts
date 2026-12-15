import type { Anchors } from "../formations/blend.ts";
import { clamp, smoothstep } from "../math/scalar.ts";
import { createRng, type Rng } from "../random.ts";

export const NOTE_STATE = { stuck: 0, free: 1, resting: 2, homing: 3 } as const;

/** A shove at a point on screen, in normalised device coordinates. */
export interface Blast {
  x: number;
  y: number;
  strength: number;
}

/** The room the notes fall in: the visible wall plus how far the camera stands from it. */
export interface SimSpace {
  width: number;
  height: number;
  cameraDistance: number;
}

export interface SimFrame {
  /** Seconds. */
  dt: number;
  anchors: Anchors;
  /** 1 for notes the wall has let go of on purpose (the pile scene). */
  released: Uint8Array;
  /** Column-major 4x4 view-projection matrix. */
  viewProjection: ArrayLike<number>;
  tanHalfFov: number;
  aspect: number;
  /**
   * The pointer's move this frame, from one NDC position to the next, and its
   * velocity in NDC per second. Wind blows along the whole stroke, so a flick
   * that crosses the wall between two frames still reaches every note it passed.
   */
  pointer: { fromX: number; fromY: number; x: number; y: number; vx: number; vy: number };
  blasts: readonly Blast[];
  /** Whether loose notes land at the bottom of the frame. */
  floor: boolean;
  /** Whether there is a wall at z = 0 that notes cannot pass through. */
  wall: boolean;
  /** Higher values make notes harder to peel with wind. */
  adhesion: number;
  /** Reduced motion: wind neither peels nor disturbs resting notes. */
  calm: boolean;
}

const GRAVITY = 10;
/** Air resistance across the sheet's face and along its edge. The gap is what makes paper glide. */
const DRAG = { face: 2.3, edge: 0.35 } as const;
const TORQUE = 5.5;
const SPIN_DRAG = 2.4;
const SPIN_LIMIT = 14;
const TURBULENCE = 2.2;
const WIND = { spread: 0.07, limit: 16 } as const;
const PEEL = { threshold: 5.5, gain: 0.6, decay: 0.6, minGain: 0.4 } as const;
const BLAST = { spread: 0.11, push: 9, lift: 3 } as const;
const WAKE_WIND = 3;
/** Seconds before a loose note flies home: in the air, and once it has landed. */
const RECALL = { air: 9, rest: 2.5, spread: 3.5 } as const;
const HOME = { stiffness: 30, damping: 9.5, limit: 70, snapDistance: 0.05, snapSpeed: 0.8, patience: 2 } as const;
/** Released notes close most of the gap to their spot every second, however far away they start. */
const GUIDE = { approach: 2.2, response: 5, speedLimit: 70 } as const;
const PILE = { thickness: 0.1, slope: 0.16, near: 5, far: -2.5, rows: 5, cell: 0.3 } as const;

/**
 * Rigid-body paper. A note is stuck to its anchor until wind or a blast peels
 * it, then falls under gravity with direction-dependent drag, lands on a heap
 * at the bottom of the frame, and eventually flies home.
 */
export class PaperSim {
  readonly count: number;
  /** xyz per note. */
  readonly position: Float32Array;
  /** Quaternion xyzw per note. */
  readonly rotation: Float32Array;
  /** peel, looseness, flutter, flash - what the renderer needs beyond the pose. */
  readonly body: Float32Array;
  readonly state: Uint8Array;

  private readonly velocity: Float32Array;
  private readonly spin: Float32Array;
  /** Seconds spent in the current state. */
  private readonly clock: Float32Array;
  /**
   * 0 for a note that was peeled, 1 for one let go by `released` and still on
   * its way to the pile, 2 once it has touched down there. Released notes go
   * home as soon as `released` clears.
   */
  private readonly loose: Uint8Array;
  private readonly cell: Int32Array;
  private readonly lift: Float32Array;
  /** Seconds a loose note may stay out before it is called home; infinite unless `burst` set it. */
  private readonly leash: Float32Array;
  private readonly seeds: Float32Array;
  private readonly random: Rng;
  private space: SimSpace = { width: 1, height: 1, cameraDistance: 1 };
  private restRotation: Float32Array = new Float32Array(0);
  private guide: Float32Array = new Float32Array(0);
  private field: Float32Array = new Float32Array(0);
  private columns = 1;
  private rows: number = PILE.rows;

  constructor(count: number, seeds: Float32Array, seed = 1) {
    this.count = count;
    this.seeds = seeds;
    this.random = createRng(seed);
    this.position = new Float32Array(count * 3);
    this.rotation = new Float32Array(count * 4);
    this.body = new Float32Array(count * 4);
    this.state = new Uint8Array(count);
    this.velocity = new Float32Array(count * 3);
    this.spin = new Float32Array(count * 3);
    this.clock = new Float32Array(count);
    this.loose = new Uint8Array(count);
    this.cell = new Int32Array(count).fill(-1);
    this.lift = new Float32Array(count);
    this.leash = new Float32Array(count).fill(Infinity);
    for (let i = 0; i < count; i++) this.rotation[i * 4 + 3] = 1;
  }

  /**
   * Sets the room and the pile layout: `guide` is where each released note
   * should come down (xyz, only x and z are used) and `restRotation` how it
   * lies once landed. Notes already on the floor are woken to land again.
   */
  configure(space: SimSpace, guide: Float32Array, restRotation: Float32Array): void {
    this.space = space;
    this.guide = guide;
    this.restRotation = restRotation;
    this.columns = clamp(Math.round((space.width * 1.5) / PILE.cell), 8, 64);
    this.rows = PILE.rows;
    this.field = new Float32Array(this.columns * this.rows);
    for (let i = 0; i < this.count; i++) {
      this.cell[i] = -1;
      if (this.state[i] === NOTE_STATE.resting) this.state[i] = NOTE_STATE.free;
    }
  }

  /**
   * Throws every note on the wall outward for a moment; each flies home within
   * a second. Call it when the anchors are about to change wholesale, so the
   * wall visibly rearranges instead of snapping.
   */
  burst(): void {
    const { position, velocity, spin, random } = this;
    for (let i = 0; i < this.count; i++) {
      if (this.state[i] !== NOTE_STATE.stuck && this.state[i] !== NOTE_STATE.homing) continue;
      const i3 = i * 3;
      const reach = Math.hypot(position[i3], position[i3 + 1]);
      const angle = random() * Math.PI * 2;
      const dirX = reach > 0.05 ? position[i3] / reach : Math.cos(angle);
      const dirY = reach > 0.05 ? position[i3 + 1] / reach : Math.sin(angle);
      const speed = 2 + random() * 5;
      velocity[i3] = dirX * speed + (random() - 0.5) * 2;
      velocity[i3 + 1] = dirY * speed + random() * 2;
      velocity[i3 + 2] = 1 + random() * 3;
      spin[i3] = (random() - 0.5) * 16;
      spin[i3 + 1] = (random() - 0.5) * 16;
      spin[i3 + 2] = (random() - 0.5) * 16;
      this.state[i] = NOTE_STATE.free;
      this.loose[i] = 0;
      this.clock[i] = 0;
      this.leash[i] = 0.25 + random() * 0.75;
    }
  }

  /** How many notes are currently off the wall. */
  looseCount(): number {
    let total = 0;
    for (let i = 0; i < this.count; i++) if (this.state[i] !== NOTE_STATE.stuck) total++;
    return total;
  }

  step(frame: SimFrame): void {
    const dt = Math.min(frame.dt, 1 / 30);
    if (dt <= 0) return;
    const { anchors, released, viewProjection: m, pointer } = frame;
    const { position, rotation, body, state, velocity, spin, clock, seeds, random } = this;
    const reachY = frame.tanHalfFov;
    const reachX = reachY * frame.aspect;
    const flashFade = Math.exp(-6 * dt);
    // On a narrow screen the same gust would cover most of the wall, so its reach shrinks with the frame.
    const reach = clamp(frame.aspect, 0.5, 1) ** 2;
    const windSpread = WIND.spread * reach;
    const blastSpread = BLAST.spread * reach;
    const strokeX = (pointer.x - pointer.fromX) * frame.aspect;
    const strokeY = pointer.y - pointer.fromY;
    const strokeLength = strokeX * strokeX + strokeY * strokeY;
    const spinFade = Math.exp(-SPIN_DRAG * dt);

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const ax = anchors.position[i3];
      const ay = anchors.position[i3 + 1];
      const az = anchors.position[i3 + 2];
      const size = anchors.shape[i4];
      const inFlight = anchors.shape[i4 + 3] > 0.02;
      let mode = state[i];
      let x = mode === NOTE_STATE.stuck ? ax : position[i3];
      let y = mode === NOTE_STATE.stuck ? ay : position[i3 + 1];
      let z = mode === NOTE_STATE.stuck ? az : position[i3 + 2];

      // Wind and blasts are felt where the note appears on screen.
      let windX = 0;
      let windY = 0;
      let pushX = 0;
      let pushY = 0;
      let push = 0;
      // Wind speed before it is capped: peeling depends on how far the air moved, not for how long.
      let gale = 0;
      const depth = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (depth > 0.05) {
        const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / depth;
        const sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / depth;
        // Distance to the pointer's stroke, not just to where it ended up.
        let dx = (sx - pointer.fromX) * frame.aspect;
        let dy = sy - pointer.fromY;
        if (strokeLength > 1e-9) {
          const along = clamp((dx * strokeX + dy * strokeY) / strokeLength, 0, 1);
          dx -= strokeX * along;
          dy -= strokeY * along;
        }
        const falloff = Math.exp(-(dx * dx + dy * dy) / windSpread);
        windX = pointer.vx * reachX * depth * falloff;
        windY = pointer.vy * reachY * depth * falloff;
        gale = Math.hypot(windX, windY);
        if (gale > WIND.limit) {
          windX *= WIND.limit / gale;
          windY *= WIND.limit / gale;
        }
        for (const blast of frame.blasts) {
          const bx = (sx - blast.x) * frame.aspect;
          const by = sy - blast.y;
          const distance = Math.hypot(bx, by);
          const force = Math.exp(-(distance * distance) / blastSpread) * blast.strength;
          if (force < 0.04) continue;
          if (distance > 1e-4) {
            pushX += (bx / distance) * force;
            pushY += (by / distance) * force;
          }
          push += force;
        }
      }
      const wind = Math.hypot(windX, windY);
      body[i4 + 3] *= flashFade;

      if (mode === NOTE_STATE.stuck) {
        position[i3] = ax;
        position[i3 + 1] = ay;
        position[i3 + 2] = az;
        const qx = anchors.rotation[i4];
        const qy = anchors.rotation[i4 + 1];
        const qz = anchors.rotation[i4 + 2];
        const qw = anchors.rotation[i4 + 3];
        rotation[i4] = qx;
        rotation[i4 + 1] = qy;
        rotation[i4 + 2] = qz;
        rotation[i4 + 3] = qw;
        body[i4 + 1] = 0;
        body[i4 + 2] = 0;

        if (released[i]) {
          // Let go for the pile: drop with a small nudge.
          velocity[i3] = (random() - 0.5) * 1.2;
          velocity[i3 + 1] = random() * 0.8;
          velocity[i3 + 2] = (random() - 0.5) * 1.2;
          spin[i3] = (random() - 0.5) * 5;
          spin[i3 + 1] = (random() - 0.5) * 5;
          spin[i3 + 2] = (random() - 0.5) * 5;
          state[i] = NOTE_STATE.free;
          this.loose[i] = 1;
          clock[i] = 0;
          continue;
        }

        let peel = body[i4];
        const peelable = anchors.shape[i4 + 1] >= PEEL.minGain && !inFlight;
        const over = frame.calm ? 0 : gale - PEEL.threshold;
        if (peelable && over > 0) peel += (over * PEEL.gain * (0.6 + 0.8 * seeds[i4]) * dt) / frame.adhesion;
        else peel = Math.max(0, peel - PEEL.decay * dt);
        if (peelable) peel += push * 1.8 * (0.6 + 0.8 * seeds[i4 + 1]);

        if (peel >= 1) {
          // Pop off along the sheet's normal, carried by whatever tore it loose.
          const nx = 2 * (qx * qz + qw * qy);
          const ny = 2 * (qy * qz - qw * qx);
          const nz = 1 - 2 * (qx * qx + qy * qy);
          const pop = 1.2 + 1.6 * seeds[i4 + 1];
          velocity[i3] = windX * 0.45 + nx * pop + pushX * BLAST.push;
          velocity[i3 + 1] = windY * 0.45 + ny * pop + pushY * BLAST.push + push * 1.5 + 0.6;
          velocity[i3 + 2] = nz * pop + push * BLAST.lift;
          const kick = 3 + wind * 0.35 + push * 6;
          spin[i3] = (random() - 0.5) * 2 * kick;
          spin[i3 + 1] = (random() - 0.5) * 2 * kick;
          spin[i3 + 2] = (random() - 0.5) * 2 * kick;
          state[i] = NOTE_STATE.free;
          this.loose[i] = 0;
          clock[i] = 0;
          peel = 1;
        }
        body[i4] = peel;
        continue;
      }

      clock[i] += dt;
      const recalled = this.loose[i] !== 0 && !released[i];

      if (mode === NOTE_STATE.resting) {
        const at = this.cell[i];
        const floating = y - this.floorAt(z) > this.field[at] - this.lift[i] + PILE.slope * 0.75;
        const disturbed = push > 0.06 || (!frame.calm && wind > WAKE_WIND);
        const patience = Math.min(this.leash[i], RECALL.rest + RECALL.spread * seeds[i4 + 2]);
        const goHome = !released[i] && (recalled || inFlight || clock[i] > patience);
        if (!frame.floor || floating || disturbed || goHome) {
          this.unrest(i);
          if (goHome && !disturbed) {
            mode = NOTE_STATE.homing;
          } else {
            mode = NOTE_STATE.free;
            // Kicked up hard enough to see: a gust through the heap should send paper flying.
            velocity[i3] = windX * 0.7 + pushX * BLAST.push + (random() - 0.5);
            velocity[i3 + 1] = disturbed ? 2.5 + seeds[i4] * 3 + wind * 0.2 + push * 4 : 0;
            velocity[i3 + 2] = push * BLAST.lift * 0.4 + (random() - 0.5) * 0.6;
            spin[i3] = (random() - 0.5) * 8;
            spin[i3 + 1] = (random() - 0.5) * 8;
            spin[i3 + 2] = (random() - 0.5) * 8;
          }
          state[i] = mode;
          clock[i] = 0;
        } else {
          // Ease into the pose the note lies in.
          this.turnToward(i4, this.restRotation, 1 - Math.exp(-10 * dt));
          body[i4] += (0.15 - body[i4]) * (1 - Math.exp(-4 * dt));
          body[i4 + 1] = 1;
          body[i4 + 2] = 0;
          continue;
        }
      }

      if (mode === NOTE_STATE.free) {
        const overdue = clock[i] > Math.min(this.leash[i], RECALL.air + RECALL.spread * seeds[i4 + 2]);
        if (!released[i] && (recalled || inFlight || overdue)) {
          mode = NOTE_STATE.homing;
          state[i] = mode;
          clock[i] = 0;
        }
      } else if (mode === NOTE_STATE.homing && released[i]) {
        mode = NOTE_STATE.free;
        state[i] = mode;
        this.loose[i] = 1;
        clock[i] = 0;
      }

      let vx = velocity[i3];
      let vy = velocity[i3 + 1];
      let vz = velocity[i3 + 2];

      if (mode === NOTE_STATE.homing) {
        const dx = ax - x;
        const dy = ay - y;
        const dz = az - z;
        const distance = Math.hypot(dx, dy, dz);
        let fx = dx * HOME.stiffness - vx * HOME.damping;
        let fy = dy * HOME.stiffness - vy * HOME.damping;
        let fz = dz * HOME.stiffness - vz * HOME.damping;
        const force = Math.hypot(fx, fy, fz);
        if (force > HOME.limit) {
          fx *= HOME.limit / force;
          fy *= HOME.limit / force;
          fz *= HOME.limit / force;
        }
        vx += fx * dt;
        vy += fy * dt;
        vz += fz * dt;
        x += vx * dt;
        y += vy * dt;
        z += vz * dt;
        if (clock[i] > HOME.patience) {
          // A moving anchor can outrun the spring; close the gap regardless.
          const pull = 1 - Math.exp(-12 * dt);
          x += (ax - x) * pull;
          y += (ay - y) * pull;
          z += (az - z) * pull;
        }
        this.turnToward(i4, anchors.rotation, 1 - Math.exp(-(5 + 12 * (1 - clamp(distance / 2, 0, 1))) * dt));
        const speed = Math.hypot(vx, vy, vz);
        const arrived = distance < HOME.snapDistance && speed < HOME.snapSpeed;
        if (arrived || clock[i] > HOME.patience + 0.6) {
          state[i] = NOTE_STATE.stuck;
          this.loose[i] = 0;
          this.leash[i] = Infinity;
          vx = vy = vz = 0;
          x = ax;
          y = ay;
          z = az;
          body[i4] = 0;
          body[i4 + 1] = 0;
          body[i4 + 2] = 0;
          body[i4 + 3] = 1;
        } else {
          body[i4] += (0.35 - body[i4]) * (1 - Math.exp(-4 * dt));
          body[i4 + 1] = clamp(distance / 1.2, 0, 1);
          body[i4 + 2] = clamp(speed / 8, 0, 1);
        }
      } else {
        // Free fall. Paper resists moving face-first far more than edge-first.
        const qx = rotation[i4];
        const qy = rotation[i4 + 1];
        const qz = rotation[i4 + 2];
        const qw = rotation[i4 + 3];
        const nx = 2 * (qx * qz + qw * qy);
        const ny = 2 * (qy * qz - qw * qx);
        const nz = 1 - 2 * (qx * qx + qy * qy);
        const ux = vx - windX;
        const uy = vy - windY;
        const uz = vz;
        const facing = ux * nx + uy * ny + uz * nz;
        const tx = ux - facing * nx;
        const ty = uy - facing * ny;
        const tz = uz - facing * nz;
        let fx = -(DRAG.face * facing * nx + DRAG.edge * tx) + pushX * BLAST.push * 2;
        let fy = -(DRAG.face * facing * ny + DRAG.edge * ty) + (pushY * BLAST.push + push * 3) * 2;
        let fz = -(DRAG.face * facing * nz + DRAG.edge * tz) + push * BLAST.lift * 2;
        let gravity = GRAVITY;
        let guideDistance = 0;

        if (released[i] && this.loose[i] !== 2) {
          // Steer over the note's spot in the pile; fall once it is close.
          const gx = this.guide[i3] - x;
          const gz = this.guide[i3 + 2] - z;
          guideDistance = Math.hypot(gx, gz);
          const cruise = Math.min(guideDistance * GUIDE.approach, GUIDE.speedLimit) / Math.max(guideDistance, 1e-3);
          fx += (gx * cruise - vx) * GUIDE.response;
          fz += (gz * cruise - vz) * GUIDE.response;
          gravity *= 1 - 0.85 * smoothstep(3, 12, guideDistance);
        } else {
          const edge = this.space.width * 0.72;
          if (Math.abs(x) > edge) fx -= Math.sign(x) * (Math.abs(x) - edge) * 6;
          if (z > 7) fz -= (z - 7) * 8;
        }
        fy -= gravity;

        vx += fx * dt;
        vy += fy * dt;
        vz += fz * dt;
        x += vx * dt;
        y += vy * dt;
        z += vz * dt;
        // The wall only stops notes coming at it from the front; background notes live behind it.
        if (frame.wall && z < 0.06 && z > -0.5 && vz < 0) {
          z = 0.06;
          vz = Math.abs(vz) * 0.25;
        }

        // The pressure centre sits toward the leading edge, which pitches it up: flutter.
        let wx = spin[i3];
        let wy = spin[i3 + 1];
        let wz = spin[i3 + 2];
        const slip = Math.hypot(tx, ty, tz);
        if (slip > 1e-3) {
          const lx = tx / slip;
          const ly = ty / slip;
          const lz = tz / slip;
          const twist = ((frame.calm ? 0.3 : 1) * -TORQUE * facing * dt) / Math.max(size, 0.25);
          wx += (ly * nz - lz * ny) * twist;
          wy += (lz * nx - lx * nz) * twist;
          wz += (lx * ny - ly * nx) * twist;
        }
        const rough = TURBULENCE * Math.min(1, Math.hypot(ux, uy, uz) / 4) * dt;
        wx = (wx + (random() - 0.5) * rough) * spinFade;
        wy = (wy + (random() - 0.5) * rough) * spinFade;
        wz = (wz + (random() - 0.5) * rough) * spinFade;
        const turn = Math.hypot(wx, wy, wz);
        if (turn > SPIN_LIMIT) {
          wx *= SPIN_LIMIT / turn;
          wy *= SPIN_LIMIT / turn;
          wz *= SPIN_LIMIT / turn;
        }
        spin[i3] = wx;
        spin[i3 + 1] = wy;
        spin[i3 + 2] = wz;
        const hx = wx * dt * 0.5;
        const hy = wy * dt * 0.5;
        const hz = wz * dt * 0.5;
        const rx = qx + hx * qw + hy * qz - hz * qy;
        const ry = qy + hy * qw + hz * qx - hx * qz;
        const rz = qz + hz * qw + hx * qy - hy * qx;
        const rw = qw - hx * qx - hy * qy - hz * qz;
        const norm = 1 / Math.hypot(rx, ry, rz, rw);
        rotation[i4] = rx * norm;
        rotation[i4 + 1] = ry * norm;
        rotation[i4 + 2] = rz * norm;
        rotation[i4 + 3] = rw * norm;

        body[i4] += (0.2 - body[i4]) * (1 - Math.exp(-3 * dt));
        body[i4 + 1] = 1;
        body[i4 + 2] = clamp(Math.hypot(ux, uy, uz) / 8, 0, 1);

        if (frame.floor) {
          const at = this.cellAt(x, z);
          const surface = this.floorAt(z) + this.field[at];
          if (y < surface && vy < 0.5) {
            y = surface;
            // Touched down by its spot: from here the heap decides where it ends up, not the guide.
            if (released[i] && guideDistance < 1.5) this.loose[i] = 2;
            const downhill = this.lowerNeighbour(at);
            if (downhill >= 0) {
              // Too steep to stay: slide toward the lower side.
              vx += Math.sign((downhill % this.columns) - (at % this.columns)) * 1.6;
              vz += Math.sign(Math.floor(downhill / this.columns) - Math.floor(at / this.columns)) * 0.8;
              vy = 0.8;
            } else if ((!released[i] || this.loose[i] === 2) && Math.hypot(vx, vz) < 3) {
              this.cell[i] = at;
              this.lift[i] = (PILE.thickness * size * size) / this.cellArea();
              this.field[at] += this.lift[i];
              state[i] = NOTE_STATE.resting;
              clock[i] = 0;
              vx = vy = vz = 0;
              spin[i3] = spin[i3 + 1] = spin[i3 + 2] = 0;
            } else {
              const grip = Math.exp(-5 * dt);
              vx *= grip;
              vz *= grip;
              vy = 0;
            }
          }
        }
      }

      velocity[i3] = vx;
      velocity[i3 + 1] = vy;
      velocity[i3 + 2] = vz;
      position[i3] = x;
      position[i3 + 1] = y;
      position[i3 + 2] = z;
    }
  }

  /** Height of the bottom edge of the frame at a given depth, where loose notes land. */
  private floorAt(z: number): number {
    const { height, cameraDistance } = this.space;
    // A little above the edge, so even a small note that has landed stays in view.
    return (-height / 2) * ((cameraDistance - z) / cameraDistance) + 0.1;
  }

  private cellArea(): number {
    return ((this.space.width * 1.5) / this.columns) * ((PILE.near - PILE.far) / this.rows);
  }

  private cellAt(x: number, z: number): number {
    const span = this.space.width * 1.5;
    const column = clamp(Math.floor(((x + span / 2) / span) * this.columns), 0, this.columns - 1);
    const row = clamp(Math.floor(((z - PILE.far) / (PILE.near - PILE.far)) * this.rows), 0, this.rows - 1);
    return row * this.columns + column;
  }

  /** The lowest adjacent cell, if the drop to it is steeper than a heap of paper holds. */
  private lowerNeighbour(at: number): number {
    const column = at % this.columns;
    const row = Math.floor(at / this.columns);
    let best = -1;
    let lowest = this.field[at] - PILE.slope;
    const consider = (index: number) => {
      if (this.field[index] < lowest) {
        lowest = this.field[index];
        best = index;
      }
    };
    if (column > 0) consider(at - 1);
    if (column < this.columns - 1) consider(at + 1);
    if (row > 0) consider(at - this.columns);
    if (row < this.rows - 1) consider(at + this.columns);
    return best;
  }

  private unrest(index: number): void {
    const at = this.cell[index];
    if (at >= 0) this.field[at] = Math.max(0, this.field[at] - this.lift[index]);
    this.cell[index] = -1;
  }

  /** Normalised lerp of a note's rotation toward the same slot in `target`. */
  private turnToward(i4: number, target: Float32Array, amount: number): void {
    const q = this.rotation;
    const sign = q[i4] * target[i4] + q[i4 + 1] * target[i4 + 1] + q[i4 + 2] * target[i4 + 2] + q[i4 + 3] * target[i4 + 3] < 0 ? -1 : 1;
    const x = q[i4] + (target[i4] * sign - q[i4]) * amount;
    const y = q[i4 + 1] + (target[i4 + 1] * sign - q[i4 + 1]) * amount;
    const z = q[i4 + 2] + (target[i4 + 2] * sign - q[i4 + 2]) * amount;
    const w = q[i4 + 3] + (target[i4 + 3] * sign - q[i4 + 3]) * amount;
    const norm = 1 / Math.hypot(x, y, z, w);
    q[i4] = x * norm;
    q[i4 + 1] = y * norm;
    q[i4 + 2] = z * norm;
    q[i4 + 3] = w * norm;
  }
}
