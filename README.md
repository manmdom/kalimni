# كَلِّمْني — English, your way

A runnable RTL-first learning-app MVP for Libyan Arabic speakers. The current build now includes a six-level A0–C1 course catalogue with five lesson nodes per level, chained completion unlocks, a placement quiz that persists a recommended starting level, and a dashboard map across all six levels. It also adds 80+ additional vocabulary entries with persisted interval scheduling, 18 Libyan-context dialogue scenarios, and 15 progressive listening prompts. The original learner experience remains: dashboard, interactive lesson flow, answer feedback, local progress persistence, vocabulary flashcards, browser TTS, listening quiz, practical dialogue cards, XP, achievements, and light/dark theme.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm run build` runs the production TypeScript/build checks; `npm start` serves that build.

## Current implementation and boundaries

- Learner progress and display name persist in this browser using localStorage. This is a single-device demo persistence layer, not account authentication or a cloud database.
- English audio playback uses the browser's built-in `speechSynthesis` voice (English-US requested); availability and voice quality depend on the browser/device. No audio files or external speech service are bundled.
- “Try the role” currently provides the dialogue practice view; it does not record or score microphone speech.
- The curriculum contains 30 lesson nodes and a practical MVP-sized set of vocab/dialogue/listening items. It remains far smaller than the requested 300+ vocabulary entries and broad fully authored curriculum.
- The dashboard tabs are deliberately implemented as in-app sections so the built experience can be clicked through without dead links. This MVP is not a complete implementation of every route in the master specification.
- No secrets or external service keys are required. Google Fonts are optional; local system fallbacks remain available if network access is blocked.

## Export

A source archive can be created from the project root with `zip -r kalimni-project.zip . -x 'node_modules/*' ' .next/*'`. This workspace also contains `kalimni-project.zip`; extract it, run `npm install`, then `npm run dev`.

## Product notes

Arabic is the primary RTL interface language, while example English uses explicit LTR direction. Motion respects `prefers-reduced-motion`. Light/dark mode, mobile sidebar, editable display name, learning task links, lesson flow, vocabulary reveal, and TTS controls are functional.
