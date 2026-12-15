import { clamp } from "../math/scalar.ts";
import type { Formation } from "./types.ts";

const TAU = Math.PI * 2;

/** Rigid motion of a whole formation: a turn about z and a slide along it. */
export interface FormationMotion {
  spin: number;
  travel: number;
}

export const STILL: FormationMotion = { spin: 0, travel: 0 };

/** Where every note belongs on the wall this frame. */
export interface Anchors {
  count: number;
  /** xyz */
  position: Float32Array;
  /** quaternion xyzw */
  rotation: Float32Array;
  /** scale, gain, eased progress, airborne amount */
  shape: Float32Array;
}

export function createAnchors(count: number): Anchors {
  return {
    count,
    position: new Float32Array(count * 3),
    rotation: new Float32Array(count * 4),
    shape: new Float32Array(count * 4),
  };
}

export interface BlendInput {
  from: Formation;
  to: Formation;
  /** 0 is `from`, 1 is `to`. */
  mix: number;
  /** How far apart notes start their move; 0 moves them all together. */
  stagger: number;
  /** Four random numbers per note. */
  seeds: Float32Array;
  fromMotion: FormationMotion;
  toMotion: FormationMotion;
  /** Whether notes somersault on the way. */
  tumble: boolean;
}

interface Turn {
  cos: number;
  sin: number;
  halfCos: number;
  halfSin: number;
  travel: number;
  still: boolean;
}

function turnOf(motion: FormationMotion): Turn {
  return {
    cos: Math.cos(motion.spin),
    sin: Math.sin(motion.spin),
    halfCos: Math.cos(motion.spin / 2),
    halfSin: Math.sin(motion.spin / 2),
    travel: motion.travel,
    still: motion.spin === 0 && motion.travel === 0,
  };
}

const poseA = new Float64Array(7);
const poseB = new Float64Array(7);

function readPose(formation: Formation, turn: Turn, index: number, out: Float64Array): void {
  const p = formation.position;
  const q = formation.rotation;
  const i3 = index * 3;
  const i4 = index * 4;
  if (turn.still) {
    out[0] = p[i3];
    out[1] = p[i3 + 1];
    out[2] = p[i3 + 2];
    out[3] = q[i4];
    out[4] = q[i4 + 1];
    out[5] = q[i4 + 2];
    out[6] = q[i4 + 3];
    return;
  }
  out[0] = turn.cos * p[i3] - turn.sin * p[i3 + 1];
  out[1] = turn.sin * p[i3] + turn.cos * p[i3 + 1];
  out[2] = p[i3 + 2] + turn.travel;
  // (0, 0, halfSin, halfCos) multiplied onto the note's own rotation.
  out[3] = turn.halfCos * q[i4] - turn.halfSin * q[i4 + 1];
  out[4] = turn.halfCos * q[i4 + 1] + turn.halfSin * q[i4];
  out[5] = turn.halfCos * q[i4 + 2] + turn.halfSin * q[i4 + 3];
  out[6] = turn.halfCos * q[i4 + 3] - turn.halfSin * q[i4 + 2];
}

/**
 * Blends two formations into one set of anchors. Each note leaves on its own
 * beat, arcs toward the viewer and somersaults, so a change sweeps through the
 * swarm instead of sliding it.
 */
export function blendFormations(input: BlendInput, out: Anchors): void {
  const { from, to, mix, stagger, seeds, tumble } = input;
  const turnA = turnOf(input.fromMotion);
  const turnB = turnOf(input.toMotion);
  const { position, rotation, shape } = out;

  for (let i = 0; i < out.count; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const s0 = seeds[i4];
    const s1 = seeds[i4 + 1];
    const s2 = seeds[i4 + 2];
    const s3 = seeds[i4 + 3];
    const t = clamp(mix * (1 + stagger) - s0 * stagger, 0, 1);
    const e = t * t * t * (t * (t * 6 - 15) + 10);

    if (e <= 0 || e >= 1) {
      const side = e <= 0 ? from : to;
      readPose(side, e <= 0 ? turnA : turnB, i, poseA);
      position[i3] = poseA[0];
      position[i3 + 1] = poseA[1];
      position[i3 + 2] = poseA[2];
      rotation[i4] = poseA[3];
      rotation[i4 + 1] = poseA[4];
      rotation[i4 + 2] = poseA[5];
      rotation[i4 + 3] = poseA[6];
      shape[i4] = side.scale[i];
      shape[i4 + 1] = side.gain[i];
      shape[i4 + 2] = e <= 0 ? 0 : 1;
      shape[i4 + 3] = 0;
      continue;
    }

    readPose(from, turnA, i, poseA);
    readPose(to, turnB, i, poseB);
    const flight = Math.sin(e * Math.PI);
    const drift = flight * (0.3 + s3 * 0.9);
    position[i3] = poseA[0] + (poseB[0] - poseA[0]) * e + Math.cos(s2 * TAU) * drift;
    position[i3 + 1] = poseA[1] + (poseB[1] - poseA[1]) * e + Math.sin(s2 * TAU) * drift;
    position[i3 + 2] = poseA[2] + (poseB[2] - poseA[2]) * e + flight * (0.8 + s1 * 2.2);

    // Shortest-path slerp between the two rotations.
    let bx = poseB[3];
    let by = poseB[4];
    let bz = poseB[5];
    let bw = poseB[6];
    let dot = poseA[3] * bx + poseA[4] * by + poseA[5] * bz + poseA[6] * bw;
    if (dot < 0) {
      bx = -bx;
      by = -by;
      bz = -bz;
      bw = -bw;
      dot = -dot;
    }
    let wa = 1 - e;
    let wb = e;
    if (dot < 0.9995) {
      const theta = Math.acos(dot);
      const inv = 1 / Math.sin(theta);
      wa = Math.sin((1 - e) * theta) * inv;
      wb = Math.sin(e * theta) * inv;
    }
    let qx = poseA[3] * wa + bx * wb;
    let qy = poseA[4] * wa + by * wb;
    let qz = poseA[5] * wa + bz * wb;
    let qw = poseA[6] * wa + bw * wb;

    if (tumble) {
      let ax = s1 - 0.5 + 1e-3;
      let ay = s2 - 0.5 + 1e-3;
      let az = s3 - 0.5 + 1e-3;
      const length = Math.hypot(ax, ay, az);
      ax /= length;
      ay /= length;
      az /= length;
      const turns = (s3 > 0.5 ? 1 : -1) * (s1 >= 0.6 ? 2 : 1);
      const half = e * Math.PI * turns;
      const sin = Math.sin(half);
      const tx = ax * sin;
      const ty = ay * sin;
      const tz = az * sin;
      const tw = Math.cos(half);
      const rx = qw * tx + qx * tw + qy * tz - qz * ty;
      const ry = qw * ty - qx * tz + qy * tw + qz * tx;
      const rz = qw * tz + qx * ty - qy * tx + qz * tw;
      const rw = qw * tw - qx * tx - qy * ty - qz * tz;
      qx = rx;
      qy = ry;
      qz = rz;
      qw = rw;
    }
    const norm = 1 / Math.hypot(qx, qy, qz, qw);
    rotation[i4] = qx * norm;
    rotation[i4 + 1] = qy * norm;
    rotation[i4 + 2] = qz * norm;
    rotation[i4 + 3] = qw * norm;

    shape[i4] = from.scale[i] + (to.scale[i] - from.scale[i]) * e;
    shape[i4 + 1] = from.gain[i] + (to.gain[i] - from.gain[i]) * e;
    shape[i4 + 2] = e;
    shape[i4 + 3] = flight;
  }
}
