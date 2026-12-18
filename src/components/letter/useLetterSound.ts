"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Letter } from "@/domain/letter";

type World = Letter["world"];

// Distant traffic, breaking surf and the higher rustle of leaves.
const SCORES = {
  city: { root: 146.83, band: 210, swell: 0.063, volume: 0.12 },
  coast: { root: 130.81, band: 690, swell: 0.124, volume: 0.1 },
  forest: { root: 196, band: 1650, swell: 0.19, volume: 0.035 },
};

function tone(ctx: AudioContext, pitch: number, at: number, chime = false) {
  const voice = ctx.createOscillator();
  const envelope = ctx.createGain();
  voice.frequency.value = pitch;
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(chime ? 0.034 : 0.022, at + (chime ? 0.018 : 0.85));
  envelope.gain.exponentialRampToValueAtTime(0.00001, at + (chime ? 2.8 : 7));
  voice.connect(envelope).connect(ctx.destination);
  voice.start(at);
  voice.stop(at + (chime ? 2.8 : 7));
}

function atmosphere(ctx: AudioContext, world: World) {
  const { root, band, swell, volume } = SCORES[world];
  const air = ctx.createBufferSource();
  const noise = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = noise.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  air.buffer = noise;
  air.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = band;
  const breath = ctx.createOscillator();
  const depth = ctx.createGain();
  breath.frequency.value = swell;
  depth.gain.value = band * 0.6;
  breath.connect(depth).connect(filter.frequency);
  const level = ctx.createGain();
  level.gain.setValueAtTime(0, ctx.currentTime);
  level.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.2);
  air.connect(filter).connect(level).connect(ctx.destination);
  breath.start();
  air.start();

  const phrase = [1, 1.5, 2.25, 2, 1.5, 1.25];
  let index = 0;
  const play = () => {
    if (ctx.state === "running") tone(ctx, root * phrase[index++ % phrase.length], ctx.currentTime);
  };
  play();
  const timer = window.setInterval(play, 3600);
  return () => {
    window.clearInterval(timer);
    level.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    air.stop(ctx.currentTime + 0.3);
    breath.stop(ctx.currentTime + 0.3);
  };
}

const subscribe = () => () => {};

export function useLetterSound(world: World, opened: boolean) {
  const supported = useSyncExternalStore(subscribe, () => typeof AudioContext === "function", () => false);
  const [failed, setFailed] = useState(false);
  const [ctx, setContext] = useState<AudioContext | null>(null);
  const wasOpen = useRef(opened);

  function toggle() {
    if (ctx) return setContext(null);
    if (!supported || failed) return;
    try {
      // Creation and resume must both happen inside the user's tap on iOS.
      const audio = new AudioContext();
      setContext(audio);
      void audio.resume().catch(() => setContext((current) => current === audio ? null : current));
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    if (!ctx) return;
    const sync = () => {
      const transition = document.hidden ? ctx.suspend() : ctx.resume();
      void transition.catch(() => setContext((current) => current === ctx ? null : current));
    };
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      void ctx.close();
    };
  }, [ctx]);

  useEffect(() => {
    if (ctx) return atmosphere(ctx, world);
  }, [ctx, world]);

  useEffect(() => {
    if (ctx && opened && !wasOpen.current && !document.hidden) {
      const { root } = SCORES[world];
      [2, 3, 4.5].forEach((ratio, i) => tone(ctx, root * ratio, ctx.currentTime + i * 0.16, true));
    }
    wasOpen.current = opened;
  }, [ctx, opened, world]);

  const stamp = useCallback(() => {
    if (ctx?.state !== "running" || document.hidden) return;
    const sound = ctx.createBufferSource();
    sound.buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.16), ctx.sampleRate);
    const samples = sound.buffer.getChannelData(0);
    // A soft drop in pitch under a shorter burst of paper grain.
    let grain = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate;
      grain += 0.24 * (Math.random() * 2 - 1 - grain);
      const thud = Math.sin(2 * Math.PI * t * (164 - 420 * t));
      samples[i] = Math.min(1, t / 0.002) * (0.13 * thud * Math.exp(-44 * t) + 0.3 * grain * Math.exp(-78 * t));
    }
    sound.connect(ctx.destination);
    sound.start();
  }, [ctx]);

  return { enabled: !!ctx, toggle, stamp, available: supported && !failed };
}
