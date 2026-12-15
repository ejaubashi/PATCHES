"use client";

import { MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect } from "react";

import { Header } from "@/components/chrome/Header";
import { SceneRail } from "@/components/chrome/SceneRail";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { BoardScene } from "@/components/scenes/BoardScene";
import { HeroScene } from "@/components/scenes/HeroScene";
import { ScreenScene } from "@/components/scenes/ScreenScene";
import { TunnelScene } from "@/components/scenes/TunnelScene";
import { sanitizeWord } from "@/domain/formations";
import { useStageSync } from "@/hooks/useStageSync";
import { useUiStore } from "@/state/ui";

const WallCanvas = dynamic(() => import("@/wall/WallCanvas"), { ssr: false });

export function Experience() {
  useStageSync();

  // A shared link can carry the word the wall should spell.
  useEffect(() => {
    const say = new URLSearchParams(window.location.search).get("say");
    if (say) useUiStore.getState().setWord(sanitizeWord(say));
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <WallCanvas />
      <Header />
      <SceneRail />
      <main className="relative z-10 overflow-x-clip">
        <HeroScene />
        <ScreenScene />
        <TunnelScene />
        <BoardScene />
      </main>
      <div aria-hidden className="scroll-meter" />
    </MotionConfig>
  );
}
