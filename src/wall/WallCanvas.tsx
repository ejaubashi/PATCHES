"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { PerspectiveCamera } from "three";

import { buildFormationSet, CAMERA, viewportAt, wordLines } from "@/domain/formations";
import { clamp } from "@/domain/math/scalar";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useBoardStore } from "@/state/board";
import { useUiStore } from "@/state/ui";

import { NoteSwarm } from "./engine/NoteSwarm";
import { rasterizeWordmark } from "./engine/rasterize";
import { stageTime } from "./stage";

const WALL_COLOR = "#050507";
const SEED = 7;
/** Rebuild only when the frame changes shape this much; mobile toolbars resize it constantly. */
const ASPECT_TOLERANCE = 0.1;
/** Bloom is fill-rate bound, so resolution is budgeted in pixels rather than fixed per device. */
const PIXEL_BUDGET = 2e6;
const DPR = { min: 0.75, max: 1.5, step: 0.85 } as const;
const SLOW_FPS = 50;

function startingDpr(): number {
  const area = window.innerWidth * window.innerHeight;
  return clamp(Math.min(window.devicePixelRatio, Math.sqrt(PIXEL_BUDGET / area)), DPR.min, DPR.max);
}

/** Watches the frame rate and asks for a lower resolution when the GPU cannot keep up. */
function Governor({ onSlow }: { onSlow: () => void }) {
  const sample = useRef({ frames: 0, elapsed: 0, strikes: 0 });

  useFrame((_, delta) => {
    const tally = sample.current;
    // Skip the intro, and any frame that is really a tab switch.
    if (stageTime() < 5 || delta > 0.25) {
      tally.frames = 0;
      tally.elapsed = 0;
      return;
    }
    tally.frames++;
    tally.elapsed += delta;
    if (tally.elapsed < 1) return;
    tally.strikes = tally.frames / tally.elapsed < SLOW_FPS ? tally.strikes + 1 : 0;
    tally.frames = 0;
    tally.elapsed = 0;
    if (tally.strikes >= 2) {
      tally.strikes = 0;
      onSlow();
    }
  });

  return null;
}

function Swarm({ count }: { count: number }) {
  const scene = useThree((state) => state.scene);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const word = useUiStore((state) => state.word);
  const boardNotes = useBoardStore((state) => state.notes);
  const swarmRef = useRef<NoteSwarm | null>(null);
  const builtRef = useRef<{ swarm: NoteSwarm; aspect: number; word: string } | null>(null);

  useEffect(() => {
    const swarm = new NoteSwarm(count);
    swarmRef.current = swarm;
    scene.add(swarm.mesh);
    return () => {
      scene.remove(swarm.mesh);
      swarm.dispose();
      swarmRef.current = null;
    };
  }, [scene, count]);

  useEffect(() => {
    const swarm = swarmRef.current;
    if (!swarm || width === 0 || height === 0) return;
    const aspect = width / height;
    const built = builtRef.current;
    const first = built?.swarm !== swarm;
    const respell = !first && built.word !== word;
    if (!first && !respell && Math.abs(aspect / built.aspect - 1) < ASPECT_TOLERANCE) return;

    let cancelled = false;
    const timer = setTimeout(
      async () => {
        const family = getComputedStyle(document.documentElement).getPropertyValue("--font-anton") || "sans-serif";
        const mask = await rasterizeWordmark(wordLines(word, aspect), family);
        if (cancelled) return;
        swarm.setFormations(buildFormationSet({ count, view: viewportAt(aspect), mask, seed: SEED }), respell);
        builtRef.current = { swarm, aspect, word };
        useUiStore.getState().setWall("ready", count);
      },
      first || respell ? 0 : 200,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [count, width, height, word]);

  // Whatever is on the visitor's board gets written onto notes across the wall.
  useEffect(() => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-shantell") || "cursive";
    void swarmRef.current?.ink.write(
      boardNotes.map((note) => note.text),
      family,
    );
  }, [boardNotes, count]);

  useFrame((state, delta) => {
    swarmRef.current?.update(
      state.camera as PerspectiveCamera,
      state.size.width / state.size.height,
      Math.min(delta, 0.05),
    );
  });

  return null;
}

class WallBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    useUiStore.getState().setWall("unsupported");
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function WallCanvas() {
  const compact = useMediaQuery("(max-width: 820px)");
  const [dpr, setDpr] = useState(startingDpr);
  // Dense screens hide aliasing on their own; only low-density ones pay for MSAA.
  const [multisampling] = useState(() => (window.devicePixelRatio > 1.2 ? 0 : 2));
  const lowerResolution = useCallback(() => setDpr((value) => Math.max(DPR.min, value * DPR.step)), []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <WallBoundary>
        <Canvas
          dpr={dpr}
          gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
          camera={{ fov: CAMERA.fov, near: 0.5, far: 180, position: [0, 0, CAMERA.distance] }}
        >
          <color attach="background" args={[WALL_COLOR]} />
          <Swarm count={compact ? 1200 : 1800} />
          <Governor onSlow={lowerResolution} />
          <EffectComposer multisampling={multisampling}>
            <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.34} luminanceSmoothing={0.5} radius={0.74} />
            <Vignette offset={0.22} darkness={0.72} />
            <Noise opacity={0.04} />
            <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          </EffectComposer>
        </Canvas>
      </WallBoundary>
    </div>
  );
}
