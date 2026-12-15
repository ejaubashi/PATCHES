"use client";

import { useState, type FormEvent } from "react";

import { Note } from "@/components/note/Note";
import { sanitizeWord, WORD_LIMIT } from "@/domain/formations";
import { NOTE_COLOR_IDS } from "@/domain/palette";
import { scrollToId } from "@/lib/scroll";
import { useUiStore } from "@/state/ui";

function PaperTitle() {
  const word = useUiStore((state) => state.word);
  return (
    <div aria-hidden className="paper-title">
      {Array.from(word).map((letter, index) => (
        <Note
          key={letter + index}
          color={NOTE_COLOR_IDS[index % NOTE_COLOR_IDS.length]}
          tilt={index % 2 ? 3 : -4}
          initial={false}
          paperClassName="grid aspect-square place-items-center"
        >
          <span className="type-poster">{letter}</span>
        </Note>
      ))}
    </div>
  );
}

function WordForm() {
  const word = useUiStore((state) => state.word);
  const setWord = useUiStore((state) => state.setWord);
  const [draft, setDraft] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setWord(sanitizeWord(draft));
    setDraft("");
    // Dismiss the phone keyboard so the whole word is visible again.
    if (window.matchMedia("(pointer: coarse)").matches) {
      event.currentTarget.querySelector("input")?.blur();
      scrollToId("hero");
    }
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
          className="type-poster mt-1 w-full border-b-2 border-ink bg-transparent pb-1 text-[1.6rem] leading-none outline-none placeholder:text-ink/60"
        />
      </label>
      <button type="submit" className="chip-ink size-11 justify-center text-lg" aria-label="Respell the wall">
        <span aria-hidden>↵</span>
      </button>
    </form>
  );
}

export function HeroScene() {
  const active = useUiStore((state) => state.scene === 0);
  const wall = useUiStore((state) => state.wall);
  const noteCount = useUiStore((state) => state.noteCount);

  return (
    <section id="hero" data-scene aria-labelledby="hero-title" className="relative h-[130svh] md:h-[160svh]">
      <div className="sticky top-0 h-dvh">
        <h1 id="hero-title" className="sr-only">
          Patches: a website made of sticky notes
        </h1>

        {wall !== "ready" && <PaperTitle />}

        <Note
          color="yellow"
          tilt={-3}
          stuck={active}
          initial={false}
          className="hero-note absolute bottom-7 left-5 w-[min(19rem,74vw)] md:bottom-10 md:left-10"
          paperClassName="p-5 pb-7 md:p-6 md:pb-8"
        >
          <div className="flex items-center justify-between">
            <p className="type-label">N°001 / Read me</p>
            <button type="button" className="hero-next type-label -my-3 min-h-11 md:hidden" onClick={() => scrollToId("screen")}>
              Scroll ↓
            </button>
          </div>
          <p className="type-hand mt-3 text-hand">
            {wall === "ready" ? (
              <>
                <span className="hero-touch">{noteCount.toLocaleString("en-US")} sticky notes. Tap the wall to scatter them.</span>
                <span className="hero-mouse">
                  This whole site is made of sticky notes. {noteCount.toLocaleString("en-US")} of them. Sweep fast to rip them off, click the wall to blast it.
                </span>
              </>
            ) : (
              "Type a word to spell it with sticky notes."
            )}
          </p>
          <WordForm />
        </Note>

        <Note
          color="cyan"
          tilt={5}
          stuck={active}
          delay={wall === "ready" ? 1.8 : 0.1}
          className="hero-scroll absolute bottom-10 right-16 hidden md:block"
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
