import { INK_GRID } from "./InkAtlas";

export const TRAIL_COUNT = 4;

const shared = /* glsl */ `
#define PI 3.141592653589793
#define TAU 6.283185307179586
`;

export const noteVertexShader = /* glsl */ `
${shared}
#define TRAIL_COUNT ${TRAIL_COUNT}
#define RIPPLE_COUNT 4

attribute vec3 aPos;
attribute vec4 aQuat;
// scale, gain, eased progress between formations, airborne amount
attribute vec4 aShape;
// peel, looseness, flutter, flash
attribute vec4 aBody;
attribute vec3 aColor;
attribute vec4 aSeed;
attribute vec2 aCell;

uniform float uTime;
uniform float uMotion;
uniform float uAspect;
uniform float uPointerSpeed;
// word, screen, tunnel, pile
uniform vec4 uKindA;
uniform vec4 uKindB;
uniform vec3 uTrail[TRAIL_COUNT];
uniform vec4 uRipples[RIPPLE_COUNT];
uniform sampler2D uScreen;
uniform vec2 uFog;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vColor;
varying float vLit;
varying float vBend;
varying float vFog;
varying float vSeed;
varying vec2 vInkUv;

vec3 qrot(vec4 q, vec3 v) {
  return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}

void main() {
  // Poses arrive already simulated; the shader only bends and lights the sheet.
  vec3 center = aPos;
  vec4 q = aQuat;
  float scale = aShape.x;
  float loose = aBody.y;
  float airborne = max(aShape.w, aBody.z);
  // A note off the wall glows at full strength and stops playing its formation's part.
  float gain = mix(aShape.y, 1.0, loose);
  vec4 kind = mix(uKindA, uKindB, aShape.z) * (1.0 - loose);

  // Pointer effects are measured on screen so they work in every formation.
  vec4 clipCenter = projectionMatrix * viewMatrix * vec4(center, 1.0);
  vec2 ndc = clipCenter.xy / max(clipCenter.w, 1e-3);
  vec2 aspect = vec2(uAspect, 1.0);

  float torch = 0.0;
  float wind = 0.0;
  for (int i = 0; i < TRAIL_COUNT; i++) {
    vec2 d = (ndc - uTrail[i].xy) * aspect;
    float d2 = dot(d, d);
    torch += exp(-d2 / 0.2) * uTrail[i].z;
    wind += exp(-d2 / 0.07) * uTrail[i].z;
  }
  torch = min(torch, 1.5);
  wind = min(wind, 1.5);
  // On narrow screens the torch spans most of a line. Keep the letters
  // and pixels legible without weakening a tap's ripple or blast.
  float narrow = 1.0 - smoothstep(0.65, 1.0, uAspect);
  float poster = kind.x * narrow;
  wind *= 1.0 - narrow * (kind.x * 0.65 + kind.y * 0.8);
  torch *= 1.0 - narrow * kind.y * 0.6;

  float ring = 0.0;
  for (int i = 0; i < RIPPLE_COUNT; i++) {
    float age = uTime - uRipples[i].z;
    if (age < 0.0 || age > 5.0) continue;
    float dist = length((ndc - uRipples[i].xy) * aspect);
    float band = (dist - age * 1.5) / 0.17;
    ring += exp(-band * band) * exp(-age * 0.9) * uRipples[i].w;
  }

  float pixel = texture2D(uScreen, aCell).r;

  // Brightness: a resting glow, plus whatever the current formation is doing.
  float idle = 0.5 + 0.08 * sin(uTime * (0.5 + aSeed.y) + aSeed.w * TAU);
  float sheen = pow(0.5 + 0.5 * sin(center.x * 0.5 + center.y * 0.85 - uTime * 0.8), 12.0);
  float pulse = pow(0.5 + 0.5 * sin(center.z * 0.22 + uTime * 2.4), 8.0);
  float lit = idle + poster * 0.2 + kind.x * sheen * 0.6 + kind.z * pulse * 0.9;
  lit = mix(lit, 0.06 + pixel * 1.5, kind.y);
  lit *= mix(gain, 1.0, min(torch, 1.0) * 0.5);
  lit += torch * mix(0.95, 0.25, kind.y) * mix(gain, 1.0, 0.5) + ring * 1.3 + airborne * 0.3 + aBody.w * 0.9;
  lit *= 1.0 - poster * (1.0 - gain) * 0.65;

  // Curl: how far the free edge has peeled away from the wall.
  float breathe = 0.08 + 0.06 * sin(uTime * (0.7 + aSeed.z * 0.8) + aSeed.x * TAU);
  float gust = wind * (0.3 + uPointerSpeed * 1.4);
  float curl = breathe + gust + ring * 1.1 + aShape.w * 0.7 + aBody.z * 0.3 + aBody.x * 1.3
    + kind.y * pixel * 0.5 + kind.z * 0.22 + loose * 0.3 * aSeed.y;
  float flutter = sin(uTime * (9.0 + aSeed.x * 7.0) + aSeed.w * TAU)
    * (gust * 0.45 + airborne * 0.35 + ring * 0.4 + kind.z * 0.1) * uMotion;
  float k = clamp(curl + flutter, -airborne, 1.6) * 1.9;
  k = abs(k) < 1e-3 ? 1e-3 : k;

  // Bend the sheet around a slightly skewed hinge below the sticky strip.
  float skew = (aSeed.z - 0.5) * 0.8;
  vec2 dir = vec2(sin(skew), -cos(skew));
  float d = max(dot(position.xy - vec2(0.0, 0.3), dir), 0.0);
  float bend = k * d;
  vec3 local = vec3(position.xy + dir * (sin(bend) / k - d), (1.0 - cos(bend)) / k);
  vec3 localNormal = vec3(-dir * sin(bend), cos(bend));

  vec3 world = center + qrot(q, local * scale);
  vec4 mv = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mv;

  vUv = uv;
  vNormal = qrot(q, localNormal);
  vWorld = world;
  vColor = aColor;
  vLit = lit;
  vBend = bend;
  vFog = 1.0 - smoothstep(uFog.x, uFog.y, -mv.z);
  vSeed = aSeed.x;

  // Each note prints one cell of the scribble sheet, inset so neighbours never bleed in.
  float cell = floor(aSeed.y * ${INK_GRID * INK_GRID}.0);
  vInkUv = (vec2(mod(cell, ${INK_GRID}.0), floor(cell / ${INK_GRID}.0)) + 0.03 + uv * 0.94) / ${INK_GRID}.0;
}
`;

export const noteFragmentShader = /* glsl */ `
${shared}

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vColor;
varying float vLit;
varying float vBend;
varying float vFog;
varying float vSeed;
varying vec2 vInkUv;

uniform sampler2D uInk;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  float front = gl_FrontFacing ? 1.0 : -1.0;
  vec3 n = normalize(vNormal) * front;
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 l = normalize(vec3(-0.35, 0.8, 0.55));

  float halfLambert = dot(n, l) * 0.5 + 0.5;
  float shade = mix(0.5, 1.12, halfLambert * halfLambert);
  // The underside sits in its own shadow.
  shade *= front > 0.0 ? 1.0 : 0.5;

  vec2 border = min(vUv, 1.0 - vUv);
  float edge = smoothstep(0.0, 0.04, min(border.x, border.y));
  float grain = (hash21(floor(vUv * 64.0) + vSeed * 57.0) - 0.5) * 0.07;
  // Crease shading where the sheet leaves the wall.
  float crease = 1.0 - 0.22 * smoothstep(0.0, 0.5, vBend) * smoothstep(0.75, 0.35, vUv.y);

  // Lift dim hues so every colour reaches the bloom threshold when lit.
  float luma = dot(vColor, vec3(0.2126, 0.7152, 0.0722));
  vec3 paper = vColor * mix(1.0, 0.6 / max(luma, 0.05), 0.45);
  // Marker on the front of the sheet only.
  float ink = front > 0.0 ? 1.0 - texture2D(uInk, vInkUv).r : 0.0;
  paper *= 1.0 - 0.86 * ink;

  vec3 color = paper * (shade + grain) * mix(0.7, 1.0, edge) * crease * vLit;
  float gloss = pow(max(dot(n, normalize(l + v)), 0.0), 28.0);
  color += paper * gloss * 0.45 * vLit;

  gl_FragColor = vec4(color * vFog, 1.0);
}
`;
