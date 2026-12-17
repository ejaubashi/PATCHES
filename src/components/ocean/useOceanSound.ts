"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

import type { Phase } from "@/domain/ocean";

const subscribe = () => () => {};
const supported = () => typeof AudioContext === "function";
const D = 146.83;

function close(ctx: AudioContext) {
  if (ctx.state !== "closed") void ctx.close().catch(() => {});
}

function soundscape(ctx: AudioContext) {
  const output = ctx.createGain();
  output.gain.value = 0;
  output.connect(ctx.destination);

  function channel() {
    const node = ctx.createGain();
    node.gain.value = 0;
    node.connect(output);
    return node;
  }

  // Independent left and right channels give the surf some width.
  const noise = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const samples = noise.getChannelData(side);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
  }

  function surf(type: BiquadFilterType, frequency: number, speed: number) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = speed;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.75;
    const level = channel();
    source.connect(filter).connect(level);
    source.start();
    return { level: level.gain, cutoff: filter.frequency };
  }

  const wash = surf("lowpass", 400, 0.83);
  const foam = surf("bandpass", 1250, 1);
  // An open fifth, a suspended second and finally the major third.
  const strings = [1, 1.5, 2, 2.25, 2.5].map((ratio) => {
    const tone = ctx.createOscillator();
    tone.frequency.value = D * ratio;
    const level = channel();
    tone.connect(level);
    tone.start();
    return level.gain;
  });

  function fold() {
    const at = ctx.currentTime;
    for (const delay of [0, 0.14, 0.44, 0.76, 0.82, 1.09]) {
      const t = at + delay;
      const paper = ctx.createBufferSource();
      paper.buffer = noise;
      const crease = ctx.createBiquadFilter();
      crease.type = "bandpass";
      crease.frequency.setValueAtTime(1400 + 800 * Math.random(), t);
      crease.frequency.exponentialRampToValueAtTime(4200, t + 0.12);
      const envelope = channel();
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(0.055, t + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      paper.connect(crease).connect(envelope);
      paper.start(t, delay, 0.3);
    }
  }

  function bell(ratio: number, delay: number) {
    const at = ctx.currentTime + delay;
    for (const [partial, volume, decay] of [[1, 0.025, 5], [2.002, 0.006, 2.4], [3, 0.002, 1]]) {
      const tone = ctx.createOscillator();
      tone.frequency.value = D * ratio * partial;
      const envelope = channel();
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(volume, at + 0.025);
      envelope.gain.exponentialRampToValueAtTime(0.00001, at + decay);
      tone.connect(envelope);
      tone.start(at);
      tone.stop(at + decay);
    }
  }

  let previous: Phase | undefined;
  let last = 0;
  let silent = true;

  // Follow the animation clock, including instant jumps on skip or reduced motion.
  function update(phase: Phase, progress: number) {
    const t = ctx.currentTime;
    const p = phase === "dawn" ? 1 : phase === "sail" ? progress : 0;
    const still = p >= 0.5 && p < 0.6;
    if (still !== silent) {
      output.gain.cancelScheduledValues(t);
      output.gain.setValueAtTime(output.gain.value, t);
      output.gain.linearRampToValueAtTime(still ? 0 : 1, t + (still ? 0.025 : 0.22));
      silent = still;
    }

    if (phase === "fold" && previous !== phase) fold();
    if (last < 0.6 && p >= 0.6 && p < 0.84) bell(2, 0.08);
    if (last < 0.84 && p >= 0.84) {
      bell(2.5, 0.12);
      bell(3, 0.36);
      bell(4, 0.74);
    }
    previous = phase;
    last = p;

    // Faster breakers arrive just behind the low swell, then recede into it.
    const storm = p < 0.5 ? Math.max(0, (p - 0.17) / 0.33) : 0;
    const tide = t * 0.91 + 0.6 * Math.sin(t * 0.34);
    const swell = (1 + Math.sin(tide)) / 2;
    const crest = Math.pow((1 + Math.sin(tide - 0.45)) / 2, 3);
    const depth = p >= 0.5 ? 0.65 : phase === "write" ? 0.75 : 1;
    wash.level.setTargetAtTime(depth * (0.09 + 0.13 * swell) + 0.23 * storm, t, 0.15);
    wash.cutoff.setTargetAtTime(280 + 340 * swell + 480 * storm, t, 0.16);
    foam.level.setTargetAtTime(depth * (0.008 + 0.047 * crest) + 0.052 * storm, t, 0.1);
    foam.cutoff.setTargetAtTime(950 + 1100 * crest + 720 * storm, t, 0.12);

    const harmony = [0.016, 0.011, 0.007, p < 0.6 ? 0.006 : 0, p >= 0.6 ? 0.012 : 0];
    strings.forEach((gain, i) => {
      const movement = 0.64 + 0.36 * Math.sin(t * (0.29 + i * 0.07) + i * 2);
      gain.setTargetAtTime(movement * harmony[i], t, 0.55);
    });
  }

  return { ctx, update };
}

export function useOceanSound(phase: Phase, progress: RefObject<number>) {
  const available = useSyncExternalStore(subscribe, supported, () => false);
  const [failed, setFailed] = useState(false);
  const [audio, setAudio] = useState<ReturnType<typeof soundscape> | null>(null);

  function toggle() {
    if (audio) return setAudio(null);
    if (!available || failed) return;
    let ctx: AudioContext | undefined;
    try {
      // Both creation and resume must happen in the original tap on iOS.
      ctx = new AudioContext();
      const session = soundscape(ctx);
      void ctx.resume().catch(() => {
        // A rejection can arrive before React has installed the cleanup effect.
        close(session.ctx);
        setAudio((current) => current === session ? null : current);
      });
      setAudio(session);
    } catch {
      if (ctx) close(ctx);
      setFailed(true);
    }
  }

  useEffect(() => {
    if (!audio) return;
    const { ctx } = audio;
    function visibility() {
      const transition = document.hidden ? ctx.suspend() : ctx.resume();
      void transition.catch(() => setAudio((current) => current === audio ? null : current));
    }
    if (document.hidden) visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      close(ctx);
    };
  }, [audio]);

  useEffect(() => {
    if (!audio) return;
    const tick = () => {
      if (!document.hidden) audio.update(phase, progress.current);
    };
    tick();
    const timer = window.setInterval(tick, phase === "sail" ? 30 : 120);
    return () => window.clearInterval(timer);
  }, [audio, phase, progress]);

  return { available: available && !failed, enabled: !!audio, toggle };
}
