"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";
import type { CSSProperties } from "react";

import { noteColor, type NoteColorId } from "@/domain/palette";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";

/** Custom properties that colour and tilt a `.note` or `.chip`. */
export function noteVars(color: NoteColorId, tilt = 0): CSSProperties {
  return { "--note": noteColor(color).hex, "--tilt": `${tilt}deg` } as CSSProperties;
}

const variants: Variants = {
  peeled: {
    opacity: 0,
    y: 36,
    scale: 1.12,
    rotateX: -32,
    transition: { duration: 0.3, ease: [0.4, 0, 1, 1] },
  },
  stuck: (delay: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: { type: "spring", stiffness: 380, damping: 22, mass: 0.9, delay },
  }),
};

export interface NoteProps extends Omit<HTMLMotionProps<"div">, "color" | "children"> {
  color: NoteColorId;
  /** Degrees. */
  tilt?: number;
  /** Whether the note is on the wall. Changing it slaps the note on or peels it off. */
  stuck?: boolean;
  /** Seconds to wait before sticking. */
  delay?: number;
  /** Lets the visitor tug the note with a mouse; it springs back. Off on touch, where it would trap scrolling. */
  pull?: boolean;
  paperClassName?: string;
  children: React.ReactNode;
}

export function Note({
  color,
  tilt = 0,
  stuck = true,
  delay = 0,
  pull = false,
  className,
  paperClassName,
  style,
  children,
  ...rest
}: NoteProps) {
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const draggable = pull && finePointer;

  return (
    <motion.div
      className={cn("note", draggable && "cursor-grab active:cursor-grabbing", className)}
      style={{ ...noteVars(color, tilt), transformPerspective: 900, ...style }}
      variants={variants}
      custom={delay}
      initial="peeled"
      animate={stuck ? "stuck" : "peeled"}
      drag={draggable}
      dragSnapToOrigin
      dragElastic={0.4}
      whileDrag={{ scale: 1.05 }}
      inert={!stuck}
      {...rest}
    >
      <div className={cn("note-paper", paperClassName)}>{children}</div>
    </motion.div>
  );
}
