"use client";

import { useState, type FormEvent } from "react";

import { Note } from "@/components/note/Note";
import { sanitizeWord, WORD_LIMIT } from "@/domain/formations";
import type { NoteColorId } from "@/domain/palette";
import { useUiStore } from "@/state/ui";

const FALLBACK: readonly { letter: string; color: NoteColorId; tilt: number }[] = [
  { letter: "P", color: "yellow", tilt: -4 },
  { letter: "A", color: "green", tilt: 3 },
  { letter: "T", color: "cyan", tilt: -2 },
  { letter: "C", color: "violet", tilt: 4 },
  { letter: "H", color: "pink", tilt: -3 },
  { letter: "E", color: "orange", tilt: 2 },
  { letter: "S", color: "yellow", tilt: -5 },
];

function WordForm() {
  const word = useUiStore((state) => state.word);
  const setWord = useUiStore((state) => state.setWord);
  const [draft, setDraft] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setWord(sanitizeWord(draft));
    setDraft("");
  };

  return (
    <form onSubmit={submit} className="mt-4 flex items-end gap-2">
      <label className="min-w-0 flex-1">
        <span className="type-label block opacity-70">Make the wall say</span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={WORD_LIMIT}
          placeholder={word}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="go"
          className="type-poster mt-1 w-full border-b-2 border-ink bg-transparent pb-1 text-[1.6rem] leading-none outline-none placeholder:text-ink/35"
        />
      </label>
      <button type="submit" className="chip-ink" aria-label="Respell the wall">
        <span aria-hidden>↵</span>
      </button>
    </form>
  );
}

export function HeroScene() {
  const active = useUiStore((state) => state.scene === 0);
  const wall = useUiStore((state) => state.wall);
  const noteCount = useUiStore((state) => state.noteCount);
  const shown = active && wall !== "loading";

  return (
    <section id="hero" data-scene aria-labelledby="hero-title" className="relative h-[160svh]">
      <div className="sticky top-0 h-svh">
        <h1 id="hero-title" className="sr-only">
          Patches: a website made of sticky notes
        </h1>

        {/* Without WebGL the wordmark is spelled out in real notes instead. */}
        {wall === "unsupported" && (
          <div aria-hidden className="absolute inset-0 flex flex-wrap content-center justify-center gap-2 px-4">
            {FALLBACK.map((entry, index) => (
              <Note
                key={entry.letter + index}
                color={entry.color}
                tilt={entry.tilt}
                delay={index * 0.06}
                paperClassName="grid aspect-square w-[11vw] min-w-14 place-items-center"
              >
                <span className="type-poster text-poster">{entry.letter}</span>
              </Note>
            ))}
          </div>
        )}

        <Note
          color="yellow"
          tilt={-3}
          stuck={shown}
          delay={wall === "ready" ? 1.6 : 0}
          className="absolute bottom-7 left-5 w-[min(19rem,74vw)] md:bottom-10 md:left-10"
          paperClassName="p-5 pb-7 md:p-6 md:pb-8"
        >
          <p className="type-label">N°001 / Read me</p>
          <p className="type-hand mt-3 text-hand">
            {wall === "unsupported"
              ? "This whole site is made of sticky notes. Your browser could not draw the big wall, so these are the paper ones. Scroll on."
              : `This whole site is made of sticky notes. ${noteCount.toLocaleString("en-US")} of them. Sweep fast to rip them off, click the wall to blast it.`}
          </p>
          {wall !== "unsupported" && <WordForm />}
        </Note>

        <Note
          color="cyan"
          tilt={5}
          stuck={shown}
          delay={wall === "ready" ? 1.8 : 0.1}
          className="absolute bottom-10 right-16 hidden md:block"
          paperClassName="flex size-24 flex-col justify-between p-3"
        >
          <p className="type-label">Scroll</p>
          <span aria-hidden className="type-poster text-poster-sm motion-safe:animate-[nudge_1.8s_ease-in-out_infinite]">
            ↓
          </span>
        </Note>
      </div>
    </section>
  );
}
