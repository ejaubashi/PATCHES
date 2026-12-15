<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Patches

A single-page showpiece: a wall of fluorescent sticky notes rendered in WebGL, with the readable content as DOM notes on top.

### Commands

- `npm run dev` - dev server
- `npm run typecheck` - `tsc --noEmit`
- `npm run lint` - ESLint
- `npm test` - domain unit tests on Node's built-in runner (`node --test`, native TypeScript)
- `npm run build` - production build

Run typecheck, lint and test before calling a change done.

### Layout

- `src/domain/` - pure TypeScript, no React, no three.js: palette, formations (where every note sits in each scene), the pixel screen and its signals, the scroll timeline, board note rules. Covered by `tests/domain.test.ts`.
- `src/domain/physics/PaperSim.ts` - the paper simulation, also pure TypeScript and covered by `tests/physics.test.ts`. A note is stuck to its anchor until pointer wind or a blast peels it; then it falls with face/edge drag, lands on a height-field heap at the bottom of the frame, and flies home after a few seconds. The tuning constants are at the top of the file.
- `src/wall/` - the WebGL wall. `engine/NoteSwarm.ts` is plain three.js (one instanced draw call, shaders in `engine/shaders.ts`); `WallCanvas.tsx` is the thin React Three Fiber wrapper with post-processing and the resolution governor.
- `src/wall/stage.ts` - mutable per-frame bridge (scroll progress, pointer, ripples). Written by DOM handlers, read in the render loop. Not React state on purpose.
- `src/state/` - Zustand stores for what the DOM needs to react to (current scene, signal, the visitor's notes).
- `src/components/` - DOM notes, chrome and the four scenes.

### Conventions

- Files under `src/domain/` and `tests/` import each other with explicit `.ts` extensions so Node can run them directly. Everything else uses the `@/` alias without extensions.
- Only erasable TypeScript syntax (no enums, namespaces or parameter properties); `erasableSyntaxOnly` enforces it.
- Note colours are defined once in `src/domain/palette.ts`. CSS receives them through the `--note` custom property (`noteVars()`); do not hard-code them in components.
- Neutral colours, type scale, radius and motion tokens live in the `@theme` block of `src/app/globals.css`.
- Every frame runs in this order: `blendFormations` turns the two formations in view into anchors (where each note belongs), `PaperSim.step` decides where each note actually is, and the shader only bends and lights the sheet. Poses are computed on the CPU; the simulation's typed arrays are the vertex attributes, so nothing is copied. Do not move pose logic back into the shader.
- The last formation (the pile) is not placed: heading for it releases the notes and they fall there. Its baked positions are only guides for where each note should come down.
- A scene is a `<section data-scene>`; `useStageSync` measures those to drive the wall. Adding a scene means adding a formation in `src/domain/formations` as well.
- Bloom is fill-rate bound. `WallCanvas` budgets the render resolution in pixels and steps it down when the frame rate drops; keep that in mind before adding full-screen passes or MSAA.

### Dependencies

- Versions are pinned exactly. Prefer releases at least a week old.
- ESLint stays on 9.x: the plugins bundled with `eslint-config-next` 16.5 do not accept ESLint 10.
- Vitest is not used: installing it crashes npm 10.9 (`Cannot read properties of null (reading 'edgesOut')`), and the domain tests need nothing beyond `node:test`.
